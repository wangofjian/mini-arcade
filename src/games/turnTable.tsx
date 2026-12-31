import { useEffect, useMemo, useRef, useState } from 'react';
import { Page, useGrokTheme, Button } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import { useImmersivePlay } from '../mobile/immersivePlay';
import { TURN_GAMES, type Seat, type TurnGameSlug, type TurnServerMessage } from '../rules/turnRoomNet';
import {
  createTurnRoom,
  fetchTurnRoom,
  getOrCreatePlayerId,
  isValidRoomCode,
  normalizeRoomCode,
  TurnRoomSocket,
} from '../online/turnRoomClient';
import {
  applyDrop, emptyBoard, findWin, isFull, legalCols, COLS, ROWS, type Side as C4Side,
} from '../rules/connect4';
import {
  applyTurn, createCheckers, legalSteps, type CheckersState, type CheckersStep,
} from '../rules/checkers';
import { initialGame, playMove, type ChessGame, type Sq as ChessSq, LABELS as CHESS_LABELS } from '../rules/chess';
import {
  initialBoard, legalDests, applyMove, type Board as XqBoard, type Side as XqSide, type Sq as XqSq, LABELS as XQ_LABELS, COLS as XQ_COLS, ROWS as XQ_ROWS,
} from '../rules/xiangqi';

type C4Board = ReturnType<typeof emptyBoard>;

function seatToC4(seat: Seat): C4Side { return seat === 0 ? 1 : 2; }

