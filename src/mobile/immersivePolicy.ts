import type { PadDir } from './DPad';

export type ImmersiveKind = 'pad' | 'touch' | 'skip';
export type ImmersiveLayout = 'overlay' | 'banded';
export type PadDirMode = 'hold' | 'tap' | 'tap-repeat';

export type PolicyDir = {
  mode: PadDirMode;
  /** Short description of the existing game action this direction maps to. */
  mapsTo: string;
  optional?: boolean;
};

export type PolicyAction = {
  label: string;
  mapsTo: string;
  mode?: 'hold' | 'tap';
};

export type GameImmersivePolicy = {
  kind: ImmersiveKind;
  layout: ImmersiveLayout;
  /** Logical playfield size used to fit the stage without changing aspect. */
  logical?: { w: number; h: number };
  dirs?: Partial<Record<PadDir, PolicyDir>>;
  actions?: PolicyAction[];
  notes?: string;
};

export const PHONE_FRAMES = [
  [320, 568],
  [375, 667],
  [390, 844],
  [430, 932],
  [568, 320],
  [667, 375],
  [844, 390],
  [932, 430],
] as const;

/** Per-game immersive policy. TinyLang is a tool and is intentionally skipped. */
export const IMMERSIVE_POLICY: Record<string, GameImmersivePolicy> = {
  tetris: {
    kind: 'pad',
    layout: 'overlay',
    logical: { w: 300, h: 600 },
    dirs: {
      left: { mode: 'tap-repeat', mapsTo: 'left / A 移动' },
      right: { mode: 'tap-repeat', mapsTo: 'right / D 移动' },
      down: { mode: 'hold', mapsTo: '↓ / S 软降' },
      up: { mode: 'tap', mapsTo: '硬降（触控专用，键盘 ↑ 仍为旋转）' },
    },
    actions: [{ label: '↻', mapsTo: '顺时针旋转' }],
  },
  'tetris-vs': {
    kind: 'pad',
    layout: 'overlay',
    logical: { w: 300, h: 600 },
    dirs: {
      left: { mode: 'tap-repeat', mapsTo: 'left / A 移动' },
      right: { mode: 'tap-repeat', mapsTo: 'right / D 移动' },
      down: { mode: 'hold', mapsTo: '↓ / S 软降' },
      up: { mode: 'tap', mapsTo: '硬降（触控专用，键盘 ↑ 仍为旋转）' },
    },
    actions: [{ label: '↻', mapsTo: '顺时针旋转' }],
    notes: '全屏时本方棋盘为主，对手棋盘缩在角落，不挡住十字键。',
  },
  snake: {
    kind: 'pad',
    layout: 'overlay',
    logical: { w: 1, h: 1 },
    dirs: {
      left: { mode: 'tap', mapsTo: '左转' },
      right: { mode: 'tap', mapsTo: '右转' },
      up: { mode: 'tap', mapsTo: '向上' },
      down: { mode: 'tap', mapsTo: '向下' },
    },
  },
  pacmaze: {
    kind: 'pad',
    layout: 'overlay',
    logical: { w: 504, h: 504 },
    dirs: {
      left: { mode: 'tap', mapsTo: '向左（提前转弯）' },
      right: { mode: 'tap', mapsTo: '向右' },
      up: { mode: 'tap', mapsTo: '向上' },
      down: { mode: 'tap', mapsTo: '向下' },
    },
  },
  sokoban: {
    kind: 'pad',
    layout: 'overlay',
    logical: { w: 16, h: 16 },
    dirs: {
      left: { mode: 'tap-repeat', mapsTo: '左移 / A' },
      right: { mode: 'tap-repeat', mapsTo: '右移 / D' },
      up: { mode: 'tap-repeat', mapsTo: '上移 / W' },
      down: { mode: 'tap-repeat', mapsTo: '下移 / S' },
    },
    actions: [{ label: '撤销', mapsTo: 'Z 撤销' }],
  },
  contra: {
    kind: 'pad',
    layout: 'overlay',
    logical: { w: 900, h: 460 },
    dirs: {
      left: { mode: 'hold', mapsTo: '← / A 移动' },
      right: { mode: 'hold', mapsTo: '→ / D 移动' },
      up: { mode: 'hold', mapsTo: '↑ / W / Space 跳跃' },
      down: { mode: 'hold', mapsTo: '↓（无原功能，禁用）', optional: true },
    },
    actions: [{ label: '开火', mapsTo: 'J / Z 按住连射', mode: 'hold' }],
  },
  invaders: {
    kind: 'pad',
    layout: 'overlay',
    logical: { w: 800, h: 620 },
    dirs: {
      left: { mode: 'hold', mapsTo: '← / A 移动' },
      right: { mode: 'hold', mapsTo: '→ / D 移动' },
    },
    actions: [{ label: '开火', mapsTo: '空格 / ↑ 持续射击', mode: 'hold' }],
  },
  shooter: {
    kind: 'pad',
    layout: 'overlay',
    logical: { w: 480, h: 680 },
    dirs: {
      left: { mode: 'hold', mapsTo: '← / A 移动' },
      right: { mode: 'hold', mapsTo: '→ / D 移动' },
      up: { mode: 'hold', mapsTo: '↑ / W 移动' },
      down: { mode: 'hold', mapsTo: '↓ / S 移动' },
    },
    notes: '自动开火；画布拖动仍可用。',
  },
  tank: {
    kind: 'pad',
    layout: 'overlay',
    logical: { w: 1, h: 1 },
    dirs: {
      up: { mode: 'hold', mapsTo: '↑ / W 移动' },
      down: { mode: 'hold', mapsTo: '↓ / S 移动' },
      left: { mode: 'hold', mapsTo: '← / A 移动' },
      right: { mode: 'hold', mapsTo: '→ / D 移动' },
    },
    actions: [{ label: '开火', mapsTo: '空格 / J 开火', mode: 'hold' }],
  },
  fruit: {
    kind: 'pad',
    layout: 'overlay',
    logical: { w: 800, h: 540 },
    dirs: {
      left: { mode: 'hold', mapsTo: '← / A 移动篮子' },
      right: { mode: 'hold', mapsTo: '→ / D 移动篮子' },
    },
    notes: '也可在画布上拖动篮子。',
  },
  breakout: {
    kind: 'pad',
    layout: 'overlay',
    logical: { w: 900, h: 600 },
    dirs: {
      left: { mode: 'hold', mapsTo: '← 移动挡板' },
      right: { mode: 'hold', mapsTo: '→ 移动挡板' },
    },
    actions: [{ label: '发射', mapsTo: '空格发球' }],
    notes: '也可在场地上滑动挡板。',
  },
  pong: {
    kind: 'pad',
    layout: 'overlay',
    logical: { w: 960, h: 540 },
    dirs: {
      up: { mode: 'hold', mapsTo: 'AI 模式：W / ↑ 玩家一上移；双人：W 玩家一上移' },
      down: { mode: 'hold', mapsTo: 'AI 模式：S / ↓ 玩家一下移；双人：S 玩家一下移' },
    },
    actions: [
      { label: '↑', mapsTo: '双人模式：玩家二 ArrowUp', mode: 'hold' },
      { label: '↓', mapsTo: '双人模式：玩家二 ArrowDown', mode: 'hold' },
    ],
    notes: '画布拖动仍可用；双人右侧圆形键控制玩家二。',
  },
  pinball: {
    kind: 'pad',
    layout: 'overlay',
    logical: { w: 360, h: 640 },
    dirs: {
      left: { mode: 'hold', mapsTo: '左挡板（← / Z / A）' },
      right: { mode: 'hold', mapsTo: '右挡板（→ / M / L）' },
    },
    actions: [{ label: '发射', mapsTo: '空格 / Enter 蓄力发射', mode: 'hold' }],
  },
  '2048': {
    kind: 'pad',
    layout: 'overlay',
    logical: { w: 1, h: 1 },
    dirs: {
      left: { mode: 'tap', mapsTo: '左滑 / ← / A' },
      right: { mode: 'tap', mapsTo: '右滑 / → / D' },
      up: { mode: 'tap', mapsTo: '上滑 / ↑ / W' },
      down: { mode: 'tap', mapsTo: '下滑 / ↓ / S' },
    },
    notes: '棋盘滑动仍可用。',
  },
  huarong: {
    kind: 'pad',
    layout: 'overlay',
    logical: { w: 4, h: 5 },
    dirs: {
      left: { mode: 'tap', mapsTo: '已选棋子左移' },
      right: { mode: 'tap', mapsTo: '已选棋子右移' },
      up: { mode: 'tap', mapsTo: '已选棋子上移' },
      down: { mode: 'tap', mapsTo: '已选棋子下移' },
    },
    notes: '拖动棋子仍可用。',
  },
  flappy: {
    kind: 'touch',
    layout: 'banded',
    logical: { w: 440, h: 600 },
    notes: '点画布或空格拍翅，不强加方向键。',
  },
  jump: {
    kind: 'touch',
    layout: 'banded',
    logical: { w: 760, h: 660 },
    notes: '按住画布或空格蓄力，松开起跳。',
  },
  fishing: {
    kind: 'touch',
    layout: 'banded',
    logical: { w: 4, h: 3 },
    notes: '全屏保留抛竿 / 提竿 / 收线按钮，无方向键。',
  },
  bubbles: {
    kind: 'touch',
    layout: 'banded',
    logical: { w: 420, h: 640 },
    notes: '在场地上按住瞄准、松开发射。',
  },
  rhythm: {
    kind: 'touch',
    layout: 'banded',
    logical: { w: 720, h: 560 },
    notes: '底部四轨按钮对应 D/F/J/K，可同时按两轨；不使用十字键。',
  },
  minesweeper: { kind: 'touch', layout: 'banded', logical: { w: 30, h: 16 }, notes: '点击翻开，长按插旗。' },
  match3: { kind: 'touch', layout: 'banded', logical: { w: 1, h: 1 }, notes: '滑动或点选交换。' },
  sudoku: { kind: 'touch', layout: 'banded', logical: { w: 9, h: 9 }, notes: '点格填写，保留数字键区。' },
  memory: { kind: 'touch', layout: 'banded', logical: { w: 4, h: 4 }, notes: '点牌配对。' },
  gomoku: { kind: 'touch', layout: 'banded', logical: { w: 15, h: 15 }, notes: '点交叉落子。' },
  'gomoku-vs': { kind: 'touch', layout: 'banded', logical: { w: 15, h: 15 }, notes: '点交叉落子；房间号联机，不强加方向键。' },
  slider: { kind: 'touch', layout: 'banded', logical: { w: 1, h: 1 }, notes: '点滑块移动。' },
  tictactoe: { kind: 'touch', layout: 'banded', logical: { w: 3, h: 3 }, notes: '点格落子。' },
  whack: { kind: 'touch', layout: 'banded', logical: { w: 3, h: 3 }, notes: '点洞打击。' },
  lianliankan: { kind: 'touch', layout: 'banded', logical: { w: 10, h: 8 }, notes: '点选配对消除。' },
  reversi: { kind: 'touch', layout: 'banded', logical: { w: 8, h: 8 }, notes: '点格落子。' },
  connect4: { kind: 'touch', layout: 'banded', logical: { w: 7, h: 6 }, notes: '点列落子。' },
  solitaire: { kind: 'touch', layout: 'banded', logical: { w: 7, h: 5 }, notes: '点选与移动纸牌；棋盘过长时可滚动。' },
  blackjack: { kind: 'touch', layout: 'banded', logical: { w: 4, h: 3 }, notes: '保留要牌 / 停牌 / 加倍。' },
  aeroplane: { kind: 'touch', layout: 'banded', logical: { w: 1, h: 1 }, notes: '点棋子与掷骰。' },
  xiangqi: { kind: 'touch', layout: 'banded', logical: { w: 9, h: 10 }, notes: '点选走子。' },
  junqi: { kind: 'touch', layout: 'banded', logical: { w: 5, h: 12 }, notes: '点选翻棋与走子。' },
  tinylang: { kind: 'skip', layout: 'banded', notes: '非游戏工具，不强加全屏。' },
  'yard-defense': { kind: 'touch', layout: 'banded', logical: { w: 800, h: 560 }, notes: '点选单位再点格子布置，不强加方向键。' },
  'sling-workshop': { kind: 'touch', layout: 'banded', logical: { w: 960, h: 540 }, notes: '在弹弓附近拖拽拉弓、松开发射，不强加方向键。' },
  'roll-quest': {
    kind: 'pad',
    layout: 'overlay',
    logical: { w: 800, h: 450 },
    dirs: {
      left: { mode: 'hold', mapsTo: '← / A 向左' },
      right: { mode: 'hold', mapsTo: '→ / D 向右' },
      up: { mode: 'hold', mapsTo: '↑ / W / Space 按住跳跃' },
      down: { mode: 'hold', mapsTo: '↓（无原功能，禁用）', optional: true },
    },
    actions: [{ label: '跳', mapsTo: '按住跳跃，松手提前下落', mode: 'hold' }],
    notes: '按住跳得更高；可同时按方向与跳跃。',
  },
  'street-rush': { kind: 'touch', layout: 'banded', logical: { w: 840, h: 480 }, notes: '点画面射击、右下角换弹，不强加方向键；键盘可用方向键移准星。' },
  'curve-sprint': {
    kind: 'pad',
    layout: 'overlay',
    logical: { w: 960, h: 540 },
    dirs: {
      left: { mode: 'hold', mapsTo: '← / A 左转' },
      right: { mode: 'hold', mapsTo: '→ / D 右转' },
      up: { mode: 'hold', mapsTo: '↑ / W 加速' },
      down: { mode: 'hold', mapsTo: '↓ / S 制动' },
    },
    actions: [
      { label: '漂', mapsTo: '空格 / Shift 按住腰移', mode: 'hold' },
      { label: '氮', mapsTo: 'J / N 氮气', mode: 'hold' },
      { label: '道', mapsTo: 'F 使用机油或护盾', mode: 'hold' },
    ],
    notes: '建议横屏；可同时按转向、加速与腰移。',
  },
  'tactic-sketch': { kind: 'touch', layout: 'banded', logical: { w: 960, h: 540 }, notes: '点选阵型板与战术指令，再看比赛回放；可加速、暂停、中场调整。不强加方向键。' },
  'pitch-clash': {
    kind: 'pad',
    layout: 'overlay',
    logical: { w: 960, h: 540 },
    dirs: {
      left: { mode: 'hold', mapsTo: '← / A 左移' },
      right: { mode: 'hold', mapsTo: '→ / D 右移' },
      up: { mode: 'hold', mapsTo: '↑ / W 上移' },
      down: { mode: 'hold', mapsTo: '↓ / S 下移' },
    },
    actions: [
      { label: '传', mapsTo: '空格 / J / F 传球', mode: 'hold' },
      { label: '射', mapsTo: 'K / L / Shift 射门，无球时抢断', mode: 'hold' },
    ],
    notes: '建议横屏；可同时按方向与传球或射门。',
  },
  'alley-dash': {
    kind: 'pad',
    layout: 'overlay',
    logical: { w: 960, h: 540 },
    dirs: {
      left: { mode: 'hold', mapsTo: '← / A 左转' },
      right: { mode: 'hold', mapsTo: '→ / D 右转' },
      up: { mode: 'hold', mapsTo: '↑ / W 加速' },
      down: { mode: 'hold', mapsTo: '↓ / S 制动' },
    },
    actions: [
      { label: '漂', mapsTo: '空格 / Shift 按住腰移', mode: 'hold' },
      { label: '氮', mapsTo: 'J / N 加速喷射', mode: 'hold' },
    ],
    notes: '建议横屏；可同时按转向、加速与腰移。',
  },
  'slope-camp': {
    kind: 'pad',
    layout: 'overlay',
    logical: { w: 960, h: 540 },
    dirs: {
      left: { mode: 'hold', mapsTo: '← / A 镜头左移' },
      right: { mode: 'hold', mapsTo: '→ / D 镜头右移' },
      up: { mode: 'hold', mapsTo: '↑ / W 镜头上移' },
      down: { mode: 'hold', mapsTo: '↓ / S 镜头下移' },
    },
    actions: [
      { label: '全', mapsTo: 'Q 全选部队', mode: 'tap' },
      { label: '攻', mapsTo: '全军进攻敌营', mode: 'tap' },
      { label: '民', mapsTo: '1 训练民伕', mode: 'tap' },
      { label: '刀', mapsTo: '2 训练刀盾', mode: 'tap' },
      { label: '弓', mapsTo: '3 训练长弓', mode: 'tap' },
    ],
    notes: '建议横屏；点选或框选己方，点地面移动、点敌人进攻，方向键平移镜头。',
  },
  'ash-shed': {
    kind: 'pad',
    layout: 'overlay',
    logical: { w: 960, h: 540 },
    dirs: {
      left: { mode: 'hold', mapsTo: '← / A 左移' },
      right: { mode: 'hold', mapsTo: '→ / D 右移' },
      up: { mode: 'hold', mapsTo: '↑ / W 上移' },
      down: { mode: 'hold', mapsTo: '↓ / S 下移' },
    },
    actions: [
      { label: '射', mapsTo: '空格 / 左键 射击', mode: 'hold' },
      { label: '铳', mapsTo: '1 换短铳', mode: 'tap' },
      { label: '弹', mapsTo: '2 换散弹', mode: 'tap' },
      { label: '包', mapsTo: '3 换震包', mode: 'tap' },
    ],
    notes: '建议横屏；左侧移动，右侧拖动瞄准并射击，可同时移动与开火。',
  },
  landlord: {kind:'touch',layout:'banded',logical:{w:880,h:600},notes:'触控点牌与操作按钮，手牌换行可滚动，不强加方向键。'},
  pool: {kind:'touch',layout:'banded',logical:{w:840,h:540},notes:'点拖瞄准，滑条力度，停稳后按钮击杆；手中球点空位。'},
  snooker: {kind:'touch',layout:'banded',logical:{w:840,h:540},notes:'触控瞄准与指定目标彩球，滑条力度，提示不代打。'},
  tennis: {kind:'pad',layout:'banded',logical:{w:960,h:540},dirs:{left:{mode:'hold',mapsTo:'A / ← 左移'},right:{mode:'hold',mapsTo:'D / → 右移'},up:{mode:'hold',mapsTo:'W / ↑ 上移'},down:{mode:'hold',mapsTo:'S / ↓ 下移'}},actions:[{label:'击',mapsTo:'空格 发球/击球',mode:'hold'}],notes:'建议横屏，方向移动+击球，滑条调落点；提示可开关。'},
  mahjong: {kind:'touch',layout:'banded',logical:{w:920,h:680},notes:'棋牌触控点牌、吃碰杠胡按钮；手牌换行与页面滚动，不使用动作Pad。'},
  go: {kind:'touch',layout:'banded',logical:{w:450,h:450},notes:'触控落子，提示只高亮；停一手、认输与重开均可点选。'},
  chess: { kind: 'touch', layout: 'banded', logical: { w: 8, h: 8 }, notes: '触控点选走子，提示只高亮合法着；可人机或本机双人。不强加方向键。' },
  tiaoqi: { kind: 'touch', layout: 'banded', logical: { w: 620, h: 560 }, notes: '触控点选棋子与落点，提示只高亮；不强加方向键。' },
  'alley-shot': { kind: 'touch', layout: 'banded', logical: { w: 640, h: 360 }, notes: '拖动瞄准或滑条调角度力度，按钮投篮；提示画参考弧，不代投。' },
  'garden-putt': { kind: 'touch', layout: 'banded', logical: { w: 720, h: 420 }, notes: '停稳后拖动瞄准松开推杆；参考线不代推。建议横屏。' },
  'eave-run': {
    kind: 'pad',
    layout: 'overlay',
    logical: { w: 840, h: 320 },
    dirs: {
      up: { mode: 'tap', mapsTo: '空格 / ↑ / W 跳跃' },
      down: { mode: 'hold', mapsTo: '↓ / S 滑铲' },
    },
    actions: [{ label: '跳', mapsTo: '跳跃', mode: 'tap' }],
    notes: '自动向前跑；跳跃过缺口和灯笼，滑铲过低梁。建议横屏。',
  },
  'table-hockey': { kind: 'touch', layout: 'banded', logical: { w: 840, h: 480 }, notes: '左右半场各拖己方球拍，可同时两指；键盘 WASD / 方向键亦可。建议横屏，不强加方向键。' },
  'hue-follow': { kind: 'touch', layout: 'banded', logical: { w: 880, h: 600 }, notes: '触控点牌与出牌、摸牌、换色按钮；同机双人轮流，不强加方向键。' },
  'lily-cross': {
    kind: 'pad',
    layout: 'overlay',
    logical: { w: 396, h: 528 },
    dirs: {
      left: { mode: 'tap', mapsTo: '← / A 左跳' },
      right: { mode: 'tap', mapsTo: '→ / D 右跳' },
      up: { mode: 'tap', mapsTo: '↑ / W 上跳' },
      down: { mode: 'tap', mapsTo: '↓ / S 下跳' },
    },
    notes: '一格一跳穿过车道与浮木。建议竖屏。',
  },
  'ledge-hop': {
    kind: 'pad',
    layout: 'overlay',
    logical: { w: 840, h: 360 },
    dirs: {
      left: { mode: 'hold', mapsTo: '← / A 左移' },
      right: { mode: 'hold', mapsTo: '→ / D 右移' },
      up: { mode: 'tap', mapsTo: '空格 / ↑ / W 跳跃' },
    },
    actions: [{ label: '跳', mapsTo: '跳跃', mode: 'tap' }],
    notes: '短关平台跑酷，左右移动并跳跃。建议横屏。',
  },
  'pin-bowl': { kind: 'touch', layout: 'banded', logical: { w: 420, h: 640 }, notes: '拖动瞄准与力度，按钮或松手投球；滑条亦可。不强加方向键。' },
  'open-cell': { kind: 'touch', layout: 'banded', logical: { w: 7, h: 5 }, notes: '点选与移动纸牌，棋盘过长时可滚动。不强加方向键。' },

};


