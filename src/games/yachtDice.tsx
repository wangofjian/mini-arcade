import { Page, Text, Button, Select, useEffect, useState } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  CATEGORIES, createYacht, filledCount, hintYacht, isFinished, loadYachtBest, rollYacht, saveYachtBest, scoreCategory, scoreInto,
  toggleHold, totalScore, upperBonus, upperSum,
  type CategoryId, type YachtHint, type YachtState,
} from '../rules/yachtDice';

const PIPS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[30, 30], [70, 70]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[30, 30], [70, 30], [30, 70], [70, 70]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[30, 25], [70, 25], [30, 50], [70, 50], [30, 75], [70, 75]],
};

function Die({ value, held, hint, disabled, onClick, rolled }: { value: number; held: boolean; hint: boolean; disabled: boolean; onClick: () => void; rolled: boolean }) {
  return (
    <button type="button" aria-pressed={held} aria-label={'骰子 ' + (rolled ? value : '未掷') + (held ? '，已保留' : '')} disabled={disabled} onClick={onClick}
      style={{ width: 56, height: 56, padding: 0, borderRadius: 12, cursor: disabled ? 'default' : 'pointer', background: held ? '#ffe7a3' : '#fff', border: held ? '3px solid #d98b00' : hint ? '3px dashed #0f7a6c' : '2px solid #b8c2c8' }}>
      <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden>
        {rolled ? PIPS[value].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={9} fill="#1b2a32" />) : <text x={50} y={62} textAnchor="middle" fontSize={36} fill="#8a969c">?</text>}
      </svg>
    </button>
  );
}

