"use client";

import { BookUser, CircleExclamationPoint, IdCard, KeyRound, LoaderCircle, Package, Smartphone, Wallet } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ItemType } from "@/lib/constants";

export const TYPE_ICONS: Record<ItemType, LucideIcon> = {
  id_card: IdCard,
  passport: BookUser,
  keys: KeyRound,
  wallet: Wallet,
  phone: Smartphone,
  other: Package,
};

export const btn = {
  base: "inline-flex items-center justify-center gap-2 rounded-2xl font-bold transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.98]",
  primary: "bg-primary text-on-primary shadow-soft hover:bg-primary-hover hover:shadow-lift",
  accent: "bg-accent text-on-accent shadow-soft hover:bg-accent-hover hover:shadow-lift",
  ghost: "text-ink hover:bg-surface-2",
  outline: "border border-line bg-surface text-ink hover:border-primary/50 hover:text-primary",
  whatsapp: "bg-[#1f9e58] text-white shadow-soft hover:bg-[#188a4b] hover:shadow-lift",
  md: "px-5 py-3 text-base",
  sm: "px-3.5 py-2 text-sm",
};

export function Spinner({ className = "size-5" }: { className?: string }) {
  return <LoaderCircle className={`${className} animate-spin`} aria-hidden />;
}

export function Field({
  id,
  label,
  hint,
  error,
  optional,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="flex items-center gap-1 text-sm font-bold text-ink">
        {label}
        {!optional && <span className="text-accent" aria-hidden>*</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-err`} className="flex animate-fade-in items-center gap-1.5 text-sm font-semibold text-danger">
          <CircleExclamationPoint className="size-4 shrink-0" aria-hidden />
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm leading-6 text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export function PageHeading({ icon: Icon, title, subtitle }: { icon: LucideIcon; title: string; subtitle: string }) {
  return (
    <div className="mb-8 animate-fade-up text-center">
      <div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-primary-soft text-primary shadow-soft">
        <Icon className="size-7" aria-hidden />
      </div>
      <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{title}</h1>
      <p className="mx-auto mt-3 max-w-xl text-base leading-7 text-muted">{subtitle}</p>
    </div>
  );
}