export const GAME_SOURCE_FILES: Record<string, string> = {
  tetris: 'src/games/tetris.tsx',
  'tetris-vs': 'src/games/tetrisVs.tsx',
  snake: 'src/games/snake.tsx',
  contra: 'src/games/contra.tsx',
  '2048': 'src/games/2048.tsx',
  breakout: 'src/games/breakout.tsx',
  minesweeper: 'src/games/minesweeper.tsx',
  invaders: 'src/games/invaders.tsx',
  pacmaze: 'src/games/pacmaze.tsx',
  sokoban: 'src/games/sokoban.tsx',
  shooter: 'src/games/shooter.tsx',
  flappy: 'src/games/flappy.tsx',
  match3: 'src/games/match3.tsx',
  sudoku: 'src/games/sudoku.tsx',
  pong: 'src/games/pong.tsx',
  memory: 'src/games/memory.tsx',
  tank: 'src/games/tank.tsx',
  fruit: 'src/games/fruit.tsx',
  jump: 'src/games/jump.tsx',
  gomoku: 'src/games/gomoku.tsx',
  'gomoku-vs': 'src/games/gomokuVs.tsx',
  rhythm: 'src/games/rhythm.tsx',
  huarong: 'src/games/huarong.tsx',
  slider: 'src/games/slider.tsx',
  tictactoe: 'src/games/tictactoe.tsx',
  whack: 'src/games/whack.tsx',
  lianliankan: 'src/games/lianliankan.tsx',
  reversi: 'src/games/reversi.tsx',
  connect4: 'src/games/connect4.tsx',
  solitaire: 'src/games/solitaire.tsx',
  blackjack: 'src/games/blackjack.tsx',
  bubbles: 'src/games/bubbles.tsx',
  pinball: 'src/games/pinball.tsx',
  aeroplane: 'src/games/aeroplane.tsx',
  fishing: 'src/games/fishing.tsx',
  xiangqi: 'src/games/xiangqi.tsx',
  junqi: 'src/games/junqi.tsx',
  tinylang: 'src/games/tinylang.tsx',
  'yard-defense': 'src/games/yardDefense.tsx',
  'sling-workshop': 'src/games/slingWorkshop.tsx',
  'roll-quest': 'src/games/rollQuest.tsx',
  'street-rush': 'src/games/streetRush.tsx',
  'curve-sprint': 'src/games/curveSprint.tsx',
  'tactic-sketch': 'src/games/tacticSketch.tsx',
  'pitch-clash': 'src/games/pitchClash.tsx',
  'alley-dash': 'src/games/alleyDash.tsx',
  'slope-camp': 'src/games/slopeCamp.tsx',
  'ash-shed': 'src/games/ashShed.tsx',
  landlord: 'src/games/landlord.tsx',
  go: 'src/games/go.tsx',
  mahjong: 'src/games/mahjong.tsx',
  pool: 'src/games/CueTable.tsx',
  snooker: 'src/games/CueTable.tsx',
  tennis: 'src/games/tennis.tsx',
  chess: 'src/games/chess.tsx',
  tiaoqi: 'src/games/tiaoqi.tsx',
  'alley-shot': 'src/games/alleyShot.tsx',
  'garden-putt': 'src/games/gardenPutt.tsx',
  'eave-run': 'src/games/eaveRun.tsx',
  'table-hockey': 'src/games/tableHockey.tsx',
  'hue-follow': 'src/games/hueFollow.tsx',
  'lily-cross': 'src/games/lilyCross.tsx',
  'ledge-hop': 'src/games/ledgeHop.tsx',
  'pin-bowl': 'src/games/pinBowl.tsx',
  'open-cell': 'src/games/openCell.tsx',
};
