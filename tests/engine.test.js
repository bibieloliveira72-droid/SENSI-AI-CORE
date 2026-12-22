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

test("Frontend e APK usam a mesma interface conectada à IA sem expor segredo", () => {
  for (const file of ["index.html", "styles.css", "app.js", "sensi-engine.js"]) {
    const frontend = fs.readFileSync(path.join(FRONTEND_DIR, file), "utf8");
    const android = fs.readFileSync(path.join(ANDROID_WEB_DIR, file), "utf8");
    assert.equal(android, frontend, `Asset Android desatualizado: ${file}`);
  }

  const appJs = fs.readFileSync(path.join(FRONTEND_DIR, "app.js"), "utf8");
  assert.match(appJs, /fetch\s*\(/, "A interface deve chamar a API online");
  assert.match(appJs, /api\/sensi/, "A geração deve usar o endpoint SENSI.AI");
  assert.equal(/GEMINI_API_KEY/i.test(appJs), false, "A chave Gemini nunca pode ficar no frontend");

  const manifest = fs.readFileSync(path.resolve(__dirname, "../app/src/main/AndroidManifest.xml"), "utf8");
  const activity = fs.readFileSync(path.resolve(__dirname, "../app/src/main/java/com/example/MainActivity.kt"), "utf8");
  assert.match(manifest, /android.permission.INTERNET/);
  assert.match(activity, /blockNetworkLoads = false/);
  assert.match(fs.readFileSync(path.resolve(__dirname, "../app/build.gradle.kts"), "utf8"), /applicationId = "com.aistudio.mockcraft.kvwqnz"/);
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


test("APK exposes native Android hardware detection and frontend consumes it", () => {
  const activity = fs.readFileSync(path.resolve(__dirname, "../app/src/main/java/com/example/MainActivity.kt"), "utf8");
  const manifest = fs.readFileSync(path.resolve(__dirname, "../app/src/main/AndroidManifest.xml"), "utf8");
  const appJs = fs.readFileSync(path.join(FRONTEND_DIR, "app.js"), "utf8");
  const html = fs.readFileSync(path.join(FRONTEND_DIR, "index.html"), "utf8");
  assert.match(activity, /AndroidDeviceInfoBridge/);
  assert.match(activity, /Build\\.MANUFACTURER/);
  assert.match(activity, /memoryInfo\\.totalMem/);
  assert.match(activity, /supportedModes/);
  assert.match(activity, /densityDpi/);
  assert.match(activity, /AndroidDeviceBridge/);
  assert.match(appJs, /getDeviceInfo/);
  assert.match(appJs, /detectAndroidDevice/);
  assert.match(html, /detectDeviceBtn/);
  assert.match(manifest, /android.permission.INTERNET/);
});

test("Backend defaults to Gemini 4 Hydrogen and configurable HIGH thinking", () => {
  const server = fs.readFileSync(path.resolve(__dirname, "../backend/server.js"), "utf8");
  assert.match(server, /gemini-4-hydrogen/);
  assert.match(server, /GEMINI_THINKING_LEVEL/);
  assert.match(server, /thinkingLevel: THINKING_LEVEL/);
});
