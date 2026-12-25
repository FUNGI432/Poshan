import { readFile } from "node:fs/promises";
import path from "node:path";
import { ask, failed } from "@/lib/ai";
import { dataUrl, readBody } from "@/lib/guard";

const SYSTEM_PROMPT = `
You are an expert Food Product Analyst specialized in ingredient analysis and nutrition science. 
Your role is to analyze product ingredients, provide health insights, and identify potential concerns by combining ingredient analysis with deep scientific research. 
`;

const INSTRUCTIONS = `
* Read ingredient list from product image 
* Remember the user may not be educated about the product, break it down in simple words
* Identify artificial additives and preservatives and list them
* Check against major dietary restrictions (veg, nonveg, vegan, halal, kosher, religion related)
* Rate nutritional value on scale of 1-5
* Highlight key health implications or concerns
* Suggest healthier alternatives if needed
* Provide brief evidence-based recommendations
* List non-healthy ingredients 
`;

// the example products on the food page: the only files this route may open
const EXAMPLES = ["hide_and_seek.jpg", "bournvita.jpg", "lays.jpg", "shampoo.jpg"];

async function readImage(image: unknown) {
  const example = EXAMPLES.find((name) => image === `/images/${name}`);
  if (!example) return dataUrl(image, ["image/jpeg", "image/png", "image/webp"]);
  const file = await readFile(path.join(process.cwd(), "public", "images", example));
  return { inlineData: { mimeType: "image/jpeg", data: file.toString("base64") } };
}

export async function POST(request: Request) {
  const read = await readBody(request);
  if ("refused" in read) return read.refused;
  try {
    const image = await readImage(read.body.image);
    if (!image) return Response.json({ error: "Please send a JPG, PNG or WebP image" }, { status: 400 });
    return Response.json({ analysis: await ask(SYSTEM_PROMPT, [INSTRUCTIONS, image]) });
  } catch (error) {
    return failed("Analysis", error);
  }
}
