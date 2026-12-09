"use client";

import type { FoundItem, ItemType, MatchItem, Neighborhood } from "./constants";
import { getSupabase } from "./supabase";
import { firstNameOf, nameScore } from "./names";
import { blobToDataUrl } from "./image";

const PUBLIC_COLS = "id, created_at, item_type, neighborhood, first_name, found_date, photo_url, returned";

export class DataError extends Error {
  constructor(public code: string) {
    super(code);
  }
}

/* ------------------------------------------------------------------ */
/* Demo mode (no Supabase keys yet): data lives in localStorage and     */
/* syncs between open tabs, so the whole flow can be tried locally.    */
/* ------------------------------------------------------------------ */

type DemoPrivate = { owner_name: string; finder_phone: string };
type DemoDb = { items: FoundItem[]; priv: Record<string, DemoPrivate>; lost: unknown[] };
const DEMO_KEY = "laqitouha-demo-v2";
const DEMO_EVENT = "laqitouha-demo-change";

function daysAgo(n: number, h = 0) {
  return new Date(Date.now() - n * 86400000 - h * 3600000);
}

function demoSeed(): DemoDb {
  const rows: [ItemType, Neighborhood, string, string, number, boolean][] = [
    ["id_card", "tevragh_zeina", "محمد ولد أحمد سالم", "22451230", 0, false],
    ["passport", "ksar", "فاطمة منت محمد الأمين", "36128844", 1, false],
    ["keys", "sebkha", "سيدي محمد ولد الشيخ", "46207719", 1, false],
    ["wallet", "arafat", "مريم منت عبد الله", "22783310", 2, false],
    ["phone", "dar_naim", "أحمد ولد بابا", "33094521", 2, false],
    ["id_card", "toujounine", "خديجة منت سيدي", "41560087", 3, false],
    ["other", "riyadh", "عبد الرحمن ولد محمود", "27719934", 4, false],
    ["passport", "el_mina", "الشيخ ولد اعل", "36670215", 5, false],
    ["wallet", "teyarett", "آمنة منت الطالب", "44318806", 6, false],
    ["id_card", "tevragh_zeina", "إبراهيم ولد الداه", "22905547", 8, true],
    ["keys", "ksar", "زينب منت أحمدو", "31842260", 10, true],
    ["phone", "arafat", "يحيى ولد محمد فال", "46033178", 12, true],
  ];
  const db: DemoDb = { items: [], priv: {}, lost: [] };
  rows.forEach(([item_type, neighborhood, owner, phone, d, returned], i) => {
    const id = `demo-${i + 1}`;
    db.items.push({
      id,
      created_at: daysAgo(d, i + 1).toISOString(),
      item_type,
      neighborhood,
      first_name: firstNameOf(owner),
      found_date: daysAgo(d).toISOString().slice(0, 10),
      photo_url: null,
      returned,
    });
    db.priv[id] = { owner_name: owner, finder_phone: phone };
  });
  return db;
}

function demoRead(): DemoDb {
  try {
    const raw = localStorage.getItem(DEMO_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* ignore */
  }
  const db = demoSeed();
  localStorage.setItem(DEMO_KEY, JSON.stringify(db));
  return db;
}

function demoWrite(db: DemoDb) {
  localStorage.setItem(DEMO_KEY, JSON.stringify(db));
  window.dispatchEvent(new Event(DEMO_EVENT));
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

export async function fetchRecentItems(limit = 60): Promise<FoundItem[]> {
  const sb = getSupabase();
  if (!sb) {
    await wait(350);
    return [...demoRead().items].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, limit);
  }
  const { data, error } = await sb
    .from("found_items")
    .select(PUBLIC_COLS)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new DataError("load_failed");
  return (data ?? []) as FoundItem[];
}

export async function fetchReturnedCount(): Promise<number> {
  const sb = getSupabase();
  if (!sb) return demoRead().items.filter((i) => i.returned).length;
  const { count, error } = await sb
    .from("found_items")
    .select("id", { count: "exact", head: true })
    .eq("returned", true);
  if (error) throw new DataError("load_failed");
  return count ?? 0;
}

export type ItemsChange = { type: "insert" | "update"; item: FoundItem } | { type: "reload" };

/** Subscribes to live changes on found_items. Returns an unsubscribe function. */
export function subscribeItems(onChange: (c: ItemsChange) => void): () => void {
  const sb = getSupabase();
  if (!sb) {
    const handler = () => onChange({ type: "reload" });
    const storageHandler = (e: StorageEvent) => e.key === DEMO_KEY && handler();
    window.addEventListener(DEMO_EVENT, handler);
    window.addEventListener("storage", storageHandler);
    return () => {
      window.removeEventListener(DEMO_EVENT, handler);
      window.removeEventListener("storage", storageHandler);
    };
  }
  const channel = sb
    .channel(`found_items_${Math.random().toString(36).slice(2)}`)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "found_items" }, (p) =>
      onChange({ type: "insert", item: p.new as FoundItem }),
    )
    .on("postgres_changes", { event: "UPDATE", schema: "public", table: "found_items" }, (p) =>
      onChange({ type: "update", item: p.new as FoundItem }),
    )
    .subscribe();
  return () => {
    sb.removeChannel(channel);
  };
}

