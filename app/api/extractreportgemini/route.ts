import { ask, failed } from "@/lib/ai";
import { dataUrl, readBody } from "@/lib/guard";

const prompt = `Attached is an image of a clinical report. 
Identify biomarkers showing abnormalities and summarize the findings. Ensure numerical values and key details are included, but exclude personal information.`;

export async function POST(request: Request) {
  const read = await readBody(request);
  if ("refused" in read) return read.refused;
  const report = dataUrl(read.body.base64, ["image/jpeg", "image/png", "image/webp", "application/pdf"]);
  if (!report) return Response.json({ error: "Please send a JPG, PNG, WebP or PDF report" }, { status: 400 });
  try {
    return Response.json({ text: await ask(prompt, [report]) });
  } catch (error) {
    return failed("Reading the report", error);
  }
}
