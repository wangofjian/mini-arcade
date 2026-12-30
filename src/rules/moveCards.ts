/** 移牌对弈：5×5 招式牌移动棋。吃掉对方主将，或主将走到对方主将起始格获胜。 */

export type McSide = 0 | 1;
export type McPiece = { side: McSide; master: boolean };
export type McPos = { r: number; c: number };

export type MoveCard = { id: string; name: string; /** 相对偏移，站在己方视角：+r 向前 */ steps: McPos[] };

/** 五张原创招式：名称与图形偏移均为自拟。 */
export const MOVE_DECK: MoveCard[] = [
  { id: 'tiger', name: '猛进', steps: [{ r: 2, c: 0 }, { r: -1, c: 0 }] },
  { id: 'crab', name: '横扫', steps: [{ r: 0, c: -2 }, { r: 0, c: 2 }, { r: 1, c: 0 }] },
  { id: 'goose', name: '斜翼', steps: [{ r: 1, c: -1 }, { r: 0, c: -1 }, { r: 0, c: 1 }, { r: -1, c: 1 }] },
  { id: 'frog', name: '蛙跳', steps: [{ r: 1, c: -1 }, { r: 0, c: 2 }, { r: -1, c: -1 }] },
  { id: 'eagle', name: '翔击', steps: [{ r: 1, c: 1 }, { r: 1, c: -1 }, { r: -1, c: 0 }] },
];

export type McLevel = 'easy' | 'medium';
export type McState = {
  board: (McPiece | null)[][];
  turn: McSide;
  hands: [MoveCard[], MoveCard[]];
  mid: MoveCard;
  winner: McSide | null;
  winReason: string;
};

export function createMoveCards(seed = 1): McState {
  // 固定洗牌用 seed 选旋转起始
  const rot = Math.abs(seed) % MOVE_DECK.length;
  const cards = MOVE_DECK.slice(rot).concat(MOVE_DECK.slice(0, rot));
  const board: (McPiece | null)[][] = Array.from({ length: 5 }, () => Array(5).fill(null));
  for (let c = 0; c < 5; c++) {
    board[4][c] = { side: 0, master: c === 2 };
    board[0][c] = { side: 1, master: c === 2 };
  }
  return {
    board,
    turn: 0,
    hands: [[cards[0], cards[1]], [cards[2], cards[3]]],
    mid: cards[4],
    winner: null,
    winReason: '',
  };
}

function orient(step: McPos, side: McSide): McPos {
  // 侧 0 向上（减小 r），侧 1 向下（增大 r）—— steps 里 +r 表示「向前」
  if (side === 0) return { r: -step.r, c: step.c };
  return { r: step.r, c: -step.c };
}

export function inBoard(r: number, c: number): boolean {
  return r >= 0 && r < 5 && c >= 0 && c < 5;
}

export function legalMoves(s: McState, side: McSide = s.turn): { from: McPos; to: McPos; cardId: string }[] {
  if (s.winner !== null) return [];
  const out: { from: McPos; to: McPos; cardId: string }[] = [];
  for (const card of s.hands[side]) {
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const p = s.board[r][c];
        if (!p || p.side !== side) continue;
        for (const step of card.steps) {
          const d = orient(step, side);
          const tr = r + d.r;
          const tc = c + d.c;
          if (!inBoard(tr, tc)) continue;
          const dest = s.board[tr][tc];
          if (dest && dest.side === side) continue;
          out.push({ from: { r, c }, to: { r: tr, c: tc }, cardId: card.id });
        }
      }
    }
  }
  return out;
}

export function applyMove(s: McState, from: McPos, to: McPos, cardId: string): McState | null {
  if (s.winner !== null) return null;
  const side = s.turn;
  const cardIndex = s.hands[side].findIndex((c) => c.id === cardId);
  if (cardIndex < 0) return null;
  const legal = legalMoves(s, side).some(
    (m) => m.cardId === cardId && m.from.r === from.r && m.from.c === from.c && m.to.r === to.r && m.to.c === to.c,
  );
  if (!legal) return null;
  const board = s.board.map((row) => row.slice());
  const piece = board[from.r][from.c];
  if (!piece) return null;
  const captured = board[to.r][to.c];
  board[from.r][from.c] = null;
  board[to.r][to.c] = piece;

  const used = s.hands[side][cardIndex];
  const newHand = s.hands[side].slice();
  newHand[cardIndex] = s.mid;
  const hands: [MoveCard[], MoveCard[]] = side === 0 ? [newHand, s.hands[1].slice()] : [s.hands[0].slice(), newHand];
  const mid = used;

  let winner: McSide | null = null;
  let winReason = '';
  if (captured?.master) {
    winner = side;
    winReason = '吃掉了对方主将';
  } else if (piece.master) {
    const goalR = side === 0 ? 0 : 4;
    const goalC = 2;
    if (to.r === goalR && to.c === goalC) {
      winner = side;
      winReason = '主将抵达对方主阵';
    }
  }

  return {
    board,
    turn: winner !== null ? side : ((1 - side) as McSide),
    hands,
    mid,
    winner,
    winReason,
  };
}

export function hintMove(s: McState): { from: McPos; to: McPos; cardId: string; text: string } | null {
  const moves = legalMoves(s);
  if (!moves.length) return null;
  // 优先吃主将、抵达、吃子、否则第一步
  const scored = moves.map((m) => {
    const dest = s.board[m.to.r][m.to.c];
    let score = 0;
    if (dest?.master) score += 1000;
    else if (dest) score += 50;
    const piece = s.board[m.from.r][m.from.c]!;
    if (piece.master) {
      const goalR = s.turn === 0 ? 0 : 4;
      if (m.to.r === goalR && m.to.c === 2) score += 800;
    }
    score += Math.abs(m.to.r - m.from.r) + Math.abs(m.to.c - m.from.c);
    return { m, score };
  });
  scored.sort((a, b) => b.score - a.score);
  const best = scored[0].m;
  const card = s.hands[s.turn].find((c) => c.id === best.cardId)!;
  return { ...best, text: '建议用「' + card.name + '」从 (' + (best.from.r + 1) + ',' + (best.from.c + 1) + ') 走到 (' + (best.to.r + 1) + ',' + (best.to.c + 1) + ')。' };
}

export function aiMove(s: McState, level: McLevel): McState | null {
  const moves = legalMoves(s);
  if (!moves.length) return null;
  if (level === 'easy') {
    const m = moves[Math.floor((s.mid.id.charCodeAt(0) + s.turn * 3) % moves.length)];
    return applyMove(s, m.from, m.to, m.cardId);
  }
  const h = hintMove(s);
  if (!h) return null;
  return applyMove(s, h.from, h.to, h.cardId);
}

export function sideName(side: McSide): string {
  return side === 0 ? '下方' : '上方';
}
