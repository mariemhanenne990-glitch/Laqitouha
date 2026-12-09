"use client";

import Link from "next/link";
import { Compass, House as Home } from "lucide-react";
import { useApp } from "@/components/providers";
import { btn } from "@/components/ui";

export default function NotFound() {
  const { t } = useApp();
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-24 text-center">
      <span className="mb-5 grid size-16 place-items-center rounded-3xl bg-accent-soft text-accent">
        <Compass className="size-8" aria-hidden />
      </span>
      <h1 className="text-5xl font-extrabold text-ink">404</h1>
      <Link href="/" className={`${btn.base} ${btn.primary} ${btn.md} mt-8`}>
        <Home className="size-4" aria-hidden />
        {t.found.backHome}
      </Link>
    </div>
  );
}
