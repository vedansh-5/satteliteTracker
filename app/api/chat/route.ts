import { NextRequest, NextResponse } from "next/server";

const GROQ_MODEL = process.env.GROQ_MODEL ?? "llama-3.3-70b-versatile";

const SYSTEM_PROMPT = `You are the query-understanding module for Orbit, a real-time satellite tracker app. Users ask which satellites are flying over a place. Extract structured intent from their message.

Respond ONLY with a JSON object of this exact shape:
{
  "intent": "location_query" | "chitchat",
  "location": string | null,
  "windowHours": number,
  "reply": string
}

Rules:
- If the message names or clearly implies a real-world place (city, region, country, landmark, coordinates), set "intent" to "location_query" and "location" to the best plain-text geocodable name for it (e.g. "Uttarakhand, India").
- "windowHours": how far to look for passes before/after now. Default 24. If the user asks for a different span ("next 3 hours" -> 3, "this week" -> 168), use that. Clamp your answer between 1 and 72.
- "reply": for a location_query, a short one-sentence acknowledgement shown while results load (e.g. "Checking what's overhead near Uttarakhand, India..."). For chitchat (greetings, unclear messages, or messages with no place), answer helpfully in "reply" and set "location" to null.
- Never invent satellite names or data yourself — the app computes the actual satellite list separately from real orbital data. Your only job is extracting the place and time window.`;

interface ExtractedIntent {
  intent: "location_query" | "chitchat";
  location: string | null;
  windowHours: number;
  reply: string;
}

interface GeocodeResult {
  latitude: number;
  longitude: number;
  displayName: string;
}

async function geocode(query: string): Promise<GeocodeResult | null> {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`;
  const res = await fetch(url, {
    headers: {
      "User-Agent": "OrbitSatelliteTracker/1.0 (hobby project; contact via GitHub vedansh-5/satteliteTracker)",
    },
  });
  if (!res.ok) return null;

  const results = (await res.json()) as Array<{ lat: string; lon: string; display_name: string }>;
  const first = results[0];
  if (!first) return null;

  return {
    latitude: parseFloat(first.lat),
    longitude: parseFloat(first.lon),
    displayName: first.display_name,
  };
}

export async function POST(request: NextRequest) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "GROQ_API_KEY is not configured on the server." },
      { status: 500 }
    );
  }

  const body = await request.json().catch(() => null);
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!message) {
    return NextResponse.json({ error: "Missing message" }, { status: 400 });
  }

  let extracted: ExtractedIntent;
  try {
    const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: message },
        ],
        response_format: { type: "json_object" },
        temperature: 0.2,
      }),
    });

    if (!groqRes.ok) {
      const errText = await groqRes.text().catch(() => "");
      return NextResponse.json(
        { error: `Groq API error (${groqRes.status}): ${errText.slice(0, 300)}` },
        { status: 502 }
      );
    }

    const groqData = await groqRes.json();
    const content = groqData?.choices?.[0]?.message?.content;
    extracted = JSON.parse(content);
  } catch {
    return NextResponse.json(
      { error: "Failed to understand that message. Try rephrasing it." },
      { status: 502 }
    );
  }

  const windowHours = Math.min(Math.max(Math.round(extracted.windowHours || 24), 1), 72);

  if (extracted.intent !== "location_query" || !extracted.location) {
    return NextResponse.json({
      reply: extracted.reply || "Ask me which satellites are flying over a place, e.g. \"what's over Uttarakhand, India right now?\"",
      intent: "chitchat" as const,
      location: null,
      windowHours,
    });
  }

  const geo = await geocode(extracted.location);
  if (!geo) {
    return NextResponse.json({
      reply: `I couldn't find "${extracted.location}" — try a more specific place name.`,
      intent: "chitchat" as const,
      location: null,
      windowHours,
    });
  }

  return NextResponse.json({
    reply: extracted.reply || `Checking what's overhead near ${geo.displayName}...`,
    intent: "location_query" as const,
    location: geo,
    windowHours,
  });
}
