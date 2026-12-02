import { NextResponse } from "next/server";

// Contact form → private Discord channel via webhook. Nothing is stored on our side.
const clip = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const name = clip(body.name, 100);
  const email = clip(body.email, 200);
  const category = clip(body.category, 80) || "General question";
  const subject = clip(body.subject, 200);
  const message = typeof body.message === "string" ? body.message.trim() : "";

  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 10) {
    return NextResponse.json({ error: "Name, a valid email and a message are required." }, { status: 400 });
  }
  if (message.length > 4000) {
    return NextResponse.json({ error: "Please keep your message under 4,000 characters." }, { status: 400 });
  }

  const webhook = process.env.DISCORD_WEBHOOK_URL?.trim();
  if (!webhook) {
    console.error("[contact] DISCORD_WEBHOOK_URL is not set");
    return NextResponse.json({ error: "Messages can't be sent right now." }, { status: 503 });
  }

  const ref = `PS-${Date.now().toString(36).toUpperCase()}`;
  // Discord limits: embed description 4096, field value 1024, title 256.
  const payload = {
    username: "PakStartups contact form",
    allowed_mentions: { parse: [] as string[] },
    embeds: [
      {
        title: (subject || `Message from ${name}`).slice(0, 250),
        description: message.slice(0, 4000),
        color: 0x0f5238,
        fields: [
          { name: "Name", value: name, inline: true },
          { name: "Email", value: email, inline: true },
          { name: "About", value: category, inline: true },
        ],
        footer: { text: `Ref ${ref}` },
        timestamp: new Date().toISOString(),
      },
    ],
  };

  try {
    const res = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      console.error("[contact] webhook failed", res.status);
      return NextResponse.json({ error: "Messages can't be sent right now." }, { status: 502 });
    }
    return NextResponse.json({ success: true, id: ref });
  } catch (err) {
    console.error("[contact] webhook error", err);
    return NextResponse.json({ error: "Messages can't be sent right now." }, { status: 502 });
  }
}
