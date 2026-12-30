import { Page, Text, Button, Select, useEffect, useState } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  SL_CARDS, aiPickCard, aiPickTarget, beginTurn, chooseGuess, chooseTarget, createSecretLetter,
  drawForTurn, playCard, playableCards, validTargets, type SlCard, type SlMode, type SlState,
} from '../rules/secretLetter';
import { readMatchSave, writeMatchSave } from '../rules/matchSave';
import { NINE_SAVE_KEYS, hideSecretOnRestore, validateSecretLetterSave, type SecretLetterSave } from '../rules/nineSaves';

export default function SecretLetter() {
  const [restored] = useState<SecretLetterSave | null>(() => readMatchSave(NINE_SAVE_KEYS.secretLetter, validateSecretLetterSave));
  const [mode, setMode] = useState<SlMode>(restored?.mode ?? 'ai');
  const [humans, setHumans] = useState(restored?.humans ?? 2);
  const [s, setS] = useState<SlState>(() => restored ? hideSecretOnRestore(restored.state) : createSecretLetter('ai', 1, (Date.now() % 10000) + 2));

  useEffect(() => {
    writeMatchSave(NINE_SAVE_KEYS.secretLetter, { state: s, mode, humans });
  }, [s, mode, humans]);
  const [guessVal, setGuessVal] = useState<SlCard>(2);

  const restart = (m = mode) => setS(createSecretLetter(m, m === 'ai' ? 1 : humans, (Date.now() % 100000) + 5));

  useEffect(() => {
    if (s.winner !== null) return;
    const p = s.players[s.turn];
    if (!p?.ai) return;
    if (s.phase === 'turn' && s.drawn === null) {
      const t = window.setTimeout(() => setS(drawForTurn(s)), 400);
      return () => window.clearTimeout(t);
    }
    if (s.phase === 'turn' && s.drawn !== null) {
      const t = window.setTimeout(() => setS(playCard(s, aiPickCard(s))), 500);
      return () => window.clearTimeout(t);
    }
    if (s.phase === 'chooseTarget') {
      const t = window.setTimeout(() => setS(chooseTarget(s, aiPickTarget(s))), 450);
      return () => window.clearTimeout(t);
    }
    if (s.phase === 'guess') {
      const t = window.setTimeout(() => {
        const target = aiPickTarget(s);
        setS(chooseGuess(s, target, 2));
      }, 450);
      return () => window.clearTimeout(t);
    }
  }, [s]);

  const controls = (
    <>
      <Select label="模式" value={mode} onChange={(v: string) => { const m = v as SlMode; setMode(m); restart(m); }}
        options={[{ value: 'ai', label: '人对电脑' }, { value: 'pass', label: '同机传手机' }]} />
      {mode === 'pass' ? (
        <Select label="人数" value={String(humans)} onChange={(v: string) => setHumans(Number(v))}
          options={[2, 3, 4].map((n) => ({ value: String(n), label: n + ' 人' }))} />
      ) : null}
      <Button label="新开一局" onClick={() => restart()} />
    </>
  );

  const me = s.players[s.turn];

  return (
    <Page title="密信推理" width="wide" lang="zh-Hans"
      summary="情书思路简化：数字牌带效果，先集齐密信标记者胜。同机传手机或人机。效果文案原创。">
      <ImmersiveFrame layout="banded" scrollStage
        intro={<Text>手机可点「全屏游玩」。传手机查看时注意遮挡。侍女可提供保护；打出公主会出局。</Text>}
        hudStats={<span>{s.winner !== null ? s.players[s.winner].name + ' 获胜' : '第 ' + s.round + ' 轮 · ' + s.players.map((p) => p.name + p.tokens).join(' / ')}</span>}
        hudActions={controls}
        pageActions={controls}
      >
        <div style={{ width: 'min(94vw, 640px)', padding: 12, boxSizing: 'border-box', background: '#1e1b2f', color: '#f4f1ea', borderRadius: 12 }}>
          {restored ? <p style={{ fontSize: 12, opacity: 0.85 }}>已恢复上次对局（保存在本机）。</p> : null}
          <p style={{ lineHeight: 1.5 }}>{s.message}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
            {s.players.map((p, i) => (
              <div key={i} style={{ padding: '6px 8px', borderRadius: 8, background: p.alive ? '#2c2940' : '#444', minWidth: 88 }}>
                <div style={{ fontWeight: 700 }}>{p.name}{p.protected ? ' 🛡' : ''}{!p.alive ? '（出局）' : ''}</div>
                <div style={{ fontSize: 12 }}>密信 {p.tokens}/{s.tokensToWin}</div>
              </div>
            ))}
          </div>
          {s.phase === 'handoff' ? (
            <Button label={'我是 ' + me.name + '，开始回合'} onClick={() => setS(beginTurn(s))} />
          ) : null}
          {s.phase === 'turn' && !me.ai ? (
            <div>
              {s.drawn === null ? (
                <Button label="摸牌" onClick={() => setS(drawForTurn(s))} />
              ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <div>手牌：{SL_CARDS[me.hand[0]].name}（{me.hand[0]}）</div>
                  <div>摸到：{SL_CARDS[s.drawn].name}（{s.drawn}）</div>
                  {playableCards(s).map((c) => (
                    <Button key={c} label={'打出 ' + SL_CARDS[c].name} onClick={() => setS(playCard(s, c))} />
                  ))}
                </div>
              )}
            </div>
          ) : null}
          {s.phase === 'chooseTarget' && !me.ai ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {validTargets(s).map((i) => (
                <Button key={i} label={s.players[i].name} onClick={() => setS(chooseTarget(s, i))} />
              ))}
            </div>
          ) : null}
          {s.phase === 'guess' && !me.ai ? (
            <div>
              <Select label="猜点数" value={String(guessVal)} onChange={(v: string) => setGuessVal(Number(v) as SlCard)}
                options={[2, 3, 4, 5, 6, 7, 8].map((n) => ({ value: String(n), label: n + ' ' + SL_CARDS[n as SlCard].name }))} />
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                {validTargets(s).map((i) => (
                  <Button key={i} label={'猜 ' + s.players[i].name} onClick={() => setS(chooseGuess(s, i, guessVal))} />
                ))}
              </div>
            </div>
          ) : null}
          {s.lastPeek && s.lastPeek.viewer === s.turn ? (
            <p>偷看结果：{s.players[s.lastPeek.target].name} 是「{SL_CARDS[s.lastPeek.card].name}」</p>
          ) : null}
          <details style={{ marginTop: 8 }}>
            <summary>牌面效果</summary>
            {([1, 2, 3, 4, 5, 6, 7, 8] as SlCard[]).map((c) => (
              <div key={c} style={{ fontSize: 12 }}>{c} {SL_CARDS[c].name}×{SL_CARDS[c].copies}：{SL_CARDS[c].desc}</div>
            ))}
          </details>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
