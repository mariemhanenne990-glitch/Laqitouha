"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { CircleExclamationPoint, CircleCheck, X } from "lucide-react";
import { dictionaries, type Dict } from "@/lib/i18n";
import type { Lang } from "@/lib/constants";

type Theme = "light" | "dark";
type Toast = { id: number; kind: "success" | "error"; text: string };

type Ctx = {
  lang: Lang;
  t: Dict;
  setLang: (l: Lang) => void;
  theme: Theme;
  toggleTheme: () => void;
  toast: (kind: Toast["kind"], text: string) => void;
};

const AppContext = createContext<Ctx | null>(null);

export function useApp() {
  const c = useContext(AppContext);
  if (!c) throw new Error("useApp outside provider");
  return c;
}

export function AppProvider({ initialLang, children }: { initialLang: Lang; children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  const [theme, setTheme] = useState<Theme>("light");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);

  useEffect(() => {
    setTheme(document.documentElement.classList.contains("dark") ? "dark" : "light");
  }, []);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    document.cookie = `lang=${l}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = l;
    document.documentElement.dir = l === "ar" ? "rtl" : "ltr";
    document.title = dictionaries[l].meta.title;
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      document.documentElement.classList.toggle("dark", next === "dark");
      try {
        localStorage.setItem("theme", next);
      } catch {}
      return next;
    });
  }, []);

  const toast = useCallback((kind: Toast["kind"], text: string) => {
    const id = nextId.current++;
    setToasts((ts) => [...ts, { id, kind, text }]);
    setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== id)), 4500);
  }, []);

  const value = useMemo(
    () => ({ lang, t: dictionaries[lang], setLang, theme, toggleTheme, toast }),
    [lang, setLang, theme, toggleTheme, toast],
  );

  return (
    <AppContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4"
      >
        {toasts.map((x) => (
          <div
            key={x.id}
            role={x.kind === "error" ? "alert" : "status"}
            className={`pointer-events-auto flex w-full max-w-md animate-fade-up items-start gap-3 rounded-2xl border px-4 py-3 shadow-lift ${
              x.kind === "error"
                ? "border-danger/30 bg-danger-soft text-ink"
                : "border-primary/30 bg-surface text-ink"
            }`}
          >
            {x.kind === "error" ? (
              <CircleExclamationPoint className="mt-0.5 size-5 shrink-0 text-danger" />
            ) : (
              <CircleCheck className="mt-0.5 size-5 shrink-0 text-primary" />
            )}
            <p className="flex-1 text-sm font-semibold leading-6">{x.text}</p>
            <button
              onClick={() => setToasts((ts) => ts.filter((y) => y.id !== x.id))}
              className="rounded-lg p-1 text-muted hover:bg-surface-2"
              aria-label={dictionaries[lang].nav.close}
            >
              <X className="size-4" />
            </button>
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}