export async function markReturned(id: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) {
    await wait(300);
    const db = demoRead();
    const it = db.items.find((i) => i.id === id);
    if (it) it.returned = true;
    demoWrite(db);
    return;
  }
  const { error } = await sb.from("found_items").update({ returned: true }).eq("id", id);
  if (error) throw new DataError("update_failed");
}

export type NewFoundItem = {
  item_type: ItemType;
  neighborhood: Neighborhood;
  owner_name: string;
  finder_phone: string;
  found_date: string;
  photo?: { full: Blob; preview: Blob } | null;
};

function randomId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export async function submitFoundItem(input: NewFoundItem): Promise<string> {
  const sb = getSupabase();
  const name = input.owner_name.trim().replace(/\s+/g, " ");

  if (!sb) {
    await wait(700);
    const db = demoRead();
    const id = `demo-${randomId()}`;
    db.items.unshift({
      id,
      created_at: new Date().toISOString(),
      item_type: input.item_type,
      neighborhood: input.neighborhood,
      first_name: firstNameOf(name),
      found_date: input.found_date,
      photo_url: input.photo ? await blobToDataUrl(input.photo.preview) : null,
      returned: false,
    });
    db.priv[id] = { owner_name: name, finder_phone: input.finder_phone };
    demoWrite(db);
    return id;
  }

  let photo_url: string | null = null;
  let photo_path: string | null = null;
  if (input.photo) {
    const key = `${new Date().toISOString().slice(0, 10)}/${randomId()}.jpg`;
    const up1 = await sb.storage.from("photos").upload(key, input.photo.preview, {
      contentType: "image/jpeg",
      cacheControl: "31536000",
    });
    if (up1.error) throw new DataError("upload_failed");
    photo_url = sb.storage.from("photos").getPublicUrl(key).data.publicUrl;
    const up2 = await sb.storage.from("photos-private").upload(key, input.photo.full, {
      contentType: "image/jpeg",
    });
    if (up2.error) throw new DataError("upload_failed");
    photo_path = key;
  }

  const { data, error } = await sb.rpc("submit_found_item", {
    p_item_type: input.item_type,
    p_neighborhood: input.neighborhood,
    p_owner_name: name,
    p_finder_phone: input.finder_phone,
    p_found_date: input.found_date,
    p_photo_url: photo_url,
    p_photo_path: photo_path,
  });
  if (error) {
    if (error.message.includes("invalid_phone")) throw new DataError("invalid_phone");
    throw new DataError("save_failed");
  }
  return data as string;
}

export async function findMatches(item_type: ItemType, full_name: string): Promise<MatchItem[]> {
  const sb = getSupabase();
  if (!sb) {
    await wait(600);
    const db = demoRead();
    return db.items
      .filter((i) => i.item_type === item_type && !i.returned && db.priv[i.id])
      .map((i) => ({
        ...i,
        finder_phone: db.priv[i.id].finder_phone,
        score: nameScore(db.priv[i.id].owner_name, full_name),
      }))
      .filter((m) => m.score >= 0.5)
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
  }
  const { data, error } = await sb.rpc("find_matches", { p_item_type: item_type, p_full_name: full_name });
  if (error) throw new DataError("search_failed");
  return ((data ?? []) as Omit<MatchItem, "returned" | "created_at">[]).map((m) => ({
    ...m,
    returned: false,
    created_at: m.found_date,
  }));
}

export async function saveLostReport(r: {
  item_type: ItemType;
  full_name: string;
  neighborhood: Neighborhood;
  phone: string | null;
}): Promise<void> {
  const sb = getSupabase();
  if (!sb) {
    await wait(400);
    const db = demoRead();
    db.lost.push({ ...r, created_at: new Date().toISOString() });
    demoWrite(db);
    return;
  }
  const { error } = await sb.from("lost_reports").insert(r);
  if (error) throw new DataError("save_failed");
}
