/** 通用回合制联机房间协议（不改动既有俄罗斯方块/五子棋房间）。 */
export type Seat = 0 | 1;
export type TurnPhase = 'lobby' | 'playing' | 'result';
export type TurnResultReason = 'normal' | 'resign' | 'disconnect';

export type TurnPlayerView = {
  seat: Seat;
  ready: boolean;
  connected: boolean;
};

export type TurnClientMessage =
  | { type: 'join'; playerId: string }
  | { type: 'ready' }
  | { type: 'action'; actionId: string; payload: unknown }
  | { type: 'state'; state: unknown }
  | { type: 'resign' }
  | { type: 'rematch' }
  | { type: 'ping' }
  | { type: 'leave' };

export type TurnServerMessage =
  | {
      type: 'joined';
      seat: Seat;
      playerId: string;
      room: string;
      game: string;
      players: TurnPlayerView[];
      phase: TurnPhase;
      round: number;
      turn: Seat;
      state: unknown | null;
      result: { winner: Seat | 'draw'; reason: TurnResultReason } | null;
    }
  | { type: 'room'; players: TurnPlayerView[]; phase: TurnPhase; round: number; turn: Seat; game: string }
  | { type: 'start'; round: number; turn: Seat; seed: number }
  | { type: 'action'; seat: Seat; actionId: string; payload: unknown; turn: Seat }
  | { type: 'state'; state: unknown; turn: Seat }
  | {
      type: 'result';
      winner: Seat | 'draw';
      reason: TurnResultReason;
    }
  | { type: 'opponent_left'; reconnectMs: number }
  | { type: 'opponent_rejoined' }
  | {
      type: 'error';
      code: 'room_full' | 'not_found' | 'invalid' | 'unavailable' | 'bad_message' | 'not_your_turn' | 'wrong_game';
      message: string;
    }
  | { type: 'pong' };

export const TURN_RECONNECT_MS = 20_000;

export const TURN_GAMES = [
  { slug: 'connect4', title: '四子棋' },
  { slug: 'checkers', title: '国际跳棋' },
  { slug: 'chess', title: '国际象棋' },
  { slug: 'xiangqi', title: '中国象棋' },
] as const;

export type TurnGameSlug = (typeof TURN_GAMES)[number]['slug'];

export function isTurnGameSlug(v: string): v is TurnGameSlug {
  return TURN_GAMES.some((g) => g.slug === v);
}
