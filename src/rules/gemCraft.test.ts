import { describe, expect, it } from 'vitest';
import {
  GC_MAX_TOKENS,
  GEM_CRAFT_SAVE_KEY,
  aiStepGemCraft,
  buyCard,
  canTakeTwoSame,
  createGemCraft,
  discardToken,
  getGemCraftHint,
  reserveCard,
  takeThreeDifferent,
  takeTwoSame,
  totalTokens,
  validateGemCraftSave,
} from './gemCraft';
import { readMatchSave, writeMatchSave } from './matchSave';

function memStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => { m.set(k, v); },
  };
}

describe('宝石工坊（gemCraft）规则', () => {
  it('按人数初始化筹码库、三阶翻出 4 张与贵族数', () => {
    const s2 = createGemCraft('ai', 2, 11);
    expect(s2.bank.red).toBe(4);
    expect(s2.bank.gold).toBe(5);
    expect(s2.nobles).toHaveLength(3);
    expect(s2.market[1]).toHaveLength(4);
    expect(s2.market[2]).toHaveLength(4);
    expect(s2.market[3]).toHaveLength(4);

    const s4 = createGemCraft('pass', 4, 12);
    expect(s4.bank.red).toBe(7);
    expect(s4.nobles).toHaveLength(5);
  });

  it('拿 3 异色、拿 2 同色（库>=4 限制）与保留卡拿黄金正确', () => {
    let s = createGemCraft('pass', 2, 21);
    expect(canTakeTwoSame(s, 'red')).toBe(true);
    s = takeTwoSame(s, 'red');
    expect(s.players[0].tokens.red).toBe(2);
    expect(s.bank.red).toBe(2);
    expect(canTakeTwoSame(s, 'red')).toBe(false);

    s = takeThreeDifferent(s, ['blue', 'green', 'white']);
    expect(s.players[1].tokens.blue).toBe(1);
    expect(s.turn).toBe(0);

    const card = s.market[1][0];
    s = reserveCard(s, 1, card.id);
    expect(s.players[0].reserved).toHaveLength(1);
    expect(s.players[0].tokens.gold).toBe(1);
    expect(s.bank.gold).toBe(4);
  });

  it('超过 10 枚筹码进入弃牌阶段，弃回后推进回合', () => {
    const base = createGemCraft('pass', 2, 33);
    const rich = {
      ...base,
      players: base.players.map((p, i) =>
        i === 0 ? { ...p, tokens: { red: 3, blue: 3, green: 3, white: 0, black: 0, gold: 0 } } : p,
      ),
    };
    const over = takeThreeDifferent(rich, ['white', 'black', 'red']);
    expect(over.phase).toBe('discard');
    expect(totalTokens(over.players[0].tokens)).toBe(12);
    const d1 = discardToken(over, 'red');
    expect(d1.phase).toBe('discard');
    const d2 = discardToken(d1, 'blue');
    expect(d2.phase).toBe('action');
    expect(d2.turn).toBe(1);
    expect(totalTokens(d2.players[0].tokens)).toBe(GC_MAX_TOKENS);
  });

  it('购买卡片支持永久减免、黄金百搭，并自动触发贵族来访', () => {
    const base = createGemCraft('pass', 2, 44);
    const card = base.market[1][0];
    const noble = base.nobles[0];
    const reqJustShort = { ...noble.req };
    // Ensure buying this card pushes bonus to meet noble
    const setupBonuses = { ...reqJustShort, [card.bonus]: Math.max(0, reqJustShort[card.bonus] - 1) };
    const pre = {
      ...base,
      players: base.players.map((p, i) =>
        i === 0
          ? {
              ...p,
              bonuses: setupBonuses,
              tokens: { red: 0, blue: 0, green: 0, white: 0, black: 0, gold: 5 },
            }
          : p,
      ),
    };
    const after = buyCard(pre, { from: 'market', tier: 1, cardId: card.id });
    expect(after.players[0].boughtCount).toBe(1);
    expect(after.players[0].nobles.length).toBeGreaterThanOrEqual(1);
    expect(after.players[0].points).toBeGreaterThanOrEqual(card.points + 3);
  });

  it('提示文本可用且全 AI 对局可顺利打到 15 分完局', () => {
    let s = createGemCraft('ai', 3, 2026);
    expect(getGemCraftHint(s).length).toBeGreaterThan(4);
    s = { ...s, players: s.players.map((p) => ({ ...p, ai: true })) };
    let steps = 0;
    while (s.winner === null && steps < 600) {
      s = aiStepGemCraft(s);
      steps++;
    }
    expect(s.winner).not.toBeNull();
    expect(s.players[s.winner!].points).toBeGreaterThanOrEqual(15);
  });

  it('本机存档读写与损坏存档兜底', () => {
    const store = memStorage();
    let s = createGemCraft('ai', 3, 88);
    s = takeThreeDifferent(s, ['red', 'blue', 'green']);
    writeMatchSave(GEM_CRAFT_SAVE_KEY, s, store);
    const restored = readMatchSave(GEM_CRAFT_SAVE_KEY, validateGemCraftSave, store);
    expect(restored).toEqual(s);

    store.setItem(GEM_CRAFT_SAVE_KEY, 'not-json');
    expect(readMatchSave(GEM_CRAFT_SAVE_KEY, validateGemCraftSave, store)).toBeNull();

    writeMatchSave(GEM_CRAFT_SAVE_KEY, { mode: 'ai', bank: {} }, store);
    expect(readMatchSave(GEM_CRAFT_SAVE_KEY, validateGemCraftSave, store)).toBeNull();
  });
});
