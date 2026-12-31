import { DurableObject } from 'cloudflare:workers';
import {
  TURN_RECONNECT_MS,
  type Seat,
  type TurnClientMessage,
  type TurnPhase,
  type TurnPlayerView,
  type TurnResultReason,
  type TurnServerMessage,
} from '../src/rules/turnRoomNet';

type SeatState = {
  playerId: string;
  ready: boolean;
  connected: boolean;
  disconnectAt: number | null;
};

type RoomRecord = {
  created: boolean;
  game: string;
  phase: TurnPhase;
  seats: [SeatState | null, SeatState | null];
  round: number;
  turn: Seat;
  seed: number | null;
  state: unknown | null;
  result: { winner: Seat | 'draw'; reason: TurnResultReason } | null;
  alarmKind: 'none' | 'reconnect';
};

function emptyRoom(game: string): RoomRecord {
  return {
    created: false,
    game,
    phase: 'lobby',
    seats: [null, null],
    round: 0,
    turn: 0,
    seed: null,
    state: null,
    result: null,
    alarmKind: 'none',
  };
}

function views(room: RoomRecord): TurnPlayerView[] {
  const out: TurnPlayerView[] = [];
  for (const seat of [0, 1] as Seat[]) {
    const s = room.seats[seat];
    if (s) out.push({ seat, ready: s.ready, connected: s.connected });
  }
  return out;
}

function occupied(room: RoomRecord): number {
  return room.seats.filter(Boolean).length;
}

function otherSeat(seat: Seat): Seat {
  return seat === 0 ? 1 : 0;
}

function parseClient(raw: string): TurnClientMessage | null {
  try {
    const msg = JSON.parse(raw) as TurnClientMessage;
    if (!msg || typeof msg !== 'object' || typeof msg.type !== 'string') return null;
    return msg;
  } catch {
    return null;
  }
}

