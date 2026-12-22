import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { GoogleGenAI, Type } from "@google/genai";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateGenerationRequest, validateAiResult } from "./validation.js";

const app = express();
const PORT = Number(process.env.PORT || 3000);
const MODEL = process.env.GEMINI_MODEL || "gemini-4-hydrogen";
const THINKING_LEVEL = String(process.env.GEMINI_THINKING_LEVEL || "HIGH").toUpperCase();
const ALLOWED_THINKING_LEVELS = new Set(["LOW", "MEDIUM", "HIGH", "XHIGH"]);
if (!ALLOWED_THINKING_LEVELS.has(THINKING_LEVEL)) throw new Error("GEMINI_THINKING_LEVEL must be LOW, MEDIUM, HIGH or XHIGH");
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendPath = path.resolve(__dirname, "../frontend");

app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: "*", methods: ["GET", "POST"], allowedHeaders: ["Content-Type"] }));
app.use(express.json({ limit: "16kb" }));

const generationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Limite temporário de solicitações atingido. Tente novamente mais tarde." },
});

app.get("/health", (_req, res) => {
  res.json({
    ok: true,
    service: "SENSI.AI",
    aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    model: MODEL,
    thinkingLevel: THINKING_LEVEL,
  });
});

app.post("/api/sensi", generationLimiter, async (req, res) => {
  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({ error: "A IA ainda não foi configurada no servidor." });
  }

  const validated = validateGenerationRequest(req.body);
  if (!validated.ok) return res.status(400).json({ error: validated.error });

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const { config, baseline } = validated.data;

    const prompt = [
      "Você é o motor especialista de configuração do SENSI.AI para Free Fire.",
      "Gere uma recomendação personalizada, conservadora e coerente com os dados recebidos.",
      "Use a configuração-base como referência; ajuste apenas quando houver justificativa técnica.",
      "Todos os seis valores devem ser inteiros entre 0 e 200.",
      "Não prometa capa, headshot, vitória ou vantagem garantida. Não invente medições que o aparelho não forneceu.",
      "A análise deve explicar brevemente como os dados do aparelho influenciaram a recomendação.",
      "As notas devem ser dicas práticas de teste e calibração, sem alegar acesso ao jogo ou ao toque real.",
      "Retorne somente o JSON no formato solicitado.",
      "",
      "Dados do aparelho e preferências:",
      JSON.stringify(config),
      "",
      "Valores-base calculados pelo motor SENSI.AI:",
      JSON.stringify(baseline),
    ].join("\n");

    const response = await ai.models.generateContent({
      model: MODEL,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: THINKING_LEVEL },
        responseMimeType: "application/json",
        responseJsonSchema: {
          type: Type.OBJECT,
          properties: {
            values: {
              type: Type.OBJECT,
              properties: Object.fromEntries(
                ["General", "Red Dot", "2x", "4x", "AWM", "Olhadinha"].map((key) => [
                  key,
                  { type: Type.INTEGER, minimum: 0, maximum: 200 },
                ])
              ),
              required: ["General", "Red Dot", "2x", "4x", "AWM", "Olhadinha"],
            },
            analysis: { type: Type.STRING },
            notes: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ["values", "analysis", "notes"],
        },
      },
    });

    const result = validateAiResult(JSON.parse(response.text || "{}"));
    return res.json({ ...result, model: MODEL, source: "gemini" });
  } catch (error) {
    console.error("SENSI.AI generation failed:", error?.message || error);
    return res.status(502).json({
      error: "Não foi possível gerar a configuração com a IA agora. Tente novamente.",
    });
  }
});


const aiHubLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: "draft-8", legacyHeaders: false });
const AI_PROVIDERS = {
  groq: { env: "GROQ_API_KEY", url: "https://api.groq.com/openai/v1/chat/completions", model: "llama-3.3-70b-versatile" },
  openrouter: { env: "OPENROUTER_API_KEY", url: "https://openrouter.ai/api/v1/chat/completions", model: "openrouter/auto" },
  mistral: { env: "MISTRAL_API_KEY", url: "https://api.mistral.ai/v1/chat/completions", model: "mistral-large-latest" },
  cerebras: { env: "CEREBRAS_API_KEY", url: "https://api.cerebras.ai/v1/chat/completions", model: "llama-3.3-70b" },
  huggingface: { env: "HF_TOKEN", url: "https://router.huggingface.co/v1/chat/completions", model: "meta-llama/Llama-3.3-70B-Instruct" }
};
app.post("/api/ai", aiHubLimiter, async (req, res) => {
  const { provider, model, task, prompt, device } = req.body || {};
  if (!["sensitivity", "chat"].includes(task) || typeof prompt !== "string" || prompt.length > 6000 || !device || typeof device !== "object") {
    return res.status(400).json({ error: "Solicitação inválida." });
  }
  const system = task === "sensitivity"
    ? "Você é o gerador SENSI.AI. Sugira uma configuração inicial Free Fire conservadora, com valores de 0 a 200 para General, Red Dot, 2x, 4x, AWM e Olhadinha. Não prometa headshots ou vantagem garantida. Responda em português."
    : "Você é o assistente geral do SENSI.AI. Ajude com perguntas, programação, explicações, planejamento e escrita. Responda em português quando apropriado.";
  const userContent = task === "sensitivity"
    ? "Dados do aparelho: " + JSON.stringify(device) + "\nPreferências: " + prompt
    : prompt;
  try {
    if (provider === "gemini") {
      if (!process.env.GEMINI_API_KEY) return res.status(503).json({ error: "GEMINI_API_KEY não configurada no servidor." });
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const result = await ai.models.generateContent({ model: model || MODEL, contents: system + "\n\n" + userContent, config: { thinkingConfig: { thinkingLevel: THINKING_LEVEL } } });
      return res.json({ text: result.text || "", provider, model: model || MODEL });
    }
    const config = AI_PROVIDERS[provider];
    if (!config) return res.status(400).json({ error: "Provedor não suportado." });
    const key = process.env[config.env];
    if (!key) return res.status(503).json({ error: config.env + " não configurada no servidor." });
    const upstream = await fetch(config.url, {
      method: "POST",
      headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({ model: model || config.model, messages: [{ role: "system", content: system }, { role: "user", content: userContent }], temperature: 0.6 })
    });
    const payload = await upstream.json().catch(() => ({}));
    if (!upstream.ok) return res.status(502).json({ error: payload.error?.message || "O provedor recusou a solicitação." });
    const answer = payload.choices?.[0]?.message?.content || "";
    if (!answer) return res.status(502).json({ error: "O provedor retornou uma resposta vazia ou em formato não suportado." });
    return res.json({ text: answer, provider, model: model || config.model });
  } catch (error) {
    console.error("AI Hub request failed:", error?.message || error);
    return res.status(502).json({ error: "Falha ao consultar o provedor de IA." });
  }
});

app.use(express.static(frontendPath));
app.get(/.*/, (_req, res) => res.sendFile(path.join(frontendPath, "index.html")));

app.listen(PORT, () => {
  console.log(`SENSI.AI API running on port ${PORT}`);
});
