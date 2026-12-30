import { Page, Text, Button, Select, useEffect, useState } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  DS_COLUMNS, DS_HEIGHT, aiChoosePairing, aiShouldStop, choosePairing, claimedBy, continueTurn, createDiceStop, hintDiceStop,
  nextAfterBust, pairingOptions, pairings, rollDiceStop, stopTurn,
  type DsHint, type DsMode, type DsState,
} from '../rules/diceStop';
import { readMatchSave, writeMatchSave } from '../rules/matchSave';
import { FIFTEEN_SAVE_KEYS, validateDiceStopSave, type DiceStopSave } from '../rules/fifteenSaves';

const COLORS = ['#d9534f', '#2b7fd6', '#3aa35a', '#e0a020'];

const PIPS: Record<number, [number, number][]> = {
  1: [[50, 50]], 2: [[30, 30], [70, 70]], 3: [[28, 28], [50, 50], [72, 72]],
  4: [[30, 30], [70, 30], [30, 70], [70, 70]], 5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[30, 25], [70, 25], [30, 50], [70, 50], [30, 75], [70, 75]],
};

function Die({ value }: { value: number }) {
  return (
    <span style={{ display: 'inline-block', width: 42, height: 42, borderRadius: 8, background: '#fff', border: '2px solid #b8c2c8' }}>
      <svg viewBox="0 0 100 100" width="100%" height="100%" aria-label={'骰子 ' + value}>
        {PIPS[value].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={9} fill="#1b2a32" />)}
      </svg>
    </span>
  );
}

