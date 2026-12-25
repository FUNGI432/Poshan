import { GoogleGenerativeAI, type GenerationConfig, type Part } from "@google/generative-ai";
import type { Turn } from "./guard";

const MODEL = "gemini-flash-latest";

export async function ask(system: string, input: (string | Part)[] | Turn[], generationConfig?: GenerationConfig) {
  const key = process.env.GOOGLE_API_KEY;
  if (!key) throw new Error("GOOGLE_API_KEY is not set");
  const model = new GoogleGenerativeAI(key).getGenerativeModel({ model: MODEL, systemInstruction: system, generationConfig });
  const chat = typeof input[0] === "object" && "role" in input[0];
  const { response } = await model.generateContent(chat ? { contents: input as Turn[] } : (input as (string | Part)[]));
  return response.text();
}

// the reason goes to the server log; the visitor gets a plain sentence. Never log what the visitor sent.
export function failed(what: string, error: unknown) {
  console.error(`${what} failed:`, error instanceof Error ? error.message : "unknown error");
  return Response.json({ error: `${what} is not available right now. Please try again later.` }, { status: 502 });
}
