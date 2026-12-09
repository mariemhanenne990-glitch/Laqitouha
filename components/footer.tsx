"use client";

import Link from "next/link";
import { Database, Heart, ShieldCheck } from "lucide-react";
import { useApp } from "./providers";
import { Logo } from "./logo";

export function Footer() {
  const { t, lang } = useApp();
  return (
    <footer className="mt-20 border-t border-line/70 bg-surface/60">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <Logo sub={lang === "ar" ? undefined : "Laqitouha"} />
          <p className="max-w-md text-sm leading-7 text-muted">{t.footer.about}</p>
          <p className="flex items-center gap-2 text-sm font-semibold text-primary">
            <ShieldCheck className="size-4" aria-hidden />
            {t.hero.eyebrow}
          </p>
        </div>
        <div className="flex flex-col gap-3 md:items-end">
          <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-bold">
            <Link href="/" className="text-ink hover:text-primary">{t.nav.home}</Link>
            <Link href="/found" className="text-ink hover:text-primary">{t.nav.found}</Link>
            <Link href="/lost" className="text-ink hover:text-primary">{t.nav.lost}</Link>
          </nav>
          <a
            href="https://supabase.com"
            target="_blank"
            rel="noopener noreferrer"
            dir="ltr"
            className="mt-2 inline-flex w-fit items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-sm font-bold text-ink shadow-soft transition-colors hover:border-primary/50 hover:text-primary"
          >
            <Database className="size-4 text-primary" aria-hidden />
            {t.footer.built}
          </a>
        </div>
      </div>
      <div className="border-t border-line/60 py-5 text-center text-xs font-semibold text-muted">
        <span className="inline-flex items-center gap-1.5">
          <Heart className="size-3.5 text-accent" aria-hidden />
          {t.footer.rights} · {new Date().getFullYear()}
        </span>
      </div>
    </footer>
  );
}
