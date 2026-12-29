// Parse a JSON reply from the model, tolerating code fences and a reply that
// was cut off by the token limit (it is closed and parsed as far as it goes).

export function parseModelJson<T = any>(text: string): T {
  const cleaned = text.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  if (!cleaned) throw new Error("Model returned an empty response");

  const start = cleaned.indexOf("{");
  const candidate = start >= 0 ? cleaned.slice(start) : cleaned;
  const end = candidate.lastIndexOf("}");
  const full = end >= 0 ? candidate.slice(0, end + 1) : candidate;

  try {
    return JSON.parse(full) as T;
  } catch {
    // fall through to the repair below
  }

  const repaired = repairJson(candidate);
  try {
    return JSON.parse(repaired) as T;
  } catch {
    throw new Error(`Model reply was not valid JSON (len ${cleaned.length}): ${cleaned.slice(0, 200)}`);
  }
}

function repairJson(s: string): string {
  let inStr = false;
  let esc = false;
  const stack: string[] = [];

  for (const ch of s) {
    if (inStr) {
      if (esc) esc = false;
      else if (ch === "\\") esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === "{" || ch === "[") stack.push(ch);
    else if (ch === "}" || ch === "]") stack.pop();
  }

  let out = s;
  if (inStr) out += '"';
  out = out.replace(/[\s,]+$/, "");
  if (/:$/.test(out)) out += ' ""';
  while (stack.length) {
    const open = stack.pop();
    out += open === "{" ? "}" : "]";
  }
  return out;
}
