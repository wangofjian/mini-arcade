import type { CSSProperties } from '../compat/grok-canvas';

interface SgsPortraitProps {
  generalId: string;
  size?: number;
  style?: CSSProperties;
}

const FACTION_BG: Record<string, { top: string; bottom: string; rim: string; accent: string }> = {
  caocao: { top: '#1d4ed8', bottom: '#0f172a', rim: '#60a5fa', accent: '#fbbf24' },
  simayi: { top: '#1e3a8a', bottom: '#0b1120', rim: '#818cf8', accent: '#a5b4fc' },
  guojia: { top: '#0369a1', bottom: '#0f172a', rim: '#38bdf8', accent: '#bae6fd' },
  liubei: { top: '#dc2626', bottom: '#450a0a', rim: '#f87171', accent: '#fcd34d' },
  guanyu: { top: '#b91c1c', bottom: '#450a0a', rim: '#fb923c', accent: '#22c55e' },
  zhangfei: { top: '#c2410c', bottom: '#431407', rim: '#fdba74', accent: '#fbbf24' },
  zhaoyun: { top: '#b91c1c', bottom: '#1e293b', rim: '#cbd5e1', accent: '#f8fafc' },
  zhugeliang: { top: '#991b1b', bottom: '#27272a', rim: '#fca5a5', accent: '#fef3c7' },
  sunquan: { top: '#059669', bottom: '#022c22', rim: '#34d399', accent: '#c084fc' },
  zhouyu: { top: '#047857', bottom: '#064e3b', rim: '#6ee7b7', accent: '#f87171' },
  lvbu: { top: '#7e22ce', bottom: '#2e1065', rim: '#d8b4fe', accent: '#fbbf24' },
  huatuo: { top: '#6d28d9', bottom: '#1e1b4b', rim: '#c4b5fd', accent: '#34d399' },
};

