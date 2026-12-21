import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FRONTEND_DIR = path.resolve(__dirname, "../frontend");
const ANDROID_WEB_DIR = path.resolve(__dirname, "../app/src/main/assets/web");

function loadEngine() {
  const code = fs.readFileSync(path.join(FRONTEND_DIR, "sensi-engine.js"), "utf8");
  const context = { globalThis: {} };
  vm.runInNewContext(code, context);
  return context.globalThis.SensiEngine;
}

test("Frontend e assets APK são 100% offline, sem fetch, sem XHR, sem URLs externas e sem Math.random", () => {
  for (const dir of [FRONTEND_DIR, ANDROID_WEB_DIR]) {
    const files = fs.readdirSync(dir);
    assert.ok(files.includes("index.html"));
    assert.ok(files.includes("styles.css"));
    assert.ok(files.includes("sensi-engine.js"));
    assert.ok(files.includes("app.js"));

    for (const file of files) {
      const content = fs.readFileSync(path.join(dir, file), "utf8");
      assert.equal(/\bfetch\s*\(/.test(content), false, `fetch() proibido encontrado em ${file}`);
      assert.equal(/XMLHttpRequest/.test(content), false, `XMLHttpRequest proibido em ${file}`);
      assert.equal(/Math\.random/.test(content), false, `Math.random proibido em ${file}`);
      assert.equal(/https?:\/\//i.test(content), false, `URL externa encontrada em ${file}`);
      assert.equal(/GEMINI_API_KEY/i.test(content), false, `Referência a API key em ${file}`);
    }
  }
});

test("Motor gera exatamente os mesmos valores para a mesma entrada (determinístico)", () => {
  const engine = loadEngine();
  const input = {
    marca: "Xiaomi",
    modelo: "Poco X6 Pro",
    processador: "flagship",
    ram: 12,
    dpi: 600,
    hz: 120,
    fireButtonSize: 48,
    profile: "capa",
  };

  const r1 = engine.generateSensitivity(input);
  const r2 = engine.generateSensitivity(input);
  assert.deepEqual(r1.values, r2.values);

  for (const scope of engine.SCOPE_KEYS) {
    assert.equal(Number.isInteger(r1.values[scope]), true);
    assert.ok(r1.values[scope] >= 0 && r1.values[scope] <= 200);
  }
});

test("Motor considera DPI, Hz, RAM, processador, tamanho do botão de tiro e gera perfis distintos", () => {
  const engine = loadEngine();
  const base = {
    marca: "Samsung",
    modelo: "Galaxy A55",
    processador: "intermediario_plus",
    ram: 8,
    dpi: 411,
    hz: 120,
    fireButtonSize: 50,
    profile: "capa",
  };

  const lowDpi = engine.generateSensitivity({ ...base, dpi: 411 });
  const highDpi = engine.generateSensitivity({ ...base, dpi: 960 });
  assert.ok(lowDpi.values.General > highDpi.values.General, "DPI maior deve reduzir sensibilidade base");

  const smallBtn = engine.generateSensitivity({ ...base, fireButtonSize: 35 });
  const largeBtn = engine.generateSensitivity({ ...base, fireButtonSize: 78 });
  assert.ok(largeBtn.values["Red Dot"] > smallBtn.values["Red Dot"]);

  const capa = engine.generateSensitivity({ ...base, profile: "capa" });
  const precisao = engine.generateSensitivity({ ...base, profile: "precisao" });
  const agressivo = engine.generateSensitivity({ ...base, profile: "agressivo" });
  assert.ok(agressivo.values.Olhadinha > precisao.values.Olhadinha);
  assert.ok(capa.values["Red Dot"] > precisao.values["Red Dot"]);
});

test("Ajuste de 1 em 1 ponto e calibração adaptativa respeitam os limites válidos (0..200)", () => {
  const engine = loadEngine();
  let vals = {
    General: 199,
    "Red Dot": 1,
    "2x": 150,
    "4x": 140,
    AWM: 90,
    Olhadinha: 160,
  };

  vals = engine.adjustSingleScope(vals, "General", 1);
  assert.equal(vals.General, 200);
  vals = engine.adjustSingleScope(vals, "General", 1);
  assert.equal(vals.General, 200);

  vals = engine.adjustSingleScope(vals, "Red Dot", -1);
  assert.equal(vals["Red Dot"], 0);
  vals = engine.adjustSingleScope(vals, "Red Dot", -1);
  assert.equal(vals["Red Dot"], 0);

  const overshoot = engine.applyAdaptiveCalibration(
    { General: 180, "Red Dot": 175, "2x": 160, "4x": 145, AWM: 90, Olhadinha: 150 },
    "overshoot_head",
    { dpi: 600, fireButtonSize: 52, calibrationSteps: 0 }
  );
  assert.ok(overshoot.values["Red Dot"] < 175);
  assert.ok(overshoot.values.General < 180);

  const stuck = engine.applyAdaptiveCalibration(overshoot.values, "stuck_chest", {
    dpi: 600,
    fireButtonSize: 70,
    calibrationSteps: 1,
  });
  assert.ok(stuck.values["Red Dot"] > overshoot.values["Red Dot"]);
});

test("Comparação calcula diferenças exatas por mira", () => {
  const engine = loadEngine();
  const a = engine.generateSensitivity({
    marca: "Motorola",
    modelo: "Moto G84",
    processador: "intermediario",
    ram: 8,
    dpi: 520,
    hz: 120,
    fireButtonSize: 52,
    profile: "precisao",
  });
  const b = engine.generateSensitivity({
    marca: "Motorola",
    modelo: "Moto G84",
    processador: "intermediario",
    ram: 8,
    dpi: 520,
    hz: 120,
    fireButtonSize: 52,
    profile: "agressivo",
  });

  const cmp = engine.compareConfigurations(a, b);
  assert.equal(cmp.rows.length, 6);
  const genRow = cmp.rows.find((r) => r.scope === "General");
  assert.equal(genRow.diff, b.values.General - a.values.General);
});

test("Assets Web do APK permanecem idênticos ao frontend", () => {
  for (const file of ["index.html", "styles.css", "sensi-engine.js", "app.js"]) {
    const frontend = fs.readFileSync(path.join(FRONTEND_DIR, file), "utf8");
    const android = fs.readFileSync(path.join(ANDROID_WEB_DIR, file), "utf8");
    assert.equal(android, frontend, `Asset Android desatualizado: ${file}`);
  }
});

test("Persistência filtra registros inválidos e trata falhas do LocalStorage", () => {
  const source = fs.readFileSync(path.join(FRONTEND_DIR, "app.js"), "utf8");
  const start = source.indexOf("  function isValidStoredEntry(entry) {");
  const end = source.indexOf("  function showToast(message) {", start);
  assert.ok(start >= 0 && end > start, "Funções de persistência não encontradas");

  const fragment = source.slice(start, end);
  const store = new Map();
  let shouldFailRead = false;
  let shouldFailWrite = false;
  const context = {
    SCOPE_LABELS: [
      { key: "General" }, { key: "Red Dot" }, { key: "2x" },
      { key: "4x" }, { key: "AWM" }, { key: "Olhadinha" },
    ],
    localStorage: {
      getItem(key) {
        if (shouldFailRead) throw new Error("storage blocked");
        return store.has(key) ? store.get(key) : null;
      },
      setItem(key, value) {
        if (shouldFailWrite) throw new Error("quota exceeded");
        store.set(key, value);
      },
    },
  };

  vm.runInNewContext(
    `${fragment}\nglobalThis.__storageApi = { readStorageArray, writeStorageArray };`,
    context
  );

  const valid = {
    id: "prof_1",
    name: "Samsung Teste",
    createdAt: 1000,
    config: { marca: "Samsung", modelo: "Teste", ram: 8, hz: 120, dpi: 600, fireButtonSize: 52 },
    values: { General: 150, "Red Dot": 145, "2x": 130, "4x": 120, AWM: 80, Olhadinha: 135 },
  };
  store.set("profiles", JSON.stringify([valid, null, { id: "broken" }]));
  const loaded = context.__storageApi.readStorageArray("profiles");
  assert.equal(loaded.length, 1);
  assert.equal(loaded[0].id, "prof_1");

  shouldFailWrite = true;
  assert.equal(context.__storageApi.writeStorageArray("profiles", [valid]), false);

  shouldFailWrite = false;
  shouldFailRead = true;
  assert.equal(context.__storageApi.readStorageArray("profiles").length, 0);
});

test("Application ID oficial está alinhado entre Gradle, documentação e manifesto", () => {
  const rootGradle = fs.readFileSync(path.resolve(__dirname, "../build.gradle.kts"), "utf8");
  const appGradle = fs.readFileSync(path.resolve(__dirname, "../app/build.gradle.kts"), "utf8");
  const manifest = fs.readFileSync(path.resolve(__dirname, "../app/src/main/AndroidManifest.xml"), "utf8");
  const readme = fs.readFileSync(path.resolve(__dirname, "../README.md"), "utf8");
  const checklist = fs.readFileSync(path.resolve(__dirname, "../RELEASE-CHECKLIST.md"), "utf8");

  for (const [name, source] of [["root Gradle", rootGradle], ["app Gradle", appGradle]]) {
    assert.match(source, /applicationId\\s*=\\s*"com\\.sensiai\\.freefire"/, `${name} precisa usar o Application ID oficial`);
  }
  assert.match(appGradle, /namespace\\s*=\\s*"com\\.example"/, "Namespace Kotlin deve permanecer estável");
  assert.match(manifest, /android:authorities="\\$\\{applicationId\\}\\.fileprovider"/, "FileProvider deve derivar a autoridade do Application ID");
  assert.match(readme, /Application ID Android: `com\\.sensiai\\.freefire`/, "README precisa documentar o ID oficial");
  assert.match(checklist, /com\\.sensiai\\.freefire/, "Checklist precisa documentar o ID oficial");
});
