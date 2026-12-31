/** 浏览器侧通用回合约战客户端。 */
import {
  isTurnGameSlug,
  type TurnClientMessage,
  type TurnGameSlug,
  type TurnServerMessage,
  type Seat,
  type TurnPhase,
  type TurnPlayerView,
} from '../rules/turnRoomNet';
import { generateRoomCode, isValidRoomCode, normalizeRoomCode } from '../rules/tetrisVersus';

export type TurnRoomStatus = {
  code: string;
  game: TurnGameSlug;
  seat: Seat | null;
  playerId: string;
  phase: TurnPhase;
  turn: Seat;
  round: number;
  players: TurnPlayerView[];
  connected: boolean;
  lastError: string;
  result: { winner: Seat | 'draw'; reason: string } | null;
};

function playerIdKey(game: string) {
  return 'turn-room-player-' + game;
}

export function getOrCreatePlayerId(game: string): string {
  try {
    const k = playerIdKey(game);
    const existing = localStorage.getItem(k);
    if (existing) return existing;
    const id = 'p_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    localStorage.setItem(k, id);
    return id;
  } catch {
    return 'p_' + Math.random().toString(36).slice(2, 12);
  }
}

export async function createTurnRoom(game: TurnGameSlug): Promise<{ code: string; game: string }> {
  const res = await fetch('/api/turn-rooms', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ game }),
  });
  const data = (await res.json()) as { code?: string; game?: string; message?: string };
  if (!res.ok || !data.code) throw new Error(data.message || '创建房间失败');
  return { code: data.code, game: data.game || game };
}

export async function fetchTurnRoom(code: string) {
  const res = await fetch('/api/turn-rooms/' + encodeURIComponent(normalizeRoomCode(code)));
  return (await res.json()) as {
    exists: boolean;
    game?: string;
    phase?: string;
    players?: number;
    message?: string;
  };
}

export type TurnRoomHandlers = {
  onEvent: (msg: TurnServerMessage) => void;
  onStatus?: (s: Partial<TurnRoomStatus>) => void;
};

export class TurnRoomSocket {
  private ws: WebSocket | null = null;
  private closed = false;

  constructor(
    readonly code: string,
    readonly game: TurnGameSlug,
    readonly playerId: string,
    readonly handlers: TurnRoomHandlers,
  ) {}

  connect() {
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url =
      proto +
      '//' +
      location.host +
      '/api/turn-rooms/ws?room=' +
      encodeURIComponent(this.code) +
      '&player=' +
      encodeURIComponent(this.playerId);
    const ws = new WebSocket(url);
    this.ws = ws;
    ws.onopen = () => this.handlers.onStatus?.({ connected: true, lastError: '' });
    ws.onclose = () => this.handlers.onStatus?.({ connected: false });
    ws.onerror = () => this.handlers.onStatus?.({ connected: false, lastError: '连接出错' });
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(String(ev.data)) as TurnServerMessage;
        this.handlers.onEvent(msg);
      } catch {
        /* ignore */
      }
    };
  }

  send(msg: TurnClientMessage) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify(msg));
  }

  close() {
    this.closed = true;
    try { this.ws?.close(); } catch { /* */ }
    this.ws = null;
  }
}

export { isTurnGameSlug, isValidRoomCode, normalizeRoomCode, generateRoomCode };
