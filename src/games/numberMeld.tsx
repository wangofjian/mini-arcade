import { Page, Text, Button, Select, useEffect, useState } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  INITIAL_THRESHOLD, NM_COLOR_LABEL, aiTakeTurn, beginTurn, confirmTurn, createNumberMeld, drawTile,
  hintMeld, playNewMeld, tileLabel, undoTurn, type NmMode, type NmState, type NmTile,
} from '../rules/numberMeld';

const colorBg: Record<string, string> = {
  red: '#c0392b', blue: '#2980b9', yellow: '#f1c40f', black: '#2c3e50',
};

function TileBtn({ t, selected, onClick }: { t: NmTile; selected?: boolean; onClick?: () => void }) {
  const bg = t.joker ? '#8e44ad' : colorBg[t.color!];
  const fg = t.color === 'yellow' ? '#222' : '#fff';
  return (
    <button type="button" onClick={onClick}
      style={{
        minWidth: 40, minHeight: 48, margin: 2, borderRadius: 6, border: selected ? '3px solid #fff' : '1px solid #0003',
        background: bg, color: fg, fontWeight: 800, fontSize: 13, padding: '2px 4px',
      }}>{tileLabel(t)}</button>
  );
}

export default function NumberMeld() {
  const [mode, setMode] = useState<NmMode>('ai');
  const [humans, setHumans] = useState(2);
  const [s, setS] = useState<NmState>(() => beginTurn(createNumberMeld('ai', 1, (Date.now() % 10000) + 1)));
  const [picked, setPicked] = useState<number[]>([]);
  const [hint, setHint] = useState('');

  const restart = (m = mode) => {
    setS(beginTurn(createNumberMeld(m, m === 'ai' ? 1 : humans, (Date.now() % 100000) + 9)));
    setPicked([]);
    setHint('');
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

  return (
    <Page title="数字组牌" width="wide" lang="zh-Hans"
      summary={'拉密思路简化：四色 1–13 各两张加百搭。同色顺子或同数异色至少 3 张。首次出门 ' + INITIAL_THRESHOLD + ' 点。先出完者胜。'}>
      <ImmersiveFrame layout="banded" scrollStage
        intro={<Text>手机可点「全屏游玩」。提示只建议不代出。本回合改动可撤销，确认后才换手。</Text>}
        hudStats={<span>{s.winner !== null ? s.players[s.winner].name + ' 获胜' : s.players[s.turn].name + (s.players[s.turn].opened ? '（已开门）' : '（未开门）')}</span>}
        hudActions={controls}
        pageActions={controls}
      >
        <div style={{ width: 'min(96vw, 680px)', padding: 10, boxSizing: 'border-box', background: '#1a2332', color: '#f4f1ea', borderRadius: 12 }}>
          <p style={{ lineHeight: 1.5 }}>{s.message}</p>
          {s.phase === 'handoff' ? (
            <Button label={'我是 ' + s.players[s.turn].name + '，开始回合'} onClick={() => setS(beginTurn(s))} />
          ) : null}
          <div style={{ marginBottom: 8 }}>
            <div style={{ fontSize: 13, marginBottom: 4 }}>桌面组合</div>
            {s.table.length === 0 ? <div style={{ opacity: 0.7 }}>暂无</div> : s.table.map((meld, i) => (
              <div key={i} style={{ display: 'flex', flexWrap: 'wrap', marginBottom: 4 }}>
                {meld.map((t) => <TileBtn key={t.id} t={t} />)}
              </div>
            ))}
          </div>
          {s.phase === 'turn' && !s.players[s.turn].ai ? (
            <div>
              <div style={{ fontSize: 13 }}>手牌（点选后打出）</div>
              <div style={{ display: 'flex', flexWrap: 'wrap' }}>
                {hand.map((t, i) => (
                  <TileBtn key={t.id} t={t} selected={picked.includes(i)}
                    onClick={() => setPicked((old) => old.includes(i) ? old.filter((x) => x !== i) : [...old, i])} />
                ))}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                <Button label="打出选中组合" onClick={() => { setS(playNewMeld(s, picked)); setPicked([]); }} />
                <Button label="摸一张并结束" onClick={() => { setS(drawTile(s)); setPicked([]); }} />
                <Button label="确认结束回合" onClick={() => setS(confirmTurn(s))} />
                <Button label="撤销本回合" onClick={() => { setS(undoTurn(s)); setPicked([]); }} />
                <Button label="提示" onClick={() => { const h = hintMeld(s); setHint(h?.text ?? ''); if (h?.indices.length) setPicked(h.indices); }} />
              </div>
            </div>
          ) : null}
          {hint ? <p style={{ fontSize: 13 }}>{hint}</p> : null}
          <p style={{ fontSize: 12, opacity: 0.85 }}>颜色：{Object.values(NM_COLOR_LABEL).join(' / ')}。百搭可替代任意牌。本简化未做复杂拆改桌上旧组合，只支持打出新手牌组合。</p>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
