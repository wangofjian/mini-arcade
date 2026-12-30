import { Page, Text, Button, Select, useEffect, useState } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  KIND_LABEL, PROMPT_PACKS, createPrompt, drawPrompt, packOf, remainingCount, setMode, setPack, setPlayers, swapPrompt,
  type PackId, type PromptMode, type PromptState,
} from '../rules/partyPrompt';
import { readMatchSave, writeMatchSave } from '../rules/matchSave';
import { FIFTEEN_SAVE_KEYS, validatePartyPromptSave, type PartyPromptSave } from '../rules/fifteenSaves';

const bigBtn = (bg: string) => ({
  minHeight: 64, flex: '1 1 140px', borderRadius: 14, border: 'none', background: bg, color: '#fff', fontSize: 22, fontWeight: 800, cursor: 'pointer', padding: '10px 14px',
});

export default function PartyPrompt() {
  const [restored] = useState<PartyPromptSave | null>(() => readMatchSave(FIFTEEN_SAVE_KEYS.partyPrompt, validatePartyPromptSave));
  const [s, setS] = useState<PromptState>(() => restored?.state ?? createPrompt((Date.now() % 1000000) + 7));
  const [namesText, setNamesText] = useState(restored?.namesText ?? '');

  useEffect(() => {
    writeMatchSave(FIFTEEN_SAVE_KEYS.partyPrompt, { state: s, namesText });
  }, [s, namesText]);

  const applyNames = () => {
    const list = namesText.split(/[\s,，、]+/).map((x) => x.trim()).filter(Boolean);
    setS(setPlayers(s, list));
  };

  const hasPlayers = s.players.length > 0;
  const pack = packOf(s.pack);

  const controls = (
    <>
      <Select label="题库" value={s.pack} onChange={(v: string) => setS(setPack(s, v as PackId))}
        options={PROMPT_PACKS.map((p) => ({ value: p.id, label: p.label }))} />
      <Select label="类型" value={s.mode} onChange={(v: string) => setS(setMode(s, v as PromptMode))}
        options={[{ value: 'truth', label: '真心话' }, { value: 'dare', label: '大冒险' }, { value: 'random', label: '随机抽题' }]} />
    </>
  );

  return (
    <Page title="聚会抽题器" width="wide" lang="zh-Hans" summary="真心话、大冒险或随机抽题。四套原创题库：朋友聚会、家庭亲子、情侣约会、团建破冰。抽过不重复，可按名单轮流。">
      <ImmersiveFrame layout="banded" scrollStage
        intro={<Text>手机可点「全屏游玩」，把手机传给下一位。大字显示题目，抽过的题在这一副抽完前不会重复。</Text>}
        hudStats={<span>{pack.label} · 剩 {remainingCount(s)} / {s.deckSize} 题</span>}
        hudActions={controls}
        pageActions={controls}
      >
        <div style={{ width: 'min(94vw, 680px)', padding: 12, boxSizing: 'border-box', background: '#1b2a32', color: '#f4f1ea', borderRadius: 12 }}>
          {restored ? <p style={{ fontSize: 12, opacity: 0.85, marginTop: 0 }}>已恢复上次抽题进度、已抽记录与名单（保存在本机）。</p> : null}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 6 }}><Button label="重新开始" onClick={() => { setS(createPrompt((Date.now() % 1000000) + 7)); setNamesText(''); }} /></div>
          {hasPlayers ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }} aria-label="玩家轮流">
              {s.players.map((p, i) => (
                <span key={i} style={{
                  padding: '8px 12px', borderRadius: 999, fontSize: 16, fontWeight: 700,
                  background: i === s.turn ? '#f0c14b' : '#2f4650', color: i === s.turn ? '#1b2a32' : '#f4f1ea',
                  outline: i === s.turn ? '3px solid #fff' : 'none',
                }}>{p}</span>
              ))}
            </div>
          ) : null}

          <div aria-live="polite" style={{
            minHeight: 180, borderRadius: 14, padding: 18, boxSizing: 'border-box', background: '#f7f4ee', color: '#1b2a32',
            display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 10,
          }}>
            {s.current ? (
              <>
                <div style={{ fontSize: 16, fontWeight: 700, color: s.current.kind === 'truth' ? '#0f7a6c' : '#b42318' }}>
                  {KIND_LABEL[s.current.kind]}{hasPlayers ? ' · 轮到 ' + s.players[s.turn] : ''}
                </div>
                <div style={{ fontSize: 28, lineHeight: 1.45, fontWeight: 800 }}>{s.current.text}</div>
              </>
            ) : (
              <div style={{ fontSize: 24, fontWeight: 700 }}>点「抽一题」开始</div>
            )}
            {s.reshuffled ? <div role="status" style={{ fontSize: 15, color: '#8a5a00' }}>这一副已经抽完，已自动重新洗牌。</div> : null}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 12 }}>
            <button type="button" onClick={() => setS(drawPrompt(s))} style={bigBtn('#0f7a6c')}>{hasPlayers && s.started ? '下一位，抽一题' : '抽一题'}</button>
            <button type="button" onClick={() => setS(swapPrompt(s))} disabled={!s.current}
              style={{ ...bigBtn('#5b3cc4'), opacity: s.current ? 1 : 0.5 }}>换一题</button>
          </div>
          <p style={{ fontSize: 14, opacity: 0.9 }}>「换一题」只换题，不换人。本副剩余 {remainingCount(s)} 题。</p>

          <div style={{ marginTop: 8 }}>
            <label htmlFor="pp-names" style={{ display: 'block', marginBottom: 4 }}>玩家名单（可选，用空格或逗号分隔）</label>
            <textarea id="pp-names" value={namesText} onChange={(e) => setNamesText(e.target.value)} rows={2}
              style={{ width: '100%', boxSizing: 'border-box', fontSize: 16, borderRadius: 8, padding: 8 }} placeholder="例如：小明 小红 小刚" />
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
              <Button label="使用名单" onClick={applyNames} />
              <Button label="清空名单" onClick={() => { setNamesText(''); setS(setPlayers(s, [])); }} />
            </div>
          </div>

          <p style={{ fontSize: 13, lineHeight: 1.7, opacity: 0.9 }}>
            题库全部原创，内容健康，不含饮酒或危险任务；不想做的题目可以直接换一题或跳过。抽题进度、已抽记录与名单自动保存在本机，刷新或离开后可继续；点「重新开始」清空。
          </p>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
