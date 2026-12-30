import { Page, Text, Button, Select, useEffect, useState } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  BP_FACES, aiChoosePlay, aiShouldChallenge, beginView, challengeClaim, createBluffPlay,
  playClaim, trustClaim, type BpMode, type BpState,
} from '../rules/bluffPlay';
import { readMatchSave, writeMatchSave } from '../rules/matchSave';
import { NINE_SAVE_KEYS, hideBluffOnRestore, validateBluffSave, type BluffSave } from '../rules/nineSaves';

export default function BluffPlay() {
  const [restored] = useState<BluffSave | null>(() => readMatchSave(NINE_SAVE_KEYS.bluffPlay, validateBluffSave));
  const [mode, setMode] = useState<BpMode>(restored?.mode ?? 'ai');
  const [humans, setHumans] = useState(restored?.humans ?? 2);
  const [s, setS] = useState<BpState>(() => restored ? hideBluffOnRestore(restored.state) : createBluffPlay('ai', 1, (Date.now() % 10000) + 1));

  useEffect(() => {
    writeMatchSave(NINE_SAVE_KEYS.bluffPlay, { state: s, mode, humans });
  }, [s, mode, humans]);
  const [picked, setPicked] = useState<number[]>([]);

  const restart = (m = mode) => {
    setS(createBluffPlay(m, m === 'ai' ? 1 : humans, (Date.now() % 100000) + 7));
    setPicked([]);
  };

  useEffect(() => {
    if (s.winner !== null) return;
    const p = s.players[s.turn];
    if (s.phase === 'view' && p.ai) {
      const t = window.setTimeout(() => {
        const idxs = aiChoosePlay(s);
        setS(playClaim(s, idxs));
      }, 500);
      return () => window.clearTimeout(t);
    }
    if (s.phase === 'react' && s.reactor !== null && s.players[s.reactor].ai) {
      const t = window.setTimeout(() => {
        setS(aiShouldChallenge(s) ? challengeClaim(s) : trustClaim(s));
      }, 600);
      return () => window.clearTimeout(t);
    }
  }, [s]);

  const controls = (
    <>
      <Select label="模式" value={mode} onChange={(v: string) => { const m = v as BpMode; setMode(m); restart(m); }}
        options={[{ value: 'ai', label: '人对电脑' }, { value: 'pass', label: '同机传手机' }]} />
      {mode === 'pass' ? (
        <Select label="人数" value={String(humans)} onChange={(v: string) => setHumans(Number(v))}
          options={[2, 3, 4].map((n) => ({ value: String(n), label: n + ' 人' }))} />
      ) : null}
      <Button label="新开一局" onClick={() => restart()} />
    </>
  );

  const hand = s.players[s.turn]?.hand ?? [];

  return (
    <Page title="质疑出牌" width="wide" lang="zh-Hans"
      summary="骗子酒馆思路简化：声明打出目标牌，下家相信或质疑。空牌可冒充目标。无饮酒，用生命值淘汰。">
      <ImmersiveFrame layout="banded" scrollStage
        intro={<Text>手机可点「全屏游玩」。传手机时先隐藏手牌。空牌可冒充本局目标牌。</Text>}
        hudStats={<span>目标 {BP_FACES[s.target]} · {s.winner !== null ? s.players[s.winner].name + ' 获胜' : s.players.map((p) => p.name + p.lives).join(' ')}</span>}
        hudActions={controls}
        pageActions={controls}
      >
        <div style={{ width: 'min(94vw, 640px)', padding: 12, boxSizing: 'border-box', background: '#241a16', color: '#f8f1e7', borderRadius: 12 }}>
          {restored ? <p style={{ fontSize: 12, opacity: 0.85 }}>已恢复上次对局（保存在本机）。</p> : null}
          <p style={{ lineHeight: 1.5 }}>{s.message}</p>
          {s.phase === 'handoff' ? (
            <Button label={'我是 ' + s.players[s.turn].name + '，查看手牌'} onClick={() => setS(beginView(s))} />
          ) : null}
          {(s.phase === 'view' || s.phase === 'play') && !s.players[s.turn].ai ? (
            <div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {hand.map((c, i) => (
                  <button key={i} type="button" onClick={() => setPicked((old) => old.includes(i) ? old.filter((x) => x !== i) : old.length >= 3 ? old : [...old, i])}
                    style={{
                      minWidth: 64, minHeight: 72, borderRadius: 8, border: picked.includes(i) ? '3px solid #f1c40f' : '1px solid #888',
                      background: '#3d2b1f', color: '#fff', fontWeight: 700,
                    }}>{BP_FACES[c]}</button>
                ))}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                <Button label="声明打出（目标牌）" onClick={() => { setS(playClaim(s, picked)); setPicked([]); }} />
              </div>
            </div>
          ) : null}
          {s.phase === 'react' && s.reactor !== null && !s.players[s.reactor].ai ? (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Button label="相信" onClick={() => setS(trustClaim(s))} />
              <Button label="质疑" onClick={() => setS(challengeClaim(s))} />
            </div>
          ) : null}
          {s.lastReveal ? (
            <p style={{ fontSize: 13 }}>上次翻开：{s.lastReveal.cards.map((c) => BP_FACES[c]).join('、')}（{s.lastReveal.truth ? '成立' : '有假'}）</p>
          ) : null}
          {s.log.slice(-5).map((line, i) => <div key={i} style={{ fontSize: 12, opacity: 0.85 }}>· {line}</div>)}
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
