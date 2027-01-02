import {
  Button,
  Page,
  Text,
  useEffect,
  useRef,
  useState,
  useGrokTheme,
  type CSSProperties,
} from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  SGS_CARD_META,
  SGS_EQUIP_SLOTS,
  SGS_EQUIP_SLOT_LABEL,
  SGS_FACTION_LABEL,
  SGS_GENERALS,
  attackRange,
  canPlaySgsCard,
  canUseAsDodge,
  canUseEquipAsWushengSlash,
  cardLabel,
  createSgsMatch,
  discardSgsCard,
  endSgsPlayPhase,
  getDistanceDetail,
  getPlayerRoleLabel,
  getTargetInvalidReason,
  handLimit,
  hasAnySlashCard,
  isRedSuit,
  loadSgsState,
  maxSlashesPerTurn,
  playSgsCard,
  rankText,
  resolveGuanxing,
  resolveSgsCardPick,
  resolveSgsWuguPick,
  respondSgsPrompt,
  saveSgsState,
  stepAiSgsAction,
  stepAiSgsTurn,
  suitText,
  useSgsActiveSkill,
  type SgsCard,
  type SgsCardZonePick,
  type SgsEquipSlot,
  type SgsFaction,
  type SgsMode,
  type SgsPlayer,
  type SgsState,
} from '../rules/sanguosha';
import { SgsPortrait } from './sanguoshaPortraits';

const FACTION_COLOR: Record<SgsFaction, string> = {
  wei: '#2563eb',
  shu: '#dc2626',
  wu: '#059669',
  qun: '#7c3aed',
};

const MODE_LABEL: Record<SgsMode, string> = {
  five: '五人身份局',
  eight: '八人身份局',
  '3v3': '3v3 阵营战',
  duel: '1v1 单挑',
};

const SPEED_STORAGE_KEY = 'sanguosha-speed';
const INTERVAL_OPTIONS = [1, 2, 3, 4, 5] as const;

interface SpeedPref {
  mode: 'fast' | 'normal';
  intervalSec: 1 | 2 | 3 | 4 | 5;
}

function loadSpeedPref(): SpeedPref {
  try {
    if (typeof localStorage === 'undefined') return { mode: 'normal', intervalSec: 2 };
    const raw = localStorage.getItem(SPEED_STORAGE_KEY);
    if (!raw) return { mode: 'normal', intervalSec: 2 };
    const parsed = JSON.parse(raw) as Partial<SpeedPref>;
    const mode = parsed.mode === 'fast' ? 'fast' : 'normal';
    const sec = parsed.intervalSec;
    const intervalSec = sec === 1 || sec === 2 || sec === 3 || sec === 4 || sec === 5 ? sec : 2;
    return { mode, intervalSec };
  } catch {
    return { mode: 'normal', intervalSec: 2 };
  }
}

function saveSpeedPref(pref: SpeedPref): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(SPEED_STORAGE_KEY, JSON.stringify(pref));
  } catch {
    // ignore storage errors
  }
}

const SLOT_META: Record<SgsEquipSlot, { icon: string; emptyLabel: string }> = {
  weapon: { icon: '⚔', emptyLabel: '武器' },
  armor: { icon: '🛡', emptyLabel: '防具' },
  atkHorse: { icon: '🐎', emptyLabel: '-1马' },
  defHorse: { icon: '🐎', emptyLabel: '+1马' },
};

function formatEquipShort(slot: SgsEquipSlot, card: SgsCard): string {
  if (card.kind === 'crossbow') return '连弩(1)';
  if (card.kind === 'blade') return '青龙刀(3)';
  const name = SGS_CARD_META[card.kind].name;
  if (slot === 'weapon') {
    const r = SGS_CARD_META[card.kind].range ?? 1;
    return `${name}(${r})`;
  }
  if (slot === 'atkHorse') return `${name} -1`;
  if (slot === 'defHorse') return `${name} +1`;
  return name;
}

const SGS_CATEGORY_LABEL: Record<string, string> = { basic: '基本牌', trick: '锦囊牌', delay: '延时锦囊', equip: '装备牌' };
const SGS_SLOT_ICON: Record<SgsEquipSlot, string> = { weapon: '⚔', armor: '🛡', atkHorse: '🐎', defHorse: '🐎' };

