import { Page, Text, Button, Select, useEffect, useState } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  INITIAL_THRESHOLD, NM_COLOR_LABEL, aiTakeTurn, beginTurn, confirmTurn, createNumberMeld, drawTile,
  hintMeld, liftTableMeld, liftTableTile, placeTrayMeld, playNewMeld, returnTrayToHand, stageHandTiles,
  tileLabel, undoTurn, type NmMode, type NmState, type NmTile,
} from '../rules/numberMeld';
import { readMatchSave, writeMatchSave, isObj, isInt, isBool, isStr, oneOf, isArr } from '../rules/matchSave';

const SAVE_KEY = 'number-meld-match';

const colorBg: Record<string, string> = {
  red: '#c0392b', blue: '#2980b9', yellow: '#f1c40f', black: '#2c3e50',
};

function TileBtn({ t, selected, onClick, label }: { t: NmTile; selected?: boolean; onClick?: () => void; label?: string }) {
  const bg = t.joker ? '#8e44ad' : colorBg[t.color!];
  const fg = t.color === 'yellow' ? '#222' : '#fff';
  return (
    <button type="button" onClick={onClick} aria-pressed={onClick ? !!selected : undefined}
      aria-label={(label ? label + ' ' : '') + tileLabel(t)}
      style={{
        minWidth: 40, minHeight: 48, margin: 2, borderRadius: 6,
        border: selected ? '3px solid #fff' : '1px solid #0003',
        outline: selected ? '2px solid #f1c40f' : 'none',
        background: bg, color: fg, fontWeight: 800, fontSize: 13, padding: '2px 4px',
      }}>{tileLabel(t)}</button>
  );
}

function isTile(x: unknown): boolean {
  if (!isObj(x) || !isInt(x.id, 1, 200) || !isBool(x.joker)) return false;
  if (x.joker) return x.color === null && x.n === null;
  return oneOf(x.color, ['red', 'blue', 'yellow', 'black']) && isInt(x.n, 1, 13);
}

const isMeld = (x: unknown) => isArr(x, isTile, 20);

function isPlayer(x: unknown): boolean {
  return isObj(x) && isStr(x.name, 40) && isArr(x.hand, isTile, 120) && isBool(x.opened) && isBool(x.ai);
}

export function validateNumberMeldSave(data: unknown): { state: NmState; mode: NmMode; humans: number } | null {
  if (!isObj(data) || !isObj(data.state)) return null;
  const s = data.state;
  if (!oneOf(data.mode, ['ai', 'pass']) || !isInt(data.humans, 2, 4)) return null;
  if (!oneOf(s.mode, ['ai', 'pass']) || !isArr(s.players, isPlayer, 4, 2)) return null;
  if (!isArr(s.table, isMeld, 60) || !isArr(s.pot, isTile, 120) || !isArr(s.tray ?? [], isTile, 120)) return null;
  if (!isInt(s.turn, 0, (s.players as unknown[]).length - 1)) return null;
  if (!oneOf(s.phase, ['handoff', 'turn', 'over'])) return null;
  if (!isInt(s.seed) || !isStr(s.message, 2000)) return null;
  if (!(s.winner === null || isInt(s.winner, 0, (s.players as unknown[]).length - 1))) return null;
  if (!(s.turnSnapshot === null || isStr(s.turnSnapshot, 200000))) return null;
  if (!isBool(s.dirty)) return null;
  // 牌 id 不重复
  const ids = new Set<number>();
  let count = 0;
  const add = (t: unknown) => { ids.add((t as NmTile).id); count++; };
  for (const p of s.players as { hand: NmTile[] }[]) p.hand.forEach(add);
  for (const m of s.table as NmTile[][]) m.forEach(add);
  (s.pot as NmTile[]).forEach(add);
  ((s.tray ?? []) as NmTile[]).forEach(add);
  if (ids.size !== count || count !== 106) return null;
  const state = { ...(s as unknown as NmState), tray: (s.tray ?? []) as NmTile[] };
  return { state, mode: data.mode, humans: data.humans };
}

type Saved = { state: NmState; mode: NmMode; humans: number };

