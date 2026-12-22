import test from "node:test";
import assert from "node:assert/strict";
import { validateGenerationRequest, validateAiResult } from "./validation.js";

const config = {
  marca: "Samsung",
  modelo: "Galaxy A07",
  processador: "intermediario",
  processadorDetalhe: "Helio G99",
  ram: 8,
  hz: 90,
  dpi: 600,
  fireButtonSize: 52,
  profile: "capa",
};
const baseline = {
  General: 180, "Red Dot": 175, "2x": 160, "4x": 150, AWM: 90, Olhadinha: 170,
};

test("accepts valid generation input and returns normalized data", () => {
  const result = validateGenerationRequest({ config, baseline });
  assert.equal(result.ok, true);
  assert.equal(result.data.config.modelo, "Galaxy A07");
});

test("rejects missing device information and out-of-range baseline values", () => {
  assert.equal(validateGenerationRequest({ config: {}, baseline }).ok, false);
  assert.equal(validateGenerationRequest({ config, baseline: { ...baseline, General: 201 } }).ok, false);
});

test("accepts only complete AI values inside 0..200", () => {
  const result = validateAiResult({
    values: baseline,
    analysis: "Configuração equilibrada para iniciar os testes.",
    notes: ["Teste no modo treinamento."],
  });
  assert.equal(result.values.General, 180);
  assert.equal(result.notes.length, 1);
  assert.throws(() => validateAiResult({
    values: { ...baseline, General: 999 },
    analysis: "Inválido",
    notes: [],
  }));
});
