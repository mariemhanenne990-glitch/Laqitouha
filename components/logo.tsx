import Link from "next/link";
import { KeyRound } from "lucide-react";

export function Logo({ sub }: { sub?: string }) {
  return (
    <Link href="/" className="group inline-flex items-center gap-2.5" aria-label="لقيتها">
      <span className="grid size-10 place-items-center rounded-xl bg-primary text-accent shadow-soft transition-transform duration-300 group-hover:-rotate-12">
        <KeyRound className="size-5" strokeWidth={2.5} aria-hidden />
      </span>
      <span className="flex flex-col leading-none">
        <span className="text-2xl font-extrabold tracking-tight text-ink" lang="ar">لقيتها</span>
        {sub && <span className="mt-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{sub}</span>}
      </span>
    </Link>
  );
}
