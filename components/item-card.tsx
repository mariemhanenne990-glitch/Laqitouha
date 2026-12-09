"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CalendarDays, CircleCheck, EyeOff, MapPin, MessageCircle, Phone, Share2, User } from "lucide-react";
import { useApp } from "./providers";
import { btn, Spinner, TYPE_ICONS } from "./ui";
import type { FoundItem, MatchItem } from "@/lib/constants";
import { markReturned, DataError } from "@/lib/data";
import { formatMrPhone, whatsappLink, whatsappShareLink } from "@/lib/phone";

function daysSince(date: string): number {
  const d = new Date(`${date.slice(0, 10)}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.max(0, Math.round((today.getTime() - d.getTime()) / 86400000));
}

export function ItemCard({
  item,
  match,
  isNew,
  index = 0,
}: {
  item: FoundItem | MatchItem;
  match?: boolean;
  isNew?: boolean;
  index?: number;
}) {
  const { t, toast } = useApp();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [justReturned, setJustReturned] = useState(false);
  const Icon = TYPE_ICONS[item.item_type] ?? TYPE_ICONS.other;
  const typeLabel = t.types[item.item_type];
  const hoodLabel = t.hoods[item.neighborhood];
  const days = daysSince(item.found_date);
  const when = days === 0 ? t.card.today : days === 1 ? t.card.yesterday : t.card.daysAgo(days);

  const share = () => {
    const url = typeof window !== "undefined" ? window.location.origin : "";
    window.open(whatsappShareLink(t.card.shareText(typeLabel, hoodLabel, item.first_name, url)), "_blank", "noopener");
  };

  const confirmReturned = async () => {
    setBusy(true);
    try {
      await markReturned(item.id);
      setJustReturned(true);
      setConfirming(false);
      toast("success", t.card.thanks);
    } catch (e) {
      toast("error", t.errors[(e instanceof DataError ? e.code : "update_failed") as keyof typeof t.errors] ?? t.errors.generic);
    } finally {
      setBusy(false);
    }
  };

  const returned = item.returned || justReturned;

  return (
    <article
      className={`group relative flex animate-fade-up flex-col overflow-hidden rounded-3xl border bg-surface shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-lift ${
        isNew ? "border-accent ring-4 ring-accent/20" : "border-line"
      }`}
      style={{ animationDelay: `${Math.min(index, 12) * 45}ms` }}
    >
      {/* Thumbnail */}
      <div className="relative aspect-[4/3] overflow-hidden">
        {item.photo_url ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.photo_url}
              alt=""
              className="absolute inset-0 size-full scale-125 object-cover blur-xl saturate-125"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/35 to-transparent" />
            <div className="absolute inset-0 grid place-items-center">
              <span className="grid size-16 place-items-center rounded-2xl bg-surface/85 text-primary shadow-soft backdrop-blur">
                <Icon className="size-8" aria-hidden />
              </span>
            </div>
            <span
              className="absolute bottom-3 start-3 inline-flex items-center gap-1 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur"
              title={t.card.privatePhoto}
            >
              <EyeOff className="size-3" aria-hidden />
              {t.card.privatePhoto}
            </span>
          </>
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-primary-soft via-surface-2 to-accent-soft">
            <div
              className="absolute inset-0 opacity-[0.35]"
              style={{
                backgroundImage: "radial-gradient(circle at 1px 1px, var(--border) 1.2px, transparent 0)",
                backgroundSize: "18px 18px",
              }}
            />
            <div className="absolute inset-0 grid place-items-center">
              <span className="grid size-20 place-items-center rounded-3xl bg-surface text-primary shadow-soft transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-6">
                <Icon className="size-10" strokeWidth={1.75} aria-hidden />
              </span>
            </div>
          </div>
        )}

        <span className="absolute top-3 start-3 inline-flex items-center gap-1.5 rounded-full bg-surface/90 px-3 py-1 text-xs font-bold text-ink shadow-soft backdrop-blur">
          <Icon className="size-3.5 text-primary" aria-hidden />
          {typeLabel}
        </span>
        {isNew && !returned && (
          <span className="absolute top-3 end-3 rounded-full bg-accent px-3 py-1 text-xs font-extrabold text-on-accent shadow-soft">
            {t.list.newBadge}
          </span>
        )}
        {returned && (
          <div className="absolute inset-0 grid animate-fade-in place-items-center bg-primary/55 backdrop-blur-[2px]">
            <span className="inline-flex animate-pop items-center gap-2 rounded-full bg-surface px-4 py-2 text-sm font-extrabold text-primary shadow-lift">
              <CircleCheck className="size-5" aria-hidden />
              {t.card.returned}
            </span>
          </div>
        )}
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col gap-3 p-5">
        <h3 className="flex items-center gap-2 text-lg font-extrabold text-ink">
          <User className="size-4 text-muted" aria-hidden />
          {item.first_name}
        </h3>
        <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-muted">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="size-4 text-accent" aria-hidden />
            {hoodLabel}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="size-4 text-accent" aria-hidden />
            {t.card.foundOn} · {when}
          </span>
        </div>

        {match && "finder_phone" in item ? (
          <div className="mt-auto space-y-3 pt-2">
            <div className="flex items-center justify-between rounded-2xl bg-primary-soft px-4 py-3">
              <span className="text-xs font-bold text-primary">{t.lost.phoneLabel}</span>
              <a href={`tel:+222${item.finder_phone}`} dir="ltr" className="inline-flex items-center gap-1.5 font-extrabold text-ink">
                <Phone className="size-4 text-primary" aria-hidden />
                {formatMrPhone(item.finder_phone)}
              </a>
            </div>
            <a
              href={whatsappLink(item.finder_phone, t.card.contactText(typeLabel, item.first_name))}
              target="_blank"
              rel="noopener noreferrer"
              className={`${btn.base} ${btn.whatsapp} ${btn.md} w-full`}
            >
              <MessageCircle className="size-5" aria-hidden />
              {t.card.contact}
            </a>
          </div>
        ) : (
          !returned && (
            <div className="mt-auto flex gap-2 pt-2">
              <button onClick={() => setConfirming(true)} className={`${btn.base} ${btn.outline} ${btn.sm} flex-1`}>
                <CircleCheck className="size-4" aria-hidden />
                {t.card.markReturned}
              </button>
              <button
                onClick={share}
                className={`${btn.base} ${btn.whatsapp} ${btn.sm} px-3`}
                aria-label={t.card.share}
                title={t.card.share}
              >
                <Share2 className="size-4" aria-hidden />
                <span className="sm:hidden lg:inline">{t.card.share.split(" ")[0]}</span>
              </button>
            </div>
          )
        )}
      </div>

      {confirming && (
        <ConfirmDialog
          title={t.card.confirmTitle}
          text={t.card.confirmText}
          yes={t.card.confirmYes}
          no={t.card.cancel}
          busy={busy}
          onYes={confirmReturned}
          onNo={() => !busy && setConfirming(false)}
        />
      )}
    </article>
  );
}

function ConfirmDialog(props: {
  title: string;
  text: string;
  yes: string;
  no: string;
  busy: boolean;
  onYes: () => void;
  onNo: () => void;
}) {
  const { onNo } = props;
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onNo();
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [onNo]);

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex animate-fade-in items-end justify-center bg-black/45 p-4 backdrop-blur-sm sm:items-center"
      onClick={props.onNo}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
    >
      <div
        className="w-full max-w-sm animate-fade-up rounded-3xl border border-line bg-surface p-6 shadow-lift"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 grid size-12 place-items-center rounded-2xl bg-primary-soft text-primary">
          <CircleCheck className="size-6" aria-hidden />
        </div>
        <h2 id="confirm-title" className="text-lg font-extrabold text-ink">{props.title}</h2>
        <p className="mt-2 text-sm leading-6 text-muted">{props.text}</p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row">
          <button onClick={props.onNo} disabled={props.busy} className={`${btn.base} ${btn.ghost} ${btn.md} flex-1`}>
            {props.no}
          </button>
          <button onClick={props.onYes} disabled={props.busy} className={`${btn.base} ${btn.primary} ${btn.md} flex-1`}>
            {props.busy ? <Spinner /> : <CircleCheck className="size-5" aria-hidden />}
            {props.yes}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
