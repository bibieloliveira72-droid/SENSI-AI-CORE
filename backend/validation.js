const SCOPE_KEYS = ["General", "Red Dot", "2x", "4x", "AWM", "Olhadinha"];

function boundedString(value, maxLength) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function boundedInteger(value, min, max) {
  const number = Number(value);
  return Number.isInteger(number) && number >= min && number <= max ? number : null;
}

export function validateGenerationRequest(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Corpo da solicitação inválido." };
  }

  const input = body.config;
  const baseline = body.baseline;
  if (!input || typeof input !== "object" || !baseline || typeof baseline !== "object") {
    return { ok: false, error: "Informe os dados do aparelho e a configuração-base." };
  }

  const config = {
    marca: boundedString(input.marca, 50),
    modelo: boundedString(input.modelo, 60),
    processador: boundedString(input.processador, 40),
    processadorDetalhe: boundedString(input.processadorDetalhe, 60),
    ram: boundedInteger(input.ram, 1, 32),
    hz: boundedInteger(input.hz, 60, 240),
    dpi: boundedInteger(input.dpi, 200, 1600),
    fireButtonSize: boundedInteger(input.fireButtonSize, 25, 90),
    profile: boundedString(input.profile, 24),
  };

  if (!config.marca || !config.modelo || !config.processador || !config.profile ||
      config.ram === null || config.hz === null || config.dpi === null ||
      config.fireButtonSize === null) {
    return { ok: false, error: "Os dados do aparelho estão incompletos ou fora dos limites." };
  }

  const values = {};
  for (const key of SCOPE_KEYS) {
    values[key] = boundedInteger(baseline[key], 0, 200);
    if (values[key] === null) {
      return { ok: false, error: "A configuração-base contém valores inválidos." };
    }
  }

  return { ok: true, data: { config, baseline: values } };
}

export function validateAiResult(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("A IA retornou uma resposta inválida.");
  }

  const values = {};
  for (const key of SCOPE_KEYS) {
    const number = Number(value.values?.[key]);
    if (!Number.isInteger(number) || number < 0 || number > 200) {
      throw new Error("A IA retornou valores de sensibilidade fora do intervalo permitido.");
    }
    values[key] = number;
  }

  const analysis = boundedString(value.analysis, 600);
  const notes = Array.isArray(value.notes)
    ? value.notes.slice(0, 5).map((note) => boundedString(note, 180)).filter(Boolean)
    : [];

  if (!analysis) throw new Error("A IA não retornou uma análise válida.");
  return { values, analysis, notes };
}
