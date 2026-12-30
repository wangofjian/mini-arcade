import { describe, expect, it } from 'vitest';
import { PROMPT_PACKS, cardsFor, createPrompt, drawPrompt, setMode, setPack, setPlayers, swapPrompt } from './partyPrompt';

describe('聚会抽题器', () => {
  it('四套题库，每套真心话与大冒险各不少于 20 题，合计 160 题以上', () => {
    expect(PROMPT_PACKS.map((p) => p.label)).toEqual(['朋友聚会', '家庭亲子', '情侣约会', '团建破冰']);
    let total = 0;
    const all = new Set<string>();
    for (const p of PROMPT_PACKS) {
      expect(p.truth.length).toBeGreaterThanOrEqual(20);
      expect(p.dare.length).toBeGreaterThanOrEqual(20);
      total += p.truth.length + p.dare.length;
      for (const t of [...p.truth, ...p.dare]) {
        expect(all.has(t), t).toBe(false);
        all.add(t);
        expect(t).not.toMatch(/酒|喝|危险|亲嘴|脱衣/);
      }
    }
    expect(total).toBeGreaterThanOrEqual(160);
  });

  it('同一副内抽过不重复，抽完自动重新洗牌并提示', () => {
    let s = setMode(createPrompt(5), 'truth');
    const size = cardsFor(s.pack, 'truth').length;
    const seen = new Set<string>();
    for (let i = 0; i < size; i++) {
      s = drawPrompt(s);
      expect(seen.has(s.current!.text)).toBe(false);
      seen.add(s.current!.text);
      expect(s.reshuffled).toBe(false);
    }
    s = drawPrompt(s);
    expect(s.reshuffled).toBe(true);
    expect(s.deck).toHaveLength(size - 1);
  });

  it('随机模式只出当前题库的题，换题库或类型会重洗', () => {
    let s = setPack(createPrompt(9), 'team');
    for (let i = 0; i < 10; i++) {
      s = drawPrompt(s);
      const texts = [...PROMPT_PACKS[3].truth, ...PROMPT_PACKS[3].dare];
      expect(texts).toContain(s.current!.text);
    }
    s = setMode(s, 'dare');
    expect(s.current).toBeNull();
    s = drawPrompt(s);
    expect(s.current!.kind).toBe('dare');
  });

  it('有名单时抽一题轮到下一位，换一题不换人', () => {
    let s = setPlayers(createPrompt(3), ['甲', '乙', '丙']);
    s = drawPrompt(s);
    expect(s.turn).toBe(0);
    s = drawPrompt(s);
    expect(s.turn).toBe(1);
    const before = s.current!.text;
    s = swapPrompt(s);
    expect(s.turn).toBe(1);
    expect(s.current!.text).not.toBe(before);
    s = drawPrompt(s);
    expect(s.turn).toBe(2);
    s = drawPrompt(s);
    expect(s.turn).toBe(0);
  });
});
