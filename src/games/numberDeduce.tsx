import { Page, Text, Button, Select, useEffect, useState } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  ND_JOKER, aiGuess, aiShouldContinue, beginTurnView, continueGuessing, createDeduce, drawTile, guessTile, hintDeduce,
  ndName, placeJoker, stopGuessing, tileText,
  type NdCard, type NdHint, type NdMode, type NdState,
} from '../rules/numberDeduce';
import { readMatchSave, writeMatchSave } from '../rules/matchSave';
import { FIFTEEN_SAVE_KEYS, deduceMaskPlayer, deduceNeedsMaskOnRestore, validateNumberDeduceSave, type NumberDeduceSave } from '../rules/fifteenSaves';

function Tile({ card, show, selected, hint, onClick, label }: { card: NdCard | null; show: boolean; selected?: boolean; hint?: boolean; onClick?: () => void; label: string }) {
  const black = card?.tile.color === 'b';
  const bg = !card ? '#e6eaec' : black ? '#23262b' : '#fbfaf6';
  const fg = black ? '#fff' : '#1b2a32';
  return (
    <button type="button" aria-label={label} onClick={onClick} disabled={!onClick}
      style={{ width: 38, height: 56, margin: 2, borderRadius: 6, padding: 0, background: bg, color: fg, fontWeight: 800, fontSize: 16,
        border: selected ? '3px solid #f0c14b' : hint ? '3px dashed #e07b00' : '2px solid ' + (black ? '#000' : '#9aa3a8'), cursor: onClick ? 'pointer' : 'default' }}>
      {!card ? '' : show ? (card.tile.value === ND_JOKER ? '★' : card.tile.value) : '?'}
      {card ? <span style={{ display: 'block', fontSize: 10, fontWeight: 500 }}>{black ? '黑' : '白'}</span> : null}
    </button>
  );
}

