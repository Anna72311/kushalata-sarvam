// Thin wrappers around four Sarvam APIs.
// Docs: https://docs.sarvam.ai  — auth header is `api-subscription-key`.

const BASE = "https://api.sarvam.ai";

function apiKey(): string {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw new Error("SARVAM_API_KEY is not set. Copy .env.example to .env.local and add your key.");
  return key;
}

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

/** Sarvam 105B — chat completions (POST /v2/chat/completions). */
export async function chat(
  messages: ChatMessage[],
  maxTokens = 900,
  model: "sarvam-105b" | "sarvam-105b-conversations" = "sarvam-105b",
): Promise<string> {
  const res = await fetch(`${BASE}/v2/chat/completions`, {
    method: "POST",
    headers: {
      "api-subscription-key": apiKey(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.6,
      max_tokens: maxTokens,
      reasoning_effort: "none",
    }),
  });
  if (!res.ok) throw new Error(`Sarvam 105B failed (${res.status}): ${await res.text()}`);
  const data = await res.json();
  const msg = data.choices?.[0]?.message;
  if (!msg?.content) {
    throw new Error(`Sarvam returned empty content (finish_reason: ${data.choices?.[0]?.finish_reason})`);
  }
  return msg.content;
}

/** Mayura / Sarvam-Translate — short-text translation (POST /translate). */
export async function translate(
  input: string,
  sourceLanguageCode: string,
  targetLanguageCode: string,
  model: "sarvam-translate:v1" | "mayura:v1" = "mayura:v1",
): Promise<string> {
  const res = await fetch(`${BASE}/translate`, {
    method: "POST",
    headers: {
      "api-subscription-key": apiKey(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      input,
      source_language_code: sourceLanguageCode,
      target_language_code: targetLanguageCode,
      model,
    }),
  });
  if (!res.ok) throw new Error(`Sarvam-Translate failed (${res.status}): ${await res.text()}`);
  const data = await res.json();
  return data.translated_text ?? "";
}

/** Sarvam Prism — decisions (POST /v2/systemone). Returns one answer per question id. */
export type PrismQuestion = {
  type: "noul" | "choice" | "score";
  instructions?: string;
  criteria?: Record<string, string> | string[];
};

export async function decide(
  state: string,
  questions: Record<string, PrismQuestion>,
): Promise<Record<string, { type: string; choice?: string; confidence?: number; probabilities?: Record<string, number>; noul?: number; score?: number }>> {
  const res = await fetch(`${BASE}/v2/systemone`, {
    method: "POST",
    headers: {
      "api-subscription-key": apiKey(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ model: "sarvam-prism", state, questions }),
  });
  if (!res.ok) throw new Error(`Sarvam Prism failed (${res.status}): ${await res.text()}`);
  const data = await res.json();
  return data.answers ?? {};
}

/** Bulbul — text to speech (POST /text-to-speech). Returns base64 WAV audio. */
export async function textToSpeech(
  text: string,
  languageCode: string,
  speaker?: string,
): Promise<string> {
  const body: Record<string, unknown> = {
    text: text.slice(0, 2500),
    language_code: languageCode,
    model: "bulbul:v4-flash",
  };
  if (speaker) body.speaker = speaker;

  const res = await fetch(`${BASE}/text-to-speech`, {
    method: "POST",
    headers: {
      "api-subscription-key": apiKey(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Bulbul failed (${res.status}): ${await res.text()}`);
  const data = await res.json();
  return data.audios?.[0] ?? "";
}

/** Saaras — speech to text (POST /speech-to-text, multipart). 30 s max on REST. */
export async function speechToText(
  file: Blob,
  languageCode = "unknown",
  mode: "transcribe" | "translate" | "translit" | "codemix" | "verbatim" = "transcribe",
): Promise<{ transcript: string; language_code: string | null }> {
  const form = new FormData();
  form.append("file", file, "audio.webm");
  form.append("model", "saaras:v4");
  form.append("language_code", languageCode);
  form.append("mode", mode);

  const res = await fetch(`${BASE}/speech-to-text`, {
    method: "POST",
    headers: { "api-subscription-key": apiKey() },
    body: form,
  });
  if (!res.ok) throw new Error(`Saaras failed (${res.status}): ${await res.text()}`);
  const data = await res.json();
  return { transcript: data.transcript ?? "", language_code: data.language_code ?? null };
}