export default function TurnTable() {
  const theme = useGrokTheme();
  const { active: immersive } = useImmersivePlay();
  void immersive;
  const [game, setGame] = useState<TurnGameSlug>('connect4');
  const [codeInput, setCodeInput] = useState('');
  const [code, setCode] = useState('');
  const [seat, setSeat] = useState<Seat | null>(null);
  const [phase, setPhase] = useState<'lobby' | 'playing' | 'result'>('lobby');
  const [turn, setTurn] = useState<Seat>(0);
  const [players, setPlayers] = useState<{ seat: Seat; ready: boolean; connected: boolean }[]>([]);
  const [msg, setMsg] = useState('选择棋种，创建或加入房间。');
  const [link, setLink] = useState('');
  const sock = useRef<TurnRoomSocket | null>(null);
  const playerId = useMemo(() => getOrCreatePlayerId(game), [game]);

  // game states
  const [c4, setC4] = useState<C4Board>(() => emptyBoard());
  const [checkers, setCheckers] = useState<CheckersState>(() => createCheckers());
  const [chess, setChess] = useState<ChessGame>(() => initialGame());
  const [xq, setXq] = useState<{ board: XqBoard; side: XqSide }>(() => ({ board: initialBoard(), side: 'r' }));
  const [sel, setSel] = useState<ChessSq | XqSq | number | null>(null);

  useEffect(() => () => { sock.current?.close(); }, []);

  const attach = (roomCode: string, g: TurnGameSlug) => {
    sock.current?.close();
    const s = new TurnRoomSocket(roomCode, g, getOrCreatePlayerId(g), {
      onStatus: (st) => {
        if (st.lastError) setMsg(st.lastError);
      },
      onEvent: (m: TurnServerMessage) => {
        if (m.type === 'joined') {
          setSeat(m.seat);
          setPhase(m.phase);
          setTurn(m.turn);
          setPlayers(m.players);
          setMsg('已入座座位 ' + (m.seat + 1) + '。双方点准备后开始。');
          if (m.state && typeof m.state === 'object') restoreState(g, m.state);
        } else if (m.type === 'room') {
          setPhase(m.phase);
          setTurn(m.turn);
          setPlayers(m.players);
        } else if (m.type === 'start') {
          setPhase('playing');
          setTurn(m.turn);
          setSel(null);
          resetBoard(g);
          setMsg('对局开始，座位 ' + (m.turn + 1) + ' 先行。');
        } else if (m.type === 'action') {
          setTurn(m.turn);
          applyRemote(g, m.seat, m.actionId, m.payload);
        } else if (m.type === 'result') {
          setPhase('result');
          setMsg(m.winner === 'draw' ? '平局' : '座位 ' + (m.winner + 1) + ' 获胜（' + m.reason + '）');
        } else if (m.type === 'error') {
          setMsg(m.message);
        } else if (m.type === 'opponent_left') {
          setMsg('对手暂时离开，等待重连…');
        } else if (m.type === 'opponent_rejoined') {
          setMsg('对手已回来。');
        }
      },
    });
    sock.current = s;
    s.connect();
  };

  const resetBoard = (g: TurnGameSlug) => {
    if (g === 'connect4') setC4(emptyBoard());
    if (g === 'checkers') setCheckers(createCheckers());
    if (g === 'chess') setChess(initialGame());
    if (g === 'xiangqi') setXq({ board: initialBoard(), side: 'r' });
  };

  const restoreState = (g: TurnGameSlug, state: unknown) => {
    const st = state as Record<string, unknown>;
    try {
      if (g === 'connect4' && Array.isArray(st.board)) setC4(st.board as C4Board);
      if (g === 'checkers' && st.checkers) setCheckers(st.checkers as CheckersState);
      if (g === 'chess' && st.chess) setChess(st.chess as ChessGame);
      if (g === 'xiangqi' && st.xq) setXq(st.xq as { board: XqBoard; side: XqSide });
    } catch { /* */ }
  };

  const publishState = (g: TurnGameSlug, extra: unknown) => {
    sock.current?.send({ type: 'state', state: extra });
  };

  const applyRemote = (g: TurnGameSlug, _seat: Seat, actionId: string, payload: unknown) => {
    if (g === 'connect4' && actionId === 'drop') {
      const col = (payload as { col: number }).col;
      setC4((board) => {
        const side = seatToC4(_seat);
        const next = applyDrop(board, col, side);
        return next ?? board;
      });
    }
    if (g === 'checkers' && actionId === 'turn') {
      const steps = (payload as { steps: CheckersStep[] }).steps;
      setCheckers((s) => applyTurn(s, steps) ?? s);
    }
    if (g === 'chess' && actionId === 'move') {
      const move = payload as { from: ChessSq; to: ChessSq; promo?: 'Q' };
      setChess((g0) => playMove(g0, move) ?? g0);
    }
    if (g === 'xiangqi' && actionId === 'move') {
      const move = payload as { from: XqSq; to: XqSq };
      setXq((st) => {
        const next = applyMove(st.board, move.from, move.to);
        if (!next) return st;
        return { board: next, side: st.side === 'r' ? 'b' : 'r' };
      });
    }
  };

  const createRoom = async () => {
    try {
      const { code: c } = await createTurnRoom(game);
      setCode(c);
      setCodeInput(c);
      const url = location.origin + '/games/turn-table?room=' + c + '&game=' + game;
      setLink(url);
      setMsg('房间已创建：' + c + '。把链接发给朋友。');
      attach(c, game);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : '创建失败');
    }
  };

  const joinRoom = async () => {
    const c = normalizeRoomCode(codeInput);
    if (!isValidRoomCode(c)) { setMsg('房间号格式不正确'); return; }
    const info = await fetchTurnRoom(c);
    if (!info.exists) { setMsg(info.message || '房间不存在'); return; }
    const g = (info.game && TURN_GAMES.some((x) => x.slug === info.game) ? info.game : game) as TurnGameSlug;
    setGame(g);
    setCode(c);
    setLink(location.origin + '/games/turn-table?room=' + c + '&game=' + g);
    attach(c, g);
  };

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const room = q.get('room');
    const g = q.get('game');
    if (room && isValidRoomCode(normalizeRoomCode(room))) {
      setCodeInput(room);
      if (g && TURN_GAMES.some((x) => x.slug === g)) setGame(g as TurnGameSlug);
      // auto join
      void (async () => {
        const c = normalizeRoomCode(room);
        const info = await fetchTurnRoom(c);
        if (!info.exists) { setMsg('链接中的房间不存在或已失效'); return; }
        const gg = (info.game as TurnGameSlug) || 'connect4';
        setGame(gg);
        setCode(c);
        attach(c, gg);
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const myTurn = phase === 'playing' && seat !== null && turn === seat;

  const dropC4 = (col: number) => {
    if (!myTurn || seat === null) return;
    const side = seatToC4(seat);
    const next = applyDrop(c4, col, side);
    if (!next) return;
    setC4(next);
    sock.current?.send({ type: 'action', actionId: 'drop', payload: { col } });
    publishState('connect4', { board: next });
    const win = findWin(next, side);
    if (win || isFull(next)) {
      // result is client-declared via resign-like: send state; host can resign API - use resign for loss only
      // For simplicity, send a final action and let players rematch; winner shown locally
      setMsg(win ? '你连成四子！请对手点认输确认，或双方重开。' : '棋盘已满。');
    }
  };

  const onCheckersCell = (i: number) => {
    if (!myTurn || seat === null) return;
    if (sel === null || typeof sel !== 'number') { setSel(i); return; }
    const steps = legalSteps(checkers).filter((s) => s.from === sel && s.to === i);
    if (!steps.length) { setSel(i); return; }
    // single step turn for lite online (no multi-jump chain UI)
    const seq = [steps[0]];
    const next = applyTurn(checkers, seq);
    if (!next) return;
    setCheckers(next);
    setSel(null);
    sock.current?.send({ type: 'action', actionId: 'turn', payload: { steps: seq } });
    publishState('checkers', { checkers: next });
  };

  const onChessCell = (r: number, c: number) => {
    if (!myTurn || seat === null) return;
    const mySide = seat === 0 ? 'w' : 'b';
    if (chess.turn !== mySide) return;
    const sq = { r, c };
    if (!sel || !('r' in (sel as object))) { setSel(sq); return; }
    const from = sel as ChessSq;
    const move = { from, to: sq };
    const next = playMove(chess, move);
    if (!next) { setSel(sq); return; }
    setChess(next);
    setSel(null);
    sock.current?.send({ type: 'action', actionId: 'move', payload: move });
    publishState('chess', { chess: next });
  };

  const onXqCell = (r: number, c: number) => {
    if (!myTurn || seat === null) return;
    const mySide: XqSide = seat === 0 ? 'r' : 'b';
    if (xq.side !== mySide) return;
    const sq = { r, c };
    if (!sel || !('r' in (sel as object))) { setSel(sq); return; }
    const from = sel as XqSq;
    const dests = legalDests(xq.board, from.r, from.c);
    if (!dests.some((d) => d.r === r && d.c === c)) { setSel(sq); return; }
    const nextBoard = applyMove(xq.board, from, sq);
    if (!nextBoard) return;
    const next = { board: nextBoard, side: (xq.side === 'r' ? 'b' : 'r') as XqSide };
    setXq(next);
    setSel(null);
    sock.current?.send({ type: 'action', actionId: 'move', payload: { from, to: sq } });
    publishState('xiangqi', { xq: next });
  };

  return (
    <Page title="回合约战" summary="通用回合制房间：四子棋、跳棋、国际象棋、中国象棋可发链接约战。" width="wide" lang="zh-Hans">
      <ImmersiveFrame layout="banded"
        intro={<p style={{ margin: 0, color: theme.text.secondary }}>手机可点「全屏游玩」。创建房间后把链接发给朋友，双方准备即可开局。</p>}
        help={<p style={{ margin: 0, color: theme.text.secondary, textAlign: 'center' }}>TURN_ROOMS 通用回合约战 · 不占用方块/五子棋房间</p>}
      >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 720, margin: '0 auto' }}>
        <p style={{ margin: 0, color: theme.text.secondary }}>{msg}</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {TURN_GAMES.map((g) => (
            <Button key={g.slug} label={g.title} variant={game === g.slug ? 'primary' : 'quiet'} onClick={() => { if (phase === 'lobby' && !code) setGame(g.slug); }} />
          ))}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <Button label="创建房间" variant="primary" onClick={() => void createRoom()} />
          <input
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
            placeholder="房间号"
            style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid ' + theme.border.default, minWidth: 120 }}
          />
          <Button label="加入" onClick={() => void joinRoom()} />
          {code && <Button label={players.find((p) => p.seat === seat)?.ready ? '取消准备' : '准备'} onClick={() => sock.current?.send({ type: 'ready' })} />}
          {phase === 'playing' && <Button label="认输" onClick={() => sock.current?.send({ type: 'resign' })} />}
          {phase === 'result' && <Button label="再来一局" onClick={() => sock.current?.send({ type: 'rematch' })} />}
        </div>
        {link && (
          <p style={{ margin: 0, wordBreak: 'break-all', fontSize: 13 }}>
            邀请链接：<a href={link}>{link}</a>
          </p>
        )}
        <p style={{ margin: 0, fontSize: 13, color: theme.text.secondary }}>
          房间 {code || '—'} · 座位 {seat === null ? '—' : seat + 1} · 阶段 {phase} · 轮到座位 {turn + 1}
          {' · '}在线 {players.filter((p) => p.connected).length}/2
        </p>

        {game === 'connect4' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 40px)', gap: 4, justifyContent: 'center' }}>
            {Array.from({ length: COLS }, (_, col) => (
              <button key={'t' + col} type="button" disabled={!myTurn || !legalCols(c4).includes(col)}
                onClick={() => dropC4(col)}
                style={{ gridColumn: col + 1, height: 28, borderRadius: 6, border: 'none', background: theme.bg.subtle }}>▼</button>
            ))}
            {Array.from({ length: ROWS * COLS }, (_, i) => {
              const r = Math.floor(i / COLS); const c = i % COLS;
              const cell = c4[r][c];
              return (
                <div key={i} style={{
                  width: 40, height: 40, borderRadius: '50%',
                  background: cell === 1 ? '#ef5350' : cell === 2 ? '#ffeb3b' : '#37474f',
                }} />
              );
            })}
          </div>
        )}

        {game === 'checkers' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(8, 36px)', gap: 0, justifyContent: 'center', border: '2px solid #333' }}>
            {Array.from({ length: 64 }, (_, i) => {
              const dark = (Math.floor(i / 8) + (i % 8)) % 2 === 1;
              const piece = checkers.board[i];
              return (
                <button key={i} type="button" onClick={() => onCheckersCell(i)}
                  style={{
                    width: 36, height: 36, border: sel === i ? '2px solid #ff0' : 'none',
                    background: dark ? '#769656' : '#eeeed2',
                    color: piece?.side === 0 ? '#fff' : '#111',
                    fontWeight: 700,
                  }}>
                  {piece ? (piece.king ? '👑' : '●') : ''}
                </button>
              );
            })}
          </div>
        )}

        {game === 'chess' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(8, 40px)', gap: 0, justifyContent: 'center' }}>
            {Array.from({ length: 64 }, (_, i) => {
              const r = Math.floor(i / 8); const c = i % 8;
              const p = chess.board[r][c];
              const dark = (r + c) % 2 === 1;
              const selected = sel && typeof sel === 'object' && 'r' in sel && (sel as ChessSq).r === r && (sel as ChessSq).c === c;
              return (
                <button key={i} type="button" onClick={() => onChessCell(r, c)}
                  style={{
                    width: 40, height: 40, border: selected ? '2px solid #ff9800' : 'none',
                    background: dark ? '#769656' : '#eeeed2', fontSize: 18,
                  }}>
                  {p ? CHESS_LABELS[p.side][p.kind] : ''}
                </button>
              );
            })}
          </div>
        )}

        {game === 'xiangqi' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(9, 34px)', gap: 0, justifyContent: 'center', background: '#e3b06d', padding: 8, borderRadius: 8 }}>
            {Array.from({ length: XQ_ROWS * XQ_COLS }, (_, i) => {
              const r = Math.floor(i / XQ_COLS); const c = i % XQ_COLS;
              const p = xq.board[r][c];
              const selected = sel && typeof sel === 'object' && 'r' in sel && (sel as XqSq).r === r && (sel as XqSq).c === c;
              return (
                <button key={i} type="button" onClick={() => onXqCell(r, c)}
                  style={{
                    width: 34, height: 34, borderRadius: '50%',
                    border: selected ? '2px solid #d32f2f' : '1px solid #8d6e63',
                    background: p ? '#fff8e1' : 'transparent',
                    color: p?.side === 'r' ? '#c62828' : '#222',
                    fontSize: 14, fontWeight: 700,
                  }}>
                  {p ? XQ_LABELS[p.side][p.kind] : ''}
                </button>
              );
            })}
          </div>
        )}

        <p style={{ margin: 0, fontSize: 12, color: theme.text.secondary }}>
          使用新的 TURN_ROOMS 绑定（migration v3），不改动俄罗斯方块/五子棋原有房间。本地开发需同时开 Worker 才能建房。
          {game === 'checkers' ? ' 当前跳棋联机为单步吃子简化版。' : ''}
          {game === 'chess' || game === 'xiangqi' ? ' 座位1先手（白/红）。' : ''}
          玩家标识 {playerId}
        </p>
      </div>
      </ImmersiveFrame>
    </Page>
  );
}
