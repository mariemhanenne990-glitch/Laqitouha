"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Info, Languages, Menu, Moon, Sun, X } from "lucide-react";
import { useApp } from "./providers";
import { Logo } from "./logo";
import { LANG_NAMES } from "@/lib/i18n";
import { LANGS } from "@/lib/constants";
import { isSupabaseConfigured } from "@/lib/supabase";

export function Header() {
  const { t, lang, setLang, theme, toggleTheme } = useApp();
  const pathname = usePathname();
  const [langOpen, setLangOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const langRef = useRef<HTMLDivElement>(null);

  useEffect(() => setMenuOpen(false), [pathname]);
  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) setLangOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && (setLangOpen(false), setMenuOpen(false));
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, []);

  const links = [
    { href: "/", label: t.nav.home },
    { href: "/found", label: t.nav.found },
    { href: "/lost", label: t.nav.lost },
  ];

  const iconBtn =
    "grid size-10 place-items-center rounded-xl border border-line bg-surface text-ink transition-colors hover:border-primary/40 hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25";

  return (
    <header className="sticky top-0 z-50 border-b border-line/70 bg-bg/80 backdrop-blur-xl">
      {!isSupabaseConfigured && (
        <div className="flex items-center justify-center gap-2 bg-accent-soft px-4 py-1.5 text-center text-xs font-semibold text-ink">
          <Info className="size-3.5 shrink-0 text-accent" aria-hidden />
          {t.demo}
        </div>
      )}
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Logo sub={lang === "ar" ? undefined : "Laqitouha"} />

        <nav className="hidden items-center gap-1 md:flex" aria-label={t.nav.menu}>
          {links.map((l) => {
            const active = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`rounded-xl px-4 py-2 text-sm font-bold transition-colors ${
                  active ? "bg-primary-soft text-primary" : "text-muted hover:bg-surface-2 hover:text-ink"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <div className="relative" ref={langRef}>
            <button
              onClick={() => setLangOpen((o) => !o)}
              className="flex h-10 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-sm font-bold text-ink transition-colors hover:border-primary/40 hover:text-primary"
              aria-haspopup="listbox"
              aria-expanded={langOpen}
              aria-label={t.lang.label}
            >
              <Languages className="size-4" aria-hidden />
              <span className="uppercase">{lang}</span>
              <ChevronDown className={`size-3.5 transition-transform ${langOpen ? "rotate-180" : ""}`} aria-hidden />
            </button>
            {langOpen && (
              <ul
                role="listbox"
                className="absolute end-0 top-12 w-40 animate-fade-in overflow-hidden rounded-2xl border border-line bg-surface p-1.5 shadow-lift"
              >
                {LANGS.map((l) => (
                  <li key={l}>
                    <button
                      role="option"
                      aria-selected={l === lang}
                      onClick={() => {
                        setLang(l);
                        setLangOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
                        l === lang ? "bg-primary-soft text-primary" : "text-ink hover:bg-surface-2"
                      }`}
                      lang={l}
                      dir={l === "ar" ? "rtl" : "ltr"}
                    >
                      {LANG_NAMES[l]}
                      {l === lang && <Check className="size-4" aria-hidden />}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <button
            onClick={toggleTheme}
            className={iconBtn}
            aria-label={theme === "dark" ? t.theme.light : t.theme.dark}
            title={theme === "dark" ? t.theme.light : t.theme.dark}
          >
            {theme === "dark" ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
          </button>

          <button
            onClick={() => setMenuOpen((o) => !o)}
            className={`${iconBtn} md:hidden`}
            aria-label={menuOpen ? t.nav.close : t.nav.menu}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav className="animate-fade-in border-t border-line/70 px-4 pb-4 pt-2 md:hidden">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`block rounded-xl px-4 py-3 text-base font-bold ${
                pathname === l.href ? "bg-primary-soft text-primary" : "text-ink hover:bg-surface-2"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
