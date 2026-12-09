export const ITEM_TYPES = ["id_card", "passport", "keys", "wallet", "phone", "other"] as const;
export type ItemType = (typeof ITEM_TYPES)[number];

export const NEIGHBORHOODS = [
  "tevragh_zeina",
  "ksar",
  "sebkha",
  "arafat",
  "dar_naim",
  "toujounine",
  "riyadh",
  "el_mina",
  "teyarett",
  "other",
] as const;
export type Neighborhood = (typeof NEIGHBORHOODS)[number];

export type FoundItem = {
  id: string;
  created_at: string;
  item_type: ItemType;
  neighborhood: Neighborhood;
  first_name: string;
  found_date: string;
  photo_url: string | null;
  returned: boolean;
};

export type MatchItem = FoundItem & { finder_phone: string; score: number };

export const LANGS = ["ar", "fr", "en"] as const;
export type Lang = (typeof LANGS)[number];
