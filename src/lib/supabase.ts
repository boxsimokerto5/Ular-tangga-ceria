import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Public client-side Supabase configuration (role: anon; protected by RLS & RPC).
// Environment variables override these defaults when set in hosting settings.
const DEFAULT_SUPABASE_URL = 'https://lypetwzichziooegwoqs.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx5cGV0d3ppY2h6aW9vZWd3b3FzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgzNzA3NjgsImV4cCI6MjExMzk0Njc2OH0.hVsa-BfDEVW3_iOp1hZ5eHlgvshFuhSMFr4SdTRkLbE';

const rawSupabaseUrl =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || DEFAULT_SUPABASE_URL;
const supabaseUrl = rawSupabaseUrl.replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '');
const supabaseAnonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ||
  DEFAULT_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    })
  : null;

const CLIENT_ID_KEY = 'ular_tangga_client_id_v1';
const PLAYER_NAME_KEY = 'ular_tangga_player_name_v1';

/**
 * Returns a persistent anonymous player ID per browser so refreshing the page
 * reconnects the player to their exact seat in an online room.
 */
export function getOrCreateClientId(): string {
  try {
    const existing = localStorage.getItem(CLIENT_ID_KEY);
    if (existing && existing.length >= 8) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
    localStorage.setItem(CLIENT_ID_KEY, generated);
    return generated;
  } catch {
    return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
  }
}

export function getSavedPlayerName(): string {
  try {
    return localStorage.getItem(PLAYER_NAME_KEY) ?? '';
  } catch {
    return '';
  }
}

export function savePlayerName(name: string) {
  try {
    localStorage.setItem(PLAYER_NAME_KEY, name.trim().slice(0, 18));
  } catch {
    // Ignore storage issues gracefully
  }
}
