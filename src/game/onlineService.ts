import type { RealtimeChannel } from '@supabase/supabase-js';
import { getOrCreateClientId, supabase } from '../lib/supabase';
import type { BoardPresetId, ChatMessage, GameRules, OnlineRoom } from './types';

function requireSupabase() {
  if (!supabase) {
    throw new Error('Supabase belum dikonfigurasi. Atur VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY.');
  }
  return supabase;
}

function normalizeError(err: unknown, fallback: string): Error {
  if (err && typeof err === 'object' && 'message' in err) {
    const msg = String((err as { message: unknown }).message || '').trim();
    if (msg) return new Error(msg);
  }
  return new Error(fallback);
}

export function normalizeRoomCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

export function buildRoomInviteUrl(code: string): string {
  try {
    const url = new URL(window.location.href);
    url.searchParams.set('room', normalizeRoomCode(code));
    return url.toString();
  } catch {
    return `?room=${normalizeRoomCode(code)}`;
  }
}

export function getRoomClientIds(room: OnlineRoom): string[] {
  if (Array.isArray(room.player_client_ids) && room.player_client_ids.length > 0) {
    return room.player_client_ids;
  }
  const fallback: string[] = [];
  if (room.host_client_id) fallback.push(room.host_client_id);
  if (room.guest_client_id) fallback.push(room.guest_client_id);
  return fallback;
}

export async function createOnlineRoom(
  hostName: string,
  preset: BoardPresetId,
  rules: GameRules,
  maxPlayers: 2 | 3 | 4 = 2
): Promise<OnlineRoom> {
  const client = requireSupabase();
  const clientId = getOrCreateClientId();

  const { data, error } = await client.rpc('create_room', {
    p_host_name: hostName.trim() || 'Pemain 1',
    p_client_id: clientId,
    p_preset: preset,
    p_bonus_on_six: rules.bonusOnSix,
    p_exact_finish: rules.exactFinish,
    p_max_players: maxPlayers,
  });

  if (error || !data) {
    throw normalizeError(error, 'Gagal membuat ruang permainan.');
  }
  return data as OnlineRoom;
}

export async function joinOnlineRoom(code: string, guestName: string): Promise<OnlineRoom> {
  const client = requireSupabase();
  const clientId = getOrCreateClientId();
  const cleanCode = normalizeRoomCode(code);
  if (cleanCode.length !== 6) {
    throw new Error('Kode ruang harus 6 karakter.');
  }

  const { data, error } = await client.rpc('join_room', {
    p_code: cleanCode,
    p_guest_name: guestName.trim() || 'Pemain',
    p_client_id: clientId,
  });

  if (error || !data) {
    throw normalizeError(error, 'Gagal bergabung ke ruang.');
  }
  return data as OnlineRoom;
}

export async function startOnlineRoom(roomId: string): Promise<OnlineRoom> {
  const client = requireSupabase();
  const clientId = getOrCreateClientId();

  const { data, error } = await client.rpc('start_online_room', {
    p_room_id: roomId,
    p_client_id: clientId,
  });

  if (error || !data) {
    throw normalizeError(error, 'Gagal memulai permainan.');
  }
  return data as OnlineRoom;
}

export async function fetchOnlineRoom(code: string): Promise<OnlineRoom | null> {
  const client = requireSupabase();
  const cleanCode = normalizeRoomCode(code);
  if (cleanCode.length !== 6) return null;

  const { data, error } = await client
    .from('rooms')
    .select('*')
    .eq('code', cleanCode)
    .maybeSingle();

  if (error) {
    throw normalizeError(error, 'Gagal memuat data ruang.');
  }
  return (data as OnlineRoom | null) ?? null;
}

export async function rollOnlineDice(roomId: string, expectedSeq: number): Promise<OnlineRoom> {
  const client = requireSupabase();
  const clientId = getOrCreateClientId();

  const { data, error } = await client.rpc('roll_online_dice', {
    p_room_id: roomId,
    p_client_id: clientId,
    p_expected_seq: expectedSeq,
  });

  if (error || !data) {
    throw normalizeError(error, 'Gagal melempar dadu online.');
  }
  return data as OnlineRoom;
}

export async function rematchOnlineRoom(roomId: string): Promise<OnlineRoom> {
  const client = requireSupabase();
  const clientId = getOrCreateClientId();

  const { data, error } = await client.rpc('rematch_room', {
    p_room_id: roomId,
    p_client_id: clientId,
  });

  if (error || !data) {
    throw normalizeError(error, 'Gagal memulai ulang pertandingan.');
  }
  return data as OnlineRoom;
}

export function getMySeatIndex(room: OnlineRoom): number | null {
  const clientId = getOrCreateClientId();
  const ids = getRoomClientIds(room);
  const idx = ids.indexOf(clientId);
  if (idx >= 0) return idx;
  if (room.host_client_id === clientId) return 0;
  if (room.guest_client_id === clientId) return 1;
  return null;
}

export interface RoomSubscriptionHandle {
  unsubscribe: () => void;
  sendChat: (message: ChatMessage) => Promise<void>;
}

export function subscribeToRoom(
  roomCode: string,
  mySeat: number | null,
  onRoomUpdate: (room: OnlineRoom) => void,
  onPresenceChange: (onlineClientIds: string[]) => void,
  onChatMessage?: (message: ChatMessage) => void
): RoomSubscriptionHandle {
  const client = supabase;
  if (!client) {
    return {
      unsubscribe: () => {},
      sendChat: async () => {},
    };
  }

  const cleanCode = normalizeRoomCode(roomCode);
  const myClientId = getOrCreateClientId();

  const channel: RealtimeChannel = client.channel(`room:${cleanCode}`, {
    config: {
      presence: { key: myClientId },
      broadcast: { self: false, ack: false },
    },
  });

  channel
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'rooms',
        filter: `code=eq.${cleanCode}`,
      },
      (payload) => {
        if (payload.new && typeof payload.new === 'object') {
          onRoomUpdate(payload.new as OnlineRoom);
        }
      }
    )
    .on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState();
      onPresenceChange(Object.keys(state));
    })
    .on('broadcast', { event: 'chat:message' }, (payload) => {
      const msg = payload?.payload as Partial<ChatMessage> | undefined;
      if (
        msg &&
        typeof msg.id === 'string' &&
        typeof msg.text === 'string' &&
        msg.text.trim().length > 0
      ) {
        onChatMessage?.(msg as ChatMessage);
      }
    })
    .subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await channel.track({ clientId: myClientId, seat: mySeat });
        // Catch any update that happened between initial join and WS subscribe
        try {
          const latest = await fetchOnlineRoom(cleanCode);
          if (latest) onRoomUpdate(latest);
        } catch {
          // Ignore transient fetch errors; Realtime will push next state
        }
      }
    });

  return {
    unsubscribe: () => {
      client.removeChannel(channel).catch(() => {});
    },
    sendChat: async (message: ChatMessage) => {
      await channel.send({
        type: 'broadcast',
        event: 'chat:message',
        payload: message,
      });
    },
  };
}
