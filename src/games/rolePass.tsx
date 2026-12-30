import { Page, Text, Button, Select, useEffect, useState } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  ROLE_DEFS, aliveCount, advanceNight, defaultNames, eliminate, goVote, hideAndPass,
  recommendRoles, revealRole, startRolePass, type RoleId, type RolePassState,
} from '../rules/rolePass';
import { readMatchSave, writeMatchSave } from '../rules/matchSave';
import { NINE_SAVE_KEYS, hideRoleOnRestore, validateRolePassSave, type RolePassSave } from '../rules/nineSaves';

const big = (bg: string) => ({
  minHeight: 56, width: '100%', borderRadius: 14, border: 'none', background: bg, color: '#fff',
  fontSize: 18, fontWeight: 800, cursor: 'pointer', padding: '10px 12px',
});
const field = { minHeight: 40, fontSize: 15, borderRadius: 8, border: '1px solid #9aa', padding: '6px 8px', boxSizing: 'border-box' as const };

const ALL_ROLES: RoleId[] = ['villager', 'wolf', 'seer', 'guard', 'witch', 'hunter'];

export default function RolePass() {
  const [restored] = useState<RolePassSave | null>(() => readMatchSave(NINE_SAVE_KEYS.rolePass, validateRolePassSave));
  const [count, setCount] = useState(restored?.count ?? 6);
  const [names, setNames] = useState(() => restored?.names ?? defaultNames(6));
  const [roles, setRoles] = useState<RoleId[]>(() => restored?.roles ?? recommendRoles(6));
  const [s, setS] = useState<RolePassState | null>(() => (restored?.state ? hideRoleOnRestore(restored.state) : null));
  const [err, setErr] = useState('');
  const [seed, setSeed] = useState(restored?.seed ?? 20261230);

  useEffect(() => {
    writeMatchSave(NINE_SAVE_KEYS.rolePass, { state: s, count, names, roles, seed });
  }, [s, count, names, roles, seed]);

  const changeCount = (n: number) => {
    setCount(n);
    setNames((old) => Array.from({ length: n }, (_, i) => old[i] ?? (i + 1) + '号'));
    setRoles(recommendRoles(n));
  };

  const start = () => {
    const nextSeed = (seed + 7919) >>> 0;
    setSeed(nextSeed);
    const r = startRolePass(names, roles, nextSeed);
    if (!r.state) { setErr(r.error ?? '无法开始'); return; }
    setErr('');
    setS(r.state);
  };

  const controls = <Button label="回到设置" onClick={() => setS(null)} disabled={!s} />;

  return (
    <Page title="传手机发身份" width="wide" lang="zh-Hans"
      summary="一夜狼 / 狼人杀思路的离线发身份与流程助手：4–10 人，传手机看身份，法官按提示推进夜晚与白天投票。不做实时语音。">
      <ImmersiveFrame layout="banded" scrollStage
        intro={<Text>手机可点「全屏游玩」。查看身份时请只让当前玩家看屏幕。身份与流程文案为原创称呼。</Text>}
        hudStats={<span>{s ? (s.phase === 'over' ? '本局结束' : '第 ' + s.day + ' 天 · 存活 ' + aliveCount(s) + ' 人') : '设置人数与身份'}</span>}
        hudActions={controls}
        pageActions={controls}
      >
        <div style={{ width: 'min(94vw, 680px)', padding: 12, boxSizing: 'border-box', background: '#1b2430', color: '#f4f1ea', borderRadius: 12 }}>
          {restored?.state ? <p style={{ fontSize: 12, opacity: 0.85, marginTop: 0 }}>已恢复上次本局进度（保存在本机）。身份只在当前玩家点「查看身份」后显示。</p> : null}
          {!s ? (
            <div>
              <Select label="人数" value={String(count)} onChange={(v: string) => changeCount(Number(v))}
                options={[4, 5, 6, 7, 8, 9, 10].map((n) => ({ value: String(n), label: n + ' 人' }))} />
              <div style={{ marginTop: 10 }}>
                {names.map((name, i) => (
                  <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                    <input aria-label={'玩家' + (i + 1)} style={{ ...field, flex: '1 1 120px' }} value={name}
                      onChange={(e) => setNames((arr) => arr.map((x, j) => (j === i ? e.target.value : x)))} />
                    <select aria-label={'身份' + (i + 1)} style={{ ...field, flex: '1 1 100px' }} value={roles[i]}
                      onChange={(e) => setRoles((arr) => arr.map((x, j) => (j === i ? e.target.value as RoleId : x)))}>
                      {ALL_ROLES.map((r) => <option key={r} value={r}>{ROLE_DEFS[r].label}</option>)}
                    </select>
                  </div>
                ))}
              </div>
              <Button label="用推荐配置" onClick={() => setRoles(recommendRoles(count))} />
              <div style={{ height: 8 }} />
              <button type="button" style={big('#2f6fed')} onClick={start}>开始发身份</button>
              {err ? <p style={{ color: '#ffb4a8' }}>{err}</p> : null}
              <p style={{ opacity: 0.85, fontSize: 13, lineHeight: 1.5 }}>推荐配置会按人数自动加狼人与特殊身份。可再手改。夜晚只提示顺序，击倒与药由法官口头执行。</p>
            </div>
          ) : (
            <div>
              <p style={{ lineHeight: 1.55 }}>{s.message}</p>
              {s.phase === 'handoff' ? (
                <button type="button" style={big('#2f6fed')} onClick={() => setS(revealRole(s))}>查看身份</button>
              ) : null}
              {s.phase === 'reveal' ? (
                <button type="button" style={big('#5a6570')} onClick={() => setS(hideAndPass(s))}>隐藏并传给下一位</button>
              ) : null}
              {s.phase === 'night' ? (
                <button type="button" style={big('#6b4cff')} onClick={() => setS(advanceNight(s))}>下一步夜间提示</button>
              ) : null}
              {s.phase === 'day' ? (
                <button type="button" style={big('#c47b0a')} onClick={() => setS(goVote(s))}>进入投票</button>
              ) : null}
              {s.phase === 'vote' ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {s.players.map((p, i) => p.alive ? (
                    <button key={i} type="button" style={{ ...big('#b33b3b'), width: 'auto', minWidth: 96 }}
                      onClick={() => setS(eliminate(s, i))}>淘汰 {p.name}</button>
                  ) : null)}
                </div>
              ) : null}
              {s.phase === 'over' ? (
                <button type="button" style={big('#2f6fed')} onClick={() => setS(null)}>再来一局</button>
              ) : null}
              <div style={{ marginTop: 12, fontSize: 13, opacity: 0.9 }}>
                <div>存活：{s.players.filter((p) => p.alive).map((p) => p.name).join('、') || '无'}</div>
                {s.log.slice(-6).map((line, i) => <div key={i}>· {line}</div>)}
              </div>
            </div>
          )}
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
