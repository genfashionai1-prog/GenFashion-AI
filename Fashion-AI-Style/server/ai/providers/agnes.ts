/**
 * Agnes AI gateway (OpenAI-compatible).
 * Docs: https://www.agnes-ai.com/en/docs
 * The key stays on the server. It is never sent to the browser.
 */
const BASE_URL = process.env.AGNES_BASE_URL || "https://apihub.agnes-ai.com/v1";
const TEXT_MODEL = process.env.AGNES_TEXT_MODEL || "agnes-3.0-flash";
const IMAGE_MODEL = process.env.AGNES_IMAGE_MODEL || "agnes-image-2.5-flash";

export function hasAgnes() {
  return typeof process.env.AGNES_API_KEY === "string" && process.env.AGNES_API_KEY.trim().length > 0;
}

type ContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };

export type AgnesMessage = { role: "system" | "user" | "assistant"; content: string | ContentPart[] };

function extractJson(text: string): Record<string, unknown> | null {
  const cleaned = text.replace(/```json/gi, "").replace(/```/g, "").trim();
  try {
    const parsed = JSON.parse(cleaned);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
  } catch { /* Try a fenced or embedded object below. */ }
  const start = cleaned.indexOf("{"), end = cleaned.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const parsed = JSON.parse(cleaned.slice(start, end + 1));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
  } catch { return null; }
}

async function agnesRequest(body: Record<string, unknown>, timeoutMs: number) {
  if (!hasAgnes()) throw new Error("Agnes API key is not configured");
  return fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    signal: AbortSignal.timeout(timeoutMs),
    headers: { Authorization: `Bearer ${process.env.AGNES_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: TEXT_MODEL, ...body }),
  });
}

function messageText(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) return content.map((p: any) => p?.text || "").join("");
  return "";
}

export async function agnesChat(messages: AgnesMessage[], maxTokens = 900, temperature = 0.5): Promise<string> {
  const response = await agnesRequest({ messages, temperature, max_tokens: maxTokens }, 45000);
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error("[Agnes] text request failed", response.status, detail.slice(0, 300));
    throw new Error(`Agnes text request failed (${response.status})`);
  }
  const body: any = await response.json();
  const content = messageText(body?.choices?.[0]?.message?.content);
  if (content) return content;
  throw new Error("Agnes returned an empty response");
}

export async function agnesJson(system: string, user: string, maxTokens = 900, image?: string | null) {
  const content: ContentPart[] = [{ type: "text", text: user }];
  if (image) content.push({ type: "image_url", image_url: { url: image } });
  const text = await agnesChat([
    { role: "system", content: `${system}\nReturn only one valid JSON object. Do not add markdown.` },
    { role: "user", content: image ? content : user },
  ], maxTokens, 0.4);
  return extractJson(text);
}

/** Multi-turn chat that returns one JSON object. Keeps real user/assistant roles. */
export async function agnesChatJson(messages: AgnesMessage[], maxTokens = 1000, temperature = 0.6) {
  if (!hasAgnes()) throw new Error("Agnes API key is not configured");
  const rule = "Return only one valid JSON object. Do not add markdown.";
  const withRule: AgnesMessage[] = messages[0]?.role === "system"
    ? [{ ...messages[0], content: `${messageText(messages[0].content)}\n${rule}` }, ...messages.slice(1)]
    : [{ role: "system", content: rule }, ...messages];
  const response = await agnesRequest({ messages: withRule, temperature, max_tokens: maxTokens }, 45000);
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error("[Agnes] chat json failed", response.status, detail.slice(0, 300));
    throw new Error(`Agnes chat request failed (${response.status})`);
  }
  const body: any = await response.json();
  return extractJson(messageText(body?.choices?.[0]?.message?.content));
}

/** Streaming chat. Yields text deltas as Agnes writes them (SSE, OpenAI compatible). */
export async function* agnesChatStream(messages: AgnesMessage[], maxTokens = 1000, temperature = 0.6): AsyncGenerator<string> {
  const response = await agnesRequest({ messages, temperature, max_tokens: maxTokens, stream: true }, 60000);
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error("[Agnes] stream request failed", response.status, detail.slice(0, 300));
    throw new Error(`Agnes stream request failed (${response.status})`);
  }
  if ((response.headers.get("content-type") || "").includes("application/json")) {
    // Some gateways ignore stream:true and return one JSON body.
    const body: any = await response.json();
    const content = messageText(body?.choices?.[0]?.message?.content) || messageText(body?.choices?.[0]?.delta?.content);
    if (content) yield content;
    return;
  }
  if (!response.body) throw new Error("Agnes returned no stream");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let cut = buffer.indexOf("\n");
    while (cut >= 0) {
      const line = buffer.slice(0, cut).trim();
      buffer = buffer.slice(cut + 1);
      cut = buffer.indexOf("\n");
      if (!line.startsWith("data:")) continue;
      const payload = line.slice(5).trim();
      if (!payload || payload === "[DONE]") continue;
      try {
        const parsed: any = JSON.parse(payload);
        const delta = parsed?.choices?.[0]?.delta?.content ?? parsed?.choices?.[0]?.message?.content;
        if (typeof delta === "string" && delta) yield delta;
      } catch { /* Keep-alive line or split chunk. */ }
    }
  }
}

/** Agnes text-to-image: create one editorial concept image from a prompt. */
export async function agnesImage(prompt: string, size = "1024x1536", ratio = "2:3") {
  if (!hasAgnes()) throw new Error("Agnes API key is not configured");
  const response = await fetch(`${BASE_URL}/images/generations`, {
    method: "POST",
    signal: AbortSignal.timeout(120000),
    headers: { Authorization: `Bearer ${process.env.AGNES_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: IMAGE_MODEL, prompt, size, ratio, response_format: "url" }),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error("[Agnes] image generation failed", response.status, detail.slice(0, 300));
    throw new Error(`Agnes image request failed (${response.status})`);
  }
  const body: any = await response.json();
  const item = body?.data?.[0];
  const url = item?.url || (typeof item?.b64_json === "string" && item.b64_json ? `data:image/png;base64,${item.b64_json}` : null);
  if (typeof url !== "string") throw new Error("Agnes returned no image");
  return url as string;
}

/** Agnes image-to-image: keep the person, change the garment. */
export async function agnesTryOn(prompt: string, referenceImage: string) {
  if (!hasAgnes()) throw new Error("Agnes API key is not configured");
  const response = await fetch(`${BASE_URL}/images/generations`, {
    method: "POST",
    signal: AbortSignal.timeout(120000),
    headers: { Authorization: `Bearer ${process.env.AGNES_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: IMAGE_MODEL,
      prompt,
      size: "1024x1536",
      ratio: "2:3",
      extra_body: { image: [referenceImage], response_format: "url" },
    }),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error("[Agnes] image request failed", response.status, detail.slice(0, 300));
    throw new Error(`Agnes image request failed (${response.status})`);
  }
  const body: any = await response.json();
  const url = body?.data?.[0]?.url;
  if (typeof url !== "string") throw new Error("Agnes returned no image");
  return url as string;
}
