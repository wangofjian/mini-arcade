import { Page, Text, Button, Select, useEffect, useState } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  DIR_LABEL, PLANE_COUNT, P_SIZE, canPlace, cellName, downCount, emptyShots, hintPlaneCell, pCol, pRow, planeCells, randomPlanes, shoot, shotStats,
  type Plane, type PlaneDir, type ShotMap,
} from '../rules/planeStrike';
import { readMatchSave, writeMatchSave } from '../rules/matchSave';
import { FIFTEEN_SAVE_KEYS, planeNeedsMaskOnRestore, validatePlaneStrikeSave, type PlaneStrikeSave } from '../rules/fifteenSaves';

type Mode = 'solo' | 'two';
type Phase = 'place0' | 'cover' | 'place1' | 'battle' | 'handover' | 'over';

const CELL = 32;
const LABEL = 18;

function Grid({ shots, planes, reveal, marks, onCell, title }: {
  shots: ShotMap;
  planes?: Plane[] | null;
  reveal?: boolean;
  marks?: number[];
  onCell?: (i: number) => void;
  title: string;
}) {
  const size = LABEL + P_SIZE * CELL;
  const owner = new Map<number, { head: boolean }>();
  if (planes && reveal) {
    for (const p of planes) {
      const cells = planeCells(p) ?? [];
      cells.forEach((c, k) => owner.set(c, { head: k === 0 }));
    }
  }
  return (
    <svg viewBox={'0 0 ' + size + ' ' + size} width="100%" role="img" aria-label={title} style={{ display: 'block', maxWidth: 360, margin: '0 auto', touchAction: 'manipulation', background: '#eaf2f8', borderRadius: 6 }}>
      {Array.from({ length: P_SIZE }, (_, k) => (
        <g key={'l' + k}>
          <text x={LABEL + k * CELL + CELL / 2} y={13} textAnchor="middle" fontSize={11} fill="#345">{String.fromCharCode(65 + k)}</text>
          <text x={9} y={LABEL + k * CELL + CELL / 2 + 4} textAnchor="middle" fontSize={11} fill="#345">{k + 1}</text>
        </g>
      ))}
      {Array.from({ length: 100 }, (_, i) => {
        const x = LABEL + pCol(i) * CELL;
        const y = LABEL + pRow(i) * CELL;
        const own = owner.get(i);
        const shot = shots[i];
        const marked = marks?.includes(i);
        return (
          <g key={i} onClick={() => onCell?.(i)} style={{ cursor: onCell ? 'pointer' : 'default' }}>
            <rect x={x} y={y} width={CELL} height={CELL} fill={own ? (own.head ? '#f2b24c' : '#9fc3dc') : '#f7fbfe'} stroke="#7d97a8" strokeWidth={0.8} />
            {own?.head ? <text x={x + CELL / 2} y={y + CELL / 2 + 4} textAnchor="middle" fontSize={11} fill="#5a3b00">头</text> : null}
            {shot === 'miss' ? <circle cx={x + CELL / 2} cy={y + CELL / 2} r={4} fill="#6b7c88" /> : null}
            {shot === 'hit' ? <path d={'M' + (x + 8) + ' ' + (y + 8) + 'L' + (x + CELL - 8) + ' ' + (y + CELL - 8) + 'M' + (x + CELL - 8) + ' ' + (y + 8) + 'L' + (x + 8) + ' ' + (y + CELL - 8)} stroke="#c8372d" strokeWidth={3} /> : null}
            {shot === 'down' ? <><circle cx={x + CELL / 2} cy={y + CELL / 2} r={11} fill="#c8372d" /><text x={x + CELL / 2} y={y + CELL / 2 + 4} textAnchor="middle" fontSize={12} fill="#fff">沉</text></> : null}
            {marked ? <rect x={x + 2} y={y + 2} width={CELL - 4} height={CELL - 4} fill="none" stroke="#f08c00" strokeWidth={3} /> : null}
          </g>
        );
      })}
    </svg>
  );
}

