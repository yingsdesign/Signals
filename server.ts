import "dotenv/config";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_ID = "gemini-4-hydrogen";

type AnalyzeAction = "summarize" | "explain" | "alternatives" | "contradictions" | "rewrite" | "copilot";

const VALID_ACTIONS = new Set<AnalyzeAction>([
  "summarize",
  "explain",
  "alternatives",
  "contradictions",
  "rewrite",
  "copilot",
]);

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, maxLength);
}

const SYSTEM_INSTRUCTION = [
  "You are a senior consumer intelligence analyst working inside SIGNAL / SHIFT, a product strategy research platform.",
  "All data provided is from a fictional demo study of 1,284 consumer responses evaluating a next-generation running shoe collection across four segments: Performance runners, Everyday runners, Style-conscious consumers, and Beginner runners.",
  "Follow strict epistemic humility: never state conclusions as absolute truth, clearly distinguish observed patterns from interpretation and untested hypotheses, and never invent arbitrary percentage confidence scores.",
  "Keep language crisp, executive-ready, editorial, and free of hype or filler. Always return valid JSON matching the requested schema.",
].join(" ");

function buildPromptAndSchema(action: AnalyzeAction, payload: Record<string, unknown>) {
  if (action === "copilot") {
    const question = sanitizeText(payload.question, 600);
    const intent = sanitizeText(payload.intent, 60) || "freeform";
    const context = sanitizeText(payload.context, 5000);
    return {
      input: `Answer this product research question inside the SIGNAL / SHIFT workspace.\nIntent: ${intent}\nUser question: ${question}\n\nCurrent workspace & fictional dataset context:\n${context}\n\nProvide a concise headline, a 2-sentence grounded answer, 3 concrete data-backed key points (using only numbers from the fictional dataset), 1 explicit limitation/trade-off or risk, 1 recommended next human action, and referenced insight IDs (from ins-comfort, ins-style, ins-price).`,
      schema: {
        type: "object",
        properties: {
          headline: { type: "string" },
          summary: { type: "string" },
          keyPoints: { type: "array", items: { type: "string" } },
          tradeOffOrRisk: { type: "string" },
          recommendedAction: { type: "string" },
          referencedInsightIds: { type: "array", items: { type: "string" } },
        },
        required: [
          "headline",
          "summary",
          "keyPoints",
          "tradeOffOrRisk",
          "recommendedAction",
          "referencedInsightIds",
        ],
      },
    };
  }

  if (action === "summarize") {
    const segmentLabel = sanitizeText(payload.segmentLabel, 80) || "All segments (n = 1,284)";
    const context = sanitizeText(payload.context, 4000);
    return {
      input: `Summarize the fictional consumer feedback snapshot for: ${segmentLabel}.\n\nDataset context:\n${context}\n\nProvide a sharp editorial headline, a concise 2-3 sentence synthesis, 3 distinct observed patterns, the single sharpest conflicting tension, and 1 methodological caveat about what still requires validation.`,
      schema: {
        type: "object",
        properties: {
          headline: { type: "string" },
          summary: { type: "string" },
          keyPatterns: { type: "array", items: { type: "string" } },
          dominantTension: { type: "string" },
          caveat: { type: "string" },
        },
        required: ["headline", "summary", "keyPatterns", "dominantTension", "caveat"],
      },
    };
  }

  const title = sanitizeText(payload.title, 200);
  const explanation = sanitizeText(payload.explanation, 800);
  const context = sanitizeText(payload.context, 4000);

  if (action === "explain") {
    return {
      input: `Explain transparently why the following insight was generated from the fictional dataset.\n\nInsight title: ${title}\nExplanation: ${explanation}\nSupporting context:\n${context}\n\nReturn 3-4 step-by-step reasoning links, 3 primary empirical drivers, an evidence weight note (contextual, no fake percentages), and 1 potential blind spot in this synthesis.`,
      schema: {
        type: "object",
        properties: {
          reasoningSteps: { type: "array", items: { type: "string" } },
          primaryDrivers: { type: "array", items: { type: "string" } },
          evidenceWeightNote: { type: "string" },
          blindSpot: { type: "string" },
        },
        required: ["reasoningSteps", "primaryDrivers", "evidenceWeightNote", "blindSpot"],
      },
    };
  }

  if (action === "alternatives") {
    return {
      input: `Propose 3 plausible alternative interpretations of the same fictional consumer evidence behind this insight, so a human product team avoids confirmation bias.\n\nInsight title: ${title}\nExplanation: ${explanation}\nContext:\n${context}`,
      schema: {
        type: "object",
        properties: {
          interpretations: {
            type: "array",
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                framing: { type: "string" },
                plausibilityNote: { type: "string" },
                whatWouldProveIt: { type: "string" },
              },
              required: ["title", "framing", "plausibilityNote", "whatWouldProveIt"],
            },
          },
        },
        required: ["interpretations"],
      },
    };
  }

  if (action === "contradictions") {
    return {
      input: `Identify 3 concrete contradictory signals or edge-case counter-evidence within the fictional dataset that push back against or complicate this insight.\n\nInsight title: ${title}\nExplanation: ${explanation}\nContext:\n${context}`,
      schema: {
        type: "object",
        properties: {
          contradictions: {
            type: "array",
            items: {
              type: "object",
              properties: {
                segment: { type: "string" },
                tension: { type: "string" },
                signalSummary: { type: "string" },
                implication: { type: "string" },
              },
              required: ["segment", "tension", "signalSummary", "implication"],
            },
          },
          overallTensionNote: { type: "string" },
        },
        required: ["contradictions", "overallTensionNote"],
      },
    };
  }

  const feedback = sanitizeText(payload.feedback, 1200);
  return {
    input: `Rewrite the following consumer insight to incorporate the human reviewer's feedback accurately while staying faithful to observed evidence and epistemic humility.\n\nCurrent title: ${title}\nCurrent explanation: ${explanation}\nHuman feedback / direction: ${feedback}\nEvidence context:\n${context}\n\nKeep the suggestedTitle concise (4-8 words, punchy editorial tone) and suggestedExplanation crisp (2 sentences max).`,
    schema: {
      type: "object",
      properties: {
        suggestedTitle: { type: "string" },
        suggestedExplanation: { type: "string" },
        changeRationale: { type: "string" },
        preservedEvidenceNote: { type: "string" },
      },
      required: ["suggestedTitle", "suggestedExplanation", "changeRationale", "preservedEvidenceNote"],
    },
  };
}