export default function YachtDice() {
  const [s, setS] = useState<YachtState>(() => createYacht('solo', (Date.now() % 100000) + 3));
  const [best, setBest] = useState(() => loadYachtBest());
  const [hint, setHint] = useState<YachtHint | null>(null);
  const [msg, setMsg] = useState('点「掷骰」开始。');

  const finished = isFinished(s);
  const soloTotal = totalScore(s.cards[0]);

  useEffect(() => {
    if (s.mode === 'solo' && finished && soloTotal > best) {
      setBest(soloTotal);
      saveYachtBest(soloTotal);
    }
  }, [finished, soloTotal, s.mode, best]);

  const restart = (mode = s.mode) => {
    setS(createYacht(mode, (Date.now() % 100000) + 11));
    setHint(null);
    setMsg('点「掷骰」开始。');
  };

  const roll = () => {
    if (s.rolls >= 3) { setMsg('本回合已经掷了 3 次，请选一项计分。'); return; }
    setS(rollYacht(s));
    setHint(null);
    setMsg(s.rolls >= 1 ? '可以点骰子保留或取消保留。' : '第 1 次掷骰完成，可保留骰子后再掷。');
  };

  const pick = (id: CategoryId) => {
    if (s.rolls === 0) { setMsg('先掷骰，再选计分项。'); return; }
    if (s.cards[s.turn][id] !== undefined) { setMsg('这一项已经填过了。'); return; }
    const v = scoreCategory(id, s.dice);
    const n = scoreInto(s, id);
    setS(n);
    setHint(null);
    setMsg('填入 ' + v + ' 分。' + (isFinished(n) ? '本局结束。' : n.mode === 'two' ? '轮到玩家' + (n.turn === 0 ? '一' : '二') + '。' : '继续下一回合。'));
  };

  const players: (0 | 1)[] = s.mode === 'two' ? [0, 1] : [0];
  const name = (p: 0 | 1) => (s.mode === 'solo' ? '得分' : p === 0 ? '玩家一' : '玩家二');

  const controls = (
    <>
      <Button label="掷骰" disabled={s.rolls >= 3 || finished} onClick={roll} />
      <Button label="重开" onClick={() => restart()} />
    </>
  );

  const winnerText = () => {
    if (!finished) return '';
    if (s.mode === 'solo') return '本局总分 ' + soloTotal + (soloTotal >= best ? '，新的最高分！' : '');
    const a = totalScore(s.cards[0]);
    const b = totalScore(s.cards[1]);
    return a === b ? '平局，' + a + ' 比 ' + b : (a > b ? '玩家一' : '玩家二') + '获胜，' + a + ' 比 ' + b;
  };

  return (
    <Page title="快艇骰子" width="wide" lang="zh-Hans" summary="五颗骰子，每回合最多掷三次，填满 13 项计分表。可单人刷最高分，或同机双人轮流。">
      <ImmersiveFrame layout="banded" scrollStage
        intro={<Text>手机可点「全屏游玩」。掷骰后点骰子保留，最多掷三次，然后选一项计分。</Text>}
        hudStats={<span>{s.mode === 'solo' ? '总分 ' + soloTotal + ' · 最高 ' + best : '玩家一 ' + totalScore(s.cards[0]) + ' · 玩家二 ' + totalScore(s.cards[1])}</span>}
        hudActions={controls}
        pageActions={<Select label="玩法" value={s.mode} onChange={(v: string) => restart(v as 'solo' | 'two')} options={[{ value: 'solo', label: '单人刷分' }, { value: 'two', label: '同机双人' }]} />}
      >
        <div style={{ width: 'min(94vw, 720px)', margin: '0 auto', padding: 10, boxSizing: 'border-box', background: '#1b2a32', color: '#f4f1ea', borderRadius: 12 }}>
          <p role="status">{finished ? winnerText() : (s.mode === 'two' ? '轮到玩家' + (s.turn === 0 ? '一' : '二') + '。' : '') + msg}</p>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
            {s.dice.map((d, i) => (
              <Die key={i} value={d} rolled={s.rolls > 0} held={s.held[i]} hint={!!hint?.hold?.[i]} disabled={s.rolls === 0 || s.rolls >= 3 || finished}
                onClick={() => setS(toggleHold(s, i))} />
            ))}
          </div>
          <p style={{ textAlign: 'center' }}>本回合已掷 {s.rolls} / 3 次{s.rolls > 0 && s.rolls < 3 ? ' · 点骰子可保留' : ''}{s.rolls >= 3 ? ' · 请选择计分项' : ''}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
            <Button label={s.rolls === 0 ? '掷骰' : '再掷（剩 ' + (3 - s.rolls) + ' 次）'} variant="primary" disabled={s.rolls >= 3 || finished} onClick={roll} />
            <Button label="提示建议" disabled={finished} onClick={() => { const h = hintYacht(s); setHint(h); setMsg(h.reason); }} />
            <Button label="重新开始" onClick={() => restart()} />
          </div>

          <div style={{ overflowX: 'auto', marginTop: 10 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', background: '#f7f4ee', color: '#1b2a32', fontSize: 15 }}>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', padding: 6 }}>计分项</th>
                  {players.map((p) => <th key={p} style={{ padding: 6 }}>{name(p)}</th>)}
                </tr>
              </thead>
              <tbody>
                {CATEGORIES.map((c, idx) => (
                  <FragmentRow key={c.id} showUpperNote={idx === 6} players={players} s={s} id={c.id} label={c.label} note={c.note}
                    suggested={hint?.category === c.id} onPick={pick} />
                ))}
                <tr>
                  <td style={{ padding: 6, fontWeight: 700 }}>总分</td>
                  {players.map((p) => <td key={p} style={{ padding: 6, textAlign: 'center', fontWeight: 800 }}>{totalScore(s.cards[p])}</td>)}
                </tr>
              </tbody>
            </table>
          </div>
          {s.mode === 'solo' ? <p>单人最高分：{best}（本机 localStorage 键 yacht-dice-save）</p> : null}
          <p style={{ fontSize: 13, lineHeight: 1.7, opacity: 0.9 }}>
            上区一到六点按该点数之和计分，上区合计达到 63 分另加 35 分奖励。下区：三条、四条记全部点数和；葫芦 25；小顺 30；大顺 40；五颗相同的快艇 50；全选记点数和。空格里的灰色数字是当前骰面若填入该项的得分预览。提示只建议，不会代填或代锁。
          </p>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}

function FragmentRow({ showUpperNote, players, s, id, label, note, suggested, onPick }: {
  showUpperNote: boolean; players: (0 | 1)[]; s: YachtState; id: CategoryId; label: string; note: string; suggested: boolean; onPick: (id: CategoryId) => void;
}) {
  const finished = isFinished(s);
  return (
    <>
      {showUpperNote ? (
        <tr>
          <td style={{ padding: 6 }}>上区奖励（满 63 加 35）</td>
          {players.map((p) => <td key={p} style={{ padding: 6, textAlign: 'center' }}>{upperBonus(s.cards[p])} <span style={{ opacity: 0.7 }}>({upperSum(s.cards[p])}/63)</span></td>)}
        </tr>
      ) : null}
      <tr style={{ background: suggested ? '#fff2b0' : undefined }}>
        <td style={{ padding: 6 }} title={note}>{label}<span style={{ display: 'block', fontSize: 12, opacity: 0.7 }}>{note}</span></td>
        {players.map((p) => {
          const v = s.cards[p][id];
          const mine = p === s.turn && !finished;
          if (v !== undefined) return <td key={p} style={{ padding: 4, textAlign: 'center', fontWeight: 700 }}>{v}</td>;
          const preview = s.rolls > 0 && mine ? scoreCategory(id, s.dice) : null;
          return (
            <td key={p} style={{ padding: 4, textAlign: 'center' }}>
              <button type="button" disabled={!mine || s.rolls === 0} onClick={() => onPick(id)} aria-label={label + '，' + (preview === null ? '未填' : '可填 ' + preview + ' 分')}
                style={{ minWidth: 56, minHeight: 44, borderRadius: 8, border: suggested && mine ? '2px solid #d98b00' : '1px solid #b8c2c8', background: mine && s.rolls > 0 ? '#fff' : '#e6eaec', color: '#5b6b73', fontSize: 16, cursor: mine && s.rolls > 0 ? 'pointer' : 'default' }}>
                {preview === null ? '—' : preview}
              </button>
            </td>
          );
        })}
      </tr>
    </>
  );
}
