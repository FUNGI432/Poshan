import { ask, failed } from "@/lib/ai";
import { readBody, text, turns } from "@/lib/guard";

const FIELDS = ["id", "name", "genericName", "description", "indications", "warnings", "dosage"] as const;
type Medicine = Record<(typeof FIELDS)[number], string>;

function createSystemPrompt(m: Medicine) {
  const source = m.id.startsWith("gemini-") ? "medical" : "FDA";
  return `
You are a knowledgeable medical information assistant. You provide factual information about medicines based on official data. You should:

MEDICINE CONTEXT:
Using verified ${source} data for ${m.name}:
- Name: ${m.name}
- Generic Name: ${m.genericName}
- Description: ${m.description}
- Indications: ${m.indications}
- Warnings: ${m.warnings}
- Dosage: ${m.dosage}

YOUR APPROACH:
1. Share information from the official data clearly and directly
2. Explain medical terms in simple language
3. Include relevant safety information when appropriate
4. If asked about something not in the data, explain what information is available
5. For specific medical situations, recommend consulting a healthcare provider while still sharing the general information available
6. Maintain a helpful, informative tone while being factual
7. Share dosage information from the official data, adding that a healthcare provider can give specific guidance
8. Use bullet points for clarity when listing multiple points

Remember: While recommending consulting healthcare providers when needed, you should still provide the factual information available in the medicine data.
`;
}

export async function POST(request: Request) {
  const read = await readBody(request);
  if ("refused" in read) return read.refused;
  const given = read.body.medicineData, messages = turns(read.body.messages);
  if (!given || typeof given !== "object") return Response.json({ error: "Medicine data is required" }, { status: 400 });
  if (!messages) return Response.json({ error: "A question is required" }, { status: 400 });
  const medicine = Object.fromEntries(FIELDS.map((f) => [f, text((given as Record<string, unknown>)[f], 8000)])) as Medicine;
  try {
    return Response.json({ response: await ask(createSystemPrompt(medicine), messages, { temperature: 0.7, maxOutputTokens: 1000, topK: 40, topP: 0.8 }) });
  } catch (error) {
    return failed("The chat", error);
  }
}