async function runWithRetry<T>(fn: () => Promise<T>, retries = 1): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (retries <= 0) throw err;
    await new Promise((resolve) => setTimeout(resolve, 600));
    return runWithRetry(fn, retries - 1);
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "100kb" }));

  app.get("/api/health", (_req, res) => {
    const key = process.env.GEMINI_API_KEY?.trim();
    res.json({
      ok: true,
      aiConfigured: Boolean(key && key !== "MY_GEMINI_API_KEY"),
    });
  });

  app.post("/api/ai/analyze", async (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const action = body.action as AnalyzeAction;

    if (!VALID_ACTIONS.has(action)) {
      res.status(400).json({ error: "Unsupported analysis action.", code: "INVALID_ACTION" });
      return;
    }

    const payload = (typeof body.payload === "object" && body.payload !== null
      ? body.payload
      : {}) as Record<string, unknown>;

    if (action === "rewrite" && !sanitizeText(payload.feedback, 1200)) {
      res.status(400).json({ error: "Please provide feedback for rewriting the insight.", code: "MISSING_FEEDBACK" });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: "Live Gemini API key is not configured on the server.",
        code: "AI_UNAVAILABLE",
      });
      return;
    }

    try {
      const { input, schema } = buildPromptAndSchema(action, payload);
      const interaction = await runWithRetry(() =>
        ai.interactions.create({
          model: MODEL_ID,
          input,
          system_instruction: SYSTEM_INSTRUCTION,
          generation_config: { thinking_level: "low" },
          store: false,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema,
          },
        })
      );

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({
          error: "Gemini returned an empty synthesis response.",
          code: "EMPTY_RESPONSE",
        });
        return;
      }

      const parsed = JSON.parse(raw);
      res.json({ mode: "live", data: parsed });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown upstream error";
      console.error("[SIGNAL/SHIFT AI route]", message);
      res.status(503).json({
        error: "Unable to reach live Gemini synthesis right now.",
        code: "AI_UNAVAILABLE",
      });
    }
  });

  const isProd = process.env.NODE_ENV === "production";
  const distDir = path.resolve(__dirname, "dist");

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.use((_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`SIGNAL / SHIFT server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