export default function DiceStop() {
  const [restored] = useState<DiceStopSave | null>(() => readMatchSave(FIFTEEN_SAVE_KEYS.diceStop, validateDiceStopSave));
  const [mode, setMode] = useState<DsMode>(restored?.mode ?? 'ai');
  const [count, setCount] = useState(restored?.count ?? 2);
  const [s, setS] = useState<DsState>(() => restored?.state ?? createDiceStop('ai', 2, (Date.now() % 100000) + 1));
  const [hint, setHint] = useState<DsHint | null>(null);

  useEffect(() => {
    writeMatchSave(FIFTEEN_SAVE_KEYS.diceStop, { state: s, mode, count });
  }, [s, mode, count]);

  const restart = (m = mode, n = count) => { setS(createDiceStop(m, n, (Date.now() % 100000) + 23)); setHint(null); };

  const aiTurn = s.players[s.turn].ai && s.winner === null;

  useEffect(() => {
    if (!aiTurn) return;
    const t = window.setTimeout(() => {
      let n = s;
      if (n.phase === 'roll') n = rollDiceStop(n);
      else if (n.phase === 'pair') { const i = aiChoosePairing(n); n = i === null ? n : choosePairing(n, i) ?? n; }
      else if (n.phase === 'decide') n = aiShouldStop(n) ? stopTurn(n) : continueTurn(n);
      else if (n.phase === 'bust') n = nextAfterBust(n);
      if (n !== s) setS(n);
      setHint(null);
    }, 700);
    return () => window.clearTimeout(t);
  }, [s, aiTurn]);

  const human = !aiTurn && s.winner === null;
  const opts = s.phase === 'pair' ? pairingOptions(s) : [];
  const allPairs = s.dice ? pairings(s.dice) : [];

  const status = s.winner !== null ? s.players[s.winner].name + '获胜！' : '轮到' + s.players[s.turn].name + (aiTurn ? '（电脑）' : '');

  const cell = 22;
  const colW = 30;
  const W = colW * 11 + 8;
  const H = 13 * cell + 40;

  return (
    <Page title="骰子停手" width="wide" lang="zh-Hans" summary="4 颗骰子两两配对，推进 2–12 列的标记；继续掷还是停手，爆掉则本回合白走。先占满 3 列顶端者胜。">
      <ImmersiveFrame layout="banded" scrollStage
        intro={<Text>手机可点「全屏游玩」。掷骰后选一种配对，再决定继续或停手。</Text>}
        hudStats={<span>{status}</span>}
        hudActions={<Button label="重开" onClick={() => restart()} />}
        pageActions={
          <>
            <Select label="玩法" value={mode} onChange={(v: string) => { const m = v as DsMode; setMode(m); restart(m, count); }} options={[{ value: 'ai', label: '单人对电脑' }, { value: 'local', label: '同机多人' }]} />
            <Select label="人数" value={String(count)} onChange={(v: string) => { const n = Number(v); setCount(n); restart(mode, n); }} options={[2, 3, 4].map((n) => ({ value: String(n), label: n + ' 人' }))} />
          </>
        }
      >
        <div style={{ width: 'min(94vw, 460px)', margin: '0 auto', boxSizing: 'border-box' }}>
          {restored ? <p style={{ fontSize: 12, opacity: 0.85, margin: '4px 0' }}>已恢复上次对局，刷新或离开后也会保留。</p> : null}
          <p role="status" style={{ margin: '4px 0' }}>{hint ? hint.reason : status}{s.phase === 'bust' ? ' · 本回合爆掉！' : ''}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 6 }}>
            {s.players.map((p, i) => (
              <span key={i} style={{ padding: '3px 8px', borderRadius: 8, fontSize: 14, background: i === s.turn ? '#ffe7a3' : '#eef2f4' }}>
                <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 5, background: COLORS[i], marginRight: 4 }} />{p.name}
              </span>
            ))}
          </div>
          <svg viewBox={'0 0 ' + W + ' ' + H} width="100%" role="img" aria-label="骰子停手的列" style={{ display: 'block', background: '#f3efe6', borderRadius: 10 }}>
            {DS_COLUMNS.map((col, ci) => {
              const h = DS_HEIGHT[col];
              const x = 4 + ci * colW;
              const claimed = claimedBy(s, col);
              return (
                <g key={col}>
                  {Array.from({ length: h }, (_, k) => {
                    const level = k + 1;
                    const y = H - 26 - level * cell;
                    let fill = '#fff';
                    let mark: number | null = null;
                    let tempOwner = false;
                    s.players.forEach((p, pi) => { if ((p.progress[col] ?? 0) >= level) { fill = COLORS[pi]; mark = pi; } });
                    if (s.temp[col] !== undefined && level > (s.players[s.turn].progress[col] ?? 0) && level <= s.temp[col]) { fill = COLORS[s.turn]; tempOwner = true; mark = s.turn; }
                    return <rect key={k} x={x + 3} y={y + 2} width={colW - 6} height={cell - 3} rx={3} fill={fill} stroke={tempOwner ? '#111' : '#b8aa90'} strokeWidth={tempOwner ? 2 : 1} strokeDasharray={tempOwner ? '3 2' : undefined} data-mark={mark ?? ''} />;
                  })}
                  {claimed !== null ? <text x={x + colW / 2} y={H - 28 - h * cell} textAnchor="middle" fontSize={11} fill={COLORS[claimed]}>★</text> : null}
                  <text x={x + colW / 2} y={H - 8} textAnchor="middle" fontSize={13} fontWeight={700} fill="#3b2a1a">{col}</text>
                </g>
              );
            })}
          </svg>
          <p style={{ fontSize: 12, margin: '4px 0' }}>虚线框是本回合的临时标记，实心是永久进度，★ 表示该列已被占满。</p>

          <div style={{ display: 'flex', gap: 6, justifyContent: 'center', margin: '6px 0' }}>
            {(s.dice ?? [0, 0, 0, 0]).map((d, i) => d ? <Die key={i} value={d} /> : <span key={i} style={{ width: 42, height: 42, borderRadius: 8, border: '2px dashed #b8c2c8', display: 'inline-block' }} />)}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
            {s.phase === 'roll' ? <Button label="掷骰" variant="primary" disabled={!human} onClick={() => { setS(rollDiceStop(s)); setHint(null); }} /> : null}
            {s.phase === 'bust' ? <Button label="下一位" variant="primary" disabled={!human} onClick={() => { setS(nextAfterBust(s)); setHint(null); }} /> : null}
            {s.phase === 'decide' ? (
              <>
                <Button label="继续掷" variant="primary" disabled={!human} onClick={() => { setS(continueTurn(s)); setHint(null); }} />
                <Button label="停手" disabled={!human} onClick={() => { setS(stopTurn(s)); setHint(null); }} />
              </>
            ) : null}
            <Button label="提示建议" disabled={!human || s.winner !== null} onClick={() => setHint(hintDiceStop(s))} />
          </div>

          {s.phase === 'pair' && s.dice ? (
            <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {allPairs.map((p, i) => {
                const o = opts.find((x) => x.index === i);
                return (
                  <button key={i} type="button" disabled={!human || !o} onClick={() => { const n = choosePairing(s, i); if (n) { setS(n); setHint(null); } }}
                    style={{ minHeight: 48, borderRadius: 10, border: hint?.pairing === i ? '3px dashed #e07b00' : '2px solid #b8c2c8', background: o ? '#fff' : '#e6eaec', color: '#1b2a32', fontSize: 16, fontWeight: 700, cursor: o && human ? 'pointer' : 'default' }}>
                    {p[0]} 和 {p[1]}{o ? '（推进 ' + o.advanced.join('、') + '）' : '（无法前进）'}
                  </button>
                );
              })}
            </div>
          ) : null}

          <details style={{ marginTop: 8 }}>
            <summary>回合记录</summary>
            <ul style={{ fontSize: 13, paddingLeft: 18 }}>{s.log.slice(-16).map((l, i) => <li key={i}>{l}</li>)}</ul>
          </details>

          <p style={{ fontSize: 13, lineHeight: 1.7 }}>
            每回合掷 4 颗骰子，把它们两两配对，得到两个和，分别把对应列的标记向上推一格。列从 2 到 12，高度依次为 3、5、7、9、11、13、11、9、7、5、3。每回合最多在 3 列上放临时标记；如果三种配对都不能让任何标记前进，本回合爆掉，临时进度全部清空，换下一位。每次推进后可以继续掷，也可以停手：停手后临时进度变成永久。已被别人占满顶端的列不能再推进。先占满 3 列顶端的人获胜。提示只建议配对或是否停手，不会代操作。对局自动保存在本机，刷新或离开后可继续。
          </p>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
