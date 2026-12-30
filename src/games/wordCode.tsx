import { Page, Text, Button, Select, useEffect, useState } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  campLabel, createWordCode, endGuessTurn, guessCell, submitClue, type Camp, type WordCodeState,
} from '../rules/wordCode';
import { readMatchSave, writeMatchSave } from '../rules/matchSave';
import { NINE_SAVE_KEYS, validateWordCodeSave, type WordCodeSave } from '../rules/nineSaves';

const campColor: Record<Camp, string> = {
  red: '#c0392b', blue: '#2471a3', neutral: '#7f8c8d', assassin: '#1a1a1a',
};

export default function WordCode() {
  const [restored] = useState<WordCodeSave | null>(() => readMatchSave(NINE_SAVE_KEYS.wordCode, validateWordCodeSave));
  const [starter, setStarter] = useState<'red' | 'blue'>(restored?.starter ?? 'red');
  const [s, setS] = useState<WordCodeState | null>(restored?.state ?? null);
  const [clue, setClue] = useState('');
  const [count, setCount] = useState(2);
  // 恢复时若轮到队长，先遮住颜色图，等队长接手再显示
  const [cover, setCover] = useState(!!restored?.state && restored.state.phase === 'captain');

  useEffect(() => {
    writeMatchSave(NINE_SAVE_KEYS.wordCode, { state: s, starter });
  }, [s, starter]);

  const restart = () => {
    setS(createWordCode((Date.now() % 100000) + 3, starter));
    setClue('');
    setCover(false);
  };

  const controls = (
    <>
      <Button label="新开一局" onClick={restart} />
      {s && s.phase === 'captain' ? <Button label={cover ? '显示颜色图' : '遮住颜色图'} onClick={() => setCover((v) => !v)} /> : null}
    </>
  );

  return (
    <Page title="词语暗号" width="wide" lang="zh-Hans"
      summary="行动代号思路的同机传手机：5×5 词板，红蓝队长给线索，队员猜词。猜到刺客立即失败。原创中文词库。">
      <ImmersiveFrame layout="banded" scrollStage
        intro={<Text>手机可点「全屏游玩」。队长看颜色图时请遮罩或避开队员；队员猜词时不要让队长代点。</Text>}
        hudStats={<span>{s ? (s.winner ? campLabel(s.winner) + '胜' : campLabel(s.turn) + '行动 · 红' + s.redLeft + ' 蓝' + s.blueLeft) : '未开局'}</span>}
        hudActions={controls}
        pageActions={controls}
      >
        <div style={{ width: 'min(96vw, 520px)', padding: 10, boxSizing: 'border-box', background: '#15202b', color: '#f4f1ea', borderRadius: 12 }}>
          {restored?.state ? <p style={{ fontSize: 12, opacity: 0.85, marginTop: 0 }}>已恢复上次词板与进度（保存在本机）。</p> : null}
          {!s ? (
            <div>
              <Select label="先手" value={starter} onChange={(v: string) => setStarter(v as 'red' | 'blue')}
                options={[{ value: 'red', label: '红方先手（9 词）' }, { value: 'blue', label: '蓝方先手（9 词）' }]} />
              <div style={{ height: 8 }} />
              <Button label="开始" onClick={restart} />
              <p style={{ fontSize: 13, lineHeight: 1.5, opacity: 0.9 }}>规则：队长给出一个线索词和数量；队员点开词语。点到己方继续，点到中立或对方结束回合，点到刺客立即负。</p>
            </div>
          ) : (
            <div>
              <p style={{ lineHeight: 1.5 }}>{s.message}</p>
              {s.phase === 'captain' ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                  <input aria-label="线索" value={clue} onChange={(e) => setClue(e.target.value)}
                    placeholder="线索词" style={{ flex: '1 1 120px', minHeight: 40, borderRadius: 8, border: '1px solid #9aa', padding: '6px 8px' }} />
                  <Select label="数量" value={String(count)} onChange={(v: string) => setCount(Number(v))}
                    options={[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({ value: String(n), label: String(n) }))} />
                  <Button label="写下线索并交给队员" onClick={() => { setS(submitClue(s, clue, count)); setCover(false); }} />
                </div>
              ) : null}
              {s.phase === 'guess' ? (
                <div style={{ marginBottom: 8 }}>
                  <div>线索：<b>{s.clue}</b>（{s.clueCount}）· 剩余可猜 {s.guessesLeft}</div>
                  <Button label="结束回合" onClick={() => setS(endGuessTurn(s))} />
                </div>
              ) : null}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 4 }}>
                {s.grid.map((cell, i) => {
                  const showKey = s.showKey && !cover && (s.phase === 'captain' || s.phase === 'over');
                  const bg = cell.revealed || showKey ? campColor[cell.camp] : '#dfe6e9';
                  const fg = cell.revealed || showKey ? '#fff' : '#1b2a32';
                  return (
                    <button key={i} type="button" disabled={s.phase !== 'guess' || cell.revealed || !!s.winner}
                      onClick={() => setS(guessCell(s, i))}
                      style={{
                        minHeight: 52, borderRadius: 8, border: '1px solid #333', background: bg, color: fg,
                        fontSize: 12, fontWeight: 700, padding: 4, wordBreak: 'break-all', cursor: s.phase === 'guess' && !cell.revealed ? 'pointer' : 'default',
                      }}>
                      {cell.word}
                    </button>
                  );
                })}
              </div>
              {cover && s.phase === 'captain' ? (
                <div style={{ marginTop: 8, padding: 16, background: '#000', borderRadius: 8, textAlign: 'center' }}>颜色图已遮住，交给队长后再显示。</div>
              ) : null}
            </div>
          )}
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
