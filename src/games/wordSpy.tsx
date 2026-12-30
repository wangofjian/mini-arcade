import { Page, Text, Button, Select, useEffect, useState } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  ROLE_LABEL, WORD_PAIRS, defaultNames, eliminate, hideAndPass, revealWord, startWordSpy, wordFor,
  type WordSpyState,
} from '../rules/wordSpy';
import { readMatchSave, writeMatchSave } from '../rules/matchSave';
import { FIFTEEN_SAVE_KEYS, hideWordSpyOnRestore, validateWordSpySave, type WordSpySave } from '../rules/fifteenSaves';

const big = (bg: string) => ({
  minHeight: 64, width: '100%', borderRadius: 14, border: 'none', background: bg, color: '#fff', fontSize: 22, fontWeight: 800, cursor: 'pointer', padding: '10px 14px',
});
const field = { minHeight: 44, fontSize: 16, borderRadius: 8, border: '1px solid #9aa', padding: '6px 8px', boxSizing: 'border-box' as const };

export default function WordSpy() {
  const [restored] = useState<WordSpySave | null>(() => readMatchSave(FIFTEEN_SAVE_KEYS.wordSpy, validateWordSpySave));
  const [count, setCount] = useState(restored?.count ?? 5);
  const [names, setNames] = useState<string[]>(() => restored?.names ?? defaultNames(5));
  const [spies, setSpies] = useState(restored?.spies ?? 1);
  const [blanks, setBlanks] = useState(restored?.blanks ?? 0);
  const [useCustom, setUseCustom] = useState(restored?.useCustom ?? false);
  const [customA, setCustomA] = useState(restored?.customA ?? '');
  const [customB, setCustomB] = useState(restored?.customB ?? '');
  const [used, setUsed] = useState<number[]>(restored?.used ?? []);
  const [s, setS] = useState<WordSpyState | null>(() => (restored?.state ? hideWordSpyOnRestore(restored.state) : null));
  const [err, setErr] = useState('');
  const [vote, setVote] = useState<number | null>(null);
  const [seed, setSeed] = useState(restored?.seed ?? 20261230);

  useEffect(() => {
    writeMatchSave(FIFTEEN_SAVE_KEYS.wordSpy, { state: s, count, names, spies, blanks, useCustom, customA, customB, used, seed });
  }, [s, count, names, spies, blanks, useCustom, customA, customB, used, seed]);

  const changeCount = (n: number) => {
    setCount(n);
    setNames((old) => Array.from({ length: n }, (_, i) => old[i] ?? (i + 1) + '号'));
  };

  const start = () => {
    const nextSeed = (seed + 7919) >>> 0;
    setSeed(nextSeed);
    const r = startWordSpy({
      names,
      spies,
      blanks,
      seed: nextSeed,
      usedPairs: used,
      custom: useCustom ? { a: customA, b: customB } : null,
    });
    if (!r.state) { setErr(r.error ?? '无法开始'); return; }
    setErr('');
    setUsed(r.state.usedPairs);
    setVote(null);
    setS(r.state);
  };

  const backToSetup = () => { setS(null); setVote(null); };

  const controls = <Button label="回到设置" onClick={backToSetup} disabled={!s} />;

  return (
    <Page title="传手机发词" width="wide" lang="zh-Hans" summary="一部手机轮流看词的聚会推理：3 到 10 人，可设卧底与白板。看完后发言描述，投票淘汰，自动判定胜负。">
      <ImmersiveFrame layout="banded" scrollStage
        intro={<Text>手机可点「全屏游玩」。发词时请只让当前这位看屏幕，看完点隐藏再传给下一位。</Text>}
        hudStats={<span>{s ? (s.phase === 'over' ? '本局结束' : '存活 ' + s.players.filter((p) => p.alive).length + ' 人') : '设置人数与身份'}</span>}
        hudActions={controls}
        pageActions={controls}
      >
        <div style={{ width: 'min(94vw, 680px)', padding: 12, boxSizing: 'border-box', background: '#1b2a32', color: '#f4f1ea', borderRadius: 12 }}>
          {restored?.state ? <p style={{ fontSize: 12, opacity: 0.85, marginTop: 0 }}>已恢复上次本局进度（保存在本机）。词语只在当前这位点「点击查看身份」后显示。</p> : null}
          {!s ? (
            <div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <Select label="人数" value={String(count)} onChange={(v: string) => changeCount(Number(v))}
                  options={[3, 4, 5, 6, 7, 8, 9, 10].map((n) => ({ value: String(n), label: n + ' 人' }))} />
                <Select label="卧底" value={String(spies)} onChange={(v: string) => setSpies(Number(v))}
                  options={[{ value: '1', label: '1 名卧底' }, { value: '2', label: '2 名卧底' }]} />
                <Select label="白板" value={String(blanks)} onChange={(v: string) => setBlanks(Number(v))}
                  options={[{ value: '0', label: '没有白板' }, { value: '1', label: '1 名白板' }]} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 6, marginTop: 10 }}>
                {names.map((n, i) => (
                  <input key={i} aria-label={(i + 1) + ' 号名字'} value={n} maxLength={8} placeholder={(i + 1) + '号'}
                    onChange={(e) => setNames(names.map((x, k) => (k === i ? e.target.value : x)))} style={{ ...field, width: '100%' }} />
                ))}
              </div>
              <div style={{ marginTop: 10 }}>
                <label style={{ display: 'flex', gap: 8, alignItems: 'center', minHeight: 44 }}>
                  <input type="checkbox" checked={useCustom} onChange={(e) => setUseCustom(e.target.checked)} style={{ width: 22, height: 22 }} />
                  使用自定义词对（否则从 {WORD_PAIRS.length} 组内置词对里随机抽取，抽过不重复）
                </label>
                {useCustom ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    <input aria-label="自定义词一" value={customA} maxLength={10} placeholder="平民词" onChange={(e) => setCustomA(e.target.value)} style={{ ...field, width: 140 }} />
                    <input aria-label="自定义词二" value={customB} maxLength={10} placeholder="卧底词" onChange={(e) => setCustomB(e.target.value)} style={{ ...field, width: 140 }} />
                  </div>
                ) : null}
              </div>
              {err ? <p role="alert" style={{ color: '#ffb4a8' }}>{err}</p> : null}
              <button type="button" onClick={start} style={{ ...big('#0f7a6c'), marginTop: 12 }}>开始发词</button>
              <p style={{ fontSize: 13, lineHeight: 1.7, opacity: 0.9 }}>
                平民拿到同一个词，卧底拿到相近的另一个词，白板没有词。每人依次发言描述，但不能直接说出自己的词。投票出局后亮出身份。卧底全部出局时，若白板仍在场则白板胜，否则平民胜；存活卧底不少于其余存活人数时卧底胜。
              </p>
            </div>
          ) : null}

          {s && (s.phase === 'handoff' || s.phase === 'reveal') ? (
            <div style={{ textAlign: 'center' }}>
              <p>第 {s.dealIndex + 1} / {s.players.length} 位</p>
              {s.phase === 'handoff' ? (
                <>
                  <div style={{ fontSize: 30, fontWeight: 800, margin: '24px 0' }}>请把手机交给 {s.players[s.dealIndex].name}</div>
                  <p>其他人请不要看屏幕。</p>
                  <button type="button" onClick={() => setS(revealWord(s))} style={big('#5b3cc4')}>点击查看身份</button>
                </>
              ) : (
                <>
                  <div style={{ fontSize: 18, marginTop: 16 }}>{s.players[s.dealIndex].name}，你的词是</div>
                  <div style={{ fontSize: 44, fontWeight: 900, margin: '18px 0', background: '#f7f4ee', color: '#1b2a32', borderRadius: 14, padding: 18 }}>
                    {wordFor(s, s.dealIndex)}
                  </div>
                  <button type="button" onClick={() => setS(hideAndPass(s))} style={big('#0f7a6c')}>我记住了，隐藏并传给下一位</button>
                </>
              )}
            </div>
          ) : null}

          {s && s.phase === 'talk' ? (
            <div>
              <p role="status">{s.message}</p>
              <p>点选要淘汰的人，再确认。</p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 8 }}>
                {s.players.map((p, i) => (
                  <button key={i} type="button" disabled={!p.alive} aria-pressed={vote === i} onClick={() => setVote(i)}
                    style={{
                      minHeight: 56, borderRadius: 10, fontSize: 18, fontWeight: 700, cursor: p.alive ? 'pointer' : 'default',
                      border: vote === i ? '3px solid #f0c14b' : '2px solid #fff',
                      background: p.alive ? '#f7f4ee' : '#6b7a80', color: '#1b2a32', textDecoration: p.alive ? 'none' : 'line-through',
                    }}>
                    {p.name}{p.alive ? '' : ' · 出局（' + ROLE_LABEL[p.role] + '）'}
                  </button>
                ))}
              </div>
              <button type="button" disabled={vote === null} onClick={() => { if (vote !== null) { setS(eliminate(s, vote)); setVote(null); } }}
                style={{ ...big('#b42318'), marginTop: 12, opacity: vote === null ? 0.5 : 1 }}>
                确认淘汰{vote !== null ? ' ' + s.players[vote].name : ''}
              </button>
              {s.log.length ? <ul>{s.log.map((l, i) => <li key={i}>{l}</li>)}</ul> : null}
            </div>
          ) : null}

          {s && s.phase === 'over' ? (
            <div>
              <div role="status" style={{ fontSize: 34, fontWeight: 900, textAlign: 'center', margin: '12px 0' }}>{s.message}</div>
              <p>平民词：{s.civilianWord} · 卧底词：{s.spyWord}（{s.pairLabel}）</p>
              <ul>
                {s.players.map((p, i) => <li key={i}>{p.name}：{ROLE_LABEL[p.role]}{p.alive ? '' : '（已出局）'}</li>)}
              </ul>
              {s.log.length ? <ul>{s.log.map((l, i) => <li key={i}>{l}</li>)}</ul> : null}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <button type="button" onClick={start} style={{ ...big('#0f7a6c'), flex: '1 1 160px', width: 'auto' }}>再来一局</button>
                <button type="button" onClick={backToSetup} style={{ ...big('#5b3cc4'), flex: '1 1 160px', width: 'auto' }}>修改设置</button>
              </div>
            </div>
          ) : null}
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
