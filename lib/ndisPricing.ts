// NDIS Pricing API client.
//
// The NDIA publishes the National Price Guide as XLSX. Bundling the file into
// the app would mean shipping ~5 MB of price tables on every update; instead
// we proxy it through a Supabase Edge Function (`ndis-pricing`) that caches
// the latest guide and serves it as JSON.
//
// This module exposes:
//   * lookupNdisItem(itemNumber) — single support item lookup
//   * searchNdisItems(query, opts) — full-text search across descriptions
// Both fall back to a tiny built-in dataset if the Edge Function isn't
// deployed yet, so the screen never shows a blank state.

import { supabase } from './supabase';

export interface NdisPriceItem {
  item_number: string;
  description: string;
  unit: string;
  weekday_rate: number;
  evening_rate?: number | null;
  saturday_rate?: number | null;
  sunday_rate?: number | null;
  public_holiday_rate?: number | null;
  support_category: string;
}

const LOCAL_FALLBACK: NdisPriceItem[] = [
  {
    item_number: '01_011_0107_1_1',
    description: 'Assistance With Self-Care Activities - Standard - Weekday Daytime',
    unit: 'Hour',
    weekday_rate: 67.56,
    support_category: 'Core Supports',
  },
  {
    item_number: '01_002_0107_1_1',
    description: 'Assistance With Self-Care Activities - Standard - Weekday Evening',
    unit: 'Hour',
    weekday_rate: 74.44,
    support_category: 'Core Supports',
  },
  {
    item_number: '07_001_0106_8_3',
    description: 'Specialist Support Coordination',
    unit: 'Hour',
    weekday_rate: 190.54,
    support_category: 'Capacity Building',
  },
];

export async function lookupNdisItem(itemNumber: string): Promise<NdisPriceItem | null> {
  const { data, error } = await supabase.functions.invoke('ndis-pricing', {
    body: { action: 'lookup', item_number: itemNumber },
  });
  if (!error && data?.item) return data.item as NdisPriceItem;
  return LOCAL_FALLBACK.find((i) => i.item_number === itemNumber) ?? null;
}

export interface SearchOpts {
  category?: string;
  limit?: number;
}

export async function searchNdisItems(query: string, opts: SearchOpts = {}): Promise<NdisPriceItem[]> {
  const { data, error } = await supabase.functions.invoke('ndis-pricing', {
    body: { action: 'search', query, ...opts },
  });
  if (!error && Array.isArray(data?.items)) return data.items as NdisPriceItem[];
  const needle = query.toLowerCase();
  return LOCAL_FALLBACK.filter((i) =>
    i.description.toLowerCase().includes(needle) || i.item_number.includes(needle),
  ).slice(0, opts.limit ?? 50);
}