export default function NumberDeduce() {
  const [restored] = useState<NumberDeduceSave | null>(() => readMatchSave(FIFTEEN_SAVE_KEYS.numberDeduce, validateNumberDeduceSave));
  const [mode, setMode] = useState<NdMode>(restored?.mode ?? 'ai');
  const [level, setLevel] = useState<'easy' | 'medium'>(restored?.level ?? 'medium');
  const [s, setS] = useState<NdState>(() => restored?.state ?? createDeduce('ai', (Date.now() % 100000) + 3));
  // 同机双人恢复时先遮住当前玩家的手牌
  const [masked, setMasked] = useState(() => !!restored && deduceNeedsMaskOnRestore(restored.state));
  const [target, setTarget] = useState<number | null>(null);
  const [value, setValue] = useState<number>(0);
  const [hint, setHint] = useState<NdHint | null>(null);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    writeMatchSave(FIFTEEN_SAVE_KEYS.numberDeduce, { state: s, mode, level });
  }, [s, mode, level]);

  const restart = (m = mode) => {
    setMasked(false);
    setS(createDeduce(m, (Date.now() % 100000) + 9));
    setTarget(null); setHint(null); setMsg('');
  };

  // 电脑放置任意牌
  useEffect(() => {
    if (s.phase === 'place' && s.mode === 'ai' && s.placing[0] === 1) {
      const hand = s.players[1].hand;
      const n = placeJoker(s, 1, hand.filter((c) => c.placed).length);
      if (n) setS(n);
    }
  }, [s]);

  // 回合开始自动抽牌
  useEffect(() => {
    if (masked || s.phase !== 'guess') return;
    if (s.players[s.turn].drawn || s.pile.length === 0) return;
    setS(drawTile(s));
  }, [s, masked]);

  const aiTurn = s.mode === 'ai' && s.winner === null && s.turn === 1 && (s.phase === 'guess' || s.phase === 'decide');

  useEffect(() => {
    if (!aiTurn) return;
    const t = window.setTimeout(() => {
      if (s.phase === 'decide') {
        setS(aiShouldContinue(s) ? continueGuessing(s) : stopGuessing(s));
        return;
      }
      const g = aiGuess(s, level);
      if (!g) { setS(stopGuessing({ ...s, phase: 'decide' })); return; }
      const r = guessTile(s, g.index, g.value);
      if (r) setS(r.state);
    }, 800);
    return () => window.clearTimeout(t);
  }, [s, aiTurn, level]);

  const humanPlace = s.phase === 'place' && !(s.mode === 'ai' && s.placing[0] === 1);
  const viewer: 0 | 1 = s.mode === 'ai' ? 0 : s.turn;
  const opp = viewer === 0 ? 1 : 0;

  const doGuess = () => {
    if (target === null) { setMsg('先点对方一张未亮出的牌。'); return; }
    const r = guessTile(s, target, value);
    if (!r) { setMsg('这张牌不能猜。'); return; }
    setS(r.state);
    setTarget(null);
    setHint(null);
    setMsg(r.correct ? '猜对了！' : '猜错了。');
  };

  const status = s.winner !== null
    ? ndName(s, s.winner) + '获胜！'
    : s.phase === 'place' ? '请放置任意牌'
    : s.phase === 'handover' ? '请交接手机'
    : '轮到' + ndName(s, s.turn) + (s.phase === 'decide' ? '：猜对了，继续还是停手？' : '');

  const chip = (on: boolean) => ({ minWidth: 40, minHeight: 44, borderRadius: 8, border: on ? '3px solid #d98b00' : '1px solid #b8c2c8', background: on ? '#fff2c2' : '#fff', color: '#1b2a32', fontWeight: 700, cursor: 'pointer' });

  const renderHand = (p: number, showNumbers: boolean, clickable: boolean) => (
    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center' }}>
      {s.players[p].hand.map((c, i) => (
        <Tile key={c.tile.id} card={c} show={showNumbers || c.revealed} selected={clickable && target === i}
          hint={hint?.index === i && p === opp}
          onClick={clickable && !c.revealed ? () => setTarget(i) : undefined}
          label={ndName(s, p) + '第 ' + (i + 1) + ' 张，' + (c.tile.color === 'b' ? '黑' : '白') + (showNumbers || c.revealed ? '，' + (c.tile.value === ND_JOKER ? '任意' : c.tile.value) : '，未亮出')} />
      ))}
      {s.players[p].drawn ? <span style={{ marginLeft: 8, alignSelf: 'center' }}><Tile card={s.players[p].drawn} show={p === viewer} label="刚抽的牌" /></span> : null}
    </div>
  );

  return (
    <Page title="达芬奇密码" width="wide" lang="zh-Hans" summary="黑白两色数字牌 0–11 加任意牌：看自己的牌，猜对方立着的牌。猜对可继续，猜错亮出自己刚抽的牌。人机或同机双人。">
      <ImmersiveFrame layout="banded" scrollStage
        intro={<Text>手机可点「全屏游玩」。同机双人交接时请遮住屏幕。</Text>}
        hudStats={<span>{status}</span>}
        hudActions={<Button label="重开" onClick={() => restart()} />}
        pageActions={
          <>
            <Select label="玩法" value={mode} onChange={(v: string) => { const m = v as NdMode; setMode(m); restart(m); }} options={[{ value: 'ai', label: '人机' }, { value: 'two', label: '同机双人' }]} />
            <Select label="难度" value={level} onChange={(v: string) => setLevel(v as 'easy' | 'medium')} disabled={mode === 'two'} options={[{ value: 'easy', label: '简单' }, { value: 'medium', label: '中等' }]} />
          </>
        }
      >
        <div style={{ width: 'min(94vw, 560px)', margin: '0 auto', boxSizing: 'border-box' }}>
          {restored ? <p style={{ fontSize: 12, opacity: 0.85, margin: '4px 0' }}>已恢复上次对局，刷新或离开后也会保留。{restored.mode === 'two' ? '同机双人恢复时先遮住手牌，由当前玩家自己点开查看。' : ''}</p> : null}
          {masked ? (
            <div style={{ textAlign: 'center', padding: '30px 10px', background: '#0f1a20', color: '#f4f1ea', borderRadius: 12 }}>
              <div style={{ fontSize: 24, fontWeight: 800 }}>已恢复对局 · 遮罩中</div>
              <p>请把手机交给{ndName(s, deduceMaskPlayer(s))}，对方请不要看屏幕。</p>
              <Button label="我已接手，查看我的牌" variant="primary" onClick={() => setMasked(false)} />
            </div>
          ) : (
          <>
          <p role="status" style={{ margin: '4px 0' }}>{hint ? hint.reason : msg || status}</p>

          {humanPlace ? (
            <div style={{ padding: 10, background: '#f7f4ee', borderRadius: 12 }}>
              <p>{ndName(s, s.placing[0])}：把「任意」牌放到一个位置（它之后仍按顺序推理）。</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center' }}>
                {(() => {
                  const p = s.placing[0];
                  const rest = s.players[p].hand.filter((c) => c.placed);
                  const slots = [];
                  for (let i = 0; i <= rest.length; i++) {
                    slots.push(<button key={'slot' + i} type="button" aria-label={'放在第 ' + (i + 1) + ' 个位置'} onClick={() => { const n = placeJoker(s, p, i); if (n) setS(n); }}
                      style={{ width: 28, height: 56, margin: 2, borderRadius: 6, border: '2px dashed #d98b00', background: '#fff6d6', cursor: 'pointer' }}>★</button>);
                    if (i < rest.length) slots.push(<Tile key={rest[i].tile.id} card={rest[i]} show label="手牌" />);
                  }
                  return slots;
                })()}
              </div>
            </div>
          ) : null}

          {s.phase === 'handover' ? (
            <div style={{ textAlign: 'center', padding: '30px 10px', background: '#0f1a20', color: '#f4f1ea', borderRadius: 12 }}>
              <div style={{ fontSize: 24, fontWeight: 800 }}>请把手机交给{ndName(s, s.turn)}</div>
              <p>对方请不要看屏幕。</p>
              <Button label="我已接手，查看我的牌" variant="primary" onClick={() => setS(beginTurnView(s))} />
            </div>
          ) : null}

          {s.phase !== 'handover' && s.phase !== 'place' ? (
            <>
              <div style={{ padding: 8, background: '#eef2f4', borderRadius: 12, marginBottom: 8 }}>
                <p style={{ margin: '0 0 4px', textAlign: 'center', fontWeight: 700 }}>{ndName(s, opp)}的牌（只能看到颜色，亮出的除外）</p>
                {renderHand(opp, s.phase === 'over', s.phase === 'guess' && !aiTurn)}
              </div>
              <div style={{ padding: 8, background: '#f7f4ee', borderRadius: 12 }}>
                <p style={{ margin: '0 0 4px', textAlign: 'center', fontWeight: 700 }}>{ndName(s, viewer)}的牌{s.players[viewer].drawn ? '（右侧是刚抽的牌）' : ''}</p>
                {renderHand(viewer, true, false)}
              </div>
              <p style={{ fontSize: 13 }}>牌堆剩余 {s.pile.length} 张</p>

              {s.phase === 'guess' && !aiTurn ? (
                <div style={{ padding: 8, border: '1px solid #ccd4d8', borderRadius: 12 }}>
                  <p style={{ margin: '0 0 4px' }}>{target === null ? '先点对方一张未亮出的牌' : '已选对方第 ' + (target + 1) + ' 张'}，再选数字：</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {Array.from({ length: 13 }, (_, v) => <button key={v} type="button" aria-pressed={value === v} style={chip(value === v)} onClick={() => setValue(v)}>{v === ND_JOKER ? '★' : v}</button>)}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                    <Button label="确认猜" variant="primary" disabled={target === null} onClick={doGuess} />
                    <Button label="提示建议" onClick={() => setHint(hintDeduce(s))} />
                  </div>
                </div>
              ) : null}
              {s.phase === 'decide' && !aiTurn ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <Button label="继续猜" variant="primary" onClick={() => { setS(continueGuessing(s)); setMsg(''); }} />
                  <Button label="停手" onClick={() => { setS(stopGuessing(s)); setMsg(''); }} />
                  <Button label="提示建议" onClick={() => setHint(hintDeduce(s))} />
                </div>
              ) : null}
              {aiTurn ? <p>电脑思考中…</p> : null}
            </>
          ) : null}

          {s.log.length ? (
            <details style={{ marginTop: 8 }}>
              <summary>猜测记录</summary>
              <ul style={{ fontSize: 13, paddingLeft: 18 }}>{s.log.slice(-20).map((l, i) => <li key={i}>{l}</li>)}</ul>
            </details>
          ) : null}
          </>
          )}

          <p style={{ fontSize: 13, lineHeight: 1.7 }}>
            牌有黑色和白色，数字 0 到 11，每种颜色另有一张「任意」牌（★），共 26 张。每人起始 4 张，按数字从小到大从左到右排好，同数字时黑在白的左边；任意牌由持有者自己选位置。自己的牌能看到数字，对方的牌只能看到颜色。回合开始抽一张牌（牌堆空了就不抽），然后猜对方某一张未亮出的牌是什么：猜对则对方亮出这张，你可以继续猜或停手，停手时把抽到的牌按顺序收回手中；猜错则亮出自己刚抽的那张（牌堆空时亮出自己一张未亮出的牌），换对方。对方所有手牌都被亮出时，对方输。提示只建议，不会代猜。对局自动保存在本机，刷新或离开后可继续；同机双人恢复时先遮住手牌。
          </p>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
