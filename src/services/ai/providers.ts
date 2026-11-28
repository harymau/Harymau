import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { env } from "@/config/env";

export interface AIResult {
  json: unknown;
  provider: string;
  model: string;
  usage: { input: number; output: number };
}

export interface AIProvider {
  id: "anthropic" | "gemini" | "openai";
  model: string;
  configured: boolean;
  generateJSON(system: string, user: string): Promise<AIResult>;
}

const parseJSON = (text: string) => {
  const t = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/```$/, "");
  return JSON.parse(t);
};

export const anthropicProvider: AIProvider = {
  id: "anthropic",
  model: env.anthropicModel,
  configured: !!env.anthropicKey,
  async generateJSON(system, user) {
    const client = new Anthropic({ apiKey: env.anthropicKey });
    const stream = client.beta.messages.stream({
      model: env.anthropicModel,
      max_tokens: 64000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      thinking: { type: "adaptive" },
      output_config: { effort: "medium" },
      system,
      messages: [{ role: "user", content: user }],
    });
    const msg = await stream.finalMessage();
    if (msg.stop_reason === "refusal") throw new Error("The AI provider declined this request.");
    if (msg.stop_reason === "max_tokens") throw new Error("AI output was truncated (max_tokens).");
    const text = msg.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
    return { json: parseJSON(text), provider: "anthropic", model: msg.model, usage: { input: msg.usage.input_tokens, output: msg.usage.output_tokens } };
  },
};

export const geminiProvider: AIProvider = {
  id: "gemini",
  model: env.geminiModel,
  configured: !!env.geminiKey,
  async generateJSON(system, user) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.geminiModel)}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": env.geminiKey! },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: user }] }],
        generationConfig: { responseMimeType: "application/json" },
      }),
    });
    if (!res.ok) throw new Error(`Gemini error ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const data = await res.json();
    const text = data.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") ?? "";
    return { json: parseJSON(text), provider: "gemini", model: env.geminiModel, usage: { input: data.usageMetadata?.promptTokenCount ?? 0, output: data.usageMetadata?.candidatesTokenCount ?? 0 } };
  },
};

export const openaiProvider: AIProvider = {
  id: "openai",
  model: env.openaiModel,
  configured: !!env.openaiKey,
  async generateJSON(system, user) {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${env.openaiKey}` },
      body: JSON.stringify({ model: env.openaiModel, response_format: { type: "json_object" }, messages: [{ role: "system", content: system }, { role: "user", content: user }] }),
    });
    if (!res.ok) throw new Error(`OpenAI error ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const data = await res.json();
    return { json: parseJSON(data.choices?.[0]?.message?.content ?? ""), provider: "openai", model: data.model ?? env.openaiModel, usage: { input: data.usage?.prompt_tokens ?? 0, output: data.usage?.completion_tokens ?? 0 } };
  },
};

export const AI_PROVIDERS = [anthropicProvider, geminiProvider, openaiProvider];

export function pickProvider(preferred?: string | null): AIProvider | null {
  const want = AI_PROVIDERS.find((p) => p.id === (preferred ?? env.aiDefaultProvider));
  if (want?.configured) return want;
  return AI_PROVIDERS.find((p) => p.configured) ?? null;
}