export class TurnRoom extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  private async load(): Promise<RoomRecord> {
    return (await this.ctx.storage.get<RoomRecord>('room')) ?? emptyRoom('');
  }

  private async save(room: RoomRecord): Promise<void> {
    await this.ctx.storage.put('room', room);
  }

  private send(ws: WebSocket, msg: TurnServerMessage): void {
    try {
      ws.send(JSON.stringify(msg));
    } catch {
      /* closing */
    }
  }

  private broadcast(msg: TurnServerMessage, except?: WebSocket): void {
    for (const ws of this.ctx.getWebSockets()) {
      if (except && ws === except) continue;
      this.send(ws, msg);
    }
  }

  private roomPayload(room: RoomRecord): TurnServerMessage {
    return {
      type: 'room',
      players: views(room),
      phase: room.phase,
      round: room.round,
      turn: room.turn,
      game: room.game,
    };
  }

  private attachment(ws: WebSocket): { seat: Seat; playerId: string } | null {
    const data = ws.deserializeAttachment() as { seat?: Seat; playerId?: string } | null;
    if (!data || (data.seat !== 0 && data.seat !== 1) || !data.playerId) return null;
    return { seat: data.seat, playerId: data.playerId };
  }

  private findSeat(room: RoomRecord, playerId: string): Seat | null {
    for (const seat of [0, 1] as Seat[]) {
      if (room.seats[seat]?.playerId === playerId) return seat;
    }
    return null;
  }

  async create(game: string): Promise<{ created: boolean }> {
    const room = await this.load();
    if (room.created) return { created: false };
    const next = emptyRoom(game);
    next.created = true;
    next.phase = 'lobby';
    await this.save(next);
    return { created: true };
  }

  async info(): Promise<{
    exists: boolean;
    phase?: TurnPhase;
    players?: number;
    seats?: TurnPlayerView[];
    game?: string;
  }> {
    const room = await this.load();
    if (!room.created) return { exists: false };
    return {
      exists: true,
      phase: room.phase,
      players: occupied(room),
      seats: views(room),
      game: room.game,
    };
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response(JSON.stringify({ error: 'expected_websocket' }), { status: 426 });
    }
    const room = await this.load();
    if (!room.created) {
      return new Response(JSON.stringify({ error: 'not_found', message: '房间不存在或已失效。' }), {
        status: 404,
        headers: { 'content-type': 'application/json' },
      });
    }
    const playerId = (url.searchParams.get('player') ?? '').trim();
    if (!playerId) {
      return new Response(JSON.stringify({ error: 'invalid', message: '缺少玩家标识。' }), {
        status: 400,
        headers: { 'content-type': 'application/json' },
      });
    }

    let seat = this.findSeat(room, playerId);
    if (seat === null) {
      if (room.phase !== 'lobby') {
        return new Response(JSON.stringify({ error: 'unavailable', message: '对局已开始，无法加入。' }), {
          status: 409,
          headers: { 'content-type': 'application/json' },
        });
      }
      const empty = room.seats[0] ? (room.seats[1] ? null : 1) : 0;
      if (empty === null) {
        return new Response(JSON.stringify({ error: 'room_full', message: '房间已满。' }), {
          status: 409,
          headers: { 'content-type': 'application/json' },
        });
      }
      seat = empty as Seat;
      room.seats[seat] = { playerId, ready: false, connected: true, disconnectAt: null };
    } else {
      const s = room.seats[seat]!;
      s.connected = true;
      s.disconnectAt = null;
    }
    await this.save(room);

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server, [String(seat), playerId]);
    server.serializeAttachment({ seat, playerId });

    this.send(server, {
      type: 'joined',
      seat,
      playerId,
      room: url.searchParams.get('room') ?? '',
      game: room.game,
      players: views(room),
      phase: room.phase,
      round: room.round,
      turn: room.turn,
      state: room.state,
      result: room.result,
    });
    this.broadcast(this.roomPayload(room), server);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
    if (typeof message !== 'string') return;
    const msg = parseClient(message);
    const who = this.attachment(ws);
    if (!msg || !who) {
      this.send(ws, { type: 'error', code: 'bad_message', message: '消息无效。' });
      return;
    }
    const room = await this.load();
    const seatState = room.seats[who.seat];
    if (!seatState || seatState.playerId !== who.playerId) {
      this.send(ws, { type: 'error', code: 'invalid', message: '座位无效。' });
      return;
    }

    if (msg.type === 'ping') {
      this.send(ws, { type: 'pong' });
      return;
    }
    if (msg.type === 'leave') {
      room.seats[who.seat] = null;
      if (room.phase === 'playing') {
        await this.finish(room, otherSeat(who.seat), 'disconnect');
        return;
      }
      await this.save(room);
      this.broadcast(this.roomPayload(room));
      return;
    }
    if (msg.type === 'ready') {
      if (room.phase !== 'lobby') return;
      seatState.ready = !seatState.ready;
      await this.save(room);
      this.broadcast(this.roomPayload(room));
      if (room.seats[0]?.ready && room.seats[1]?.ready) {
        room.phase = 'playing';
        room.round += 1;
        room.turn = 0;
        room.seed = (Date.now() ^ (Math.random() * 1e9)) >>> 0;
        room.state = null;
        room.result = null;
        room.seats[0]!.ready = false;
        room.seats[1]!.ready = false;
        await this.save(room);
        this.broadcast({ type: 'start', round: room.round, turn: room.turn, seed: room.seed });
        this.broadcast(this.roomPayload(room));
      }
      return;
    }
    if (msg.type === 'action') {
      if (room.phase !== 'playing') return;
      if (room.turn !== who.seat) {
        this.send(ws, { type: 'error', code: 'not_your_turn', message: '还没轮到你。' });
        return;
      }
      const actionId = typeof msg.actionId === 'string' ? msg.actionId : '';
      room.turn = otherSeat(who.seat);
      await this.save(room);
      this.broadcast({ type: 'action', seat: who.seat, actionId, payload: msg.payload, turn: room.turn });
      return;
    }
    if (msg.type === 'state') {
      if (room.phase !== 'playing') return;
      room.state = msg.state;
      await this.save(room);
      this.broadcast({ type: 'state', state: room.state, turn: room.turn }, ws);
      return;
    }
    if (msg.type === 'resign') {
      if (room.phase !== 'playing') return;
      await this.finish(room, otherSeat(who.seat), 'resign');
      return;
    }
    if (msg.type === 'rematch') {
      if (room.phase !== 'result') return;
      seatState.ready = true;
      await this.save(room);
      this.broadcast(this.roomPayload(room));
      if (room.seats[0]?.ready && room.seats[1]?.ready) {
        room.phase = 'playing';
        room.round += 1;
        room.turn = (room.round % 2 === 0 ? 1 : 0) as Seat;
        room.seed = (Date.now() ^ (Math.random() * 1e9)) >>> 0;
        room.state = null;
        room.result = null;
        room.seats[0]!.ready = false;
        room.seats[1]!.ready = false;
        await this.save(room);
        this.broadcast({ type: 'start', round: room.round, turn: room.turn, seed: room.seed });
        this.broadcast(this.roomPayload(room));
      }
      return;
    }
  }

  private async finish(room: RoomRecord, winner: Seat | 'draw', reason: TurnResultReason) {
    room.phase = 'result';
    room.result = { winner, reason };
    await this.save(room);
    this.broadcast({ type: 'result', winner, reason });
    this.broadcast(this.roomPayload(room));
  }

  async webSocketClose(ws: WebSocket, code: number, reason: string): Promise<void> {
    try { ws.close(code, reason); } catch { /* */ }
    const who = this.attachment(ws);
    if (!who) return;
    const room = await this.load();
    const seat = room.seats[who.seat];
    if (!seat || seat.playerId !== who.playerId) return;
    const stillOpen = this.ctx.getWebSockets().some((other) => {
      if (other === ws) return false;
      const att = this.attachment(other);
      return att?.playerId === who.playerId;
    });
    if (stillOpen) return;
    seat.connected = false;
    seat.disconnectAt = Date.now();
    room.alarmKind = 'reconnect';
    await this.save(room);
    this.broadcast({ type: 'opponent_left', reconnectMs: TURN_RECONNECT_MS });
    this.broadcast(this.roomPayload(room));
    await this.ctx.storage.setAlarm(Date.now() + TURN_RECONNECT_MS);
  }

  async webSocketError(ws: WebSocket, error: unknown): Promise<void> {
    console.error('turn-room websocket error', error);
    await this.webSocketClose(ws, 1011, 'error');
  }

  async alarm(): Promise<void> {
    const room = await this.load();
    const kind = room.alarmKind;
    room.alarmKind = 'none';
    if (kind !== 'reconnect') {
      await this.save(room);
      return;
    }
    for (const seat of [0, 1] as Seat[]) {
      const s = room.seats[seat];
      if (!s || s.connected) continue;
      if (s.disconnectAt != null && Date.now() - s.disconnectAt >= TURN_RECONNECT_MS - 50) {
        if (room.phase === 'playing') {
          await this.finish(room, otherSeat(seat), 'disconnect');
          return;
        }
        room.seats[seat] = null;
      }
    }
    await this.save(room);
    this.broadcast(this.roomPayload(room));
  }
}
