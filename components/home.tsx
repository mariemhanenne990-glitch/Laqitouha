"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { HandHeart, MessageCircle, RotateCcw, Search, SearchX, Sparkles, WifiOff, X } from "lucide-react";
import { useApp } from "./providers";
import { ItemCard } from "./item-card";
import { btn } from "./ui";
import { ITEM_TYPES, NEIGHBORHOODS, type FoundItem } from "@/lib/constants";
import { fetchRecentItems, fetchReturnedCount, subscribeItems } from "@/lib/data";

type Status = "all" | "open" | "returned";

export function Home() {
  const [items, setItems] = useState<FoundItem[] | null>(null);
  const [count, setCount] = useState<number | null>(null);
  const [error, setError] = useState(false);
  const [newIds, setNewIds] = useState<Set<string>>(new Set());
  const [bump, setBump] = useState(0);

  const load = useCallback(async () => {
    setError(false);
    try {
      const [list, c] = await Promise.all([fetchRecentItems(), fetchReturnedCount()]);
      setItems(list);
      setCount(c);
    } catch {
      setError(true);
    }
  }, []);

  const refreshCount = useCallback(async () => {
    try {
      const c = await fetchReturnedCount();
      setCount((prev) => {
        if (prev !== null && c !== prev) setBump((b) => b + 1);
        return c;
      });
    } catch {
      /* keep last value */
    }
  }, []);

  useEffect(() => {
    load();
    return subscribeItems((change) => {
      if (change.type === "reload") {
        fetchRecentItems()
          .then((list) =>
            setItems((prev) => {
              if (prev) {
                const known = new Set(prev.map((i) => i.id));
                const fresh = list.filter((i) => !known.has(i.id)).map((i) => i.id);
                if (fresh.length) setNewIds((s) => new Set([...s, ...fresh]));
              }
              return list;
            }),
          )
          .catch(() => {});
      } else if (change.type === "insert") {
        setItems((prev) => (prev && !prev.some((i) => i.id === change.item.id) ? [change.item, ...prev] : prev));
        setNewIds((s) => new Set(s).add(change.item.id));
      } else {
        setItems((prev) => prev?.map((i) => (i.id === change.item.id ? { ...i, ...change.item } : i)) ?? prev);
      }
      refreshCount();
    });
  }, [load, refreshCount]);

  return (
    <>
      <Hero count={count} bump={bump} />
      <HowItWorks />
      <Browser items={items} error={error} onRetry={load} newIds={newIds} />
    </>
  );
}

