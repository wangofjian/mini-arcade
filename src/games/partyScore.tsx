import { Page, Text, Button, useEffect, useState } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  MAX_PLAYERS, MIN_PLAYERS, QUICK_DELTAS, addPlayer, applyBatch, applyDelta, clearScores, createPartyScore,
  formatLogTime, loadPartyScore, newGame, pushUndo, ranking, removePlayer, renamePlayer, savePartyScore,
  type PartyScoreState,
} from '../rules/partyScore';

const inputStyle = { minHeight: 44, fontSize: 16, borderRadius: 8, border: '1px solid #9aa', padding: '6px 8px', boxSizing: 'border-box' as const, width: '100%' };
const rowBtn = { minHeight: 44, minWidth: 44, borderRadius: 8, border: '1px solid #cbd5d1', background: '#f7f4ee', color: '#1b2a32', fontSize: 16, fontWeight: 700, cursor: 'pointer', padding: '4px 10px' };

export default function PartyScore() {
  const [loaded] = useState(() => loadPartyScore());
  const [s, setS] = useState<PartyScoreState>(() => loaded?.state ?? createPartyScore());
  const [undo, setUndo] = useState<PartyScoreState[]>(() => loaded?.undo ?? []);
  const [selected, setSelected] = useState<number | null>(null);
  const [custom, setCustom] = useState('');
  const [batch, setBatch] = useState<Record<number, string>>({});
  const [batchMode, setBatchMode] = useState(false);
  const [newName, setNewName] = useState('');
  const [msg, setMsg] = useState(loaded ? '已恢复本机保存的记分。' : '');
  const [storageOk, setStorageOk] = useState(true);

  useEffect(() => {
    setStorageOk(savePartyScore({ state: s, undo }));
  }, [s, undo]);

  const commit = (next: PartyScoreState, note?: string) => {
    if (next === s) {
      if (note) setMsg(note);
      return;
    }
    setUndo((u) => pushUndo(u, s));
    setS(next);
    if (note) setMsg(note);
  };

  const sel = s.players.find((p) => p.id === selected) ?? null;

  const quick = (d: number) => {
    if (!sel) { setMsg('先点一位玩家，再按分值。'); return; }
    commit(applyDelta(s, sel.id, d));
  };

  const customApply = (sign: 1 | -1) => {
    const n = Number(custom);
    if (!sel) { setMsg('先点一位玩家，再输入分值。'); return; }
    if (!Number.isInteger(n) || n <= 0) { setMsg('自定义分值请输入正整数。'); return; }
    commit(applyDelta(s, sel.id, sign * n));
    setCustom('');
  };

  const settleBatch = () => {
    const deltas: Record<number, number> = {};
    for (const p of s.players) {
      const raw = (batch[p.id] ?? '').trim();
      if (!raw) continue;
      const n = Number(raw);
      if (!Number.isInteger(n)) { setMsg('同时结算的分值需为整数，可以是负数。'); return; }
      deltas[p.id] = n;
    }
    const next = applyBatch(s, deltas);
    if (next === s) { setMsg('请至少给一位玩家填入非零分值。'); return; }
    commit(next, '已同时结算本轮。');
    setBatch({});
  };

  const doUndo = () => {
    if (undo.length === 0) { setMsg('没有可撤销的操作。'); return; }
    const prev = undo[undo.length - 1];
    setUndo(undo.slice(0, -1));
    setS(prev);
    setMsg('已撤销上一步。');
  };

  const ranks = ranking(s);
  const logs = s.logs.slice().reverse();

  const controls = (
    <>
      <Button label="撤销上一步" disabled={undo.length === 0} onClick={doUndo} />
      <Button label="清空分数" onClick={() => commit(clearScores(s), '已清空分数，名单保留。')} />
      <Button label="开新局" onClick={() => commit(newGame(s), '已开新局，名单保留。')} />
    </>
  );

  return (
    <Page title="聚会计分板" width="wide" lang="zh-Hans" summary="2 到 12 人的离线记分板：快捷加减分、多人同时结算、撤销、流水与实时排行，本机自动保存。">
      <ImmersiveFrame layout="banded" scrollStage
        intro={<Text>手机可点「全屏游玩」。先点一位玩家，再按快捷分值；也可切换到多人同时结算。</Text>}
        hudStats={<span>第 {s.game} 局 · 第 {s.round} 轮 · {s.players.length} 人</span>}
        hudActions={controls}
        pageActions={controls}
      >
        <div style={{ width: 'min(94vw, 760px)', padding: 12, boxSizing: 'border-box', background: '#1b2a32', color: '#f4f1ea', borderRadius: 12 }}>
          <p role="status">{msg || '点一位玩家选中，再用下方按钮加减分。'}</p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 8 }}>
            {s.players.map((p) => {
              const on = selected === p.id;
              return (
                <div key={p.id} style={{ background: on ? '#f0c14b' : '#f7f4ee', color: '#1b2a32', borderRadius: 10, padding: 8 }}>
                  <button type="button" aria-pressed={on} onClick={() => setSelected(on ? null : p.id)}
                    style={{ width: '100%', minHeight: 44, border: 'none', background: 'transparent', color: '#1b2a32', cursor: 'pointer', textAlign: 'left' }}>
                    <div style={{ fontSize: 15, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</div>
                    <div style={{ fontSize: 28, fontWeight: 800 }}>{p.score}</div>
                  </button>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <input aria-label={'修改 ' + p.name + ' 的名字'} defaultValue={p.name} maxLength={8}
                      onBlur={(e) => { const n = renamePlayer(s, p.id, e.target.value); if (n !== s) commit(n); e.target.value = n.players.find((x) => x.id === p.id)?.name ?? p.name; }}
                      style={{ ...inputStyle, minHeight: 40, fontSize: 14, flex: 1, minWidth: 0 }} />
                    <button type="button" aria-label={'移除 ' + p.name} disabled={s.players.length <= MIN_PLAYERS}
                      onClick={() => { commit(removePlayer(s, p.id), '已移除 ' + p.name + '。'); if (selected === p.id) setSelected(null); }}
                      style={{ ...rowBtn, minHeight: 40, opacity: s.players.length <= MIN_PLAYERS ? 0.4 : 1 }}>×</button>
                  </div>
                  {batchMode ? (
                    <input aria-label={p.name + ' 本轮分值'} inputMode="numeric" placeholder="本轮 ±分" value={batch[p.id] ?? ''}
                      onChange={(e) => setBatch({ ...batch, [p.id]: e.target.value })}
                      style={{ ...inputStyle, marginTop: 4 }} />
                  ) : null}
                </div>
              );
            })}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10, alignItems: 'center' }}>
            <input aria-label="新玩家名字" placeholder="新玩家名字" maxLength={8} value={newName} onChange={(e) => setNewName(e.target.value)}
              style={{ ...inputStyle, width: 140 }} />
            <Button label="添加玩家" disabled={s.players.length >= MAX_PLAYERS} onClick={() => { commit(addPlayer(s, newName)); setNewName(''); }} />
            <span style={{ fontSize: 13, opacity: 0.85 }}>{MIN_PLAYERS}–{MAX_PLAYERS} 人</span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
            <Button label={batchMode ? '切到单人加减' : '切到多人同时结算'} onClick={() => setBatchMode(!batchMode)} />
          </div>

          {batchMode ? (
            <div style={{ marginTop: 8 }}>
              <p>在每位玩家卡片里填本轮分值（可正可负），再点结算。</p>
              <Button label="本局多人同时结算" variant="primary" onClick={settleBatch} />
            </div>
          ) : (
            <div style={{ marginTop: 8 }}>
              <p>当前选中：{sel ? sel.name : '未选择'}</p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                {QUICK_DELTAS.map((d) => (
                  <button key={d} type="button" onClick={() => quick(d)} style={{ ...rowBtn, minHeight: 48, fontSize: 18, background: d > 0 ? '#d9f2e3' : '#f8dcdc' }}>
                    {d > 0 ? '+' + d : d}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8, alignItems: 'center' }}>
                <input aria-label="自定义分值" inputMode="numeric" placeholder="自定义分值" value={custom} onChange={(e) => setCustom(e.target.value)}
                  style={{ ...inputStyle, width: 120 }} />
                <button type="button" onClick={() => customApply(1)} style={{ ...rowBtn, background: '#d9f2e3' }}>加上</button>
                <button type="button" onClick={() => customApply(-1)} style={{ ...rowBtn, background: '#f8dcdc' }}>减去</button>
              </div>
            </div>
          )}

          <h3 style={{ marginBottom: 6 }}>实时排行</h3>
          <ol style={{ margin: 0, paddingLeft: 24 }}>
            {ranks.map((p) => <li key={p.id}>第 {p.rank} 名 · {p.name} · {p.score} 分</li>)}
          </ol>

          <h3 style={{ marginBottom: 6 }}>历史流水</h3>
          {logs.length === 0 ? <p>还没有记录。</p> : (
            <ul style={{ margin: 0, paddingLeft: 18, maxHeight: 260, overflow: 'auto', fontSize: 14 }}>
              {logs.map((l) => (
                <li key={l.id}>{formatLogTime(l.at)} · 第{l.game}局{l.kind === 'score' || l.kind === 'batch' ? ' 第' + l.round + '轮' : ''} · {l.text}</li>
              ))}
            </ul>
          )}
          <p style={{ fontSize: 13, lineHeight: 1.7, opacity: 0.9 }}>
            名单、分数和流水保存在本机 localStorage 键 party-score-save，不跨设备同步。{storageOk ? '' : '当前浏览器存储不可用，刷新后不会保留。'}
            清空分数与开新局都保留名单，也可以撤销。
          </p>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