export default function PlaneStrike() {
  const [restored] = useState<PlaneStrikeSave | null>(() => readMatchSave(FIFTEEN_SAVE_KEYS.planeStrike, validatePlaneStrikeSave));
  const [mode, setMode] = useState<Mode>(restored?.mode ?? 'solo');
  const [phase, setPhase] = useState<Phase>(restored?.phase ?? 'battle');
  const [fleets, setFleets] = useState<[Plane[], Plane[]]>(() => restored?.fleets ?? [randomPlanes(), []]);
  const [shots, setShots] = useState<[ShotMap, ShotMap]>(() => restored?.shots ?? [emptyShots(), emptyShots()]);
  const [draft, setDraft] = useState<Plane[]>(restored?.draft ?? []);
  const [dir, setDir] = useState<PlaneDir>(restored?.dir ?? 0);
  const [attacker, setAttacker] = useState<0 | 1>(restored?.attacker ?? 0);
  const [msg, setMsg] = useState(restored?.msg ?? '点对方阵地上的格子开炮。');
  const [hint, setHint] = useState<number | null>(null);
  const [winner, setWinner] = useState<string>(restored?.winner ?? '');
  const [started, setStarted] = useState(restored?.started ?? false);
  // 同机双人恢复时先遮住布阵或对攻画面，由当前玩家自己点开
  const [masked, setMasked] = useState(() => !!restored && planeNeedsMaskOnRestore(restored));

  useEffect(() => {
    writeMatchSave(FIFTEEN_SAVE_KEYS.planeStrike, { mode, phase, fleets, shots, draft, dir, attacker, msg, winner, started });
  }, [mode, phase, fleets, shots, draft, dir, attacker, msg, winner, started]);

  const maskWho = phase === 'place0' ? '玩家一' : phase === 'place1' ? '玩家二' : '玩家' + (attacker === 0 ? '一' : '二');

  const startSolo = () => {
    setMasked(false);
    setMode('solo');
    setFleets([randomPlanes(), []]);
    setShots([emptyShots(), emptyShots()]);
    setPhase('battle');
    setMsg('人机已布好 3 架飞机，点格子开炮。');
    setHint(null);
    setWinner('');
    setStarted(true);
  };

  const startTwo = () => {
    setMasked(false);
    setMode('two');
    setFleets([[], []]);
    setShots([emptyShots(), emptyShots()]);
    setDraft([]);
    setDir(0);
    setPhase('place0');
    setAttacker(0);
    setMsg('玩家一布阵：选朝向后点机头位置，或随机布阵。');
    setHint(null);
    setWinner('');
    setStarted(true);
  };

  const placing = phase === 'place0' || phase === 'place1';
  const placer: 0 | 1 = phase === 'place1' ? 1 : 0;

  const placeAt = (i: number) => {
    if (!placing) return;
    if (draft.length >= PLANE_COUNT) { setMsg('已经放好 3 架，点「确认布阵」。'); return; }
    const p: Plane = { head: i, dir };
    if (!canPlace(draft, p)) { setMsg('这里放不下：会出界或与已放的飞机重叠。换个位置或旋转朝向。'); return; }
    setDraft([...draft, p]);
    setMsg('已放 ' + (draft.length + 1) + ' / 3 架。');
  };

  const confirmPlace = () => {
    if (draft.length !== PLANE_COUNT) { setMsg('需要放满 3 架飞机。'); return; }
    if (phase === 'place0') {
      setFleets([draft, []]);
      setDraft([]);
      setPhase('cover');
      setMsg('玩家一布阵完成。请把手机交给玩家二。');
    } else {
      setFleets((f) => [f[0], draft]);
      setDraft([]);
      setPhase('cover');
      setMsg('双方布阵完成。请把手机交给玩家一先攻。');
    }
  };

  const afterCover = () => {
    if (fleets[1].length === 0) {
      setPhase('place1');
      setMsg('玩家二布阵：选朝向后点机头位置，或随机布阵。');
    } else {
      setPhase('battle');
      setMsg('轮到玩家一先攻，点对方阵地开炮。');
    }
  };

  // 攻击方 attacker 攻击对方阵地 fleets[1-attacker]，记录在 shots[attacker]
  const fire = (i: number) => {
    if (phase !== 'battle') return;
    const target = (1 - attacker) as 0 | 1;
    const out = shoot(fleets[target], shots[attacker], i);
    if (out.already) { setMsg(cellName(i) + ' 已经打过了。'); return; }
    const nextShots: [ShotMap, ShotMap] = attacker === 0 ? [out.shots, shots[1]] : [shots[0], out.shots];
    setShots(nextShots);
    setHint(null);
    const label = out.result === 'miss' ? '空' : out.result === 'hit' ? '伤' : '沉（击中机头）';
    const who = mode === 'solo' ? '' : '玩家' + (attacker === 0 ? '一' : '二') + ' ';
    if (downCount(out.shots) >= PLANE_COUNT) {
      setPhase('over');
      const w = mode === 'solo' ? '全部 3 架飞机都被击落，你赢了！' : '玩家' + (attacker === 0 ? '一' : '二') + ' 击落了对方全部 3 架飞机，获胜！';
      setWinner(w);
      setMsg(who + '打 ' + cellName(i) + '：' + label + '。');
      return;
    }
    if (mode === 'solo') {
      setMsg('打 ' + cellName(i) + '：' + label + '。');
      return;
    }
    setAttacker(target);
    setPhase('handover');
    setMsg(who + '打 ' + cellName(i) + '：' + label + '。请把手机交给玩家' + (target === 0 ? '一' : '二') + '。');
  };

  const soloStats = shotStats(shots[0]);

  const controls = (
    <>
      <Button label="单人猜阵" onClick={startSolo} />
      <Button label="同机双人" onClick={startTwo} />
    </>
  );

  const showHint = () => {
    const h = hintPlaneCell(shots[mode === 'solo' ? 0 : attacker]);
    setHint(h.cell);
    setMsg(h.reason);
  };

  return (
    <Page title="炸飞机" width="wide" lang="zh-Hans" summary="10×10 纸笔推理：每方 3 架飞机，报坐标得到空、伤、沉。单人猜人机布阵，或同机双人轮流布阵对攻。">
      <ImmersiveFrame layout="banded" scrollStage
        intro={<Text>手机可点「全屏游玩」。先选单人猜阵或同机双人。双人布阵和交接时有遮罩，防止偷看。</Text>}
        hudStats={<span>{mode === 'solo' ? '单人猜阵 · 击落 ' + downCount(shots[0]) + ' / 3' : '同机双人'}</span>}
        hudActions={controls}
        pageActions={
          <>
            <Select label="玩法" value={mode} onChange={(v: string) => (v === 'solo' ? startSolo() : startTwo())} options={[{ value: 'solo', label: '单人猜阵' }, { value: 'two', label: '同机双人' }]} />
          </>
        }
      >
        <div style={{ width: 'min(94vw, 760px)', margin: '0 auto', padding: 10, boxSizing: 'border-box', background: '#1b2a32', color: '#f4f1ea', borderRadius: 12 }}>
          {!started ? (
            <div>
              <p>选择玩法开始：</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <Button label="单人猜阵" variant="primary" onClick={startSolo} />
                <Button label="同机双人" onClick={startTwo} />
              </div>
            </div>
          ) : null}

          {restored?.started ? <p style={{ fontSize: 12, opacity: 0.85, margin: '4px 0' }}>已恢复上次对局，刷新或离开后也会保留。{restored.mode === 'two' ? '同机双人恢复时先遮住阵型，由当前玩家自己点开。' : ''}</p> : null}
          {started && !masked ? <p role="status">{msg}</p> : null}

          {started && masked ? (
            <div style={{ textAlign: 'center', padding: '30px 10px', background: '#0f1a20', borderRadius: 12 }}>
              <div style={{ fontSize: 26, fontWeight: 800 }}>已恢复对局 · 遮罩中</div>
              <p>请把手机交给{maskWho}，其他人请不要看屏幕。</p>
              <Button label="我已接手，继续" variant="primary" onClick={() => setMasked(false)} />
            </div>
          ) : null}

          {started && !masked && placing ? (
            <div>
              <p>玩家{placer === 0 ? '一' : '二'}布阵中（请其他人回避）</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                {([0, 1, 2, 3] as PlaneDir[]).map((d) => (
                  <button key={d} type="button" aria-pressed={dir === d} onClick={() => setDir(d)}
                    style={{ minHeight: 44, padding: '6px 10px', borderRadius: 8, border: dir === d ? '3px solid #f0c14b' : '2px solid #fff', background: '#f7f4ee', color: '#1b2a32', fontWeight: 700 }}>
                    {DIR_LABEL[d]}
                  </button>
                ))}
              </div>
              <Grid title="布阵" shots={emptyShots()} planes={draft} reveal onCell={placeAt} />
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                <Button label="撤销一架" disabled={draft.length === 0} onClick={() => setDraft(draft.slice(0, -1))} />
                <Button label="随机布阵" onClick={() => { setDraft(randomPlanes()); setMsg('已随机放好 3 架，可撤销重摆或确认。'); }} />
                <Button label="确认布阵" variant="primary" onClick={confirmPlace} />
              </div>
            </div>
          ) : null}

          {started && !masked && phase === 'cover' ? (
            <div style={{ textAlign: 'center', padding: '30px 10px', background: '#0f1a20', borderRadius: 12 }}>
              <div style={{ fontSize: 26, fontWeight: 800 }}>遮罩中</div>
              <p>{msg}</p>
              <Button label="我已接手，继续" variant="primary" onClick={afterCover} />
            </div>
          ) : null}

          {started && !masked && phase === 'handover' ? (
            <div style={{ textAlign: 'center', padding: '30px 10px', background: '#0f1a20', borderRadius: 12 }}>
              <div style={{ fontSize: 26, fontWeight: 800 }}>请交接手机</div>
              <p>{msg}</p>
              <Button label="我已接手，开始攻击" variant="primary" onClick={() => { setPhase('battle'); setMsg('轮到玩家' + (attacker === 0 ? '一' : '二') + '开炮。'); }} />
            </div>
          ) : null}

          {started && !masked && (phase === 'battle' || phase === 'over') ? (
            <div>
              {mode === 'two' ? <p>当前攻击：玩家{attacker === 0 ? '一' : '二'}（下方是对方阵地的记录）</p> : null}
              <Grid title="攻击记录" shots={shots[mode === 'solo' ? 0 : attacker]} marks={hint !== null ? [hint] : []}
                onCell={phase === 'battle' ? fire : undefined}
                planes={phase === 'over' ? fleets[mode === 'solo' ? 0 : ((1 - attacker) as 0 | 1)] : null}
                reveal={phase === 'over'} />
              {mode === 'solo' ? (
                <p>步数 {soloStats.shots} · 命中 {soloStats.hits} · 击落 {soloStats.downs} / 3 · 命中率 {soloStats.accuracy}%</p>
              ) : (
                <p>玩家一击落 {downCount(shots[0])} / 3 · 玩家二击落 {downCount(shots[1])} / 3</p>
              )}
              {winner ? <p style={{ fontSize: 22, fontWeight: 800 }}>{winner}{phase === 'over' ? ' 上方已显示对方飞机位置。' : ''}</p> : null}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <Button label="提示建议" disabled={phase !== 'battle'} onClick={showHint} />
                <Button label="再来一局" onClick={() => (mode === 'solo' ? startSolo() : startTwo())} />
              </div>
              {mode === 'two' && phase !== 'over' ? (
                <details style={{ marginTop: 8 }}>
                  <summary>查看自己的布阵（注意遮挡）</summary>
                  <Grid title="己方布阵" shots={shots[(1 - attacker) as 0 | 1]} planes={fleets[attacker]} reveal />
                </details>
              ) : null}
            </div>
          ) : null}

          <p style={{ fontSize: 13, lineHeight: 1.7, opacity: 0.9 }}>
            每架飞机占 10 格：机头 1 格、机翼 5 格、机身 1 格、机尾 3 格，可朝上下左右四个方向，不能出界或重叠。打到空格报「空」，打到非机头部位报「伤」，打中机头报「沉」，整架飞机被击落。先击落对方全部 3 架者胜。提示只标出一个较可能有飞机的未探格，不会代点。对局自动保存在本机，刷新或离开后可继续；同机双人恢复时先遮住阵型。
          </p>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