function Hero({ count, bump }: { count: number | null; bump: number }) {
  const { t } = useApp();
  return (
    <section className="relative overflow-hidden">
      <div className="mx-auto max-w-6xl px-4 pb-12 pt-12 sm:px-6 sm:pt-20">
        <div className="mx-auto max-w-3xl text-center">
          <p className="inline-flex animate-fade-up items-center gap-2 rounded-full border border-line bg-surface/80 px-4 py-1.5 text-xs font-bold text-muted shadow-soft backdrop-blur sm:text-sm">
            <Sparkles className="size-4 text-accent" aria-hidden />
            {t.hero.eyebrow}
          </p>
          <h1
            className="mt-6 animate-fade-up text-4xl font-extrabold leading-[1.25] tracking-tight text-ink sm:text-6xl sm:leading-[1.2]"
            style={{ animationDelay: "60ms" }}
          >
            {t.hero.title}
          </h1>
          <p
            className="mx-auto mt-5 max-w-2xl animate-fade-up text-base leading-8 text-muted sm:text-lg"
            style={{ animationDelay: "120ms" }}
          >
            {t.hero.subtitle}
          </p>
        </div>

        <div
          className="mx-auto mt-10 grid max-w-3xl animate-fade-up gap-4 sm:grid-cols-2"
          style={{ animationDelay: "180ms" }}
        >
          <BigAction href="/found" icon={HandHeart} title={t.hero.found} hint={t.hero.foundHint} tone="primary" />
          <BigAction href="/lost" icon={Search} title={t.hero.lost} hint={t.hero.lostHint} tone="accent" />
        </div>

        <div className="mt-10 flex animate-fade-up justify-center" style={{ animationDelay: "240ms" }}>
          <div className="inline-flex items-center gap-3 rounded-full border border-line bg-surface px-5 py-3 shadow-soft">
            <span className="relative flex size-2.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
              <span className="relative inline-flex size-2.5 rounded-full bg-primary" />
            </span>
            <span className="sr-only">{t.counter.live}</span>
            {count === null ? (
              <span className="skeleton h-5 w-52 rounded-full" />
            ) : (
              <span className="text-sm font-bold text-ink sm:text-base" aria-live="polite">
                <span key={bump} className="me-1 inline-block animate-pop text-xl font-extrabold text-primary tabular-nums">
                  {count}
                </span>
                {t.counter.label(count)}
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function BigAction({
  href,
  icon: Icon,
  title,
  hint,
  tone,
}: {
  href: string;
  icon: typeof Search;
  title: string;
  hint: string;
  tone: "primary" | "accent";
}) {
  const styles =
    tone === "primary"
      ? "bg-primary text-on-primary hover:bg-primary-hover"
      : "bg-accent text-on-accent hover:bg-accent-hover";
  return (
    <Link
      href={href}
      className={`group flex items-center gap-4 rounded-3xl p-5 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-lift focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30 sm:p-6 ${styles}`}
    >
      <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/15 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6">
        <Icon className="size-7" aria-hidden />
      </span>
      <span className="flex flex-col text-start">
        <span className="text-xl font-extrabold sm:text-2xl">{title}</span>
        <span className="text-sm font-semibold opacity-80">{hint}</span>
      </span>
    </Link>
  );
}

function HowItWorks() {
  const { t } = useApp();
  const steps = [
    { icon: HandHeart, text: t.how.s1 },
    { icon: Search, text: t.how.s2 },
    { icon: MessageCircle, text: t.how.s3 },
  ];
  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6" aria-labelledby="how-title">
      <h2 id="how-title" className="sr-only">{t.how.title}</h2>
      <ol className="grid gap-4 sm:grid-cols-3">
        {steps.map((s, i) => (
          <li
            key={i}
            className="flex animate-fade-up items-start gap-4 rounded-3xl border border-line bg-surface/70 p-5 backdrop-blur"
            style={{ animationDelay: `${300 + i * 60}ms` }}
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-accent-soft text-accent">
              <s.icon className="size-5" aria-hidden />
            </span>
            <p className="text-sm font-semibold leading-7 text-ink">
              <span className="me-1 font-extrabold text-primary">{i + 1}.</span>
              {s.text}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Browser({
  items,
  error,
  onRetry,
  newIds,
}: {
  items: FoundItem[] | null;
  error: boolean;
  onRetry: () => void;
  newIds: Set<string>;
}) {
  const { t } = useApp();
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [hood, setHood] = useState("");
  const [status, setStatus] = useState<Status>("all");

  const filtered = useMemo(() => {
    if (!items) return [];
    const needle = q.trim().toLowerCase();
    return items.filter((i) => {
      if (type && i.item_type !== type) return false;
      if (hood && i.neighborhood !== hood) return false;
      if (status === "open" && i.returned) return false;
      if (status === "returned" && !i.returned) return false;
      if (!needle) return true;
      return [i.first_name, t.types[i.item_type], t.hoods[i.neighborhood]].some((s) =>
        s.toLowerCase().includes(needle),
      );
    });
  }, [items, q, type, hood, status, t]);

  const hasFilters = !!(q || type || hood || status !== "all");
  const clear = () => {
    setQ("");
    setType("");
    setHood("");
    setStatus("all");
  };

  return (
    <section className="mx-auto mt-16 max-w-6xl px-4 sm:px-6" aria-labelledby="list-title">
      <div className="mb-6 flex flex-col gap-1">
        <h2 id="list-title" className="text-2xl font-extrabold text-ink sm:text-3xl">{t.list.title}</h2>
        <p className="text-sm text-muted">{t.list.subtitle}</p>
      </div>

      {/* Filters */}
      <div className="mb-6 rounded-3xl border border-line bg-surface p-3 shadow-soft sm:p-4">
        <div className="grid gap-3 md:grid-cols-[1fr_auto_auto_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t.list.search}
              className="field ps-12"
              aria-label={t.list.search}
            />
          </div>
          <select value={type} onChange={(e) => setType(e.target.value)} className="field md:w-44" aria-label={t.form.type}>
            <option value="">{t.list.allTypes}</option>
            {ITEM_TYPES.map((k) => (
              <option key={k} value={k}>{t.types[k]}</option>
            ))}
          </select>
          <select value={hood} onChange={(e) => setHood(e.target.value)} className="field md:w-44" aria-label={t.form.neighborhood}>
            <option value="">{t.list.allHoods}</option>
            {NEIGHBORHOODS.map((k) => (
              <option key={k} value={k}>{t.hoods[k]}</option>
            ))}
          </select>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as Status)}
            className="field md:w-44"
            aria-label={t.list.status}
          >
            <option value="all">{t.list.statusAll}</option>
            <option value="open">{t.list.statusOpen}</option>
            <option value="returned">{t.list.statusReturned}</option>
          </select>
        </div>
        {items && (
          <div className="mt-3 flex items-center justify-between px-1 text-sm">
            <span className="font-semibold text-muted">{t.list.results(filtered.length)}</span>
            {hasFilters && (
              <button onClick={clear} className="inline-flex items-center gap-1 font-bold text-primary hover:underline">
                <X className="size-4" aria-hidden />
                {t.list.clear}
              </button>
            )}
          </div>
        )}
      </div>

      {error ? (
        <StateBox icon={WifiOff} title={t.list.errorTitle} text={t.list.errorText} tone="danger">
          <button onClick={onRetry} className={`${btn.base} ${btn.primary} ${btn.md}`}>
            <RotateCcw className="size-4" aria-hidden />
            {t.list.retry}
          </button>
        </StateBox>
      ) : items === null ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="overflow-hidden rounded-3xl border border-line bg-surface shadow-soft">
              <div className="skeleton aspect-[4/3]" />
              <div className="space-y-3 p-5">
                <div className="skeleton h-5 w-1/2 rounded-full" />
                <div className="skeleton h-4 w-3/4 rounded-full" />
                <div className="skeleton h-9 w-full rounded-2xl" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <StateBox icon={SearchX} title={t.list.emptyTitle} text={t.list.emptyText}>
          <div className="flex flex-wrap justify-center gap-2">
            {hasFilters && (
              <button onClick={clear} className={`${btn.base} ${btn.outline} ${btn.md}`}>
                <X className="size-4" aria-hidden />
                {t.list.clear}
              </button>
            )}
            <Link href="/found" className={`${btn.base} ${btn.primary} ${btn.md}`}>
              <HandHeart className="size-4" aria-hidden />
              {t.hero.found}
            </Link>
          </div>
        </StateBox>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item, i) => (
            <ItemCard key={item.id} item={item} index={i} isNew={newIds.has(item.id)} />
          ))}
        </div>
      )}
    </section>
  );
}

export function StateBox({
  icon: Icon,
  title,
  text,
  tone = "neutral",
  children,
}: {
  icon: typeof Search;
  title: string;
  text: string;
  tone?: "neutral" | "danger" | "primary";
  children?: React.ReactNode;
}) {
  const iconStyle =
    tone === "danger"
      ? "bg-danger-soft text-danger"
      : tone === "primary"
        ? "bg-primary-soft text-primary"
        : "bg-accent-soft text-accent";
  return (
    <div className="flex animate-fade-up flex-col items-center rounded-3xl border border-dashed border-line bg-surface/70 px-6 py-14 text-center">
      <span className={`mb-4 grid size-16 place-items-center rounded-3xl ${iconStyle}`}>
        <Icon className="size-8" aria-hidden />
      </span>
      <h3 className="text-xl font-extrabold text-ink">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-7 text-muted">{text}</p>
      {children && <div className="mt-6">{children}</div>}
    </div>
  );
}