function ZonePickPanel({
  target,
  includeJudges,
  cardBg,
  onPick,
}: {
  target: SgsPlayer;
  includeJudges: boolean;
  cardBg: string;
  onPick: (pick: SgsCardZonePick) => void;
}) {
  const theme = useGrokTheme();
  const baseBtn: CSSProperties = {
    minWidth: 64,
    minHeight: 58,
    padding: '6px 8px',
    borderRadius: 8,
    cursor: 'pointer',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    fontSize: 12,
    fontWeight: 600,
  };
  const zoneTitle: CSSProperties = { fontSize: 12, fontWeight: 700, color: theme.text.secondary, marginBottom: 4 };
  const row: CSSProperties = { display: 'flex', gap: 6, flexWrap: 'wrap' };
  const equips = SGS_EQUIP_SLOTS.filter((slot) => target.equip[slot]);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div>
        <div style={zoneTitle}>手牌区（背面暗牌，共 {target.hand.length} 张）</div>
        <div style={row}>
          {target.hand.length === 0 ? <span style={{ fontSize: 12, color: theme.text.tertiary }}>无手牌</span> : null}
          {target.hand.map((_, i) => (
            <button
              key={`hand-${i}`}
              type="button"
              aria-label={`选择第 ${i + 1} 张手牌（背面）`}
              onClick={() => onPick({ zone: 'hand', index: i })}
              style={{
                ...baseBtn,
                border: '1px solid #c7a15a',
                background: 'repeating-linear-gradient(45deg, #7c2d12 0 6px, #9a3412 6px 12px)',
                color: '#fde68a',
              }}
            >
              <span style={{ fontSize: 20, lineHeight: 1 }}>🂠</span>
              <span>手牌 {i + 1}</span>
            </button>
          ))}
        </div>
      </div>
      <div>
        <div style={zoneTitle}>装备区（明牌）</div>
        <div style={row}>
          {equips.length === 0 ? <span style={{ fontSize: 12, color: theme.text.tertiary }}>无装备</span> : null}
          {equips.map((slot) => {
            const c = target.equip[slot]!;
            return (
              <button
                key={slot}
                type="button"
                onClick={() => onPick({ zone: 'equip', slot })}
                style={{ ...baseBtn, border: `1px solid ${theme.fill.accent}`, background: cardBg, color: isRedSuit(c.suit) ? '#dc2626' : theme.text.primary }}
              >
                <span>{SGS_SLOT_ICON[slot]} {suitText(c.suit)}{rankText(c.rank)}</span>
                <span>{SGS_CARD_META[c.kind].name}</span>
                <span style={{ fontSize: 10, color: theme.text.tertiary }}>{SGS_EQUIP_SLOT_LABEL[slot]}</span>
              </button>
            );
          })}
        </div>
      </div>
      {includeJudges ? (
        <div>
          <div style={zoneTitle}>判定区（明牌）</div>
          <div style={row}>
            {target.judges.length === 0 ? <span style={{ fontSize: 12, color: theme.text.tertiary }}>无判定牌</span> : null}
            {target.judges.map((j) => (
              <button
                key={j.id}
                type="button"
                onClick={() => onPick({ zone: 'judge', cardId: j.id })}
                style={{ ...baseBtn, border: `1px solid ${theme.fill.accent}`, background: cardBg, color: isRedSuit(j.suit) ? '#dc2626' : theme.text.primary }}
              >
                <span>{j.kind === 'lightning' ? '⚡' : '🎵'} {suitText(j.suit)}{rankText(j.rank)}</span>
                <span>{SGS_CARD_META[j.kind].name}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

type SgsNameMode = 'general' | 'english';
const SGS_NAME_MODE_KEY = 'sanguosha-name-mode';

function loadSgsNameMode(): SgsNameMode {
  try {
    if (typeof localStorage === 'undefined') return 'general';
    return localStorage.getItem(SGS_NAME_MODE_KEY) === 'english' ? 'english' : 'general';
  } catch {
    return 'general';
  }
}

/** 按称呼模式格式化一段战报/提示文案（不改动存档里的原文）。 */
function formatSgsNames(text: string | null | undefined, players: SgsPlayer[], mode: SgsNameMode): string {
  if (!text) return '';
  let out = text;
  for (const p of players) {
    if (p.isHuman || !p.name || p.name === p.general.name) continue;
    const n = p.name;
    const g = p.general.name;
    if (mode === 'general') {
      out = out.split(`${n}（${g}`).join(g);
      out = out.split(`${n}·${g}`).join(g);
      out = out.split(`${n}(${g}`).join(g);
      out = out.split(n).join(g);
    } else {
      // 先把已带武将名的写法统一成「英文名(武将名)」，再用占位符保护，避免重复追加
      const tag = `${n}(${g})`;
      const ph = `\u0000${p.id}\u0000`;
      out = out.split(`${n}（${g}）`).join(ph);
      out = out.split(`${n}(${g})`).join(ph);
      out = out.split(`${n}·${g}`).join(ph);
      out = out.split(n).join(ph);
      out = out.split(ph).join(tag);
    }
  }
  return out;
}

function getStageLabel(state: SgsState): string {
  if (state.phase === 'over') return '已结束';
  if (state.phase === 'discard') return '弃牌阶段';
  if (state.phase === 'respond') {
    if (state.pending?.type === 'guanxing') return '观星阶段';
    if (state.pending?.type === 'pickTargetCard') {
      return state.pending.action === 'dismantle' ? '拆桥选牌' : '顺手选牌';
    }
    if (state.pending?.type === 'fankui') return '反馈选牌';
    if (state.pending?.type === 'wugu') return '五谷丰登选牌';
    return '响应中';
  }
  return '正在出牌';
}

type RoleGuess = 'loyalist' | 'rebel' | 'renegade';
const ROLE_GUESS_ORDER: (RoleGuess | undefined)[] = [undefined, 'loyalist', 'rebel', 'renegade'];
const ROLE_GUESS_META: Record<RoleGuess, { label: string; color: string; bg: string }> = {
  loyalist: { label: '疑·忠臣', color: '#2563eb', bg: 'rgba(37, 99, 235, 0.12)' },
  rebel: { label: '疑·反贼', color: '#dc2626', bg: 'rgba(220, 38, 38, 0.12)' },
  renegade: { label: '疑·内奸', color: '#9333ea', bg: 'rgba(147, 51, 234, 0.12)' },
};

export default function SanguoshaGame() {
  const theme = useGrokTheme();
  const [state, setState] = useState<SgsState>(() => loadSgsState() ?? createSgsMatch('five', 'caocao'));
  const [speed, setSpeed] = useState<SpeedPref>(() => loadSpeedPref());
  const [selectedCardId, setSelectedCardId] = useState<number | null>(null);
  const [selectedEquipSlot, setSelectedEquipSlot] = useState<SgsEquipSlot | null>(null);
  const [skillMode, setSkillMode] = useState<'none' | 'huatuo' | 'liubeiGive' | 'sunquan'>('none');
  const [zhihengIds, setZhihengIds] = useState<number[]>([]);
  const [gxTopIds, setGxTopIds] = useState<number[]>([]);
  const [nameMode, setNameMode] = useState<SgsNameMode>(() => loadSgsNameMode());
  useEffect(() => {
    try {
      localStorage.setItem(SGS_NAME_MODE_KEY, nameMode);
    } catch {
      // ignore
    }
  }, [nameMode]);
  const fmt = (text: string | null | undefined) => formatSgsNames(text, state.players, nameMode);
  const seatNick = (p: SgsPlayer) => (nameMode === 'english' && !p.isHuman ? p.name : '');
  const [showGenerals, setShowGenerals] = useState(false);
  const [roleMarks, setRoleMarks] = useState<Record<number, RoleGuess>>({});
  const tableRef = useRef<HTMLDivElement | null>(null);
  const [wideTable, setWideTable] = useState<boolean>(() => (typeof window !== 'undefined' ? window.innerWidth >= 820 : true));

  const cycleRoleMark = (playerId: number) => {
    setRoleMarks((prev) => {
      const cur = prev[playerId];
      const next = ROLE_GUESS_ORDER[(ROLE_GUESS_ORDER.indexOf(cur) + 1) % ROLE_GUESS_ORDER.length];
      const copy = { ...prev };
      if (next) copy[playerId] = next;
      else delete copy[playerId];
      return copy;
    });
  };

  useEffect(() => {
    saveSgsState(state);
  }, [state]);

  useEffect(() => {
    saveSpeedPref(speed);
  }, [speed]);

  useEffect(() => {
    const el = tableRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const update = () => setWideTable(el.clientWidth >= 760);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (state.pending?.type === 'guanxing') {
      setGxTopIds(state.pending.cards.map((c) => c.id));
    }
  }, [state.pending]);

  useEffect(() => {
    if (state.phase !== 'play') return;
    const cur = state.players[state.turn];
    if (!cur || cur.isHuman || !cur.alive) return;
    const delayMs = speed.mode === 'fast' ? 140 : speed.intervalSec * 1000;
    const timer = window.setTimeout(() => {
      setState((prev) => (speed.mode === 'fast' ? stepAiSgsTurn(prev) : stepAiSgsAction(prev)));
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [state, speed]);

  const human = state.players[0];
  const curPlayer = state.players[state.turn] ?? human;
  const isMyPlay = state.phase === 'play' && state.turn === 0 && human.alive;
  const isMyDiscard = state.phase === 'discard' && state.turn === 0;
  const selectedHandCard: SgsCard | null = human.hand.find((c) => c.id === selectedCardId) ?? null;
  const selectedEquipCard: SgsCard | null = selectedEquipSlot ? human.equip[selectedEquipSlot] : null;
  const activeTargetCard: SgsCard | null = selectedEquipCard ?? selectedHandCard;

  const needsTarget = (card: SgsCard | null): boolean => {
    if (!card) return false;
    if (card.kind === 'slash' || card.kind === 'dismantle' || card.kind === 'snatch' || card.kind === 'duel' || card.kind === 'indulgence') {
      return true;
    }
    if (card.kind === 'dodge' && (human.general.id === 'zhaoyun' || (human.general.id === 'guanyu' && isRedSuit(card.suit)))) {
      return true;
    }
    return false;
  };

  const resetSelection = () => {
    setSelectedCardId(null);
    setSelectedEquipSlot(null);
    setSkillMode('none');
    setZhihengIds([]);
  };

  const startNew = (mode: SgsMode, generalId?: string) => {
    resetSelection();
    setShowGenerals(false);
    setRoleMarks({});
    setState(createSgsMatch(mode, generalId ?? human.general.id));
  };

  const onCardClick = (card: SgsCard) => {
    if (isMyDiscard) {
      setState((prev) => discardSgsCard(prev, card.id));
      return;
    }
    if (!isMyPlay) return;

    if (skillMode === 'sunquan') {
      setZhihengIds((prev) => (prev.includes(card.id) ? prev.filter((id) => id !== card.id) : [...prev, card.id]));
      return;
    }
    if (skillMode === 'huatuo') {
      setSelectedEquipSlot(null);
      setSelectedCardId((cur) => (cur === card.id ? null : card.id));
      return;
    }
    if (skillMode === 'liubeiGive') {
      setSelectedEquipSlot(null);
      setSelectedCardId(card.id);
      return;
    }

    setSelectedEquipSlot(null);
    if (!needsTarget(card)) {
      if (canPlaySgsCard(state, 0, card)) {
        setState((prev) => playSgsCard(prev, 0, card.id));
        setSelectedCardId(null);
      }
      return;
    }
    setSelectedCardId((cur) => (cur === card.id ? null : card.id));
  };

  const onHumanEquipClick = (slot: SgsEquipSlot, card: SgsCard | null) => {
    if (!isMyPlay || !card) return;
    if (skillMode === 'sunquan') {
      setZhihengIds((prev) => (prev.includes(card.id) ? prev.filter((id) => id !== card.id) : [...prev, card.id]));
      return;
    }
    if (skillMode === 'none' && human.general.id === 'guanyu' && isRedSuit(card.suit)) {
      const check = canUseEquipAsWushengSlash(state, human, slot);
      if (!check.ok) return;
      setSelectedCardId(null);
      setSelectedEquipSlot((cur) => (cur === slot ? null : slot));
    }
  };

  const onTargetClick = (targetId: number) => {
    if (!isMyPlay) return;
    if (skillMode === 'liubeiGive' && selectedHandCard) {
      setState((prev) => useSgsActiveSkill(prev, 0, { cardIds: [selectedHandCard.id], targetId }));
      resetSelection();
      return;
    }
    if (skillMode === 'huatuo' && selectedHandCard) {
      const t = state.players[targetId];
      if (t && t.alive && t.hp < t.maxHp) {
        setState((prev) => useSgsActiveSkill(prev, 0, { cardIds: [selectedHandCard.id], targetId }));
        resetSelection();
      }
      return;
    }
    if (selectedEquipSlot && selectedEquipCard && canPlaySgsCard(state, 0, selectedEquipCard, targetId)) {
      setState((prev) => playSgsCard(prev, 0, selectedEquipCard.id, targetId, true));
      setSelectedEquipSlot(null);
      return;
    }
    if (selectedHandCard && canPlaySgsCard(state, 0, selectedHandCard, targetId)) {
      setState((prev) => playSgsCard(prev, 0, selectedHandCard.id, targetId));
      setSelectedCardId(null);
    }
  };

  const dark = theme.kind === 'dark';
  const boardBg = dark ? '#141923' : '#f4efe6';
  const cardBg = dark ? '#1d2433' : '#fffdf8';
  const slotBg = dark ? '#141a24' : '#f7f3eb';
  const panelStyle: CSSProperties = {
    background: dark ? '#1f2630' : '#fffdf9',
    border: `1px solid ${theme.border.default}`,
    borderRadius: 10,
    padding: 9,
    boxSizing: 'border-box',
    minWidth: 0,
  };

  const activeTurnGlow: CSSProperties = {
    border: '2.5px solid #f59e0b',
    boxShadow: '0 0 0 3px rgba(245, 158, 11, 0.30), 0 4px 14px rgba(245, 158, 11, 0.22)',
    background: dark ? '#2a2417' : '#fffbeb',
  };

  const pending = state.pending;
  const hasNullify = human.hand.some((c) => c.kind === 'nullify');
  const hasDodge = human.hand.some((c) => canUseAsDodge(human, c));
  const hasSlash = hasAnySlashCard(human);
  const myRange = attackRange(human);
  const myMaxSlash = maxSlashesPerTurn(human);
  const isSelectingTarget =
    isMyPlay &&
    (Boolean(selectedEquipCard) ||
      (Boolean(selectedHandCard) && (needsTarget(selectedHandCard) || skillMode === 'liubeiGive' || skillMode === 'huatuo')));

  const renderEquipGrid = (player: SgsPlayer, isHumanPanel: boolean) => (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
        gap: 3,
        marginTop: 2,
      }}
    >
      {SGS_EQUIP_SLOTS.map((slot) => {
        const eq = player.equip[slot];
        const meta = SLOT_META[slot];
        const isZhihengTarget = isHumanPanel && isMyPlay && skillMode === 'sunquan' && Boolean(eq);
        const isZhihengPicked = Boolean(eq && zhihengIds.includes(eq.id));
        const wushengCheck =
          isHumanPanel && isMyPlay && skillMode === 'none' && eq && player.general.id === 'guanyu' && isRedSuit(eq.suit)
            ? canUseEquipAsWushengSlash(state, player, slot)
            : null;
        const isWushengClickable = Boolean(wushengCheck?.ok);
        const isWushengSelected = isHumanPanel && selectedEquipSlot === slot;
        const clickable = isZhihengTarget || isWushengClickable;

        const baseStyle: CSSProperties = {
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-start',
          flexWrap: 'wrap',
          columnGap: 2,
          rowGap: 0,
          padding: '2px 3px',
          borderRadius: 6,
          fontSize: 10,
          lineHeight: 1.3,
          minWidth: 0,
          minHeight: 22,
          overflow: 'visible',
          textAlign: 'left',
          fontFamily: 'inherit',
          border: `1px ${eq ? 'solid' : 'dashed'} ${
            isZhihengPicked || isWushengSelected
              ? '#f59e0b'
              : clickable
                ? '#10b981'
                : eq
                  ? theme.border.default
                  : dark
                    ? '#2a3240'
                    : '#e0d6c2'
          }`,
          background:
            isZhihengPicked || isWushengSelected
              ? dark
                ? '#3b2c12'
                : '#fef3c7'
              : eq
                ? cardBg
                : slotBg,
          color: eq ? theme.text.primary : theme.text.tertiary,
          cursor: clickable ? 'pointer' : 'default',
          width: '100%',
          boxSizing: 'border-box',
        };

        const inner = eq ? (
          <>
            <span
              style={{
                fontWeight: 700,
                whiteSpace: 'nowrap',
                color: isRedSuit(eq.suit) ? '#dc2626' : theme.text.primary,
              }}
            >
              {suitText(eq.suit)}
              {rankText(eq.rank)}
            </span>
            <span style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{formatEquipShort(slot, eq)}</span>
            {isZhihengPicked ? (
              <span style={{ fontSize: 9.5, color: '#d97706', fontWeight: 700 }}>✓</span>
            ) : isWushengClickable ? (
              <span style={{ fontSize: 9, color: '#059669', fontWeight: 700 }}>武圣</span>
            ) : null}
          </>
        ) : (
          <>
            <span style={{ opacity: 0.55, whiteSpace: 'nowrap' }}>{meta.icon}</span>
            <span style={{ whiteSpace: 'nowrap', opacity: 0.8 }}>{meta.emptyLabel}</span>
          </>
        );

        const fullTitle = eq
          ? `${SGS_EQUIP_SLOT_LABEL[slot]}：${cardLabel(eq)} ${SGS_CARD_META[eq.kind].desc}`
          : `${SGS_EQUIP_SLOT_LABEL[slot]}：空`;

        if (isHumanPanel && eq) {
          return (
            <button
              key={slot}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onHumanEquipClick(slot, eq);
              }}
              title={wushengCheck && !wushengCheck.ok ? wushengCheck.reason : fullTitle}
              style={baseStyle}
            >
              {inner}
            </button>
          );
        }
        return (
          <div key={slot} title={fullTitle} style={baseStyle}>
            {inner}
          </div>
        );
      })}
    </div>
  );

  const renderJudgeRow = (player: SgsPlayer) => {
    if (player.judges.length === 0) return null;
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 4,
          marginTop: 2,
          padding: '3px 6px',
          borderRadius: 6,
          background: dark ? '#342214' : '#fff7ed',
          border: '1px solid #f59e0b',
          fontSize: 10.5,
        }}
      >
        <strong style={{ color: '#d97706' }}>⚖ 判定区：</strong>
        {player.judges.map((j) => (
          <span
            key={j.id}
            style={{
              fontWeight: 700,
              color: isRedSuit(j.suit) ? '#dc2626' : theme.text.primary,
            }}
          >
            {SGS_CARD_META[j.kind].name} {suitText(j.suit)}
            {rankText(j.rank)}
          </span>
        ))}
      </div>
    );
  };

  const nSeats = state.players.length;

  /** 桌面环形牌桌的座位定位（按真实顺时针座次，你在底部正中）。 */
  const seatPlacement = (id: number): CSSProperties => {
    if (!wideTable) {
      if (id === 0) return { gridColumn: '1 / -1', order: 30 };
      if (nSeats === 2) return { gridColumn: '1 / -1', order: 1 };
      return { order: 1 };
    }
    const cell = (col: string, row: string): CSSProperties => ({ gridColumn: col, gridRow: row, alignSelf: 'start' });
    if (nSeats === 8) {
      const map: Record<number, [string, string]> = {
        0: ['2 / 5', '4'],
        1: ['1', '3'],
        2: ['1', '2'],
        3: ['2', '1'],
        4: ['3', '1'],
        5: ['4', '1'],
        6: ['5', '2'],
        7: ['5', '3'],
      };
      const [c, r] = map[id] ?? ['1', '1'];
      return cell(c, r);
    }
    if (nSeats === 6) {
      const map: Record<number, [string, string]> = {
        0: ['2 / 5', '3'],
        1: ['1', '2'],
        2: ['2', '1'],
        3: ['3', '1'],
        4: ['4', '1'],
        5: ['5', '2'],
      };
      const [c, r] = map[id] ?? ['1', '1'];
      return cell(c, r);
    }
    if (nSeats === 5) {
      const map: Record<number, [string, string]> = {
        0: ['2 / 4', '3'],
        1: ['1', '2'],
        2: ['2', '1'],
        3: ['3', '1'],
        4: ['4', '2'],
      };
      const [c, r] = map[id] ?? ['1', '1'];
      return cell(c, r);
    }
    if (id === 0) return cell('2', '3');
    return cell('2', '1');
  };

  const centerPlacement: CSSProperties = !wideTable
    ? { gridColumn: '1 / -1', order: 20 }
    : nSeats === 8
      ? { gridColumn: '2 / 5', gridRow: '2 / 4' }
      : nSeats === 6
        ? { gridColumn: '2 / 5', gridRow: '2' }
        : nSeats === 5
          ? { gridColumn: '2 / 4', gridRow: '2' }
          : { gridColumn: '1 / 4', gridRow: '2' };

  const centerHint = isMyDiscard
    ? `弃牌阶段：手牌上限 ${handLimit(human)}，请在下方点击弃置 ${human.hand.length - handLimit(human)} 张手牌。`
    : skillMode === 'sunquan'
      ? `【制衡】：点击任意手牌和/或你座位卡上的装备区牌（已选 ${zhihengIds.length} 张），再点「确认制衡」。`
      : skillMode === 'huatuo'
        ? selectedHandCard
          ? `【青囊】已选弃牌【${SGS_CARD_META[selectedHandCard.kind].name}】，请点选一名受伤角色（含你自己）或「为自己回 1 血」。`
          : '【青囊】：请先在下方点选任意 1 张手牌（不可选装备牌）。'
        : skillMode === 'liubeiGive'
          ? selectedHandCard
            ? `【仁德分牌】已选【${SGS_CARD_META[selectedHandCard.kind].name}】，请点击一名其他角色分给对方。`
            : '【仁德分牌】：请先在下方点选 1 张手牌，再点目标角色。'
          : selectedEquipCard
            ? `已选装备区【${SGS_CARD_META[selectedEquipCard.kind].name}】发动【武圣】，请点击绿色高亮目标出杀。`
            : selectedHandCard
              ? `已选中【${SGS_CARD_META[selectedHandCard.kind].name}】，请点击绿色高亮角色作为目标。`
              : '';

  const responsePanel = (
    <>          {state.phase === 'respond' && pending ? (
            <div
              style={{
                ...panelStyle,
                border: '2px solid #f59e0b',
                background: theme.fill.warningSubtle,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              {pending.type === 'pickTargetCard' ? (() => {
                const target = state.players[pending.targetId];
                const trickTitle = pending.action === 'dismantle' ? '过河拆桥' : '顺手牵羊';
                return (
                  <>
                    <div style={{ fontSize: 13 }}>
                      <strong>【{trickTitle}】</strong>请亲手点选要{pending.action === 'dismantle' ? '弃置' : '顺走'}{' '}
                      <strong>{fmt(`${target.name}（${target.general.name}）`)}</strong> 的哪张牌（手牌为背面，点第几张即选第几张）：
                    </div>
                    <ZonePickPanel
                      target={target}
                      includeJudges
                      cardBg={cardBg}
                      onPick={(pick) => setState((prev) => resolveSgsCardPick(prev, pick))}
                    />
                  </>
                );
              })() : null}

              {pending.type === 'fankui' ? (() => {
                const src = state.players[pending.sourceId];
                return (
                  <>
                    <div style={{ fontSize: 13 }}>
                      <strong>【反馈】</strong>你受到 <strong>{fmt(`${src.name}（${src.general.name}）`)}</strong> 伤害，请亲手点选获得对方 1 张牌：
                    </div>
                    <ZonePickPanel
                      target={src}
                      includeJudges={false}
                      cardBg={cardBg}
                      onPick={(pick) => setState((prev) => resolveSgsCardPick(prev, pick))}
                    />
                    <div>
                      <Button variant="quiet" onClick={() => setState((prev) => resolveSgsCardPick(prev, 'skip'))} label="放弃反馈" />
                    </div>
                  </>
                );
              })() : null}

              {pending.type === 'wugu' ? (
                <>
                  <div style={{ fontSize: 14, fontWeight: 700 }}>
                    五谷丰登 · 请从明牌中挑选 1 张
                    <span style={{ fontSize: 12, fontWeight: 400, color: theme.text.secondary }}>
                      （{fmt(state.players[pending.sourceId].name)} 打出，剩余 {pending.pool.length} 张）
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {pending.pool.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setState((prev) => resolveSgsWuguPick(prev, c.id))}
                        style={{
                          minWidth: 72,
                          minHeight: 70,
                          padding: '6px 8px',
                          borderRadius: 8,
                          cursor: 'pointer',
                          border: `2px solid ${theme.fill.accent}`,
                          background: cardBg,
                          color: isRedSuit(c.suit) ? '#dc2626' : theme.text.primary,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: 2,
                          fontWeight: 700,
                        }}
                      >
                        <span style={{ fontSize: 15 }}>{suitText(c.suit)}{rankText(c.rank)}</span>
                        <span style={{ fontSize: 13 }}>{SGS_CARD_META[c.kind].name}</span>
                        <span style={{ fontSize: 10, color: theme.text.tertiary, fontWeight: 400 }}>{SGS_CATEGORY_LABEL[SGS_CARD_META[c.kind].category]}</span>
                      </button>
                    ))}
                  </div>
                  {pending.remainingOrder.length > 0 ? (
                    <div style={{ fontSize: 11, color: theme.text.secondary }}>
                      你选完后，{pending.remainingOrder.map((id) => fmt(state.players[id].name)).join('、')} 将依次挑选。
                    </div>
                  ) : null}
                </>
              ) : null}

              {pending.type === 'guanxing' ? (
                <>
                  <div style={{ fontSize: 13 }}>
                    <strong>【观星】</strong>牌堆顶翻出 {pending.cards.length} 张牌，逐张选择「放牌堆顶」或「放牌堆底」，然后确认：
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'stretch' }}>
                    {pending.cards.map((c, i) => {
                      const onTop = gxTopIds.includes(c.id);
                      return (
                        <div
                          key={c.id}
                          style={{
                            padding: '6px 8px',
                            borderRadius: 8,
                            border: `1px solid ${onTop ? theme.fill.accent : theme.border.default}`,
                            background: cardBg,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 4,
                            alignItems: 'center',
                          }}
                        >
                          <span style={{ fontSize: 13, fontWeight: 700, color: isRedSuit(c.suit) ? '#dc2626' : theme.text.primary }}>
                            {cardLabel(c)}
                          </span>
                          <span style={{ fontSize: 10, color: theme.text.tertiary }}>第 {i + 1} 张 · 当前：{onTop ? '放牌堆顶' : '放牌堆底'}</span>
                          <div style={{ display: 'flex', gap: 4 }}>
                            <button
                              type="button"
                              onClick={() => setGxTopIds((prev) => (prev.includes(c.id) ? prev : [...prev, c.id]))}
                              style={{
                                padding: '4px 8px',
                                borderRadius: 6,
                                cursor: 'pointer',
                                fontSize: 12,
                                border: `1px solid ${onTop ? theme.fill.accent : theme.border.default}`,
                                background: onTop ? theme.fill.accent : 'transparent',
                                color: onTop ? '#fff' : theme.text.primary,
                              }}
                            >
                              放牌堆顶
                            </button>
                            <button
                              type="button"
                              onClick={() => setGxTopIds((prev) => prev.filter((id) => id !== c.id))}
                              style={{
                                padding: '4px 8px',
                                borderRadius: 6,
                                cursor: 'pointer',
                                fontSize: 12,
                                border: `1px solid ${!onTop ? theme.fill.accent : theme.border.default}`,
                                background: !onTop ? theme.fill.accent : 'transparent',
                                color: !onTop ? '#fff' : theme.text.primary,
                              }}
                            >
                              放牌堆底
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div style={{ fontSize: 11, color: theme.text.secondary }}>
                    放牌堆顶（从上到下）：{pending.cards.filter((c) => gxTopIds.includes(c.id)).map(cardLabel).join('、') || '无'}；置底：
                    {pending.cards.filter((c) => !gxTopIds.includes(c.id)).map(cardLabel).join('、') || '无'}
                  </div>
                  <div>
                    <Button
                      variant="primary"
                      onClick={() => setState((prev) => resolveGuanxing(prev, gxTopIds))}
                      label="确认观星"
                    />
                  </div>
                </>
              ) : null}

              {pending.type === 'dodge' ? (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <span style={{ fontSize: 13 }}>
                    <strong>{fmt(state.players[pending.sourceId].name)}</strong> 对你打出【杀】（需出 {pending.needed - pending.dodgedSoFar} 张【闪】）
                  </span>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {human.equip.armor?.kind === 'eightDiagram' && !pending.usedEightDiagram ? (
                      <Button variant="primary" onClick={() => setState((p) => respondSgsPrompt(p, 'eightDiagram'))} label="八卦阵判定" />
                    ) : null}
                    {hasDodge ? (
                      <Button variant="primary" onClick={() => setState((p) => respondSgsPrompt(p, 'play'))} label="打出【闪】" />
                    ) : null}
                    <Button variant="quiet" onClick={() => setState((p) => respondSgsPrompt(p, 'skip'))} label="硬吃伤害" />
                  </div>
                </div>
              ) : null}

              {pending.type === 'bladeChase' ? (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <span style={{ fontSize: 13 }}>
                    <strong>【青龙偃月刀】</strong>你的【杀】被 {fmt(state.players[pending.targetId].name)} 闪避，是否再追出一张【杀】？
                  </span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <Button variant="primary" onClick={() => setState((p) => respondSgsPrompt(p, 'play'))} label="追杀" />
                    <Button variant="quiet" onClick={() => setState((p) => respondSgsPrompt(p, 'skip'))} label="放弃" />
                  </div>
                </div>
              ) : null}

              {pending.type === 'aoeSlash' ? (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <span style={{ fontSize: 13 }}>
                    <strong>{fmt(state.players[pending.sourceId].name)}</strong> 发动【南蛮入侵】，请打出【杀】抵挡：
                  </span>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {hasNullify ? (
                      <Button variant="primary" onClick={() => setState((p) => respondSgsPrompt(p, 'nullify'))} label="无懈可击" />
                    ) : null}
                    {hasSlash ? (
                      <Button variant="primary" onClick={() => setState((p) => respondSgsPrompt(p, 'play'))} label="打出【杀】" />
                    ) : null}
                    <Button variant="quiet" onClick={() => setState((p) => respondSgsPrompt(p, 'skip'))} label="承受 1 伤" />
                  </div>
                </div>
              ) : null}

              {pending.type === 'aoeDodge' ? (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <span style={{ fontSize: 13 }}>
                    <strong>{fmt(state.players[pending.sourceId].name)}</strong> 发动【万箭齐发】，请打出【闪】抵挡：
                  </span>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {hasNullify ? (
                      <Button variant="primary" onClick={() => setState((p) => respondSgsPrompt(p, 'nullify'))} label="无懈可击" />
                    ) : null}
                    {human.equip.armor?.kind === 'eightDiagram' && !pending.usedEightDiagram ? (
                      <Button variant="primary" onClick={() => setState((p) => respondSgsPrompt(p, 'eightDiagram'))} label="八卦阵判定" />
                    ) : null}
                    {hasDodge ? (
                      <Button variant="primary" onClick={() => setState((p) => respondSgsPrompt(p, 'play'))} label="打出【闪】" />
                    ) : null}
                    <Button variant="quiet" onClick={() => setState((p) => respondSgsPrompt(p, 'skip'))} label="承受 1 伤" />
                  </div>
                </div>
              ) : null}

              {pending.type === 'duel' ? (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <span style={{ fontSize: 13 }}>
                    <strong>【决斗】</strong>轮到你打出【杀】，否则受 1 点伤害：
                  </span>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {hasNullify && pending.responderId === pending.targetId ? (
                      <Button variant="primary" onClick={() => setState((p) => respondSgsPrompt(p, 'nullify'))} label="无懈可击" />
                    ) : null}
                    {hasSlash ? (
                      <Button variant="primary" onClick={() => setState((p) => respondSgsPrompt(p, 'play'))} label="打出【杀】" />
                    ) : null}
                    <Button variant="quiet" onClick={() => setState((p) => respondSgsPrompt(p, 'skip'))} label="认输受 1 伤" />
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}</>
  );

  const renderSeat = (p: SgsPlayer) => {
    const isSelf = p.id === 0;
    const n = state.players.length;
    const isCur = state.turn === p.id && state.phase !== 'over';
    const distInfo = getDistanceDetail(state, 0, p.id);
    const horseHints: string[] = [];
    if (distInfo.atkHorseName) horseHints.push(`${distInfo.atkHorseName}-1`);
    if (distInfo.defHorseName) horseHints.push(`${distInfo.defHorseName}+1`);
    const distText = horseHints.length > 0 ? `距 ${distInfo.final} (${horseHints.join('/')})` : `距 ${distInfo.final}`;
    let cornerLabel: string;
    if (isSelf) {
      cornerLabel = `座1 · 攻距 ${myRange} · 杀 ${human.slashesUsed}/${myMaxSlash > 10 ? '∞' : myMaxSlash}`;
    } else if (n === 2) {
      cornerLabel = `对手 · ${distText}`;
    } else if (p.id === 1) {
      cornerLabel = `下家 · ${distText}`;
    } else if (p.id === n - 1) {
      cornerLabel = `上家 · ${distText}`;
    } else {
      cornerLabel = distText;
    }

    let invalidReason: string | null = null;
    let selectable = false;
    if (isSelectingTarget) {
      if (!p.alive) {
        invalidReason = '已阵亡';
      } else if (isSelf) {
        if (skillMode === 'huatuo' && selectedHandCard) {
          if (p.hp < p.maxHp) selectable = true;
          else invalidReason = '体力已满';
        }
      } else if (skillMode === 'liubeiGive' && selectedHandCard) {
        selectable = true;
      } else if (skillMode === 'huatuo' && selectedHandCard) {
        if (p.hp < p.maxHp) selectable = true;
        else invalidReason = '体力已满';
      } else if (activeTargetCard) {
        invalidReason = getTargetInvalidReason(state, 0, activeTargetCard, p.id, selectedEquipSlot ?? undefined);
        selectable = invalidReason === null;
      }
    }

    const teamBadgeColor = p.team === 'red' ? '#dc2626' : p.team === 'blue' ? '#2563eb' : undefined;
    const placement = seatPlacement(p.id);
    const range = attackRange(p);

    return (
      <div
        key={p.id}
        data-seat={p.id}
        onClick={() => (selectable ? onTargetClick(p.id) : undefined)}
        style={{
          ...panelStyle,
          ...placement,
          padding: 6,
          opacity: !p.alive ? 0.45 : isSelectingTarget && !selectable && !isSelf ? 0.55 : 1,
          cursor: selectable ? 'pointer' : 'default',
          ...(isCur ? activeTurnGlow : {}),
          ...(isSelf && !isCur && !selectable ? { border: `2px solid ${dark ? '#60a5fa' : '#2563eb'}` } : {}),
          ...(selectable
            ? {
                border: '2px solid #10b981',
                boxShadow: '0 0 0 2px rgba(16, 185, 129, 0.28)',
              }
            : {}),
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
        }}
      >
        {/* 顶部：身份 / 你 徽章 + 座次距离 */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 3, minWidth: 0 }}>
            {isSelf ? (
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 800,
                  padding: '1px 6px',
                  borderRadius: 4,
                  background: dark ? '#60a5fa' : '#2563eb',
                  color: '#fff',
                }}
              >
                你
              </span>
            ) : null}
            {!isSelf && !teamBadgeColor && !p.roleRevealed ? (
              (() => {
                const guess = roleMarks[p.id];
                const meta = guess ? ROLE_GUESS_META[guess] : null;
                return (
                  <button
                    type="button"
                    title="点击标记猜测身份（忠臣/反贼/内奸）"
                    onClick={(e) => {
                      e.stopPropagation();
                      cycleRoleMark(p.id);
                    }}
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      padding: '1px 5px',
                      borderRadius: 4,
                      background: meta ? meta.bg : 'transparent',
                      color: meta ? meta.color : theme.text.secondary,
                      border: `1px dashed ${meta ? meta.color : theme.border.default}`,
                      cursor: 'pointer',
                      lineHeight: 1.4,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {meta ? meta.label : '身份未知 · 标记'}
                  </button>
                );
              })()
            ) : (
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  padding: '1px 5px',
                  borderRadius: 4,
                  whiteSpace: 'nowrap',
                  background: teamBadgeColor ?? (p.role === 'lord' ? '#d97706' : dark ? '#334155' : '#e2e8f0'),
                  color: teamBadgeColor || p.role === 'lord' ? '#fff' : theme.text.secondary,
                }}
              >
                {getPlayerRoleLabel(state.mode, p)}
              </span>
            )}
          </div>
          <span
            style={{
              fontSize: 10,
              whiteSpace: 'nowrap',
              color: !isSelf && horseHints.length > 0 ? '#d97706' : theme.text.secondary,
              fontWeight: isSelf || horseHints.length > 0 ? 700 : 500,
            }}
          >
            {cornerLabel}
          </span>
        </div>

        {/* 回合 / 可选 徽章 */}
        {isCur || selectable ? (
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {isCur ? (
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 800,
                  padding: '1px 6px',
                  borderRadius: 999,
                  background: '#f59e0b',
                  color: '#fff',
                }}
              >
                ▶ {getStageLabel(state)}
              </span>
            ) : null}
            {selectable ? (
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 800,
                  padding: '1px 6px',
                  borderRadius: 999,
                  background: '#10b981',
                  color: '#fff',
                }}
              >
                ✓ 可指定
              </span>
            ) : null}
          </div>
        ) : null}

        {/* 头像 + 名字 + 血量手牌 */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
          <SgsPortrait generalId={p.general.id} size={40} />
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
              <span
                style={{
                  fontSize: 9.5,
                  fontWeight: 700,
                  padding: '0 4px',
                  borderRadius: 3,
                  background: FACTION_COLOR[p.general.faction],
                  color: '#fff',
                  flexShrink: 0,
                }}
              >
                {SGS_FACTION_LABEL[p.general.faction]}
              </span>
              <strong style={{ fontSize: 13 }}>{p.general.name}</strong>
              {seatNick(p) ? <span style={{ fontSize: 10.5, color: theme.text.secondary }}>{seatNick(p)}</span> : null}
            </div>
            <div style={{ fontSize: 11, marginTop: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
              <span style={{ color: '#ef4444', letterSpacing: 0.5 }}>
                {p.alive ? '♥'.repeat(Math.max(0, p.hp)) + '♡'.repeat(Math.max(0, p.maxHp - p.hp)) : '已阵亡'}
              </span>
              <span style={{ color: theme.text.secondary }}>手牌 {p.hand.length}</span>
            </div>
            <div style={{ fontSize: 10.5, color: theme.text.secondary, marginTop: 1 }} title={p.general.skillDesc}>
              <strong style={{ color: theme.text.primary }}>【{p.general.skillName}】</strong>
              {!isSelf ? ` 攻距 ${range}` : ''}
            </div>
          </div>
        </div>
        {isSelf ? (
          <div style={{ fontSize: 10, color: theme.text.tertiary, lineHeight: 1.3 }}>{p.general.skillDesc}</div>
        ) : null}

        {/* 不可选原因提示 */}
        {isSelectingTarget && !selectable && invalidReason && (!isSelf || (skillMode === 'huatuo' && selectedHandCard)) ? (
          <div
            style={{
              fontSize: 10.5,
              fontWeight: 700,
              color: '#dc2626',
              background: dark ? '#3b1518' : '#fef2f2',
              border: '1px solid #fca5a5',
              borderRadius: 5,
              padding: '2px 6px',
            }}
          >
            ✕ {invalidReason}
          </div>
        ) : null}

        {/* 四格经典装备区 */}
        {renderEquipGrid(p, isSelf)}
        {renderJudgeRow(p)}
      </div>
    );
  };


  const isHumanTurn = state.turn === 0 && state.phase !== 'over';

  return (
    <Page
      title="三国杀"
      width="wide"
      lang="zh-Hans"
      summary="魏蜀吴群 12 位名将 · 四格装备区与判定区 · 5 人/8 人身份局、3v3 阵营战与 1v1 单挑。"
    >
      <ImmersiveFrame
        layout="banded"
        scrollStage
        intro={
          <Text>
            手机可点「全屏游玩」。支持 5 人/8 人身份局、3v3 阵营战与 1v1 单挑，12 位原创 SVG 头像名将、经典四格装备与可调节电脑出牌节奏。
          </Text>
        }
        hudStats={
          <span>
            {MODE_LABEL[state.mode]} · 第 {state.round} 轮 · 体力 {human.hp}/{human.maxHp} · 牌堆 {state.deck.length}
          </span>
        }
        hudActions={
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            <Button variant="quiet" onClick={() => startNew('five')} label="5人" />
            <Button variant="quiet" onClick={() => startNew('eight')} label="8人" />
            <Button variant="quiet" onClick={() => startNew('3v3')} label="3v3" />
            <Button variant="quiet" onClick={() => startNew('duel')} label="1v1" />
          </div>
        }
      >
        <div
          style={{
            background: boardBg,
            borderRadius: 12,
            padding: 8,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            boxSizing: 'border-box',
            maxWidth: '100%',
            overflowX: 'hidden',
          }}
        >
          {/* 模式、选将与节奏控制栏 */}
          <div style={{ ...panelStyle, display: 'flex', flexDirection: 'column', gap: 7 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                <SgsPortrait generalId={human.general.id} size={34} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        padding: '1px 5px',
                        borderRadius: 4,
                        background: FACTION_COLOR[human.general.faction],
                        color: '#fff',
                      }}
                    >
                      {SGS_FACTION_LABEL[human.general.faction]}
                    </span>
                    <strong style={{ fontSize: 13 }}>{human.general.name}</strong>
                    <span style={{ fontSize: 11, color: theme.text.secondary }}>
                      {getPlayerRoleLabel(state.mode, human)}
                    </span>
                  </div>
                  <div style={{ fontSize: 11, color: theme.text.tertiary }}>{human.general.skillName}</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                {(['five', 'eight', '3v3', 'duel'] as SgsMode[]).map((m) => (
                  <Button
                    key={m}
                    variant={state.mode === m ? 'primary' : 'quiet'}
                    onClick={() => startNew(m)}
                    label={m === 'five' ? '5人局' : m === 'eight' ? '8人局' : m === '3v3' ? '3v3' : '1v1'}
                  />
                ))}
                <Button
                  variant="quiet"
                  onClick={() => setShowGenerals((v) => !v)}
                  label={showGenerals ? '收起' : '换将(12)'}
                />
              </div>
            </div>

            {/* 电脑出牌节奏控制 */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 5,
                fontSize: 11.5,
                paddingTop: 5,
                borderTop: `1px solid ${theme.border.default}`,
              }}
            >
              <span style={{ color: theme.text.secondary, fontWeight: 600 }}>电脑节奏：</span>
              <button
                type="button"
                onClick={() => setSpeed((prev) => ({ ...prev, mode: 'fast' }))}
                style={{
                  padding: '2px 8px',
                  borderRadius: 999,
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: 'pointer',
                  border: `1px solid ${speed.mode === 'fast' ? '#f59e0b' : theme.border.default}`,
                  background: speed.mode === 'fast' ? '#f59e0b' : 'transparent',
                  color: speed.mode === 'fast' ? '#fff' : theme.text.primary,
                }}
              >
                极速
              </button>
              <button
                type="button"
                onClick={() => setSpeed((prev) => ({ ...prev, mode: 'normal' }))}
                style={{
                  padding: '2px 8px',
                  borderRadius: 999,
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: 'pointer',
                  border: `1px solid ${speed.mode === 'normal' ? '#f59e0b' : theme.border.default}`,
                  background: speed.mode === 'normal' ? '#f59e0b' : 'transparent',
                  color: speed.mode === 'normal' ? '#fff' : theme.text.primary,
                }}
              >
                正常
              </button>
              {speed.mode === 'normal' ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                  {INTERVAL_OPTIONS.map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setSpeed({ mode: 'normal', intervalSec: sec })}
                      style={{
                        padding: '2px 7px',
                        borderRadius: 6,
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: 'pointer',
                        border: `1px solid ${speed.intervalSec === sec ? theme.fill.accent : theme.border.default}`,
                        background: speed.intervalSec === sec ? theme.fill.accentSubtle : 'transparent',
                        color: theme.text.primary,
                      }}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>
              ) : (
                <span style={{ fontSize: 11, color: theme.text.tertiary }}>电脑回合快速跳过</span>
              )}
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                fontSize: 11.5,
                paddingTop: 5,
                borderTop: `1px solid ${theme.border.default}`,
                flexWrap: 'wrap',
              }}
            >
              <span style={{ color: theme.text.secondary, fontWeight: 600 }}>称呼：</span>
              {([['general', '仅武将名'], ['english', '英文名']] as Array<[SgsNameMode, string]>).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setNameMode(m)}
                  style={{
                    padding: '2px 8px',
                    borderRadius: 999,
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: 'pointer',
                    border: `1px solid ${nameMode === m ? theme.fill.accent : theme.border.default}`,
                    background: nameMode === m ? theme.fill.accent : 'transparent',
                    color: nameMode === m ? '#fff' : theme.text.primary,
                  }}
                >
                  {label}
                </button>
              ))}
            </div>

            {showGenerals ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))', gap: 6 }}>
                {SGS_GENERALS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => startNew(state.mode, g.id)}
                    style={{
                      textAlign: 'left',
                      fontSize: 11.5,
                      padding: '5px 6px',
                      borderRadius: 8,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      border: `1px solid ${human.general.id === g.id ? theme.fill.accent : theme.border.default}`,
                      background: human.general.id === g.id ? theme.fill.accentSubtle : 'transparent',
                      color: theme.text.primary,
                      minWidth: 0,
                    }}
                  >
                    <SgsPortrait generalId={g.id} size={34} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                        <span
                          style={{
                            fontSize: 9.5,
                            padding: '0 3px',
                            borderRadius: 3,
                            background: FACTION_COLOR[g.faction],
                            color: '#fff',
                          }}
                        >
                          {SGS_FACTION_LABEL[g.faction]}
                        </span>
                        <strong>{g.name}</strong>
                      </div>
                      <div style={{ fontSize: 10.5, color: theme.text.secondary, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {g.maxHp}血 · {g.skillName}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {/* 胜负横幅 */}
          {state.phase === 'over' ? (
            <div
              style={{
                ...panelStyle,
                borderColor: theme.fill.accent,
                background: theme.fill.accentSubtle,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 8,
              }}
            >
              <strong>{fmt(state.winnerText)}</strong>
              <Button variant="primary" onClick={() => startNew(state.mode)} label="再来一局" />
            </div>
          ) : null}

          {/* 环形牌桌：所有玩家（含你）围坐，中央为播报与响应区 */}
          <div
            ref={tableRef}
            data-table-layout={wideTable ? 'ring' : 'compact'}
            style={{
              position: 'relative',
              borderRadius: 16,
              padding: wideTable ? 12 : 6,
              boxSizing: 'border-box',
              maxWidth: '100%',
              border: `2px solid ${dark ? '#3b4a3f' : '#b98a4e'}`,
              background: dark
                ? 'radial-gradient(ellipse at center, #1d3b34 0%, #142a26 60%, #0e1f1d 100%)'
                : 'radial-gradient(ellipse at center, #f6e7c8 0%, #ecd3a6 60%, #dfbf8a 100%)',
              boxShadow: dark ? 'inset 0 0 40px rgba(0,0,0,0.45)' : 'inset 0 0 36px rgba(146, 94, 32, 0.22)',
              display: 'grid',
              gap: wideTable ? 8 : 6,
              ...(wideTable
                ? nSeats === 8
                  ? {
                      gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
                      gridTemplateRows: 'auto minmax(120px, auto) auto auto',
                    }
                  : nSeats === 6
                    ? {
                        gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
                        gridTemplateRows: 'auto minmax(120px, auto) auto',
                      }
                    : nSeats === 5
                      ? {
                          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
                          gridTemplateRows: 'auto minmax(120px, auto) auto',
                        }
                      : {
                          gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 2fr) minmax(0, 1fr)',
                          gridTemplateRows: 'auto minmax(100px, auto) auto',
                        }
                : { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }),
            }}
          >
            {state.players.map((p) => renderSeat(p))}

            {/* 牌桌中央：回合播报 + 判定 + 响应/选牌 */}
            <div
              data-table-center
              style={{
                ...centerPlacement,
                minWidth: 0,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                gap: 6,
                padding: wideTable ? 8 : 6,
                borderRadius: 12,
                boxSizing: 'border-box',
                background: dark ? 'rgba(8, 16, 15, 0.55)' : 'rgba(255, 250, 238, 0.72)',
                border: `1px dashed ${dark ? '#3f5a50' : '#c9a46a'}`,
              }}
            >
              <div
                style={{
                  padding: '6px 9px',
                  borderRadius: 9,
                  border: '1.5px solid #f59e0b',
                  background: dark ? '#292214' : '#fffbeb',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 3,
                  fontSize: 12,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 4 }}>
                  <span style={{ fontWeight: 700, color: dark ? '#fcd34d' : '#b45309' }}>
                    ▶ 当前回合：{fmt(`${curPlayer.name}（${curPlayer.general.name}`)} · {getStageLabel(state)}）
                  </span>
                  <span style={{ fontSize: 11, color: theme.text.secondary }}>
                    第 {state.round} 轮 · 牌堆 {state.deck.length} · 弃牌 {state.discard.length}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: theme.text.primary }}>
                  <strong>最近动作：</strong>
                  {fmt(state.lastAction || state.log[0]) || '对局开始'}
                </div>
              </div>

              {/* 最新判定结果播报 */}
              {state.lastJudge ? (
                <div
                  style={{
                    ...panelStyle,
                    padding: '5px 9px',
                    borderColor: state.lastJudge.success ? theme.text.warning : theme.border.default,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 6,
                    fontSize: 11.5,
                  }}
                >
                  <span>
                    <strong>【{state.lastJudge.reason}】</strong>
                    {fmt(state.lastJudge.playerName)}：{fmt(state.lastJudge.detail)}
                  </span>
                  <span
                    style={{
                      fontWeight: 700,
                      color: isRedSuit(state.lastJudge.card.suit) ? '#dc2626' : theme.text.primary,
                    }}
                  >
                    {cardLabel(state.lastJudge.card)}
                  </span>
                </div>
              ) : null}

              {/* 技能进行中提示（制衡 / 青囊 / 仁德 / 选目标） */}
              {state.phase !== 'respond' && (skillMode !== 'none' || isSelectingTarget || isMyDiscard) ? (
                <div
                  style={{
                    ...panelStyle,
                    border: '2px solid #f59e0b',
                    background: theme.fill.warningSubtle,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                    fontSize: 12.5,
                  }}
                >
                  <div>{centerHint}</div>
                  {skillMode === 'sunquan' ? (
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <Button
                        variant="primary"
                        onClick={() => {
                          if (zhihengIds.length > 0) {
                            setState((prev) => useSgsActiveSkill(prev, 0, { cardIds: zhihengIds }));
                          }
                          resetSelection();
                        }}
                        label={`确认制衡(${zhihengIds.length})`}
                      />
                      <Button variant="quiet" onClick={resetSelection} label="取消" />
                    </div>
                  ) : null}
                </div>
              ) : null}

              {responsePanel}
            </div>
          </div>

          {/* 牌桌正下方：你的手牌区 + 技能按钮 + 结束出牌 */}
          <div
            style={{
              ...panelStyle,
              ...(isHumanTurn ? activeTurnGlow : {}),
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
              <strong style={{ fontSize: 13 }}>
                你的手牌（{human.hand.length}）· {human.general.name}
              </strong>
              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                {isMyPlay && human.general.id === 'sunquan' && !human.skillUsed ? (
                  skillMode === 'sunquan' ? (
                    <>
                      <Button
                        variant="primary"
                        onClick={() => {
                          if (zhihengIds.length > 0) {
                            setState((prev) => useSgsActiveSkill(prev, 0, { cardIds: zhihengIds }));
                          }
                          resetSelection();
                        }}
                        label={`确认制衡(${zhihengIds.length})`}
                      />
                      <Button variant="quiet" onClick={resetSelection} label="取消" />
                    </>
                  ) : (
                    <Button
                      variant="quiet"
                      onClick={() => {
                        resetSelection();
                        setSkillMode('sunquan');
                      }}
                      label="发动【制衡】"
                    />
                  )
                ) : null}

                {isMyPlay && human.general.id === 'huatuo' && !human.skillUsed && human.hand.length > 0 ? (
                  skillMode === 'huatuo' ? (
                    <>
                      {selectedHandCard && human.hp < human.maxHp ? (
                        <Button
                          variant="primary"
                          onClick={() => {
                            setState((prev) => useSgsActiveSkill(prev, 0, { cardIds: [selectedHandCard.id], targetId: 0 }));
                            resetSelection();
                          }}
                          label="为自己回 1 血"
                        />
                      ) : null}
                      <Button variant="quiet" onClick={resetSelection} label="取消青囊" />
                    </>
                  ) : (
                    <Button
                      variant="quiet"
                      onClick={() => {
                        resetSelection();
                        setSkillMode('huatuo');
                      }}
                      label="发动【青囊】"
                    />
                  )
                ) : null}

                {isMyPlay && human.general.id === 'liubei' && !human.skillUsed ? (
                  <>
                    {human.hp < human.maxHp && human.hand.length >= 2 ? (
                      <Button
                        variant="quiet"
                        onClick={() => setState((prev) => useSgsActiveSkill(prev, 0))}
                        label="仁德弃2回1"
                      />
                    ) : null}
                    <Button
                      variant="quiet"
                      onClick={() => {
                        if (skillMode === 'liubeiGive') {
                          resetSelection();
                        } else {
                          resetSelection();
                          setSkillMode('liubeiGive');
                        }
                      }}
                      label={skillMode === 'liubeiGive' ? '取消分牌' : '仁德分牌'}
                    />
                  </>
                ) : null}

                {isMyPlay ? (
                  <Button
                    variant="primary"
                    onClick={() => {
                      resetSelection();
                      setState((prev) => endSgsPlayPhase(prev));
                    }}
                    label="结束出牌"
                  />
                ) : null}
              </div>
            </div>
            {/* 行动提示 */}
            <div style={{ fontSize: 12, color: isMyDiscard ? '#dc2626' : theme.text.secondary }}>
              {isMyDiscard
                ? `弃牌阶段：手牌上限 ${handLimit(human)}，请点击弃置 ${human.hand.length - handLimit(human)} 张手牌。`
                : isMyPlay
                  ? skillMode === 'sunquan'
                    ? `【制衡】模式：点击任意手牌和/或上方装备区牌（已选 ${zhihengIds.length} 张），再点「确认制衡」。`
                    : skillMode === 'huatuo'
                      ? selectedHandCard
                        ? `已选弃牌【${SGS_CARD_META[selectedHandCard.kind].name}】，请点选一名受伤角色或「为自己回 1 血」。`
                        : '【青囊】模式：请先点选任意 1 张手牌（不可选装备牌）。'
                      : skillMode === 'liubeiGive'
                        ? selectedHandCard
                          ? `已选【${SGS_CARD_META[selectedHandCard.kind].name}】，请点击上方角色分给对方。`
                          : '【仁德分牌】：请先点选 1 张手牌，再点目标角色。'
                        : selectedEquipCard
                          ? `已选装备区【${SGS_CARD_META[selectedEquipCard.kind].name}】发动【武圣】，请点击绿色高亮目标出杀。`
                          : selectedHandCard
                            ? `已选中【${SGS_CARD_META[selectedHandCard.kind].name}】，请点击上方绿色高亮角色作为目标。`
                            : '你的出牌阶段：点击手牌直接打出，或先选牌再点目标。'
                  : state.phase === 'over'
                    ? '对局已结束。'
                    : state.phase === 'respond'
                      ? '请先完成上方响应操作。'
                      : `等待 ${fmt(`${curPlayer.name}（${curPlayer.general.name}）`)}出牌…`}
            </div>

            {/* 手牌列表 */}
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {human.hand.map((card) => {
                const meta = SGS_CARD_META[card.kind];
                const red = isRedSuit(card.suit);
                const playable =
                  isMyDiscard ||
                  skillMode === 'sunquan' ||
                  skillMode === 'huatuo' ||
                  skillMode === 'liubeiGive' ||
                  (isMyPlay && canPlaySgsCard(state, 0, card));
                const isSelected = selectedCardId === card.id || zhihengIds.includes(card.id);
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => onCardClick(card)}
                    disabled={!playable && skillMode === 'none'}
                    title={meta.desc}
                    style={{
                      minWidth: 70,
                      maxWidth: 98,
                      padding: '6px 7px',
                      borderRadius: 8,
                      cursor: playable || skillMode !== 'none' ? 'pointer' : 'not-allowed',
                      opacity: playable || skillMode !== 'none' ? 1 : 0.45,
                      border: `1.5px solid ${isSelected ? '#f59e0b' : playable ? theme.border.default : theme.border.default}`,
                      background: isSelected ? (dark ? '#3b2c12' : '#fef3c7') : cardBg,
                      color: theme.text.primary,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      gap: 2,
                      transform: isSelected ? 'translateY(-3px)' : 'none',
                      transition: 'transform 120ms ease',
                    }}
                  >
                    <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                      <span style={{ fontWeight: 700, color: red ? '#dc2626' : theme.text.primary }}>
                        {suitText(card.suit)}
                        {rankText(card.rank)}
                      </span>
                      <span style={{ fontSize: 10, color: theme.text.tertiary }}>
                        {meta.category === 'basic'
                          ? '基本'
                          : meta.category === 'trick'
                            ? '锦囊'
                            : meta.category === 'delay'
                              ? '延时'
                              : '装备'}
                      </span>
                    </div>
                    <strong style={{ fontSize: 12.5 }}>{meta.name}</strong>
                  </button>
                );
              })}
              {human.hand.length === 0 ? (
                <span style={{ fontSize: 12, color: theme.text.secondary }}>
                  当前无手牌{human.general.id === 'zhugeliang' ? '（空城生效中！）' : ''}
                </span>
              ) : null}
            </div>
          </div>

          {/* 战报区 */}
          <div style={{ ...panelStyle, maxHeight: 150, overflowY: 'auto' }}>
            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>战报记录</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5, color: theme.text.secondary }}>
              {state.log.slice(0, 18).map((line, i) => (
                <div key={i}>{fmt(line)}</div>
              ))}
            </div>
          </div>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
