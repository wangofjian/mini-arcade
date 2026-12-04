import { Page, Text, Button, Select, useEffect, useRef, useState } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  HUES, HUE_LABEL, aiPlay, cardLabel, chooseHue, dealHue, drawCard, endTurnAfterDraw, hintHue, isLegal, playCard,
  type Hue, type HueCard, type HueFollowState,
} from '../rules/hueFollow';

const HUE_COLOR: Record<Hue, string> = { red: '#b42318', amber: '#c47b00', teal: '#0f7a6c', violet: '#5b3cc4' };

function CardBtn({ card, selected, disabled, onClick }: { card: HueCard; selected?: boolean; disabled?: boolean; onClick: () => void }) {
  const color = card.hue ? HUE_COLOR[card.hue] : '#222';
  return (
    <button type="button" aria-pressed={!!selected} aria-label={cardLabel(card)} disabled={disabled} onClick={onClick}
      style={{
        minHeight: 64, minWidth: 52, borderRadius: 8, cursor: disabled ? 'default' : 'pointer',
        border: selected ? '3px solid #f0c14b' : '2px solid #fff',
        background: card.kind === 'wild' ? 'linear-gradient(135deg,#b42318,#c47b00,#0f7a6c,#5b3cc4)' : '#f7f4ee',
        color: card.kind === 'wild' ? '#fff' : color, fontWeight: 700, fontSize: 15, padding: '6px 8px',
      }}>{cardLabel(card)}</button>
  );
}

export default function HueFollow() {
  const seed = useRef(20261204);
  const [mode, setMode] = useState<'ai' | 'two'>('ai');
  const [s, setS] = useState<HueFollowState>(() => dealHue(seed.current));
  const [selected, setSelected] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [reason, setReason] = useState('');

  const restart = () => {
    seed.current = (seed.current + 7919) >>> 0;
    setS(dealHue(seed.current));
    setSelected(null);
    setReason('');
    setPaused(false);
  };

  useEffect(() => {
    const hide = () => { if (document.hidden) setPaused(true); };
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, []);

  useEffect(() => {
    if (mode !== 'ai' || paused || s.winner !== null || s.turn !== 1) return;
    const t = setTimeout(() => setS((old) => aiPlay(old)), 520);
    return () => clearTimeout(t);
  }, [s, mode, paused]);

  const mySeat: 0 | 1 = mode === 'ai' ? 0 : s.turn;
  const canAct = !paused && s.winner === null && (mode === 'two' || s.turn === 0) && s.turn === mySeat;
  const names = mode === 'ai' ? ['你', '人机'] : ['玩家一', '玩家二'];

  const playSel = () => {
    if (selected == null) return;
    setS(playCard(s, selected));
    setSelected(null);
    setReason('');
  };

  const controls = (
    <>
      <Select label="模式" value={mode} onChange={(v: string) => { setMode(v as 'ai' | 'two'); restart(); }} options={[{ value: 'ai', label: '人机' }, { value: 'two', label: '同机双人' }]} />
      <Button label="重开" onClick={restart} />
      <Button label={paused ? '继续' : '暂停'} onClick={() => setPaused(!paused)} />
    </>
  );

  const handOf = (seat: 0 | 1, hidden: boolean) => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
      {hidden
        ? s.hands[seat].map((c) => <div key={c.id} style={{ width: 28, height: 40, borderRadius: 6, background: '#214' }} aria-hidden />)
        : s.hands[seat].map((c) => (
          <CardBtn key={c.id} card={c} selected={selected === c.id} disabled={!canAct || s.pendingWild || !isLegal(s, c) && selected !== c.id}
            onClick={() => { setSelected(selected === c.id ? null : c.id); setReason(''); }} />
        ))}
    </div>
  );

  const top = s.discard[s.discard.length - 1];

  return (
    <Page title="花色出牌" width="wide" lang="zh-Hans" summary="跟当前花色或点数出牌。有跳过、转向和加摸两张，也可出换色牌指定新花色。可对人机或同机轮流。">
      <ImmersiveFrame layout="banded" scrollStage
        intro={<Text>手机可点「全屏游玩」。点手牌再点出牌；对不上就摸一张。两人局里转向也视为跳过。不含商标玩法名称。</Text>}
        hudStats={<span>{s.winner !== null ? names[s.winner] + '胜出' : names[s.turn] + '出牌 · 当前' + HUE_LABEL[s.currentHue]}</span>}
        hudActions={controls}
        pageActions={controls}
      >
        <div style={{ width: 'min(94vw, 880px)', padding: 12, boxSizing: 'border-box', background: '#1b2a32', color: '#f4f1ea', borderRadius: 12 }}>
          <p role="status">{paused ? '已暂停。' : s.message}</p>
          <p>弃牌顶：{cardLabel(top)} · 要跟 {HUE_LABEL[s.currentHue]} · {names[0]} {s.hands[0].length} 张 / {names[1]} {s.hands[1].length} 张</p>
          {mode === 'two' && s.turn === 1 ? <><p>{names[1]} 的手牌</p>{handOf(1, false)}</> : <><p>{names[1]}{mode === 'two' ? ' 扣牌' : ' 的牌背'}</p>{handOf(1, s.winner === null && s.turn !== 1)}</>}
          <p style={{ marginTop: 12 }}>{mode === 'two' ? names[0] + '的手牌' : '你的手牌'}</p>
          {handOf(0, mode === 'two' && s.turn !== 0 && s.winner === null)}
          {s.pendingWild && canAct ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
              {HUES.map((h) => <Button key={h} label={HUE_LABEL[h]} onClick={() => setS(chooseHue(s, h))} />)}
            </div>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
              <Button label="出牌" disabled={!canAct || selected == null || s.pendingWild} onClick={playSel} />
              <Button label="摸牌" disabled={!canAct || s.drewThisTurn || s.pendingWild} onClick={() => setS(drawCard(s))} />
              <Button label="结束本手" disabled={!canAct || !s.drewThisTurn} onClick={() => setS(endTurnAfterDraw(s))} />
              <Button label="提示" disabled={!canAct} onClick={() => { const h = hintHue(s, s.turn); setSelected(h.card?.id ?? null); setReason(h.reason); }} />
            </div>
          )}
          <p aria-live="polite">{reason}</p>
          <p style={{ fontSize: 14, lineHeight: 1.7, opacity: 0.9 }}>每人先发 7 张。对得上花色、点数或同类特殊牌即可打出；换色牌随时可出，然后指定新花色。跳过让对方少走一手；两人局里转向同样视为跳过。加摸会让对方拿两张并少走一手，不可叠加以加摸。没牌可出时摸一张，摸到能出可打出或结束本手。谁先出完谁赢。提示只建议一张牌，不会代出。不保存未完成牌局，刷新即重开。</p>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
