import { describe, expect, it } from 'vitest';
import {
  HUES,
  aiPlay,
  buildDeck,
  cardLabel,
  chooseHue,
  dealHue,
  drawCard,
  hintHue,
  isLegal,
  legalCards,
  playCard,
  type HueCard,
  type HueFollowState,
} from './hueFollow';

function withHand(base: HueFollowState, hand0: HueCard[], hand1: HueCard[] = [], extra?: Partial<HueFollowState>): HueFollowState {
  return { ...base, hands: [hand0, hand1], ...extra };
}

describe('花色出牌', () => {
  it('牌组齐全，发牌各 7 张且起始为点数牌', () => {
    expect(buildDeck()).toHaveLength(88);
    const s = dealHue(42);
    expect(s.hands[0]).toHaveLength(7);
    expect(s.hands[1]).toHaveLength(7);
    expect(s.discard[0].kind).toBe('num');
    expect(HUES).toContain(s.currentHue);
    expect(s.message).not.toMatch(/Uno|UNO|优诺/i);
  });

  it('只能跟色或跟点，换色牌随时可出并指定花色', () => {
    const base = dealHue(1);
    const top: HueCard = { id: 900, hue: 'red', kind: 'num', n: 3 };
    const start = withHand(base, [
      { id: 1, hue: 'red', kind: 'num', n: 9 },
      { id: 2, hue: 'teal', kind: 'num', n: 3 },
      { id: 3, hue: 'amber', kind: 'num', n: 5 },
      { id: 4, hue: null, kind: 'wild' },
    ], [], { discard: [top], currentHue: 'red', turn: 0, pendingWild: false, winner: null });
    expect(isLegal(start, start.hands[0][0])).toBe(true);
    expect(isLegal(start, start.hands[0][1])).toBe(true);
    expect(isLegal(start, start.hands[0][2])).toBe(false);
    expect(isLegal(start, start.hands[0][3])).toBe(true);
    const afterWild = playCard(start, 4);
    expect(afterWild.pendingWild).toBe(true);
    expect(afterWild.turn).toBe(0);
    const chosen = chooseHue(afterWild, 'teal');
    expect(chosen.currentHue).toBe('teal');
    expect(chosen.pendingWild).toBe(false);
    expect(chosen.turn).toBe(1);
  });

  it('跳过、转向在两人局里都跳过对手；加摸让对手拿两张并少走一手', () => {
    const base = dealHue(2);
    const top: HueCard = { id: 901, hue: 'amber', kind: 'num', n: 1 };
    const skip = withHand(base, [{ id: 11, hue: 'amber', kind: 'skip' }, { id: 14, hue: 'red', kind: 'num', n: 9 }], [{ id: 21, hue: 'teal', kind: 'num', n: 2 }], {
      discard: [top], currentHue: 'amber', turn: 0, pendingWild: false, winner: null, drewThisTurn: false,
    });
    const afterSkip = playCard(skip, 11);
    expect(afterSkip.turn).toBe(0);
    expect(afterSkip.message).toMatch(/跳过/);

    const rev = withHand(base, [{ id: 12, hue: 'amber', kind: 'reverse' }, { id: 15, hue: 'red', kind: 'num', n: 8 }], [{ id: 22, hue: 'teal', kind: 'num', n: 2 }], {
      discard: [top], currentHue: 'amber', turn: 0, pendingWild: false, winner: null, drewThisTurn: false,
    });
    expect(playCard(rev, 12).turn).toBe(0);

    const opp: HueCard[] = [
      { id: 31, hue: 'teal', kind: 'num', n: 2 },
      { id: 32, hue: 'teal', kind: 'num', n: 4 },
    ];
    const draw = withHand(base, [{ id: 13, hue: 'amber', kind: 'draw' }, { id: 16, hue: 'red', kind: 'num', n: 7 }], opp, {
      discard: [top], currentHue: 'amber', turn: 0, pendingWild: false, winner: null, drewThisTurn: false,
      deck: [
        { id: 501, hue: 'red', kind: 'num', n: 1 },
        { id: 502, hue: 'red', kind: 'num', n: 2 },
      ],
    });
    const afterDraw = playCard(draw, 13);
    expect(afterDraw.hands[1]).toHaveLength(4);
    expect(afterDraw.turn).toBe(0);
  });

  it('无法出牌才可摸牌，出完手牌即胜；提示不代出、不称最优', () => {
    const base = dealHue(3);
    const top: HueCard = { id: 902, hue: 'violet', kind: 'num', n: 8 };
    const blocked = withHand(base, [{ id: 41, hue: 'red', kind: 'num', n: 1 }], [], {
      discard: [top], currentHue: 'violet', turn: 0, pendingWild: false, winner: null, drewThisTurn: false,
      deck: [{ id: 611, hue: 'violet', kind: 'num', n: 2 }],
    });
    expect(legalCards(blocked, 0)).toHaveLength(0);
    const drew = drawCard(blocked);
    expect(drew.hands[0]).toHaveLength(2);
    expect(drew.drewThisTurn).toBe(true);
    expect(drew.turn).toBe(0);
    const last = withHand(base, [{ id: 42, hue: 'violet', kind: 'num', n: 4 }], [{ id: 52, hue: 'red', kind: 'num', n: 9 }], {
      discard: [top], currentHue: 'violet', turn: 0, pendingWild: false, winner: null,
    });
    const won = playCard(last, 42);
    expect(won.winner).toBe(0);
    const hint = hintHue(last, 0);
    expect(hint.card?.id).toBe(42);
    expect(hint.reason).not.toMatch(/最优|必胜/);
    expect(cardLabel(top)).not.toMatch(/Uno|UNO/i);
  });

  it('人机可在只剩一张合法牌时出完', () => {
    const base = dealHue(4);
    const top: HueCard = { id: 903, hue: 'teal', kind: 'num', n: 6 };
    const s = withHand(base, [{ id: 61, hue: 'red', kind: 'num', n: 9 }], [{ id: 71, hue: 'teal', kind: 'num', n: 2 }], {
      discard: [top], currentHue: 'teal', turn: 1, pendingWild: false, winner: null, drewThisTurn: false,
    });
    const after = aiPlay(s);
    expect(after.winner).toBe(1);
    expect(after.hands[1]).toHaveLength(0);
  });
});
