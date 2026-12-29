"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

export const LOCALES = [
  { code: "en-IN", label: "English" },
  { code: "hi-IN", label: "हिन्दी" },
  { code: "mr-IN", label: "मराठी" },
  { code: "ta-IN", label: "தமிழ்" },
  { code: "te-IN", label: "తెలుగు" },
  { code: "kn-IN", label: "ಕನ್ನಡ" },
  { code: "ml-IN", label: "മലയാളം" },
  { code: "bn-IN", label: "বাংলা" },
  { code: "gu-IN", label: "ગુજરાતી" },
  { code: "pa-IN", label: "ਪੰਜਾਬੀ" },
  { code: "od-IN", label: "ଓଡ଼ିଆ" },
];

const STORE_KEY = "kushalata_locale";
// v2: the first version cached English strings when a call failed — ignore that cache
const CACHE_PREFIX = "kushalata_tr2_";

type Ctx = { locale: string; setLocale: (code: string) => void };
const LocaleCtx = createContext<Ctx>({ locale: "en-IN", setLocale: () => {} });

export function useLocale() {
  return useContext(LocaleCtx);
}

/* ---------------- the translation engine ---------------- */

type Item =
  | { kind: "text"; node: Text; value: string }
  | { kind: "attr"; el: Element; attr: string; value: string };

const SKIP = "script, style, noscript, textarea, code, [data-no-translate]";

// Only English-looking strings: has Latin letters and no Indic script.
// Text the models already returned in the learner's language is left alone.
function translatable(s: string) {
  return /[A-Za-z]{2,}/.test(s) && !/[\u0900-\u0D7F]/.test(s);
}

function collect(): Item[] {
  const items: Item[] = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n: Node | null = walker.currentNode;
  while ((n = walker.nextNode())) {
    const el = n.parentElement;
    if (!el || el.closest(SKIP)) continue;
    const value = (n.nodeValue ?? "").trim();
    if (!value || !translatable(value)) continue;
    items.push({ kind: "text", node: n as Text, value });
  }

  document.querySelectorAll<HTMLElement>("input[placeholder], [aria-label], [title]").forEach((el) => {
    if (el.closest(SKIP)) return;
    for (const attr of ["placeholder", "aria-label", "title"]) {
      const v = el.getAttribute(attr);
      if (v && translatable(v)) items.push({ kind: "attr", el, attr, value: v });
    }
  });

  return items;
}

function apply(dict: Record<string, string>, items: Item[]) {
  for (const it of items) {
    const tr = dict[it.value];
    if (!tr) continue;
    if (it.kind === "text") {
      const raw = it.node.nodeValue ?? "";
      const lead = raw.match(/^\s*/)?.[0] ?? "";
      const tail = raw.match(/\s*$/)?.[0] ?? "";
      const next = lead + tr + tail;
      if (it.node.nodeValue !== next) it.node.nodeValue = next;
    } else if (it.el.getAttribute(it.attr) !== tr) {
      it.el.setAttribute(it.attr, tr);
    }
  }
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState("en-IN");
  const [working, setWorking] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => {
    const saved = window.localStorage.getItem(STORE_KEY) || "en-IN";
    setLocaleState(saved);
    document.documentElement.lang = saved;
    if (saved === "en-IN") return;

    let dict: Record<string, string> = {};
    try {
      const raw = window.localStorage.getItem(CACHE_PREFIX + saved);
      if (raw) dict = JSON.parse(raw);
    } catch {
      // storage blocked — start with an empty cache
    }

    let cancelled = false;
    let busy = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let retries = 0;

    function saveCache() {
      try {
        window.localStorage.setItem(CACHE_PREFIX + saved, JSON.stringify(dict));
      } catch {
        // storage blocked — keep the in-memory cache
      }
    }

    async function run() {
      if (busy || cancelled) return;
      busy = true;
      try {
        const items = collect();
        apply(dict, items);

        const translated = new Set(Object.values(dict));
        const missing = Array.from(
          new Set(items.map((i) => i.value).filter((v) => !dict[v] && !translated.has(v))),
        );

        if (missing.length) {
          setWorking(true);

          for (let i = 0; i < missing.length && !cancelled; i += 30) {
            const chunk = missing.slice(i, i + 30);
            try {
              const res = await fetch("/api/translate", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ texts: chunk, language: saved }),
              });
              const data = await res.json();
              if (res.ok && Array.isArray(data.translations)) {
                chunk.forEach((k, j) => {
                  const tr = data.translations[j];
                  // null = the API could not translate this string: do not cache it, try again later
                  if (typeof tr === "string" && tr) dict[k] = tr;
                });
                saveCache();
                setNote("");
              } else {
                setNote(data.error ?? "Could not translate — retrying…");
              }
            } catch {
              // network error — retried below
            }
          }

          if (!cancelled) apply(dict, collect());
          setWorking(false);

          // some strings failed — try again a few times
          const stillMissing = collect().filter((i) => !dict[i.value]).length;
          if (stillMissing && retries < 4 && !cancelled) {
            retries++;
            timer = setTimeout(run, 4000);
          }
        }
      } finally {
        busy = false;
      }
    }

    run();

    const observer = new MutationObserver(() => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(run, 600);
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });

    return () => {
      cancelled = true;
      observer.disconnect();
      if (timer) clearTimeout(timer);
    };
  }, []);

  const setLocale = useCallback((code: string) => {
    try {
      window.localStorage.setItem(STORE_KEY, code);
    } catch {
      // storage blocked — ignore
    }
    window.location.reload();
  }, []);

  return (
    <LocaleCtx.Provider value={{ locale, setLocale }}>
      {children}
      {working && (
        <div className="tr-overlay" role="status" aria-live="polite">
          <div className="tr-box">Translating…</div>
        </div>
      )}
      {!working && note && <div className="tr-pill tr-pill-error">{note}</div>}
    </LocaleCtx.Provider>
  );
}

export function LocaleSwitcher() {
  const { locale, setLocale } = useLocale();
  return (
    <select
      className="lang-select"
      value={locale}
      onChange={(e) => setLocale(e.target.value)}
      aria-label="Website language"
      data-no-translate
    >
      {LOCALES.map((l) => (
        <option key={l.code} value={l.code}>
          {l.label}
        </option>
      ))}
    </select>
  );
}