export default function NumberMeld() {
  const [restored] = useState<Saved | null>(() => readMatchSave(SAVE_KEY, validateNumberMeldSave));
  const [mode, setMode] = useState<NmMode>(restored?.mode ?? 'ai');
  const [humans, setHumans] = useState(restored?.humans ?? 2);
  const [s, setS] = useState<NmState>(() => restored?.state ?? beginTurn(createNumberMeld('ai', 1, (Date.now() % 10000) + 1)));
  const [picked, setPicked] = useState<number[]>([]);
  const [tableSel, setTableSel] = useState<string[]>([]);
  const [traySel, setTraySel] = useState<number[]>([]);
  const [hint, setHint] = useState('');
  const [restoreNote, setRestoreNote] = useState(restored ? '已恢复上次未完成的对局。' : '');
  // 同机轮流时，恢复后先遮住当前玩家手牌
  const [covered, setCovered] = useState(
    !!restored && restored.state.mode === 'pass' && restored.state.phase === 'turn' && restored.state.winner === null,
  );

  useEffect(() => {
    writeMatchSave(SAVE_KEY, { state: s, mode, humans });
  }, [s, mode, humans]);

  const clearSel = () => { setPicked([]); setTableSel([]); setTraySel([]); };

  const restart = (m = mode) => {
    setS(beginTurn(createNumberMeld(m, m === 'ai' ? 1 : humans, (Date.now() % 100000) + 9)));
    clearSel();
    setHint('');
    setRestoreNote('');
    setCovered(false);
  };

  useEffect(() => {
    if (s.winner !== null) return;
    if (s.phase === 'handoff') return;
    if (!s.players[s.turn]?.ai) return;
    const t = window.setTimeout(() => {
      setS((cur) => aiTakeTurn(cur.phase === 'turn' ? cur : beginTurn(cur)));
      setPicked([]);
    }, 550);
    return () => window.clearTimeout(t);
  }, [s.turn, s.phase, s.winner]);

  const controls = (
    <>
      <Select label="模式" value={mode} onChange={(v: string) => { const m = v as NmMode; setMode(m); restart(m); }}
        options={[{ value: 'ai', label: '人机（电脑补位）' }, { value: 'pass', label: '同机轮流' }]} />
      <Select label="人数" value={String(humans)} onChange={(v: string) => setHumans(Number(v))}
        options={[2, 3, 4].map((n) => ({ value: String(n), label: n + ' 人' }))} />
      <Button label="新局" onClick={() => restart()} />
    </>
  );

  const hand = s.players[s.turn]?.hand ?? [];
  const tray = s.tray ?? [];
  const humanTurn = s.phase === 'turn' && !s.players[s.turn].ai && s.winner === null;
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const selectedTableTiles = tableSel
    .map((k) => k.split(':').map(Number) as [number, number])
    .filter(([m, i]) => s.table[m]?.[i]);

  return (
    <Page title="数字组牌" width="wide" lang="zh-Hans"
      summary={'拉密思路简化：四色 1–13 各两张加百搭。同色顺子或同数异色至少 3 张。首次出门 ' + INITIAL_THRESHOLD + ' 点。先出完者胜。'}>
      <ImmersiveFrame layout="banded" scrollStage
        intro={<Text>手机可点「全屏游玩」。提示只建议不代出。本回合改动可撤销，确认后才换手。开门后可拆改桌上组合。对局自动保存在本机，刷新或离开后可继续。</Text>}
        hudStats={<span>{s.winner !== null ? s.players[s.winner].name + ' 获胜' : s.players[s.turn].name + (s.players[s.turn].opened ? '（已开门）' : '（未开门）')}</span>}
        hudActions={controls}
        pageActions={controls}
      >
        <div style={{ width: 'min(96vw, 680px)', padding: 10, boxSizing: 'border-box', background: '#1a2332', color: '#f4f1ea', borderRadius: 12 }}>
          {restoreNote ? <p style={{ fontSize: 12, opacity: 0.85 }}>{restoreNote}</p> : null}
          <p style={{ lineHeight: 1.5 }}>{covered ? '对局已恢复。请把手机交给 ' + s.players[s.turn].name + '，其他人请勿看屏幕。' : s.message}</p>
          {covered ? (
            <Button label={'我是 ' + s.players[s.turn].name + '，继续回合'} onClick={() => setCovered(false)} />
          ) : null}
          {s.phase === 'handoff' ? (
            <Button label={'我是 ' + s.players[s.turn].name + '，开始回合'} onClick={() => setS(beginTurn(s))} />
          ) : null}
          {!covered ? (
            <>
              <div style={{ marginBottom: 8 }}>
                <div style={{ fontSize: 13, marginBottom: 4 }}>桌面组合{humanTurn ? '（点选桌上的牌可拆改）' : ''}</div>
                {s.table.length === 0 ? <div style={{ opacity: 0.7 }}>暂无</div> : s.table.map((meld, mi) => (
                  <div key={mi} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', marginBottom: 4 }}>
                    <span style={{ fontSize: 11, opacity: 0.7, marginRight: 4 }}>第{mi + 1}组</span>
                    {meld.map((t, ti) => (
                      <TileBtn key={t.id} t={t} label={'桌上第' + (mi + 1) + '组'} selected={tableSel.includes(mi + ':' + ti)}
                        onClick={humanTurn ? () => setTableSel((old) => toggle(old, mi + ':' + ti)) : undefined} />
                    ))}
                    {humanTurn ? (
                      <button type="button" onClick={() => { setS(liftTableMeld(s, mi)); setTableSel([]); }}
                        style={{ marginLeft: 6, fontSize: 12, borderRadius: 6, border: '1px solid #8899aa', background: 'transparent', color: '#f4f1ea', padding: '4px 8px' }}>
                        拆整组
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
              {humanTurn && (tray.length > 0 || tableSel.length > 0 || s.table.length > 0) ? (
                <div style={{ marginBottom: 8, padding: 8, border: '1px dashed #8899aa', borderRadius: 8 }}>
                  <div style={{ fontSize: 13, marginBottom: 4 }}>整理区{tray.length === 0 ? '（空）' : '（点选后组成新组合）'}</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap' }}>
                    {tray.map((t, i) => (
                      <TileBtn key={t.id} t={t} label="整理区" selected={traySel.includes(i)}
                        onClick={() => setTraySel((old) => toggle(old, i))} />
                    ))}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
                    <Button label="拆下选中的桌面牌" onClick={() => {
                      let cur = s;
                      const sorted = [...selectedTableTiles].sort((a, b) => b[0] - a[0] || b[1] - a[1]);
                      for (const [m, i] of sorted) cur = liftTableTile(cur, m, i);
                      setS(cur);
                      setTableSel([]);
                    }} />
                    <Button label="用整理区选中牌组成新组合" onClick={() => { setS(placeTrayMeld(s, traySel)); setTraySel([]); }} />
                    <Button label="整理区选中牌收回手牌" onClick={() => { setS(returnTrayToHand(s, traySel)); setTraySel([]); }} />
                  </div>
                </div>
              ) : null}
              {humanTurn ? (
                <div>
                  <div style={{ fontSize: 13 }}>手牌（点选后打出或放入整理区）</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap' }}>
                    {hand.map((t, i) => (
                      <TileBtn key={t.id} t={t} label="手牌" selected={picked.includes(i)}
                        onClick={() => setPicked((old) => toggle(old, i))} />
                    ))}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                    <Button label="打出选中组合" onClick={() => { setS(playNewMeld(s, picked)); setPicked([]); }} />
                    <Button label="选中手牌放入整理区" onClick={() => { setS(stageHandTiles(s, picked)); setPicked([]); }} />
                    <Button label="摸一张并结束" onClick={() => { setS(drawTile(s)); clearSel(); }} />
                    <Button label="确认结束回合" onClick={() => { setS(confirmTurn(s)); clearSel(); }} />
                    <Button label="撤销本回合" onClick={() => { setS(undoTurn(s)); clearSel(); }} />
                    <Button label="提示" onClick={() => { const h = hintMeld(s); setHint(h?.text ?? ''); if (h?.indices.length) setPicked(h.indices); }} />
                  </div>
                </div>
              ) : null}
            </>
          ) : null}
          {hint && !covered ? <p style={{ fontSize: 13 }}>{hint}</p> : null}
          <p style={{ fontSize: 12, opacity: 0.85 }}>
            颜色：{Object.values(NM_COLOR_LABEL).join(' / ')}。百搭可替代任意牌。开门后可拆改桌上组合：把桌上的牌拆到整理区，和手牌一起重新组成合法组合；
            结束时整理区必须清空、桌上每组都要合法、桌上原有的牌都要留在桌上，且本回合至少打出一张手牌。首次出门前不能动桌上的牌。
          </p>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
