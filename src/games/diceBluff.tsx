import { Page, Text, Button, Select, useEffect, useState } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  aiBluffAction, bidBeats, bidText, challenge, createBluff, hintBluff, nextRound, placeBid, revealOwn, startViewing, totalDice,
  type Bid, type BluffHint, type BluffMode, type BluffState,
} from '../rules/diceBluff';
import { readMatchSave, writeMatchSave } from '../rules/matchSave';
import { FIFTEEN_SAVE_KEYS, hideBluffDiceOnRestore, validateDiceBluffSave, type DiceBluffSave } from '../rules/fifteenSaves';

const PIPS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[30, 30], [70, 70]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[30, 30], [70, 30], [30, 70], [70, 70]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[30, 25], [70, 25], [30, 50], [70, 50], [30, 75], [70, 75]],
};

function Die({ value, dim }: { value: number; dim?: boolean }) {
  return (
    <span style={{ display: 'inline-block', width: 40, height: 40, borderRadius: 8, background: dim ? '#d5dadd' : '#fff', border: '2px solid #b8c2c8' }}>
      <svg viewBox="0 0 100 100" width="100%" height="100%" aria-label={'骰子 ' + value}>
        {PIPS[value].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={9} fill={value === 1 ? '#c0392b' : '#1b2a32'} />)}
      </svg>
    </span>
  );
}

const chip = (on: boolean) => ({ minWidth: 44, minHeight: 44, borderRadius: 8, border: on ? '3px solid #d98b00' : '1px solid #b8c2c8', background: on ? '#fff2c2' : '#fff', color: '#1b2a32', fontSize: 16, fontWeight: 700, cursor: 'pointer' });

