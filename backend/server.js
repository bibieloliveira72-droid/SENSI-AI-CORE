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

app.use(express.static(frontendPath));
app.get(/.*/, (_req, res) => res.sendFile(path.join(frontendPath, "index.html")));

app.listen(PORT, () => {
  console.log(`SENSI.AI API running on port ${PORT}`);
});
