// Every AI route goes through here first: each call costs money and carries health data.
const MAX_BODY = 6_000_000; // characters; a 4 MB image or PDF as base64
const PER_MINUTE = 15;
// shortcut: counted per server instance, so a determined attacker gets more. Add a Vercel Firewall rate limit if the app gets real traffic.
const hits = new Map<string, { n: number; until: number }>();

const refuse = (error: string, status: number) => ({ refused: Response.json({ error }, { status }) });

export function tooMany(ip: string, now = Date.now()) {
  if (hits.size > 5000) for (const [k, h] of hits) if (h.until < now) hits.delete(k);
  const h = hits.get(ip);
  if (!h || h.until < now) { hits.set(ip, { n: 1, until: now + 60_000 }); return false; }
  return ++h.n > PER_MINUTE;
}

export function checkCaller(req: Request) {
  const origin = req.headers.get("origin"), site = req.headers.get("sec-fetch-site");
  let host = null; try { host = origin && new URL(origin).host; } catch { return refuse("Not allowed", 403); }
  if ((host && host !== req.headers.get("host")) || (site && site !== "same-origin" && site !== "none")) return refuse("Not allowed", 403);
  if (tooMany(req.headers.get("x-real-ip") ?? "unknown")) return refuse("Too many requests. Try again in a minute.", 429);
  return null;
}

export async function readBody(req: Request): Promise<{ refused: Response } | { body: Record<string, unknown> }> {
  const no = checkCaller(req); if (no) return no;
  if (Number(req.headers.get("content-length")) > MAX_BODY) return refuse("That file is too large", 413);
  const text = await req.text();
  if (text.length > MAX_BODY) return refuse("That file is too large", 413);
  try { const body = JSON.parse(text); if (body && typeof body === "object" && !Array.isArray(body)) return { body }; } catch {}
  return refuse("Invalid request", 400);
}

export const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export function dataUrl(v: unknown, types: string[]) {
  const m = typeof v === "string" && /^data:([a-z]+\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/]+={0,2})$/.exec(v);
  return m && types.includes(m[1]) ? { inlineData: { mimeType: m[1], data: m[2] } } : null;
}

export type Turn = { role: "user" | "model"; parts: { text: string }[] };
// the chat so far, as the browser tells it: only plain user and assistant turns, starting and ending with the user
export function turns(v: unknown): Turn[] | null {
  if (!Array.isArray(v)) return null;
  const out = v.slice(-20).map((m): Turn => ({ role: m?.role === "user" ? "user" : "model", parts: [{ text: text(m?.content, 4000) }] })).filter((m) => m.parts[0].text);
  while (out[0]?.role === "model") out.shift();
  return out.at(-1)?.role === "user" ? out : null;
}

// a medicine name inside a quoted openFDA search: quotes and backslashes would let it rewrite the search
export const medicineName = (v: string | null) => text(v, 100).replace(/["\\]/g, " ").trim();