function renderGeneralArt(id: string) {
  switch (id) {
    case 'caocao':
      // 魏王冕冠 + 佩剑
      return (
        <>
          {/* Sword behind shoulder */}
          <line x1="52" y1="10" x2="40" y2="54" stroke="#cbd5e1" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="47" y1="16" x2="57" y2="20" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" />
          <circle cx="53" cy="10" r="2.6" fill="#fbbf24" />
          {/* Royal robe */}
          <path d="M10 64 Q14 44 32 44 Q50 44 54 64 Z" fill="#1e293b" stroke="#fbbf24" strokeWidth="1.8" />
          <path d="M24 46 L32 62 L40 46" fill="none" stroke="#fbbf24" strokeWidth="2.2" />
          {/* Face */}
          <ellipse cx="32" cy="31" rx="11.5" ry="13" fill="#f3c9a4" />
          {/* Crown */}
          <rect x="17" y="13" width="30" height="4.5" rx="1.5" fill="#fbbf24" stroke="#92400e" strokeWidth="1" />
          <path d="M21 17.5 L43 17.5 L41 24 L23 24 Z" fill="#1e3a8a" stroke="#fbbf24" strokeWidth="1.2" />
          <circle cx="21" cy="21" r="1.2" fill="#fde68a" />
          <circle cx="27" cy="21" r="1.2" fill="#fde68a" />
          <circle cx="37" cy="21" r="1.2" fill="#fde68a" />
          <circle cx="43" cy="21" r="1.2" fill="#fde68a" />
          {/* Sharp brows & eyes */}
          <path d="M23 28 L29 29.5 M41 28 L35 29.5" stroke="#1e293b" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="27" cy="31.5" r="1.4" fill="#0f172a" />
          <circle cx="37" cy="31.5" r="1.4" fill="#0f172a" />
          {/* Beard */}
          <path d="M24 38 Q32 41 40 38 Q38 46 32 47 Q26 46 24 38 Z" fill="#1e293b" />
        </>
      );

    case 'simayi':
      // 玄色羽冠 + 折扇
      return (
        <>
          {/* Dark robe */}
          <path d="M10 64 Q14 45 32 45 Q50 45 54 64 Z" fill="#0f172a" stroke="#6366f1" strokeWidth="1.8" />
          <path d="M25 46 L32 60 L39 46" fill="none" stroke="#818cf8" strokeWidth="2" />
          {/* Face */}
          <ellipse cx="30" cy="32" rx="11" ry="12.5" fill="#efd0b4" />
          {/* Dark feather cap */}
          <path d="M19 24 Q20 13 30 12 Q40 13 41 24 Z" fill="#1e1b4b" stroke="#818cf8" strokeWidth="1.3" />
          <path d="M26 13 Q30 5 35 12" fill="#4f46e5" />
          <circle cx="30" cy="18" r="2.2" fill="#a5b4fc" />
          {/* Calculating eyes */}
          <path d="M22 29 L28 30.5 M38 29 L32 30.5" stroke="#1e293b" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M23 32.5 Q26 31.2 28.5 32.5 M31.5 32.5 Q34 31.2 37 32.5" stroke="#0f172a" strokeWidth="1.6" fill="none" />
          <path d="M27 40 Q30 45 33 40" fill="#1e293b" />
          {/* Folding fan */}
          <path d="M41 56 L57 42 A14 14 0 0 1 59 56 Z" fill="#e0e7ff" stroke="#4338ca" strokeWidth="1.4" />
          <line x1="41" y1="56" x2="55" y2="48" stroke="#6366f1" strokeWidth="1" />
          <line x1="41" y1="56" x2="58" y2="52" stroke="#6366f1" strokeWidth="1" />
        </>
      );

    case 'guojia':
      // 青衫文士巾 + 竹简
      return (
        <>
          {/* Scholar robe */}
          <path d="M10 64 Q15 45 31 45 Q47 45 52 64 Z" fill="#0e7490" stroke="#7dd3fc" strokeWidth="1.6" />
          <path d="M23 46 L31 61 L39 46" fill="#e0f2fe" opacity="0.85" />
          {/* Face */}
          <ellipse cx="30" cy="32" rx="10.5" ry="12" fill="#f7dbc0" />
          {/* Scholar scarf cap */}
          <path d="M19 25 Q21 14 30 14 Q39 14 41 25 Z" fill="#0369a1" stroke="#bae6fd" strokeWidth="1.3" />
          <path d="M39 20 L46 31" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
          {/* Gentle eyes & smile */}
          <circle cx="26" cy="31.5" r="1.4" fill="#0f172a" />
          <circle cx="34" cy="31.5" r="1.4" fill="#0f172a" />
          <path d="M27 38 Q30 40.5 33 38" stroke="#9a3412" strokeWidth="1.4" fill="none" strokeLinecap="round" />
          {/* Bamboo scroll */}
          <rect x="44" y="39" width="12" height="17" rx="2" fill="#fde68a" stroke="#92400e" strokeWidth="1.3" />
          <line x1="48" y1="40" x2="48" y2="55" stroke="#b45309" strokeWidth="1" />
          <line x1="52" y1="40" x2="52" y2="55" stroke="#b45309" strokeWidth="1" />
          <line x1="44" y1="45" x2="56" y2="45" stroke="#92400e" strokeWidth="1" />
        </>
      );

    case 'liubei':
      // 汉室冠 + 双股剑
      return (
        <>
          {/* Twin sword hilts behind */}
          <line x1="12" y1="14" x2="24" y2="48" stroke="#e2e8f0" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="52" y1="14" x2="40" y2="48" stroke="#e2e8f0" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="12" cy="14" r="2.5" fill="#fbbf24" />
          <circle cx="52" cy="14" r="2.5" fill="#fbbf24" />
          {/* Han robe */}
          <path d="M10 64 Q14 44 32 44 Q50 44 54 64 Z" fill="#991b1b" stroke="#fbbf24" strokeWidth="1.8" />
          <path d="M24 46 L32 62 L40 46" fill="none" stroke="#fcd34d" strokeWidth="2.2" />
          {/* Face */}
          <ellipse cx="32" cy="31" rx="11.5" ry="12.5" fill="#f5cea8" />
          {/* Han crown */}
          <path d="M21 22 L24 12 L40 12 L43 22 Z" fill="#fbbf24" stroke="#92400e" strokeWidth="1.3" />
          <circle cx="32" cy="17" r="2.3" fill="#dc2626" />
          {/* Kind eyes & mustache */}
          <circle cx="27.5" cy="30.5" r="1.5" fill="#1e293b" />
          <circle cx="36.5" cy="30.5" r="1.5" fill="#1e293b" />
          <path d="M26 37 Q32 39.5 38 37" stroke="#3f2718" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </>
      );

    case 'guanyu':
      // 红脸长髯 + 绿袍 + 青龙偃月刀
      return (
        <>
          {/* Green Dragon Crescent Blade */}
          <line x1="51" y1="8" x2="49" y2="62" stroke="#78350f" strokeWidth="2.8" />
          <path d="M51 8 Q62 16 57 30 L50 24 Z" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.2" />
          {/* Green robe */}
          <path d="M8 64 Q12 44 30 44 Q46 44 50 64 Z" fill="#15803d" stroke="#fbbf24" strokeWidth="1.8" />
          {/* Iconic RED face */}
          <ellipse cx="29" cy="30" rx="11.5" ry="12.5" fill="#dc2626" />
          {/* Green cap */}
          <path d="M18 23 Q20 11 29 11 Q38 11 40 23 Z" fill="#166534" stroke="#fbbf24" strokeWidth="1.4" />
          {/* Phoenix eyes */}
          <path d="M21 27 L27 28.5 M37 27 L31 28.5" stroke="#111827" strokeWidth="1.9" strokeLinecap="round" />
          <path d="M22 30.5 Q25 29.5 27.5 31 M30.5 31 Q33 29.5 36 30.5" stroke="#111827" strokeWidth="1.7" fill="none" />
          {/* Long flowing black beard */}
          <path d="M21 37 Q29 40 37 37 L35 58 Q29 62 23 58 Z" fill="#111827" />
        </>
      );

    case 'zhangfei':
      // 黑面虎须 + 丈八蛇矛
      return (
        <>
          {/* Serpent Spear */}
          <path d="M52 6 Q57 12 51 18 Q46 23 52 29 L52 62" stroke="#cbd5e1" strokeWidth="2.8" fill="none" strokeLinecap="round" />
          {/* Armor */}
          <path d="M8 64 Q12 44 30 44 Q46 44 50 64 Z" fill="#292524" stroke="#f59e0b" strokeWidth="2" />
          {/* Iconic DARK face */}
          <ellipse cx="29" cy="30" rx="12" ry="12.5" fill="#57534e" />
          {/* Headband */}
          <rect x="17" y="18" width="24" height="4.5" rx="2" fill="#dc2626" stroke="#fbbf24" strokeWidth="1" />
          <path d="M19 18 Q29 9 39 18 Z" fill="#1c1917" />
          {/* Wide fierce eyes */}
          <circle cx="24.5" cy="29.5" r="2.7" fill="#fff" />
          <circle cx="33.5" cy="29.5" r="2.7" fill="#fff" />
          <circle cx="24.5" cy="29.5" r="1.4" fill="#0f172a" />
          <circle cx="33.5" cy="29.5" r="1.4" fill="#0f172a" />
          {/* Bristling tiger whiskers */}
          <path d="M17 36 L24 37 L18 42 L25 41 L29 48 L33 41 L40 42 L34 37 L41 36 L35 34 L29 36 L23 34 Z" fill="#0f172a" />
        </>
      );

    case 'zhaoyun':
      // 银盔白甲 + 亮银枪
      return (
        <>
          {/* Silver spear */}
          <line x1="52" y1="7" x2="48" y2="62" stroke="#cbd5e1" strokeWidth="2.6" />
          <polygon points="52,4 56,16 48,16" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1" />
          <path d="M49 17 Q56 19 52 24" stroke="#ef4444" strokeWidth="2.4" fill="none" />
          {/* White silver armor */}
          <path d="M8 64 Q13 44 30 44 Q46 44 50 64 Z" fill="#f1f5f9" stroke="#64748b" strokeWidth="1.8" />
          <path d="M22 47 L30 58 L38 47" fill="#3b82f6" opacity="0.7" />
          {/* Face */}
          <ellipse cx="29" cy="31" rx="10.5" ry="12" fill="#f7d7bc" />
          {/* Silver helmet + plume */}
          <path d="M17 26 Q18 13 29 12 Q40 13 41 26 Z" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.4" />
          <path d="M29 12 Q24 4 16 9" stroke="#f8fafc" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          {/* Determined eyes */}
          <path d="M22 28.5 L27 29.5 M36 28.5 L31 29.5" stroke="#1e293b" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="25.5" cy="31.5" r="1.4" fill="#0f172a" />
          <circle cx="32.5" cy="31.5" r="1.4" fill="#0f172a" />
          <path d="M26 37.5 L32 37.5" stroke="#9a3412" strokeWidth="1.5" strokeLinecap="round" />
        </>
      );

    case 'zhugeliang':
      // 道冠纶巾 + 白羽扇
      return (
        <>
          {/* Taoist robe */}
          <path d="M9 64 Q14 45 30 45 Q46 45 51 64 Z" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.6" />
          <path d="M22 46 L30 62 L38 46" fill="none" stroke="#1e293b" strokeWidth="2.2" />
          {/* Face */}
          <ellipse cx="29" cy="31" rx="10.5" ry="12" fill="#f6d8bc" />
          {/* Taoist silk cap */}
          <path d="M19 24 L21 12 L37 12 L39 24 Z" fill="#1e293b" stroke="#cbd5e1" strokeWidth="1.2" />
          <line x1="21" y1="18" x2="37" y2="18" stroke="#fbbf24" strokeWidth="1.5" />
          {/* Calm eyes & goatee */}
          <circle cx="25.5" cy="31" r="1.4" fill="#0f172a" />
          <circle cx="32.5" cy="31" r="1.4" fill="#0f172a" />
          <path d="M27 39 Q29 46 31 39" fill="#1e293b" />
          {/* White feather fan */}
          <ellipse cx="49" cy="46" rx="9" ry="11" transform="rotate(-18 49 46)" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.4" />
          <line x1="45" y1="54" x2="43" y2="63" stroke="#92400e" strokeWidth="2.2" />
          <line x1="46" y1="40" x2="52" y2="48" stroke="#e2e8f0" strokeWidth="1.2" />
        </>
      );

    case 'sunquan':
      // 吴王紫金冠 + 碧眼紫髯
      return (
        <>
          {/* Emerald & gold royal robe */}
          <path d="M10 64 Q14 44 32 44 Q50 44 54 64 Z" fill="#065f46" stroke="#fbbf24" strokeWidth="1.8" />
          <path d="M24 46 L32 62 L40 46" fill="none" stroke="#fbbf24" strokeWidth="2.2" />
          {/* Face */}
          <ellipse cx="32" cy="31" rx="11.5" ry="12.5" fill="#f3caa3" />
          {/* Purple-gold crown */}
          <path d="M20 22 L23 11 L32 15 L41 11 L44 22 Z" fill="#9333ea" stroke="#fbbf24" strokeWidth="1.5" />
          <circle cx="32" cy="18" r="2.2" fill="#fbbf24" />
          {/* Emerald eyes (碧眼) */}
          <circle cx="27.5" cy="30.5" r="1.8" fill="#10b981" />
          <circle cx="36.5" cy="30.5" r="1.8" fill="#10b981" />
          <circle cx="27.5" cy="30.5" r="0.8" fill="#022c22" />
          <circle cx="36.5" cy="30.5" r="0.8" fill="#022c22" />
          {/* Purple-red beard (紫髯) */}
          <path d="M24 38 Q32 41 40 38 Q38 46 32 48 Q26 46 24 38 Z" fill="#7e22ce" />
        </>
      );

    case 'zhouyu':
      // 白袍赤巾 + 佩剑
      return (
        <>
          {/* Sword hilt */}
          <line x1="52" y1="12" x2="42" y2="52" stroke="#e2e8f0" strokeWidth="2.6" />
          <line x1="47" y1="18" x2="56" y2="21" stroke="#fbbf24" strokeWidth="2.4" />
          {/* White robe with red sash */}
          <path d="M10 64 Q14 45 31 45 Q48 45 52 64 Z" fill="#f8fafc" stroke="#10b981" strokeWidth="1.6" />
          <path d="M20 48 L41 62" stroke="#dc2626" strokeWidth="3.2" />
          {/* Face */}
          <ellipse cx="31" cy="31" rx="10.5" ry="12" fill="#f8dac0" />
          {/* Crimson headband & hair */}
          <path d="M20 24 Q22 13 31 13 Q40 13 42 24 Z" fill="#1e293b" />
          <rect x="20" y="19" width="22" height="4" rx="1.5" fill="#dc2626" />
          <path d="M41 21 L49 27" stroke="#dc2626" strokeWidth="2.6" strokeLinecap="round" />
          {/* Handsome eyes */}
          <circle cx="27" cy="31" r="1.4" fill="#0f172a" />
          <circle cx="35" cy="31" r="1.4" fill="#0f172a" />
          <path d="M28 37.5 Q31 39.5 34 37.5" stroke="#b91c1c" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        </>
      );

    case 'lvbu':
      // 紫金双翎冠 + 方天画戟
      return (
        <>
          {/* Two dramatic pheasant feathers */}
          <path d="M25 14 Q14 4 6 15" stroke="#fbbf24" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d="M35 14 Q46 4 54 15" stroke="#fbbf24" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          {/* Sky Piercer Halberd */}
          <line x1="54" y1="7" x2="52" y2="62" stroke="#92400e" strokeWidth="2.6" />
          <path d="M54 8 L58 18 L50 18 Z" fill="#f8fafc" />
          <path d="M46 18 Q54 24 61 18" stroke="#e2e8f0" strokeWidth="2.4" fill="none" />
          {/* Dark purple & gold armor */}
          <path d="M8 64 Q12 44 30 44 Q47 44 50 64 Z" fill="#4c1d95" stroke="#fbbf24" strokeWidth="2" />
          {/* Face */}
          <ellipse cx="30" cy="31" rx="11" ry="12" fill="#f0c49a" />
          {/* Purple-gold crown */}
          <path d="M21 22 L24 12 L36 12 L39 22 Z" fill="#fbbf24" stroke="#6b21a8" strokeWidth="1.4" />
          <circle cx="30" cy="17" r="2.2" fill="#dc2626" />
          {/* Fierce brows & eyes */}
          <path d="M22 27.5 L28 29.5 M38 27.5 L32 29.5" stroke="#111827" strokeWidth="2" strokeLinecap="round" />
          <circle cx="26" cy="31.5" r="1.5" fill="#0f172a" />
          <circle cx="34" cy="31.5" r="1.5" fill="#0f172a" />
          <path d="M26 38 L34 38" stroke="#7c2d12" strokeWidth="1.8" strokeLinecap="round" />
        </>
      );

    case 'huatuo':
    default:
      // 银须青巾 + 药葫芦
      return (
        <>
          {/* Healer robe */}
          <path d="M9 64 Q13 45 30 45 Q46 45 50 64 Z" fill="#0f766e" stroke="#a7f3d0" strokeWidth="1.6" />
          {/* Face */}
          <ellipse cx="29" cy="30" rx="11" ry="12" fill="#f4cfb0" />
          {/* Green healer cap */}
          <path d="M18 24 Q20 12 29 12 Q38 12 40 24 Z" fill="#047857" stroke="#6ee7b7" strokeWidth="1.3" />
          {/* Silver brows & warm eyes */}
          <path d="M22 27 Q25 25.5 28 27 M30 27 Q33 25.5 36 27" stroke="#f1f5f9" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <circle cx="25.5" cy="30.5" r="1.4" fill="#0f172a" />
          <circle cx="32.5" cy="30.5" r="1.4" fill="#0f172a" />
          {/* Silver beard */}
          <path d="M21 37 Q29 40 37 37 Q35 50 29 52 Q23 50 21 37 Z" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="0.8" />
          {/* Medicine gourd (药葫芦) */}
          <circle cx="51" cy="43" r="4.5" fill="#f59e0b" stroke="#92400e" strokeWidth="1.2" />
          <circle cx="51" cy="52" r="6.5" fill="#f59e0b" stroke="#92400e" strokeWidth="1.2" />
          <line x1="47" y1="47" x2="55" y2="47" stroke="#dc2626" strokeWidth="1.6" />
        </>
      );
  }
}

export function SgsPortrait({ generalId, size = 44, style }: SgsPortraitProps) {
  const palette = FACTION_BG[generalId] ?? FACTION_BG.caocao;
  const gradId = `sgs-bg-${generalId}-${size}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      style={{
        borderRadius: Math.round(size * 0.2),
        flexShrink: 0,
        display: 'block',
        boxShadow: '0 1px 3px rgba(0,0,0,0.25)',
        ...style,
      }}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={palette.top} />
          <stop offset="100%" stopColor={palette.bottom} />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="62" height="62" rx="11" fill={`url(#${gradId})`} stroke={palette.rim} strokeWidth="2.2" />
      <circle cx="32" cy="28" r="22" fill={palette.accent} opacity="0.11" />
      {renderGeneralArt(generalId)}
    </svg>
  );
}
