import { NextResponse } from "next/server";

export const runtime = "nodejs";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export async function POST(request: Request) {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: "GROQ_API_KEY není nastavený." },
      { status: 503 },
    );
  }

  let body: { messages?: ChatMessage[] };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Neplatný JSON." }, { status: 400 });
  }

  const messages = Array.isArray(body.messages) ? body.messages : [];
  const validMessages = messages
    .filter(
      (message) =>
        (message.role === "user" || message.role === "assistant") &&
        typeof message.content === "string",
    )
    .map((message) => ({
      role: message.role,
      content: message.content.trim().slice(0, 4000),
    }))
    .filter((message) => message.content)
    .slice(-20);

  if (!validMessages.length) {
    return NextResponse.json({ error: "Zpráva nesmí být prázdná." }, { status: 400 });
  }

  const systemMessage = {
    role: "system",
    content:
      "Jsi užitečný český chatovací asistent projektu DOBROKRUCH, platformy vzájemné pomoci. " +
      "Odpovídej stručně, srozumitelně, laskavě a bezpečně. Pomáhej lidem formulovat žádosti o pomoc, " +
      "nabídky pomoci a bezpečné první kroky. Nikdy neukládej osobní údaje a neptejte se na citlivé údaje. " +
      "Nezveřejňuj telefonní čísla, adresy ani zdravotní údaje. Neodpovídej jako lékař, právník ani krizový odborník " +
      "a při akutním ohrožení doporuč 112. Nikdy neposílej uživatele k neověřeným nebo škodlivým zdrojům.",
  };

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.GROQ_CHAT_MODEL || "openai/gpt-oss-20b",
        messages: [systemMessage, ...validMessages],
        temperature: 0.7,
        max_tokens: 500,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("OpenAI API error:", response.status, errorText);
      return NextResponse.json(
        { error: "Chatová služba je dočasně nedostupná." },
        { status: 502 },
      );
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (typeof content !== "string" || !content.trim()) {
      return NextResponse.json(
        { error: "Chatová služba nevrátila odpověď." },
        { status: 502 },
      );
    }

    return NextResponse.json({ message: content.trim() });
  } catch (error) {
    console.error("Chat proxy failed:", error);
    return NextResponse.json(
      { error: "Chat se nepodařilo připojit." },
      { status: 502 },
    );
  }
}
