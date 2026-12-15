// The browser only talks to /api/chat. The model key stays in the server environment.

const UNAVAILABLE =
  "The assistant is unavailable right now. You can still read the facts on this page or email admin@wayalabs.com.";

export async function askAssistant(messages) {
  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: messages.slice(-8) }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 429) return "Too many questions just now. Please wait a minute and try again.";
    if (res.status === 400) return "Please shorten that question and try again.";
    if (res.status === 403) return "This chat only answers from the portfolio site.";
    if (!res.ok || typeof data.reply !== "string" || !data.reply.trim()) return UNAVAILABLE;
    return data.reply;
  } catch {
    return UNAVAILABLE;
  }
}
