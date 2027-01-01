import { agnesChatJson, agnesChatStream, agnesImage, agnesJson, hasAgnes, type AgnesMessage } from "./agnes";

async function openAiStructuredText(instructions: string, input: unknown, maxTokens: number) {
  if (!process.env.OPENAI_API_KEY) return null;
  const response = await fetch("https://api.openai.com/v1/responses", { method: "POST", signal: AbortSignal.timeout(30000),
    headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: process.env.OPENAI_DESIGN_MODEL || "gpt-4.1-mini", instructions,
      input: Array.isArray(input) ? [{ role: "user", content: input }] : JSON.stringify(input),
      text: { format: { type: "json_object" } }, max_output_tokens: maxTokens }) });
  if (!response.ok) throw Error("Text model unavailable");
  const body: any = await response.json();
  const text = body.output?.flatMap((item: any) => item.content || []).find((item: any) => item.type === "output_text")?.text;
  const result = JSON.parse(text || "{}");
  return result && typeof result === "object" && !Array.isArray(result) ? result : null;
}

/**
 * Structured text with Agnes first, then OpenAI. The project works with either key.
 */
export async function generateStructuredText(instructions: string, input: unknown, maxTokens = 700): Promise<Record<string, unknown> | null> {
  if (hasAgnes()) {
    try {
      const result = await agnesJson(instructions, typeof input === "string" ? input : JSON.stringify(input), maxTokens);
      if (result) return result;
    } catch (err) {
      console.warn("[AI] Agnes text failed, trying OpenAI", err instanceof Error ? err.message : "");
    }
  }
  return openAiStructuredText(instructions, input, maxTokens);
}

/**
 * Multi-turn structured chat with Agnes first, then OpenAI. Real user/assistant roles.
 */
export async function generateChatJson(instructions: string, turns: { role: "user" | "assistant"; content: string }[],
  maxTokens = 1000): Promise<Record<string, unknown> | null> {
  const messages: AgnesMessage[] = [{ role: "system", content: instructions }, ...turns];
  if (hasAgnes()) {
    try {
      const result = await agnesChatJson(messages, maxTokens, 0.6);
      if (result) return result;
    } catch (err) {
      console.warn("[AI] Agnes chat failed, trying OpenAI", err instanceof Error ? err.message : "");
    }
  }
  if (!process.env.OPENAI_API_KEY) return null;
  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", { method: "POST", signal: AbortSignal.timeout(45000),
      headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: process.env.OPENAI_DESIGN_MODEL || "gpt-4.1-mini", temperature: 0.6, max_tokens: maxTokens,
        response_format: { type: "json_object" },
        messages: [{ role: "system", content: `${instructions}\nReturn only one valid JSON object.` }, ...turns] }) });
    if (!response.ok) return null;
    const body: any = await response.json();
    const text = body?.choices?.[0]?.message?.content || "{}";
    const result = JSON.parse(text);
    return result && typeof result === "object" && !Array.isArray(result) ? result : null;
  } catch { return null; }
}

/**
 * Streaming plain-text stylist reply. Agnes only: the caller falls back to a template when no token arrives.
 */
export async function* streamChatText(instructions: string,
  turns: { role: "user" | "assistant"; content: string }[], maxTokens = 1000): AsyncGenerator<string> {
  if (!hasAgnes()) return;
  yield* agnesChatStream([{ role: "system", content: instructions }, ...turns], maxTokens, 0.6);
}

export async function generateVisionJson(instructions: string, prompt: string, imageDataUrl: string, maxTokens = 700) {
  if (hasAgnes()) {
    try {
      const result = await agnesJson(instructions, prompt, maxTokens, imageDataUrl);
      if (result) return result;
    } catch (err) {
      console.warn("[AI] Agnes vision failed", err instanceof Error ? err.message : "");
    }
  }
  if (!process.env.OPENAI_API_KEY) return null;
  const response = await fetch("https://api.openai.com/v1/chat/completions", { method: "POST", signal: AbortSignal.timeout(45000),
    headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: process.env.OPENAI_VISION_MODEL || "gpt-4o-mini", temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: `${instructions}\nReturn only one valid JSON object.` },
        { role: "user", content: [
          { type: "text", text: prompt },
          { type: "image_url", image_url: { url: imageDataUrl } },
        ] },
      ] }) });
  if (!response.ok) throw Error("Vision model unavailable");
  const body: any = await response.json();
  const text = body?.choices?.[0]?.message?.content || "{}";
  const result = JSON.parse(text);
  return result && typeof result === "object" && !Array.isArray(result) ? result : null;
}

export async function generateFashionImages(prompts: string[]) {
  // Agnes first: it returns hosted image URLs that can be stored as they are.
  if (hasAgnes()) {
    try {
      return await Promise.all(prompts.map(prompt => agnesImage(prompt)));
    } catch (err) {
      console.warn("[AI] Agnes image failed, trying OpenAI", err instanceof Error ? err.message : "");
    }
  }
  if (!process.env.OPENAI_API_KEY) throw Error("Image generation unavailable");
  return Promise.all(prompts.map(async prompt => {
    const response = await fetch("https://api.openai.com/v1/images/generations", { method: "POST", signal: AbortSignal.timeout(90000),
      headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: process.env.OPENAI_IMAGE_MODEL || "gpt-image-2", prompt, n: 1,
        size: "1024x1536", quality: "low", output_format: "webp" }) });
    if (!response.ok) throw Error("Image generation unavailable");
    const body: any = await response.json(), encoded = body.data?.[0]?.b64_json;
    if (typeof encoded !== "string") throw Error("Invalid image generation response");
    return `data:image/webp;base64,${encoded}`;
  }));
}
