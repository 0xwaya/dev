import { SYSTEM_PROMPT, isSensitiveRequest, portfolioReply, safeModelReply } from "../src/lib/portfolioPrompt.js";

const MAX_MESSAGES = 8;
const MAX_ARRAY = 20;
const MAX_CHARS = 2000;
const MAX_TOTAL = 8000;
const WINDOW_MS = 60_000;
const MAX_HITS = 10;
const hits = new Map();

const PRODUCTION_ORIGINS = new Set(["https://emresume.vercel.app"]);

function header(req, name) {
  const value = req.headers?.[name] ?? req.headers?.[name.toLowerCase()];
  return Array.isArray(value) ? value[0] : value;
}

function clientIp(req) {
  const forwarded = header(req, "x-forwarded-for");
  if (typeof forwarded === "string" && forwarded.trim()) return forwarded.split(",")[0].trim();
  return req.socket?.remoteAddress || "local";
}

function rateLimited(ip) {
  const now = Date.now();
  const fresh = (hits.get(ip) || []).filter((stamp) => now - stamp < WINDOW_MS);
  if (fresh.length >= MAX_HITS) {
    hits.set(ip, fresh);
    return true;
  }
  fresh.push(now);
  hits.set(ip, fresh);
  if (hits.size > 2000) {
    for (const [key, stamps] of hits) {
      if (stamps.every((stamp) => now - stamp >= WINDOW_MS)) hits.delete(key);
    }
  }
  return false;
}

function allowedOrigin(origin) {
  if (!origin) return true;
  if (PRODUCTION_ORIGINS.has(origin)) return true;
  if (process.env.VERCEL_URL && origin === `https://${process.env.VERCEL_URL}`) return true;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL && origin === `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) {
    return true;
  }
  if (!process.env.VERCEL && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)) return true;
  return false;
}

function applyCors(req, res) {
  const origin = header(req, "origin");
  res.setHeader("Vary", "Origin");
  res.setHeader("Cache-Control", "no-store");
  if (typeof origin === "string" && allowedOrigin(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  }
}

function send(res, status, body) {
  res.status(status).json(body);
}

function parseMessages(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return { error: true };
  const raw = body.messages;
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > MAX_ARRAY) return { error: true };
  const window = raw.slice(-MAX_MESSAGES);
  const messages = [];
  let total = 0;
  for (let i = 0; i < window.length; i += 1) {
    const message = window[i];
    const role = message?.role;
    const content = message?.content;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string") return { error: true };
    if (content.includes("\0")) return { error: true };
    const trimmed = content.trim();
    if (!trimmed || trimmed.length > 100_000) return { error: true };
    const isLast = i === window.length - 1;
    if (isLast && trimmed.length > MAX_CHARS) return { error: true };
    const clipped = trimmed.slice(0, MAX_CHARS);
    total += clipped.length;
    if (total > MAX_TOTAL) return { error: true };
    messages.push({ role, content: clipped });
  }
  if (messages[messages.length - 1].role !== "user") return { error: true };
  return { messages };
}

export default async function handler(req, res) {
  applyCors(req, res);

  if (req.method === "OPTIONS") {
    if (!allowedOrigin(header(req, "origin"))) return send(res, 403, { error: "Origin is not allowed." });
    res.status(204);
    return res.end();
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return send(res, 405, { error: "Method not allowed." });
  }

  if (!allowedOrigin(header(req, "origin"))) return send(res, 403, { error: "Origin is not allowed." });
  if (rateLimited(clientIp(req))) {
    res.setHeader("Retry-After", "60");
    return send(res, 429, { error: "Too many requests." });
  }

  const parsed = parseMessages(req.body);
  if (parsed.error) return send(res, 400, { error: "Invalid request." });

  const question = parsed.messages[parsed.messages.length - 1].content;
  const fallback = () => send(res, 200, { reply: portfolioReply(question) });
  if (isSensitiveRequest(question)) return fallback();

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return fallback();

  try {
    const model = process.env.GROQ_MODEL || "openai/gpt-oss-120b";
    // GPT-OSS rejects reasoning_format. include_reasoning keeps the answer in message.content.
    const reasoning = model.includes("gpt-oss") ? { reasoning_effort: "low", include_reasoning: false } : {};
    const upstream = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(20000),
      body: JSON.stringify({
        model,
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...parsed.messages],
        max_completion_tokens: 700,
        temperature: 0.4,
        ...reasoning,
      }),
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) return fallback();
    const reply = safeModelReply(data?.choices?.[0]?.message?.content, apiKey);
    if (!reply) return fallback();
    return send(res, 200, { reply });
  } catch {
    return fallback();
  }
}
