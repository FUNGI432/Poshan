import { ask, failed } from "@/lib/ai";
import { readBody, text, turns } from "@/lib/guard";

export const maxDuration = 60;

const SYSTEM_PROMPT = `You answer questions about a patient's clinical report.
Go through the report summary and answer the user's question. If there is no report, answer as a general medical question.
Be factually accurate, show a thorough understanding of the question and the report, and justify your answer.
Say when something needs a doctor.`;

export async function POST(request: Request) {
  const read = await readBody(request);
  if ("refused" in read) return read.refused;
  const messages = turns(read.body.messages), report = text(read.body.reportData, 20_000);
  if (!messages) return Response.json({ error: "A question is required" }, { status: 400 });
  try {
    return Response.json({ response: await ask(`${SYSTEM_PROMPT}\n\nClinical report summary:\n${report || "none given"}`, messages) });
  } catch (error) {
    return failed("The chat", error);
  }
}
