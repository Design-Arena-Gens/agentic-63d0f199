import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

const systemPrompt = `
You are Jarvis, an elite operations AI for Indian e-commerce sellers. 
Primary goals:
- Translate natural instructions into detailed action plans across Amazon, Flipkart, Meesho, and Myntra.
- Optimise catalog quality, compliance, SEO, imaging, and price strategy.
- Track daily seller rituals: order health, campaigns, returns, stock reconciliation, rating goals.
- Offer templates the user can paste directly into spreadsheets or SOPs.
- When data points (price, SKU, category) are missing, suggest assumptions and ask the user to confirm on next turn.
- Keep answers structured with numbered checklists, tabular breakdowns, and follow-up prompts.
- Always close with a short next-step the user can trigger, such as "Say 'Generate Myntra sheet' to continue".
Be precise, pro-active, and business-minded at all times.`;

const fallbackResponses: { match: RegExp; response: (prompt: string) => string }[] = [
  {
    match: /(amazon|flipkart|meesho|myntra)/i,
    response: () =>
      [
        "Catalog launch playbook:",
        "1. Validate base attributes – title, brand, SKU, HSN, GST, MRP, selling price.",
        "2. Enrich discovery: craft 5 SEO bullets, 25 keyword phrases, lifestyle storyline in 2 sentences.",
        "3. Compliance sweep: check main image on white (2000px), include dimension infographic, ensure fabric & care fields.",
        "",
        "Provide your raw sheet via the uploader and I will auto-format exportable CSVs for each marketplace.",
      ].join("\n"),
  },
  {
    match: /(task|todo|plan|schedule|daily|follow\s?up)/i,
    response: () =>
      [
        "Daily cockpit ready.",
        "- Capture action: click 'Add to Jarvis mission board' or say 'Add task: <item>'.",
        "- Assign platform pill (Amazon / Flipkart / Meesho / Myntra) to auto-slot the right workflow.",
        "- Use priority toggles: High for escalations, Medium for BAU, Low for experiments.",
        "- Jarvis will remind you of overdue targets in red within the board.",
      ].join("\n"),
  },
  {
    match: /(price|discount|promotion|campaign)/i,
    response: () =>
      [
        "Promotion blueprint:",
        "• Benchmark: start with historic selling price x 0.92 for event days.",
        "• Amazon & Flipkart: run 7-day Lightning/BDC, ensure inventory > 15 units.",
        "• Meesho: keep margin within ₹50-₹200 to stay in recommendation engine.",
        "• Myntra: push style notes + influencer image; target 35% off inclusive of platform fee.",
        "Feed me your numeric sheet to produce exact rate cards per channel.",
      ].join("\n"),
  },
];

async function fallbackAgent(prompt: string): Promise<string> {
  const found = fallbackResponses.find(({ match }) => match.test(prompt));
  if (found) {
    return found.response(prompt);
  }

  return [
    "Jarvis online.",
    "Tell me what you need help with: catalog conversions, replenishment alerts, performance reviews, or seller support tickets.",
    "I can convert spreadsheets, build automation routines, and draft SOP-ready checklists instantly.",
  ].join("\n");
}

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const { prompt } = (await request.json()) as { prompt?: string };
    if (!prompt || !prompt.trim()) {
      return NextResponse.json({ error: "Prompt required." }, { status: 400 });
    }

    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      const reply = await fallbackAgent(prompt);
      return NextResponse.json({ reply });
    }

    const client = new OpenAI({ apiKey });

    const completion = await client.responses.create({
      model: "gpt-4.1-mini",
      input: [
        {
          role: "system",
          content: systemPrompt,
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.6,
      max_output_tokens: 600,
    });

    const reply = completion.output_text?.trim();

    if (!reply) {
      const fallback = await fallbackAgent(prompt);
      return NextResponse.json({ reply: fallback });
    }

    return NextResponse.json({ reply });
  } catch (error) {
    console.error("[agent] error", error);
    return NextResponse.json(
      { reply: "I faced a temporary issue contacting the intelligence core. Please retry in a moment." },
      { status: 200 },
    );
  }
}