export default function DiceBluff() {
  const [restored] = useState<DiceBluffSave | null>(() => readMatchSave(FIFTEEN_SAVE_KEYS.diceBluff, validateDiceBluffSave));
  const [mode, setMode] = useState<BluffMode>(restored?.mode ?? 'solo');
  const [count, setCount] = useState(restored?.count ?? 3);
  const [s, setS] = useState<BluffState>(() => (restored ? hideBluffDiceOnRestore(restored.state) : createBluff('solo', 3, (Date.now() % 100000) + 5)));
  const [qty, setQty] = useState(1);
  const [face, setFace] = useState(2);
  const [hint, setHint] = useState<BluffHint | null>(null);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    writeMatchSave(FIFTEEN_SAVE_KEYS.diceBluff, { state: s, mode, count });
  }, [s, mode, count]);

  const restart = (m = mode, n = count) => {
    setS(createBluff(m, n, (Date.now() % 100000) + 17));
    setHint(null); setMsg(''); setQty(1); setFace(2);
  };

  const aiTurn = s.phase === 'bid' && s.players[s.turn].ai && s.winner === null;

  useEffect(() => {
    if (!aiTurn) return;
    const t = window.setTimeout(() => {
      const a = aiBluffAction(s);
      const n = a.kind === 'challenge' && s.bid ? challenge(s) : a.kind === 'bid' ? placeBid(s, a.bid) : challenge(s);
      if (n) setS(n);
      setHint(null);
    }, 800);
    return () => window.clearTimeout(t);
  }, [s, aiTurn]);

  const bid: Bid = { qty, face };
  const canBid = s.phase === 'bid' && !aiTurn && bidBeats(bid, s.bid) && qty <= totalDice(s);

  const doBid = () => {
    const n = placeBid(s, bid);
    if (!n) { setMsg('这个叫点不够大，或者超过了骰子总数。'); return; }
    setS(n); setHint(null); setMsg('');
    const next = n.bid;
    if (next) { setQty(next.face === 1 ? next.qty + 1 : next.qty); setFace(next.face === 1 ? 2 : next.face === 6 ? 1 : next.face + 1); }
  };

  const doChallenge = () => {
    const n = challenge(s);
    if (!n) return;
    setS(n); setHint(null); setMsg('');
  };

  const viewer = s.turn;
  const me = s.mode === 'solo' ? 0 : viewer;

  const status = s.winner !== null
    ? s.players[s.winner].name + '获胜！'
    : s.phase === 'reveal' ? '本轮结束' : '第 ' + s.round + ' 轮 · 轮到' + s.players[s.turn].name;

  return (
    <Page title="大话骰" width="wide" lang="zh-Hans" summary="聚会摇骰：每人 5 颗骰，轮流叫「几个几点」，后叫必须更大，也可以开盅。2–6 人同机传手机，或单人对电脑。">
      <ImmersiveFrame layout="banded" scrollStage
        intro={<Text>手机可点「全屏游玩」。看骰子时别让别人看到屏幕。</Text>}
        hudStats={<span>{status}</span>}
        hudActions={<Button label="重开" onClick={() => restart()} />}
        pageActions={
          <>
            <Select label="玩法" value={mode} onChange={(v: string) => { const m = v as BluffMode; setMode(m); restart(m, count); }} options={[{ value: 'solo', label: '单人对电脑' }, { value: 'pass', label: '同机多人传手机' }]} />
            <Select label="人数" value={String(count)} onChange={(v: string) => { const n = Number(v); setCount(n); restart(mode, n); }} options={[2, 3, 4, 5, 6].map((n) => ({ value: String(n), label: n + ' 人' }))} />
          </>
        }
      >
        <div style={{ width: 'min(94vw, 560px)', margin: '0 auto', boxSizing: 'border-box' }}>
          {restored ? <p style={{ fontSize: 12, opacity: 0.85, margin: '4px 0' }}>已恢复上次对局，刷新或离开后也会保留。{restored.mode === 'pass' ? '传手机模式恢复时先遮住骰子，由当前玩家自己点开查看。' : ''}</p> : null}
          <p role="status" style={{ margin: '4px 0' }}>{hint ? hint.reason : msg || status}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
            {s.players.map((p, i) => (
              <span key={i} style={{ padding: '4px 8px', borderRadius: 8, background: !p.alive ? '#ddd' : i === s.turn && s.winner === null ? '#ffe7a3' : '#eef2f4', textDecoration: p.alive ? 'none' : 'line-through', fontSize: 14 }}>
                {p.name}{p.alive ? '' : '（出局）'}
              </span>
            ))}
          </div>

          {s.phase === 'handover' ? (
            <div style={{ textAlign: 'center', padding: '30px 10px', background: '#0f1a20', color: '#f4f1ea', borderRadius: 12 }}>
              <div style={{ fontSize: 24, fontWeight: 800 }}>请把手机交给{s.players[s.turn].name}</div>
              <p>其他人请不要看屏幕。</p>
              <Button label="我已接手，查看我的骰子" variant="primary" onClick={() => setS(startViewing(s))} />
            </div>
          ) : null}

          {s.phase === 'handover' ? null : (
            <>
              {s.phase === 'view' ? (
                <div style={{ textAlign: 'center', padding: 12, background: '#f7f4ee', borderRadius: 12 }}>
                  <p style={{ fontWeight: 700 }}>{s.players[s.turn].name} 的骰子</p>
                  <div style={{ display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'wrap' }}>{s.players[s.turn].dice.map((d, i) => <Die key={i} value={d} />)}</div>
                  <div style={{ marginTop: 10 }}><Button label="看完了，开始叫点" variant="primary" onClick={() => setS(revealOwn(s))} /></div>
                </div>
              ) : null}

              {s.phase === 'bid' || (s.mode === 'solo' && s.phase !== 'reveal' && s.phase !== 'over') ? (
                <div style={{ padding: 10, background: '#f7f4ee', borderRadius: 12 }}>
                  <p style={{ margin: '0 0 6px', fontWeight: 700 }}>{s.mode === 'solo' ? '你的骰子' : s.players[me].name + ' 的骰子'}</p>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {(s.mode === 'solo' ? s.players[0].dice : s.players[viewer].dice).map((d, i) => <Die key={i} value={d} dim={s.mode === 'solo' && !s.players[0].alive} />)}
                  </div>
                  {s.mode === 'solo' && !s.players[0].alive ? <p>你已出局，看电脑继续。</p> : null}
                </div>
              ) : null}

              {s.phase === 'bid' ? (
                <div style={{ marginTop: 8, padding: 10, border: '1px solid #ccd4d8', borderRadius: 12 }}>
                  <p style={{ margin: '0 0 6px' }}>当前叫点：{s.bid ? s.players[s.bidder!].name + ' 叫「' + bidText(s.bid) + '」' : '还没有人叫'}{s.onesCalled ? ' · 本轮已叫过 1，1 不再万能' : ' · 尚未叫过 1，1 可当任意点'}</p>
                  {!aiTurn ? (
                    <>
                      <div style={{ fontSize: 14, marginBottom: 4 }}>数量</div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                        {Array.from({ length: totalDice(s) }, (_, i) => i + 1).map((q) => <button key={q} type="button" aria-pressed={qty === q} style={chip(qty === q)} onClick={() => setQty(q)}>{q}</button>)}
                      </div>
                      <div style={{ fontSize: 14, margin: '6px 0 4px' }}>点数</div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                        {[1, 2, 3, 4, 5, 6].map((f) => <button key={f} type="button" aria-pressed={face === f} style={chip(face === f)} onClick={() => setFace(f)}>{f}</button>)}
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                        <Button label={'叫「' + bidText(bid) + '」'} variant="primary" disabled={!canBid} onClick={doBid} />
                        <Button label="开盅" disabled={!s.bid} onClick={doChallenge} />
                        <Button label="提示建议" onClick={() => setHint(hintBluff(s))} />
                      </div>
                      {!canBid ? <p style={{ fontSize: 13 }}>所选叫点必须比当前叫点更大。</p> : null}
                    </>
                  ) : <p>电脑思考中…</p>}
                </div>
              ) : null}

              {s.phase === 'reveal' || s.phase === 'over' ? (
                <div style={{ padding: 10, background: '#f7f4ee', borderRadius: 12 }}>
                  {s.lastReveal ? (
                    <p>
                      {s.players[s.lastReveal.challenger].name} 开 {s.players[s.lastReveal.bidder].name} 的「{bidText(s.lastReveal.bid)}」。
                      实际 {s.lastReveal.actual} 个{s.lastReveal.wild ? '（1 点算万能）' : ''}，
                      {s.lastReveal.actual >= s.lastReveal.bid.qty ? '叫点成立' : '叫点不成立'}，{s.players[s.lastReveal.loser].name} 出局。
                    </p>
                  ) : null}
                  {s.players.map((p, i) => (
                    <div key={i} style={{ marginBottom: 6 }}>
                      <div style={{ fontSize: 14 }}>{p.name}{p.alive || s.lastReveal?.loser === i ? '' : '（此前出局）'}</div>
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>{p.dice.map((d, k) => <Die key={k} value={d} />)}</div>
                    </div>
                  ))}
                  {s.phase === 'reveal' ? <Button label="下一轮" variant="primary" onClick={() => { setS(nextRound(s)); setHint(null); setQty(1); setFace(2); }} /> : <p style={{ fontWeight: 800 }}>{s.players[s.winner!].name} 获胜！</p>}
                </div>
              ) : null}
            </>
          )}

          {s.log.length > 0 ? (
            <details style={{ marginTop: 8 }}>
              <summary>叫点记录</summary>
              <ul style={{ fontSize: 13, paddingLeft: 18 }}>{s.log.slice(-20).map((l, i) => <li key={i}>{l}</li>)}</ul>
            </details>
          ) : null}

          <p style={{ fontSize: 13, lineHeight: 1.7 }}>
            每人 5 颗骰，只有自己能看。轮流叫「数量 + 点数」，表示全场至少有这么多个这个点数。后一个叫点必须更大：先比数量，数量相同再比点数，点数顺序为 2、3、4、5、6、1（同数量时 1 最大）。本轮还没有人叫过 1 点时，1 点骰子可以当作任意点数；一旦有人叫了 1 点，本轮 1 点只算 1，不再万能。觉得上家叫得太多可以开盅：翻开所有骰子，达到所叫数量则叫点成立、开盅的人出局，否则叫点的人出局。每人 1 条命，出局后不再参加，下一轮由上一轮出局的人先叫（若已出局则顺延），直到只剩一人获胜。提示只建议，不会代叫或代开。对局自动保存在本机，刷新或离开后可继续。
          </p>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
