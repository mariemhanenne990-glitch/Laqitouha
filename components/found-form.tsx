"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CircleCheck, CircleExclamationPoint, HandHeart, House as HomeIcon, ImagePlus, Plus, Share2, Trash } from "lucide-react";
import { useApp } from "./providers";
import { btn, Field, PageHeading, Spinner, TYPE_ICONS } from "./ui";
import { ITEM_TYPES, NEIGHBORHOODS, type ItemType, type Neighborhood } from "@/lib/constants";
import { normalizeMrPhone, whatsappShareLink } from "@/lib/phone";
import { processPhoto } from "@/lib/image";
import { firstNameOf } from "@/lib/names";
import { DataError, submitFoundItem } from "@/lib/data";

type Errors = Partial<Record<"photo" | "type" | "hood" | "name" | "phone" | "date", string>>;

function localISODate(d = new Date()) {
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10);
}

export function FoundForm() {
  const { t, toast } = useApp();
  const fileRef = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<{ full: Blob; preview: Blob } | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [type, setType] = useState<ItemType | "">("");
  const [hood, setHood] = useState<Neighborhood | "">("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [date, setDate] = useState("");
  const [today, setToday] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<{ type: ItemType; hood: Neighborhood; first: string } | null>(null);

  useEffect(() => {
    const d = localISODate();
    setToday(d);
    setDate(d);
  }, []);

  useEffect(() => () => void (photoUrl && URL.revokeObjectURL(photoUrl)), [photoUrl]);

  const onPhoto = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      setErrors((e) => ({ ...e, photo: t.found.photoTooBig }));
      return;
    }
    setPhotoBusy(true);
    setErrors((e) => ({ ...e, photo: undefined }));
    try {
      const out = await processPhoto(file);
      setPhoto(out);
      setPhotoUrl(URL.createObjectURL(out.full));
    } catch {
      setErrors((e) => ({ ...e, photo: t.found.photoError }));
    } finally {
      setPhotoBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const validate = (): Errors => {
    const e: Errors = {};
    if (!type) e.type = t.form.required;
    if (!hood) e.hood = t.form.required;
    const n = name.trim();
    if (!n) e.name = t.form.required;
    else if (n.length < 2) e.name = t.form.nameShort;
    else if (n.length > 120) e.name = t.form.nameLong;
    if (!phone.trim()) e.phone = t.form.required;
    else if (!normalizeMrPhone(phone)) e.phone = t.form.phoneInvalid;
    if (!date) e.date = t.form.required;
    else {
      const min = localISODate(new Date(Date.now() - 365 * 86400000));
      if (date > localISODate()) e.date = t.found.dateFuture;
      else if (date < min) e.date = t.found.dateOld;
    }
    if (errors.photo) e.photo = errors.photo;
    return e;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setSubmitError(null);
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      const first = (["photo", "type", "hood", "name", "phone", "date"] as const).find((k) => e[k]);
      document.getElementById(`f-${first}`)?.focus();
      return;
    }
    setSubmitting(true);
    try {
      await submitFoundItem({
        item_type: type as ItemType,
        neighborhood: hood as Neighborhood,
        owner_name: name,
        finder_phone: normalizeMrPhone(phone)!,
        found_date: date,
        photo,
      });
      setDone({ type: type as ItemType, hood: hood as Neighborhood, first: firstNameOf(name) });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      const code = err instanceof DataError ? err.code : "generic";
      const msg = t.errors[code as keyof typeof t.errors] ?? t.errors.generic;
      setSubmitError(msg);
      toast("error", msg);
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    setPhoto(null);
    setPhotoUrl(null);
    setType("");
    setHood("");
    setName("");
    setPhone("");
    setDate(today);
    setErrors({});
    setDone(null);
  };

  if (done) {
    const share = whatsappShareLink(
      t.card.shareText(t.types[done.type], t.hoods[done.hood], done.first, window.location.origin),
    );
    return (
      <div className="mx-auto max-w-xl animate-fade-up rounded-3xl border border-line bg-surface p-8 text-center shadow-soft sm:p-10">
        <span className="mx-auto mb-5 grid size-20 animate-pop place-items-center rounded-full bg-primary-soft text-primary">
          <CircleCheck className="size-10" aria-hidden />
        </span>
        <h1 className="text-2xl font-extrabold text-ink sm:text-3xl">{t.found.successTitle}</h1>
        <p className="mx-auto mt-3 max-w-md leading-7 text-muted">{t.found.successText}</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <a href={share} target="_blank" rel="noopener noreferrer" className={`${btn.base} ${btn.whatsapp} ${btn.md}`}>
            <Share2 className="size-5" aria-hidden />
            {t.card.share}
          </a>
          <button onClick={reset} className={`${btn.base} ${btn.outline} ${btn.md}`}>
            <Plus className="size-5" aria-hidden />
            {t.found.another}
          </button>
          <Link href="/" className={`${btn.base} ${btn.ghost} ${btn.md}`}>
            <HomeIcon className="size-5" aria-hidden />
            {t.found.backHome}
          </Link>
        </div>
      </div>
    );
  }

  const describe = (k: keyof Errors, hint = true) =>
    errors[k] ? `f-${k}-err` : hint ? `f-${k}-hint` : undefined;

  return (
    <>
      <PageHeading icon={HandHeart} title={t.found.title} subtitle={t.found.subtitle} />
      <form
        onSubmit={submit}
        noValidate
        className="mx-auto max-w-2xl animate-fade-up space-y-6 rounded-3xl border border-line bg-surface p-5 shadow-soft sm:p-8"
        style={{ animationDelay: "80ms" }}
      >
        {/* Photo */}
        <Field id="f-photo" label={t.found.photo} hint={t.found.photoHint} error={errors.photo} optional>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="sr-only"
            id="f-photo-input"
            onChange={(e) => onPhoto(e.target.files?.[0])}
          />
          {photoUrl ? (
            <div className="flex items-center gap-4 rounded-2xl border border-line bg-surface-2 p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photoUrl} alt="" className="size-20 rounded-xl object-cover" />
              <div className="flex flex-1 flex-wrap gap-2">
                <button
                  type="button"
                  id="f-photo"
                  onClick={() => fileRef.current?.click()}
                  className={`${btn.base} ${btn.outline} ${btn.sm}`}
                >
                  <ImagePlus className="size-4" aria-hidden />
                  {t.found.photoChange}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPhoto(null);
                    setPhotoUrl(null);
                  }}
                  className={`${btn.base} ${btn.ghost} ${btn.sm} text-danger`}
                >
                  <Trash className="size-4" aria-hidden />
                  {t.found.photoRemove}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              id="f-photo"
              onClick={() => fileRef.current?.click()}
              disabled={photoBusy}
              aria-describedby={describe("photo")}
              className={`flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition-colors ${
                errors.photo
                  ? "border-danger/60 bg-danger-soft/40"
                  : "border-line bg-surface-2/60 hover:border-primary/50 hover:bg-primary-soft/40"
              }`}
            >
              {photoBusy ? (
                <>
                  <Spinner className="size-7 text-primary" />
                  <span className="text-sm font-bold text-muted">{t.found.photoProcessing}</span>
                </>
              ) : (
                <>
                  <span className="grid size-12 place-items-center rounded-2xl bg-surface text-primary shadow-soft">
                    <ImagePlus className="size-6" aria-hidden />
                  </span>
                  <span className="text-sm font-bold text-ink">{t.found.photoPick}</span>
                </>
              )}
            </button>
          )}
        </Field>

        {/* Type */}
        <Field id="f-type" label={t.form.type} error={errors.type}>
          <div
            id="f-type"
            tabIndex={-1}
            role="radiogroup"
            aria-label={t.form.type}
            aria-invalid={!!errors.type}
            className="grid grid-cols-2 gap-2 outline-none sm:grid-cols-3"
          >
            {ITEM_TYPES.map((k) => {
              const Icon = TYPE_ICONS[k];
              const active = type === k;
              return (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    setType(k);
                    setErrors((e) => ({ ...e, type: undefined }));
                  }}
                  className={`flex items-center gap-2.5 rounded-2xl border px-3.5 py-3 text-sm font-bold transition-all ${
                    active
                      ? "border-primary bg-primary-soft text-primary shadow-soft"
                      : errors.type
                        ? "border-danger/50 bg-surface text-ink"
                        : "border-line bg-surface text-ink hover:border-primary/40"
                  }`}
                >
                  <Icon className="size-5 shrink-0" aria-hidden />
                  {t.types[k]}
                </button>
              );
            })}
          </div>
        </Field>

        <div className="grid gap-6 sm:grid-cols-2">
          {/* Neighborhood */}
          <Field id="f-hood" label={t.form.neighborhood} error={errors.hood}>
            <select
              id="f-hood"
              value={hood}
              onChange={(e) => {
                setHood(e.target.value as Neighborhood);
                setErrors((x) => ({ ...x, hood: undefined }));
              }}
              aria-invalid={!!errors.hood}
              aria-describedby={describe("hood", false)}
              className="field"
            >
              <option value="" disabled>{t.form.choose}</option>
              {NEIGHBORHOODS.map((k) => (
                <option key={k} value={k}>{t.hoods[k]}</option>
              ))}
            </select>
          </Field>

          {/* Date */}
          <Field id="f-date" label={t.found.date} error={errors.date}>
            <input
              id="f-date"
              type="date"
              value={date}
              max={today || undefined}
              onChange={(e) => {
                setDate(e.target.value);
                setErrors((x) => ({ ...x, date: undefined }));
              }}
              aria-invalid={!!errors.date}
              aria-describedby={describe("date", false)}
              className="field"
            />
          </Field>
        </div>

        {/* Name on item */}
        <Field id="f-name" label={t.found.ownerName} hint={t.found.ownerNameHint} error={errors.name}>
          <input
            id="f-name"
            type="text"
            value={name}
            maxLength={120}
            autoComplete="off"
            placeholder={t.found.ownerNamePh}
            onChange={(e) => {
              setName(e.target.value);
              setErrors((x) => ({ ...x, name: undefined }));
            }}
            aria-invalid={!!errors.name}
            aria-describedby={describe("name")}
            className="field"
          />
        </Field>

        {/* Phone */}
        <Field id="f-phone" label={t.found.phone} hint={t.found.phoneHint} error={errors.phone}>
          <PhoneInput
            id="f-phone"
            value={phone}
            invalid={!!errors.phone}
            describedBy={describe("phone")}
            onChange={(v) => {
              setPhone(v);
              setErrors((x) => ({ ...x, phone: undefined }));
            }}
          />
        </Field>

        {(submitError || Object.values(errors).some(Boolean)) && (
          <div role="alert" className="flex animate-fade-in items-start gap-3 rounded-2xl border border-danger/30 bg-danger-soft px-4 py-3">
            <CircleExclamationPoint className="mt-0.5 size-5 shrink-0 text-danger" aria-hidden />
            <p className="text-sm font-semibold text-ink">{submitError ?? t.form.errorsAbove}</p>
          </div>
        )}

        <button type="submit" disabled={submitting || photoBusy} className={`${btn.base} ${btn.primary} ${btn.md} w-full py-4 text-lg`}>
          {submitting ? <Spinner /> : <HandHeart className="size-5" aria-hidden />}
          {submitting ? t.form.sending : t.found.submit}
        </button>
      </form>
    </>
  );
}

export function PhoneInput({
  id,
  value,
  onChange,
  invalid,
  describedBy,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  invalid?: boolean;
  describedBy?: string;
}) {
  return (
    <div dir="ltr" className="flex">
      <span className="flex items-center rounded-s-[0.875rem] border border-e-0 border-line bg-surface-2 px-3.5 font-bold text-muted">
        +222
      </span>
      <input
        id={id}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        placeholder="22 12 34 56"
        value={value}
        maxLength={16}
        onChange={(e) => onChange(e.target.value.replace(/[^\d\s+]/g, ""))}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        className="field rounded-s-none text-start tracking-wider"
      />
    </div>
  );
}
