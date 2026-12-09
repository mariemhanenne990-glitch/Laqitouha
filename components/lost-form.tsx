"use client";

import Link from "next/link";
import { useState } from "react";
import { CircleExclamationPoint, House as HomeIcon, PartyPopper, RotateCcw, Search, SearchCheck } from "lucide-react";
import { useApp } from "./providers";
import { btn, Field, PageHeading, Spinner, TYPE_ICONS } from "./ui";
import { ItemCard } from "./item-card";
import { PhoneInput } from "./found-form";
import { StateBox } from "./home";
import { ITEM_TYPES, NEIGHBORHOODS, type ItemType, type MatchItem, type Neighborhood } from "@/lib/constants";
import { normalizeMrPhone } from "@/lib/phone";
import { DataError, findMatches, saveLostReport } from "@/lib/data";

type Errors = Partial<Record<"type" | "name" | "hood" | "phone", string>>;
type Result = { kind: "matches"; items: MatchItem[] } | { kind: "none" };

export function LostForm() {
  const { t, toast } = useApp();
  const [type, setType] = useState<ItemType | "">("");
  const [name, setName] = useState("");
  const [hood, setHood] = useState<Neighborhood | "">("");
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  const validate = (): Errors => {
    const e: Errors = {};
    if (!type) e.type = t.form.required;
    const n = name.trim();
    if (!n) e.name = t.form.required;
    else if (n.length < 3) e.name = t.form.nameShort;
    else if (n.length > 120) e.name = t.form.nameLong;
    if (!hood) e.hood = t.form.required;
    if (phone.trim() && !normalizeMrPhone(phone)) e.phone = t.form.phoneInvalid;
    return e;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setSubmitError(null);
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      const first = (["type", "name", "hood", "phone"] as const).find((k) => e[k]);
      document.getElementById(`l-${first}`)?.focus();
      return;
    }
    setBusy(true);
    try {
      const matches = await findMatches(type as ItemType, name.trim());
      if (matches.length) {
        setResult({ kind: "matches", items: matches });
      } else {
        await saveLostReport({
          item_type: type as ItemType,
          full_name: name.trim().replace(/\s+/g, " "),
          neighborhood: hood as Neighborhood,
          phone: phone.trim() ? normalizeMrPhone(phone) : null,
        });
        setResult({ kind: "none" });
      }
      setTimeout(() => document.getElementById("lost-result")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    } catch (err) {
      const code = err instanceof DataError ? err.code : "generic";
      const msg = t.errors[code as keyof typeof t.errors] ?? t.errors.generic;
      setSubmitError(msg);
      toast("error", msg);
    } finally {
      setBusy(false);
    }
  };

  const again = () => {
    setResult(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      <PageHeading icon={Search} title={t.lost.title} subtitle={t.lost.subtitle} />

      {!result && (
        <form
          onSubmit={submit}
          noValidate
          className="mx-auto max-w-2xl animate-fade-up space-y-6 rounded-3xl border border-line bg-surface p-5 shadow-soft sm:p-8"
          style={{ animationDelay: "80ms" }}
        >
          <Field id="l-type" label={t.form.type} error={errors.type}>
            <div
              id="l-type"
              tabIndex={-1}
              role="radiogroup"
              aria-label={t.form.type}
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
                      setErrors((x) => ({ ...x, type: undefined }));
                    }}
                    className={`flex items-center gap-2.5 rounded-2xl border px-3.5 py-3 text-sm font-bold transition-all ${
                      active
                        ? "border-accent bg-accent-soft text-ink shadow-soft"
                        : errors.type
                          ? "border-danger/50 bg-surface text-ink"
                          : "border-line bg-surface text-ink hover:border-accent/60"
                    }`}
                  >
                    <Icon className={`size-5 shrink-0 ${active ? "text-accent" : ""}`} aria-hidden />
                    {t.types[k]}
                  </button>
                );
              })}
            </div>
          </Field>

          <Field id="l-name" label={t.lost.fullName} hint={t.lost.fullNameHint} error={errors.name}>
            <input
              id="l-name"
              type="text"
              value={name}
              maxLength={120}
              autoComplete="name"
              placeholder={t.lost.fullNamePh}
              onChange={(e) => {
                setName(e.target.value);
                setErrors((x) => ({ ...x, name: undefined }));
              }}
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? "l-name-err" : "l-name-hint"}
              className="field"
            />
          </Field>

          <div className="grid gap-6 sm:grid-cols-2">
            <Field id="l-hood" label={t.form.neighborhood} error={errors.hood}>
              <select
                id="l-hood"
                value={hood}
                onChange={(e) => {
                  setHood(e.target.value as Neighborhood);
                  setErrors((x) => ({ ...x, hood: undefined }));
                }}
                aria-invalid={!!errors.hood}
                className="field"
              >
                <option value="" disabled>{t.form.choose}</option>
                {NEIGHBORHOODS.map((k) => (
                  <option key={k} value={k}>{t.hoods[k]}</option>
                ))}
              </select>
            </Field>

            <Field id="l-phone" label={t.lost.phone} hint={t.lost.phoneHint} error={errors.phone} optional>
              <PhoneInput
                id="l-phone"
                value={phone}
                invalid={!!errors.phone}
                describedBy={errors.phone ? "l-phone-err" : "l-phone-hint"}
                onChange={(v) => {
                  setPhone(v);
                  setErrors((x) => ({ ...x, phone: undefined }));
                }}
              />
            </Field>
          </div>

          {(submitError || Object.values(errors).some(Boolean)) && (
            <div role="alert" className="flex animate-fade-in items-start gap-3 rounded-2xl border border-danger/30 bg-danger-soft px-4 py-3">
              <CircleExclamationPoint className="mt-0.5 size-5 shrink-0 text-danger" aria-hidden />
              <p className="text-sm font-semibold text-ink">{submitError ?? t.form.errorsAbove}</p>
            </div>
          )}

          <button type="submit" disabled={busy} className={`${btn.base} ${btn.accent} ${btn.md} w-full py-4 text-lg`}>
            {busy ? <Spinner /> : <Search className="size-5" aria-hidden />}
            {busy ? t.lost.searching : t.lost.submit}
          </button>
        </form>
      )}

      <div id="lost-result" className="scroll-mt-24">
        {result?.kind === "matches" && (
          <div className="animate-fade-up">
            <div className="mx-auto mb-8 max-w-2xl rounded-3xl border border-primary/30 bg-primary-soft p-6 text-center">
              <span className="mx-auto mb-3 grid size-14 animate-pop place-items-center rounded-full bg-surface text-primary shadow-soft">
                <PartyPopper className="size-7" aria-hidden />
              </span>
              <h2 className="text-xl font-extrabold text-ink sm:text-2xl">{t.lost.matchesTitle(result.items.length)}</h2>
              <p className="mt-2 text-sm leading-7 text-muted">{t.lost.matchesText}</p>
            </div>
            <div className="mx-auto grid max-w-4xl gap-5 sm:grid-cols-2">
              {result.items.map((m, i) => (
                <ItemCard key={m.id} item={m} match index={i} />
              ))}
            </div>
            <div className="mt-8 flex justify-center">
              <button onClick={again} className={`${btn.base} ${btn.outline} ${btn.md}`}>
                <RotateCcw className="size-4" aria-hidden />
                {t.lost.searchAgain}
              </button>
            </div>
          </div>
        )}

        {result?.kind === "none" && (
          <div className="mx-auto max-w-2xl">
            <StateBox icon={SearchCheck} title={t.lost.noMatchTitle} text={t.lost.noMatchText} tone="primary">
              <div className="flex flex-wrap justify-center gap-2">
                <button onClick={again} className={`${btn.base} ${btn.outline} ${btn.md}`}>
                  <RotateCcw className="size-4" aria-hidden />
                  {t.lost.searchAgain}
                </button>
                <Link href="/" className={`${btn.base} ${btn.primary} ${btn.md}`}>
                  <HomeIcon className="size-4" aria-hidden />
                  {t.found.backHome}
                </Link>
              </div>
            </StateBox>
          </div>
        )}
      </div>
    </>
  );
}
