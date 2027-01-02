import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

export const GAME_CATEGORIES = [
  { id: 'classic', label: '经典桌面' },
  { id: 'arcade', label: '街机动作' },
  { id: 'shooter', label: '射击对抗' },
  { id: 'puzzle', label: '益智解谜' },
  { id: 'board', label: '棋牌' },
  { id: 'strategy', label: '策略' },
  { id: 'sports', label: '体育竞速' },
  { id: 'online', label: '联机专区' },
  { id: 'party', label: '聚会工具' },
] as const;

export type GameCategoryId = (typeof GAME_CATEGORIES)[number]['id'];

export type GameComponent = LazyExoticComponent<ComponentType>;

function loadGame(loader: () => Promise<{ default: ComponentType }>): GameComponent {
  return lazy(loader);
}

export type GameEntry = {
  slug: string;
  title: string;
  site: string;
  tip: string;
  canvasId: string;
  component: GameComponent;
  category?: GameCategoryId;
  saves?: string;
  bonus?: boolean;
};

export type OfficialGameEntry = GameEntry & { category: GameCategoryId };

export const games: OfficialGameEntry[] = [
  { slug: 'tetris', category: 'arcade', title: '俄罗斯方块', site: '经典方块，踢墙/暂存/幽灵落点', tip: '先看幽灵落点，再决定摆放；暂存能救场。', canvasId: '0ec334d7-8623-4d7f-b7d1-faaf3b268081', component: loadGame(() => import('./games/tetris')) },
  { slug: 'tetris-vs', category: 'online', title: '双人对战俄罗斯方块', site: '房间号联机，垃圾行对战', tip: '把房间链接发给朋友，双方准备后开局；消两行以上就给对方堆垃圾。', canvasId: 'b7e2c14f-3a90-4d5e-9c18-6f4a8e2d1c70', component: loadGame(() => import('./games/tetrisVs')) },
  { slug: 'snake', category: 'arcade', title: '贪吃蛇', site: '穿墙、提速', tip: '留出回转空间，熟悉节奏后再挑战提速。', canvasId: 'b718e570-8b77-49b4-95a8-da5ee2cc312c', component: loadGame(() => import('./games/snake')) },
  { slug: 'contra', category: 'shooter', title: '魂斗罗', site: '经典横版跑跳射击，突破三段防线', tip: '边移动边射击，跳跃避开迎面的攻击。', canvasId: '504f45ad-4e14-4d85-8b91-2b1aa0e87604', component: loadGame(() => import('./games/contra')) },
  { slug: '2048', category: 'puzzle', title: '2048', site: '滑动合并', tip: '尽量把最大数字留在一个角落。', canvasId: '231ec411-01c8-4b7e-9de0-3d1d3594eff2', component: loadGame(() => import('./games/2048')) },
  { slug: 'breakout', category: 'arcade', title: '打砖块', site: '三关弹球', tip: '观察球的回落方向，提前移动挡板接球。', canvasId: 'af68b29d-66a7-4a77-b8cf-72d718b1a0b8', component: loadGame(() => import('./games/breakout')) },
  { slug: 'minesweeper', category: 'classic', title: '扫雷', site: '三档难度', tip: '数字表示相邻雷数，先处理能确定的格子。', canvasId: 'c0a47b24-5cca-4b9c-b36f-908afb3cb40c', component: loadGame(() => import('./games/minesweeper')) },
  { slug: 'invaders', category: 'shooter', title: '太空侵略者', site: '经典太空射击，抵御成群进犯的外星舰队', tip: '保持移动，利用屏障争取射击机会。', canvasId: '367d80b9-3fe6-47c4-82dc-37eabf90eb75', component: loadGame(() => import('./games/invaders')) },
  { slug: 'pacmaze', category: 'arcade', title: '吃豆人', site: '在迷宫中吃豆，躲开或反击追来的幽灵', tip: '先规划绕行路线，避免把自己堵进死角。', canvasId: 'f58a6340-23e1-4db7-bfbe-e94f23fab73a', component: loadGame(() => import('./games/pacmaze')) },
  { slug: 'sokoban', category: 'puzzle', title: '推箱子', site: '八关可解谜题', tip: '先想后推，卡住就撤销；步数越少越好。', canvasId: 'acc54e29-9781-482b-b050-78eef7ffbb65', component: loadGame(() => import('./games/sokoban')) },
  { slug: 'shooter', category: 'shooter', title: '飞机大战', site: '经典纵向射击，捡强化迎战Boss', tip: '保持走位，捡强化，Boss 来时优先躲弹幕。', canvasId: '707833c5-8706-4399-80cc-dd786358d91c', component: loadGame(() => import('./games/shooter')) },
  { slug: 'flappy', category: 'arcade', title: '像素鸟', site: '点击拍翅，穿过绿色管道的缺口', tip: '节奏比力气重要，贴着缺口下沿飞更稳。', canvasId: '7331d520-b5ad-4479-a52a-4a6d389a28ba', component: loadGame(() => import('./games/flappy')) },
  { slug: 'match3', category: 'puzzle', title: '消消乐', site: '三消连锁', tip: '优先做能连锁的交换，步数比眼前一分更重要。', canvasId: 'c264550d-2dd6-4f60-93fa-3608ca68c60d', component: loadGame(() => import('./games/match3')) },
  { slug: 'sudoku', category: 'puzzle', title: '数独', site: '三档唯一解', tip: '先填只能唯一确定的格，笔记模式很有用。', canvasId: '44f906d9-6936-4bf0-b7ae-25ee8ffa841a', component: loadGame(() => import('./games/sudoku')) },
  { slug: 'pong', category: 'sports', title: '乒乓', site: '人机/双人对打', tip: '用拍面边缘打出角度，比正中间回球更难接。', canvasId: 'bd697708-1277-4874-9191-e70400919e80', component: loadGame(() => import('./games/pong')) },
  { slug: 'memory', category: 'puzzle', title: '翻牌记忆', site: '翻牌配对', tip: '先扫一遍再翻，记住大概位置比乱点省步数。', canvasId: '1662bd19-4761-4a5c-b6ae-d4bc933ef1f7', component: loadGame(() => import('./games/memory')) },
  { slug: 'tank', category: 'shooter', title: '坦克大战', site: '经典坦克大战，摧毁砖墙，守住基地', tip: '砖墙可拆，钢墙挡弹；别让敌人摸到基地。', canvasId: '1cbfff36-9e17-4247-a494-3b3dd9dfc5c4', component: loadGame(() => import('./games/tank')) },
  { slug: 'fruit', category: 'sports', title: '接水果', site: '下落接取', tip: '烂果别接；连击时稳住左右，别贪远的。', canvasId: '4b6025ed-a3f0-44c3-a18f-c85ef0d78ab1', component: loadGame(() => import('./games/fruit')) },
  { slug: 'jump', category: 'puzzle', title: '跳一跳', site: '蓄力跳远', tip: '看距离松手，踩中心才有连击。', canvasId: '80ed57f6-a5ce-459c-984e-9f3b801b27c0', component: loadGame(() => import('./games/jump')), saves: '本机 localStorage 键 hop-original-best，仅保存最高分，不跨设备同步。' },
  { slug: 'gomoku', category: 'board', title: '五子棋', site: '双人/人机', tip: '攻防兼顾；活三别随便给对手。', canvasId: '14239be4-a132-4c13-919e-c1280b45df1c', component: loadGame(() => import('./games/gomoku')) },
  { slug: 'gomoku-vs', category: 'online', title: '房间号联机五子棋', site: '房间号联机，自由规则五子棋', tip: '把房间链接发给朋友，双方准备后开局；黑先，连五即胜。', canvasId: 'c4a8e2b1-7d35-4f90-9a16-2e8b5c1d7f04', component: loadGame(() => import('./games/gomokuVs')) },
  { slug: 'turn-table', category: 'online', title: '回合约战', site: '通用房间联机：四子棋、跳棋、象棋、国际象棋', tip: '创建房间发链接，双方准备后轮流下子；不占用原有方块/五子棋房间。', canvasId: 'd5b9f3c2-8e46-5a01-0b27-3f9c6d2e8a15', component: loadGame(() => import('./games/turnTable')) },
  { slug: 'rhythm', category: 'arcade', title: '节奏点按', site: '四轨打拍', tip: 'DFJK 对四轨，贴判定线再按，连击别断。', canvasId: 'cd7c4d60-54ad-4b30-8a72-8bc5db4f3f61', component: loadGame(() => import('./games/rhythm')) },
  { slug: 'huarong', category: 'puzzle', title: '华容道', site: '滑块逃生', tip: '先给曹操腾出竖向通道，别把自己堵死。', canvasId: '908fc54f-97a7-4608-b85d-2af59702f517', component: loadGame(() => import('./games/huarong')) },
  { slug: 'slider', category: 'puzzle', title: '滑动拼图', site: '数字滑块', tip: '先排好一行再解下一行，别把空白卡死在角里。', canvasId: 'e5d930c7-a8bc-4904-ac2c-715bc477a008', component: loadGame(() => import('./games/slider')) },
  { slug: 'tictactoe', category: 'board', title: '井字棋', site: '双人/无败AI', tip: '对 AI 最多平局；想赢就找朋友双人。', canvasId: '2a556992-f3de-4580-8ff8-36b123130c7a', component: loadGame(() => import('./games/tictactoe')) },
  { slug: 'whack', category: 'arcade', title: '打地鼠', site: '限时点洞', tip: '盯最快冒头的洞，别空点；越往后越快。', canvasId: 'd9cbd155-ae39-4463-8a89-c9220903e15d', component: loadGame(() => import('./games/whack')) },
  { slug: 'lianliankan', category: 'puzzle', title: '连连看', site: '两弯连通消对', tip: '先清边角和直线；卡住就用重排，别空耗时间。', canvasId: 'd5af817d-5ead-41b4-adfb-617e59865d22', component: loadGame(() => import('./games/lianliankan')) },
  { slug: 'reversi', category: 'board', title: '黑白棋', site: '双人/人机奥赛罗', tip: '抢角、控边；别轻易给对手角点。', canvasId: '76be132f-638b-43b1-96e1-e76ae496bebe', component: loadGame(() => import('./games/reversi')) },
  { slug: 'connect4', category: 'board', title: '四子棋', site: '双人/人机重力四连', tip: '优先堵对手三连，中间列价值更高。', canvasId: '1df99db2-2f61-45f3-89b9-a427df7e0443', component: loadGame(() => import('./games/connect4')) },
  { slug: 'solitaire', category: 'classic', title: '纸牌接龙', site: 'Klondike单张/三张', tip: '先翻暗牌；能收基础牌就收，别堵同色长龙。', canvasId: 'cca2289c-e1c5-4999-b2fa-d370e428c462', component: loadGame(() => import('./games/solitaire')) },
  { slug: 'blackjack', category: 'board', title: '二十一点', site: '虚拟筹码，要牌/停牌/加倍', tip: '天然二十一点按 3:2 赔；没把握就停，别轻易爆牌。', canvasId: '106e6be9-3b29-49e6-9bc2-15abbd35222f', component: loadGame(() => import('./games/blackjack')) },
  { slug: 'bubbles', category: 'arcade', title: '泡泡龙', site: '瞄准发射，三色消除', tip: '借墙反弹打到边角同色；注意别把泡泡堆到虚线。', canvasId: 'ad65a45b-2105-48a9-a9c6-c32c2da65898', component: loadGame(() => import('./games/bubbles')) },
  { slug: 'pinball', category: 'classic', title: '弹球', site: '弹珠台三球记分', tip: '先蓄力发射，再用左右挡板把球打回弹射器。', canvasId: 'c6ea6157-d5bd-4371-8f3b-accc8be0807b', component: loadGame(() => import('./games/pinball')) },
  { slug: 'aeroplane', category: 'board', title: '飞行棋', site: '四色简化人机', tip: '先把棋子飞出来；能撞就撞，终点要点数刚好。', canvasId: '2dd74d62-138b-40da-afce-d8f29d3a82e0', component: loadGame(() => import('./games/aeroplane')) },
  { slug: 'fishing', category: 'sports', title: '钓鱼', site: '抛竿咬钩收线', tip: '咬钩立刻提竿，收线时把张力留在绿色区间。', canvasId: '1fdc1b83-7f4c-4a27-b8a6-16db1ae0b67e', component: loadGame(() => import('./games/fishing')) },
  { slug: 'xiangqi', category: 'board', title: '中国象棋', site: '标准棋盘本地双人，合法提示一步', tip: '先看将帅照面和蹩马腿；被将军必须先应将。', canvasId: '83489b60-1f35-42b4-86d4-8d71861306ee', component: loadGame(() => import('./games/xiangqi')) },
  { slug: 'junqi', category: 'board', title: '军棋', site: '双人暗棋翻棋', tip: '工兵才能排雷，炸弹同归于尽；目标是吃掉军旗。', canvasId: 'f8651a64-0109-4e1c-b44e-5e555c8d490e', component: loadGame(() => import('./games/junqi')) },
  { slug: 'yard-defense', category: 'strategy', title: '植物大战僵尸', site: '分路塔防，布置植物守卫抵挡成群来敌', tip: '先放露盘攒资源，喷壶打远程，藤蔓挡路；飞蛾不会啃植物，要从下方打。', canvasId: 'a8f3c219-6e4d-4b1a-9c75-2d8e0f4a6b13', component: loadGame(() => import('./games/yardDefense')), saves: '本机 localStorage 键 yard-defense-save，保存已解锁关卡、星级和最高分，不跨设备同步。存储不可用时仍可游玩，只是刷新后进度不会保留。' },
  { slug: 'sling-workshop', category: 'puzzle', title: '弹射工坊', site: '拉弓弹射，打落陶罐', tip: '向后拉弓瞄准，看抛物线再松手；玻璃怕铁珠，先拆支撑会塌。', canvasId: '3d7e91b4-5c28-4f6a-8e19-1b4c7d0a2f56', component: loadGame(() => import('./games/slingWorkshop')), saves: '本机 localStorage 键 sling-workshop-save，保存已解锁关卡、星级和最高分，不跨设备同步。存储不可用时仍可游玩，只是刷新后进度不会保留。' },
  { slug: 'roll-quest', category: 'puzzle', title: '滚球历险', site: '一颗小球跳跃闯关', tip: '按住跳跃会跳得更高，松手提前下落。尖刺和掉出场地会回到检查点。', canvasId: '6b2a15e8-9d43-4c70-a1f2-8e5d3c7b0941', component: loadGame(() => import('./games/rollQuest')), saves: '本机 localStorage 键 roll-quest-save，保存已解锁关卡、星级和最高分，不跨设备同步。存储不可用时仍可游玩，只是刷新后进度不会保留。' },
  { slug: 'street-rush', category: 'shooter', title: '上海滩', site: '夜色街区定点射击，镜头分段推进', tip: '看到预警圈再开火，红标优先解决；弹匣打空要点换弹。', canvasId: '9c4f20d1-8a67-4e35-b2c8-5f1a7d3e6092', component: loadGame(() => import('./games/streetRush')), saves: '本机 localStorage 键 street-rush-save，保存已解锁关卡、星级和最高分，不跨设备同步。存储不可用时仍可游玩，只是刷新后进度不会保留。' },
  { slug: 'curve-sprint', category: 'sports', title: '跑跑卡丁车', site: '俯视卡丁车竞速，漂移与氮气', tip: '过弯按住漂移再松开有短加速，直道用氮气。第一且进入目标时间为三星。', canvasId: 'c7d2e4f1-8a53-4b6c-9d10-2e5f8a7b3c46', component: loadGame(() => import('./games/curveSprint')), saves: '本机 localStorage 键 curve-sprint-save，保存已解锁关卡、星级和最高分，不跨设备同步。存储不可用时仍可游玩，只是刷新后进度不会保留。' },
  { slug: 'tactic-sketch', category: 'strategy', title: '足球经理', site: '安排足球阵型与战术，中场可调整指令', tip: '选阵型和压迫、控球或反击，看球场上的传球走位如何被安排带出来。赢球且净胜或控球达标为三星。', canvasId: 'e8b4a1c6-2f59-4d73-9e20-7a6c5b8d1042', component: loadGame(() => import('./games/tacticSketch')), saves: '本机 localStorage 键 tactic-sketch-save，保存已解锁场次、星级和最高分，不跨设备同步。存储不可用时仍可游玩，只是刷新后进度不会保留。' },
  { slug: 'pitch-clash', category: 'sports', title: '小场争锋', site: '俯视 3v3，传球射门抢断', tip: '控制带「你」标记的球员，空格传球、K 射门，无球时抢断。先下 N 球或限时多进球者获胜。', canvasId: 'b6e1c8d4-4a27-4f90-9c3e-5d8a2b7f1046', component: loadGame(() => import('./games/pitchClash')), saves: '本机 localStorage 键 pitch-clash-save，保存已解锁场次、星级和最高分，不跨设备同步。存储不可用时仍可游玩，只是刷新后进度不会保留。' },
  { slug: 'alley-dash', category: 'sports', title: '疯狂出租车', site: '开出租车穿街走巷，送客越快赚钱越多', tip: '靠近客人自动上车，送到目的地下车；漂移过弯、加速冲直线。达到定额且剩余时间多为三星。', canvasId: 'c4a8e3f1-7b26-4d90-ae15-6f9c2d8b3047', component: loadGame(() => import('./games/alleyDash')), saves: '本机 localStorage 键 alley-dash-save，保存已解锁关卡、星级和最高分，不跨设备同步。存储不可用时仍可游玩，只是刷新后进度不会保留。' },
  { slug: 'slope-camp', category: 'strategy', title: '红色警戒', site: '经典即时战略，采集资源、建造基地、训练部队', tip: '民伕收粮，建校场练兵，框选部队去推对面大营。破营且剩余时间多、损失少为三星。', canvasId: 'd5b9f2a8-3c14-4e71-8b26-7a1d4c9e5083', component: loadGame(() => import('./games/slopeCamp')), saves: '本机 localStorage 键 slope-camp-save，保存已解锁关卡、星级和最高分，不跨设备同步。存储不可用时仍可游玩，只是刷新后进度不会保留。' },
  { slug: 'ash-shed', category: 'shooter', title: '反恐精英', site: '俯视双摇杆枪战，人机清场', tip: '一边移动一边瞄准射击，货垛可作掩护。清点敌人或撤离栈口；时间与生命充裕为三星。', canvasId: 'e6c1a3b7-4d25-4f82-9c37-8b2e5d0a6194', component: loadGame(() => import('./games/ashShed')), saves: '本机 localStorage 键 ash-shed-save，保存已解锁关卡、星级和最高分，不跨设备同步。存储不可用时仍可游玩，只是刷新后进度不会保留。' },
  { slug: 'landlord', category: 'board', title: '斗地主', site: '一人对两AI，无现金玩法', tip: '提示只选合法牌，不会代走；两家过牌后重新领出。', canvasId: '19c8c2bd-04aa-4e21-8180-9ce44b14f0a1', component: loadGame(() => import('./games/landlord')), saves: '牌局（含叫地主进度、手牌与出牌记录）自动保存在本机浏览器，刷新或离开后可继续；点「重开」重新发牌。无金钱玩法。' },
  { slug: 'go', category: 'board', title: '围棋入门', site: '9路人机或本机双人，提子与提示', tip: '先看棋块的气，提示只高亮不代走；双停结束，盘面简化面积计分。', canvasId: '943e60b8-144e-4b37-9d4f-40019e76ff01', component: loadGame(() => import('./games/go')), saves: '棋局与人机/双人模式自动保存在本机浏览器，刷新或离开后可继续；点「重开」重新开局。' },
  { slug: 'mahjong', category: 'board', title: '四人麻将·基础版', site: '人对三AI，136张基础吃碰杠胡', tip: '先摸后打，吃限上家；提示只高亮，抢牌时可选组合或过。无现金与筹码。', canvasId: '3b569874-13d4-4f15-9c3e-5ad50ab26251', component: loadGame(() => import('./games/mahjong')), saves: '仅在本页内存保留当前局，不新增存档键；刷新或离开重新发牌。' },
  { slug: 'pool', category: 'sports', title: '8球·简化版', site: '桌球单双色分组，人机或本机双人', tip: '停稳再击杆，犯规手中球；清组后合法黑8取胜，提示只建议瞄准。', canvasId: '892764b2-cea5-43ae-a3b2-73456cd58b61', component: loadGame(() => import('./games/pool')), saves: '仅当前页面保留单局，不新增存档键，刷新重开。' },
  { slug: 'snooker', category: 'sports', title: '6红球斯诺克·简化版', site: '红彩交替，黄到黑清彩计分', tip: '先打红球再指定彩球；彩球复位，犯规至少罚4分。', canvasId: '936b8acd-6468-48fb-9753-3a30dfbc3e87', component: loadGame(() => import('./games/snooker')), saves: '仅当前页面保留比分与单局，刷新重开。' },
  { slug: 'tennis', category: 'sports', title: '小场网球·抢七', site: '俯视人机，7分净胜2', tip: '移动到位再挥拍，注意落地与球高；可开预测落点参考，不自动接球。', canvasId: 'd6e09ca8-70ce-4e3b-9bb8-318ee13a405b', component: loadGame(() => import('./games/tennis')), saves: '仅当前页面保留抢七比分，不新增存档键，刷新重开。' },
  { slug: 'chess', category: 'board', title: '国际象棋', site: '标准棋盘人机或本机双人，合法提示一步', tip: '先看王的安全再出动；提示只高亮合法着，不会代走。', canvasId: 'cbc75b39-bda9-42ab-ba15-9844cf0cf424', component: loadGame(() => import('./games/chess')), saves: '棋局、模式与执棋方自动保存在本机浏览器，刷新或离开后可继续；点「重开」重新开局。' },
  { slug: 'tiaoqi', category: 'board', title: '跳棋', site: '六角星二人简化，人机或本机双人', tip: '能连跳就连跳；提示只高亮，不会代跳。', canvasId: '59b8c99a-a720-417d-b96e-c90b5b8a4a94', component: loadGame(() => import('./games/tiaoqi')), saves: '棋局、模式与先手自动保存在本机浏览器，刷新或离开后可继续；点「重开」重新开局。' },
  { slug: 'alley-shot', category: 'sports', title: '巷口投篮', site: '计分投篮，可轮流双人', tip: '看篮筐高低再调整角度和力度；参考弧不是必进。', canvasId: '101ac3f1-fd5b-4638-9f6e-b1659e12eb51', component: loadGame(() => import('./games/alleyShot')), saves: '本机 localStorage 键 alley-shot-save，保存已解锁关卡、星级和最高分，不跨设备同步。存储不可用时仍可游玩，只是刷新后进度不会保留。' },
  { slug: 'garden-putt', category: 'sports', title: '花园推杆', site: '短洞迷你高尔夫，轮流双人', tip: '停稳再推，沙坑更涩；参考线不会代推。', canvasId: 'dd25206a-f249-4d54-a2ab-54f35a303c1a', component: loadGame(() => import('./games/gardenPutt')), saves: '本机 localStorage 键 garden-putt-save，保存已解锁关卡、星级和最高分，不跨设备同步。存储不可用时仍可游玩，只是刷新后进度不会保留。' },
  { slug: 'eave-run', category: 'arcade', title: '屋檐疾走', site: '短程屋檐跑酷，跳跃与滑铲', tip: '缺口和灯笼要跳，低梁要铲；提示只标危险，不代跳。', canvasId: '90a2f6bf-9d3e-4af4-bb01-6522d02973ea', component: loadGame(() => import('./games/eaveRun')), saves: '本机 localStorage 键 eave-run-save，保存已解锁关卡、星级和最高分，不跨设备同步。存储不可用时仍可游玩，只是刷新后进度不会保留。' },
  { slug: 'table-hockey', category: 'sports', title: '对桌冰球', site: '同机双人空气冰球，亦可人机', tip: '一人一边拖拍，挡住来球再反击；站位提示不会自动挡。', canvasId: '8bffeaef-20da-491c-8c1b-e72e2fd46774', component: loadGame(() => import('./games/tableHockey')), saves: '本机 localStorage 键 table-hockey-save，保存已解锁人机档位、星级和最高分，不跨设备同步。存储不可用时仍可游玩，只是刷新后进度不会保留。' },
  { slug: 'hue-follow', category: 'board', title: 'UNO', site: '跟色或跟点，可人机或同机双人', tip: '对得上花色、点数或同类特殊牌就能出；换色后指定新花色。提示只建议，不代出。', canvasId: '7c2a91e4-5b6d-4f18-9e3a-2d8c4b17a6f0', component: loadGame(() => import('./games/hueFollow')) },
  { slug: 'lily-cross', category: 'arcade', title: '青蛙过河', site: '穿越车道与河面浮木', tip: '一格一跳，先躲车再踏浮木，占满对岸莲叶。提示只标方向，不代跳。', canvasId: 'a14e8c20-9f3b-4d6a-8c71-5e2b90d4f3a8', component: loadGame(() => import('./games/lilyCross')), saves: '本机 localStorage 键 lily-cross-save，保存已解锁关卡、星级和最高分，不跨设备同步。存储不可用时仍可游玩，只是刷新后进度不会保留。' },
  { slug: 'ledge-hop', category: 'arcade', title: '短平台跳跃', site: '短关平台跑酷，移动与跳跃', tip: '左右跑、跳过缺口和尖刺，到达旗子即可。提示只标前方缺口，不代跳。', canvasId: '3d9f6b12-8a4c-4e7f-b201-6c5d8e9a4b73', component: loadGame(() => import('./games/ledgeHop')), saves: '本机 localStorage 键 ledge-hop-save，保存已解锁关卡、星级和最高分，不跨设备同步。存储不可用时仍可游玩，只是刷新后进度不会保留。' },
  { slug: 'pin-bowl', category: 'sports', title: '保龄球', site: '十局计分，可单人或轮流双人', tip: '拖动瞄准再投球；全中与补中按常规加算。参考线不代投。', canvasId: 'e58c2d7a-1b4f-4c93-9d60-8a7e3f21c5b4', component: loadGame(() => import('./games/pinBowl')) },
  { slug: 'open-cell', category: 'classic', title: '空当接龙', site: '八列、四空位、四归位，可撤销', tip: '异色降序叠放，同花从 A 归位。提示只建议一步，不代走。', canvasId: 'b6f0d3a9-2c71-4e85-a14b-9d3e7c8f2056', component: loadGame(() => import('./games/openCell')) },
  { slug: 'jungle-chess', category: 'board', title: '斗兽棋', site: '7×9 动物棋，狮虎跳河，人机或同机双人', tip: '鼠能吃象也能下水；对方踩进你的陷阱就失去战力。提示只高亮，不会代走。', canvasId: 'c3a7e1d5-2b48-4f96-8e0a-71d5c9b3f204', component: loadGame(() => import('./games/jungleChess')), saves: '棋局、模式、难度、执方与撤销记录自动保存在本机浏览器，刷新或离开后可继续；点「重开」重新开局。' },
  { slug: 'checkers', category: 'board', title: '国际跳棋', site: '8×8 强制吃子与连跳，人机或同机双人', tip: '有子可吃就必须吃，连跳别漏；到底线升王。提示只高亮，不会代走。', canvasId: 'd8f2b6a0-4c19-4e73-a5b8-2e6f90c1d437', component: loadGame(() => import('./games/checkers')), saves: '棋局（含连跳进度）、模式、难度、执方与撤销记录自动保存在本机浏览器，刷新或离开后可继续；点「重开」重新开局。' },
  { slug: 'yacht-dice', category: 'board', title: '快艇骰子', site: '五骰十三项计分，单人刷分或同机双人', tip: '前两次掷完可点骰子保留；上区满 63 加 35。提示只建议，不会代填。', canvasId: 'e1c4a8f2-7d35-4b60-9a2e-5f8b1c6d0937', component: loadGame(() => import('./games/yachtDice')), saves: '本机 localStorage 键 yacht-dice-save，保存单人最高分，不跨设备同步。存储不可用时仍可游玩，只是刷新后最高分不会保留。' },
  { slug: 'plane-strike', category: 'strategy', title: '炸飞机', site: '10×10 纸笔推理，单人猜阵或同机双人', tip: '根据空、伤、沉推断机头位置；双人交接时先遮住屏幕。提示只标一格，不会代点。', canvasId: 'f5b9d2c7-1e46-4a83-b0d7-3c8e6a2f9154', component: loadGame(() => import('./games/planeStrike')), saves: '对局（含单人/双人玩法、布阵与攻击记录）自动保存在本机浏览器，刷新或离开后可继续；同机双人在布阵或对攻中恢复时先遮住阵型，由当前玩家点「我已接手，继续」后显示。' },
  { slug: 'party-score', category: 'party', title: '聚会计分板', site: '2–12 人离线记分，撤销、流水与排行', tip: '先点玩家再按快捷分值；一轮多人得分可用同时结算。', canvasId: 'a2d6f0b8-3c57-4e91-8f24-6b1d9e7c5a30', component: loadGame(() => import('./games/partyScore')), saves: '本机 localStorage 键 party-score-save，保存名单、分数、流水与撤销记录，不跨设备同步。存储不可用时仍可记分，只是刷新后不会保留。' },
  { slug: 'party-prompt', category: 'party', title: '聚会抽题器', site: '真心话、大冒险或随机，四套原创题库', tip: '抽过的题不会重复；有名单时按顺序轮流，换一题不换人。', canvasId: 'b7e3c9a1-5d28-4f64-9b07-1a4e8d2f6c53', component: loadGame(() => import('./games/partyPrompt')), saves: '抽题进度、已抽记录、题库、类型与名单自动保存在本机浏览器，刷新或离开后可继续；点「重新开始」清空。' },
  { slug: 'word-spy', category: 'party', title: '谁是卧底', site: '离线传手机派对，3–10 人找出卧底', tip: '看词时别让别人看到屏幕，描述时不要直接说出自己的词。', canvasId: 'c9a1e5d3-8f72-4b06-a3d9-7e2c4f1b8065', component: loadGame(() => import('./games/wordSpy')), saves: '本局身份、进度与设置（人数、名单、卧底/白板、自定义词、已用词对）自动保存在本机浏览器，刷新或离开后可继续；恢复时若停在看词页会先退回交接页，不直接亮出词语。' },
  { slug: 'mancala', category: 'board', title: '非洲播棋', site: '两排六坑播种吃子，人机或同机双人', tip: '最后一子落入己方仓可再走一步；落入己方空坑可吃对面。提示只高亮，不会代走。', canvasId: 'a4c8e2f6-1d39-4b75-8e0a-6c2f9d4b7135', component: loadGame(() => import('./games/mancala')), saves: '棋局、模式、难度、执方与撤销记录自动保存在本机浏览器，刷新或离开后可继续；点「重开」重新开局。' },
  { slug: 'wall-path', category: 'board', title: '步步为营', site: '9×9 走子或放墙，先到对面者胜', tip: '墙能拖慢对方，但不能把任何一方完全封死。提示只高亮，不会代走。', canvasId: 'b5d9f3a7-2e40-4c86-9f1b-7d3a0e5c8246', component: loadGame(() => import('./games/wallPath')), saves: '棋局、模式、难度、执方与撤销记录自动保存在本机浏览器，刷新或离开后可继续；点「重开」重新开局。' },
  { slug: 'backgammon', category: 'board', title: '双陆棋', site: '24 点掷骰走子，人机或同机双人', tip: '尽量用完骰子；被打回的子要先重新进入。提示只高亮，不会代走。', canvasId: 'c6e0a4b8-3f51-4d97-a02c-8e4b1f6d9357', component: loadGame(() => import('./games/backgammon')), saves: '棋局（含本回合骰子与剩余点数）、模式、难度、执方与撤销记录自动保存在本机浏览器，刷新或离开后可继续；点「重新开始」重新开局。' },
  { slug: 'dice-bluff', category: 'board', title: '大话骰', site: '摇骰叫点与开盅，单人对电脑或同机传手机', tip: '没人叫过 1 时，1 点可当任意点；叫点要越叫越大。提示只建议，不会代叫。', canvasId: 'd7f1b5c9-4a62-4e08-b13d-9f5c2a7e0468', component: loadGame(() => import('./games/diceBluff')), saves: '对局、玩法与人数自动保存在本机浏览器，刷新或离开后可继续；同机传手机模式在看骰或叫点中恢复时先退回交接遮罩，由当前玩家点「我已接手，查看我的骰子」后显示。' },
  { slug: 'dice-stop', category: 'board', title: '欲罢不能', site: '四骰配对推进列标记，继续还是停手', tip: '一回合最多占 3 列临时标记，贪多容易爆掉。提示只建议，不会代操作。', canvasId: 'e8a2c6d0-5b73-4f19-824e-0a6d3b8f1579', component: loadGame(() => import('./games/diceStop')), saves: '对局、玩法与人数自动保存在本机浏览器，刷新或离开后可继续；点「重开」重新开局。' },
  { slug: 'number-deduce', category: 'puzzle', title: '达芬奇密码', site: '黑白数字牌推理，人机或同机双人', tip: '利用从小到大的排序缩小范围；没把握时可以停手。提示只建议，不会代猜。', canvasId: 'f9b3d7e1-6c84-4a20-935f-1b7e4c9a2680', component: loadGame(() => import('./games/numberDeduce')), saves: '对局、玩法与难度自动保存在本机浏览器，刷新或离开后可继续；同机双人在放置任意牌、猜牌或决定阶段恢复时先遮住手牌，由当前玩家点「我已接手，查看我的牌」后显示。' },
  { slug: 'number-meld', category: 'board', title: '拉密', site: '四色数字组顺组刻，首次出门三十点', tip: '先凑够出门点数再拆组；提示只建议，不会代出。', canvasId: 'a1b2c3d4-1111-4e01-8a01-000000000001', component: loadGame(() => import('./games/numberMeld')), saves: '对局自动保存在本机浏览器，刷新或离开后可继续；点「新局」重开。' },
  { slug: 'bell-match', category: 'board', title: '德国心脏病', site: '翻水果牌抢铃，总数恰五可抢', tip: '看清场上总数再抢；抢错会扣分。电脑有反应延迟。', canvasId: 'a1b2c3d4-1111-4e01-8a01-000000000002', component: loadGame(() => import('./games/bellMatch')), saves: '比分与牌堆自动保存在本机浏览器，刷新或离开后可继续；点「新开一局」重开。' },
  { slug: 'move-cards', category: 'board', title: '角斗士棋', site: '五乘五棋盘，用招式牌移动棋子', tip: '先选招式再走子；吃主将或抵达主阵即胜。提示只建议，不会代走。', canvasId: 'a1b2c3d4-1111-4e01-8a01-000000000003', component: loadGame(() => import('./games/moveCards')), saves: '棋局自动保存在本机浏览器，刷新或离开后可继续；点「新局」重开。' },
  { slug: 'shogi', category: 'board', title: '将棋', site: '九乘九成驹与打入，人机或同机双人', tip: '打入注意二步和底线限制；提示只高亮，不会代走。', canvasId: 'a1b2c3d4-1111-4e01-8a01-000000000004', component: loadGame(() => import('./games/shogi')), saves: '棋局自动保存在本机浏览器，刷新或离开后可继续；点「新局」重开。' },
  { slug: 'mini-sports', category: 'sports', title: '胡闹运动会', site: '反应灯、比大小、停表手三项合集', tip: '三项累计总分；同机多人轮流上阵。', canvasId: 'a1b2c3d4-1111-4e01-8a01-000000000005', component: loadGame(() => import('./games/miniSports')), saves: '比分与进度自动保存在本机浏览器，刷新或离开后可继续；点「重新开始」重开。' },
  { slug: 'role-pass', category: 'party', title: '狼人杀', site: '离线发放狼人杀身份，引导夜晚与白天投票，4–10 人', tip: '看身份时遮好屏幕；夜晚提示只给法官流程，不代裁定。', canvasId: 'a1b2c3d4-1111-4e01-8a01-000000000006', component: loadGame(() => import('./games/rolePass')), saves: '本局身份与进度自动保存在本机浏览器，刷新或离开后可继续；恢复时不会直接亮出身份。' },
  { slug: 'word-code', category: 'party', title: '行动代号', site: '五乘五词板，队长给线索队员猜词', tip: '队长看颜色图时请遮罩；猜到刺客立即失败。', canvasId: 'a1b2c3d4-1111-4e01-8a01-000000000007', component: loadGame(() => import('./games/wordCode')), saves: '本局词板与进度自动保存在本机浏览器，刷新或离开后可继续；恢复时队长颜色图先遮住。' },
  { slug: 'bluff-play', category: 'party', title: '骗子酒馆', site: '声明目标牌，下家相信或质疑', tip: '空牌可冒充目标；质疑后翻开判真假。无饮酒。', canvasId: 'a1b2c3d4-1111-4e01-8a01-000000000008', component: loadGame(() => import('./games/bluffPlay')), saves: '对局自动保存在本机浏览器，刷新或离开后可继续；传手机模式恢复时先隐藏手牌。' },
  { slug: 'secret-letter', category: 'board', title: '情书', site: '数字牌效果与密信标记，人机或同机', tip: '侍女可保护；打出公主会出局。提示只建议，不会代打。', canvasId: 'a1b2c3d4-1111-4e01-8a01-000000000009', component: loadGame(() => import('./games/secretLetter')), saves: '对局自动保存在本机浏览器，刷新或离开后可继续；传手机模式恢复时先隐藏手牌。' },
  { slug: 'city-tycoon', category: 'board', title: '大富翁', site: '20 格环形购地加盖与收租，2–4 人人机或同机', tip: '可抵押赎回；放弃购买会进入拍卖；同机可向他人发起交易。', canvasId: 'a1b2c3d4-1111-4e01-8a01-000000000010', component: loadGame(() => import('./games/cityTycoon')), saves: '对局自动保存在本机浏览器（键 city-tycoon-match），刷新或离开后可继续；点「新局」重开。' },
  { slug: 'gem-craft', category: 'board', title: '璀璨宝石', site: '五色筹码攒永久减免、买三阶卡迎贵族，先达 15 分胜', tip: '前期先攒低费卡减免，超 10 枚筹码需弃回；黄金可当百搭。提示只建议，不会代点。', canvasId: 'a1b2c3d4-1111-4e01-8a01-000000000011', component: loadGame(() => import('./games/gemCraft')), saves: '对局自动保存在本机浏览器（键 gem-craft-match），刷新或离开后可继续；点「新局」重开。' },
  { slug: 'hex-settlers', category: 'board', title: '卡坦岛', site: '七块六角岛上的资源交易与建设：港口、发展卡与玩家交易', tip: '沿海港口可 2:1/3:1；发展卡含骑士与丰收；可向他人发起交易。', canvasId: 'a1b2c3d4-1111-4e01-8a01-000000000012', component: loadGame(() => import('./games/hexSettlers')), saves: '对局自动保存在本机浏览器（键 hex-settlers-match），刷新或离开后可继续；点「新局」重开。' },
  { slug: 'sling-birds', category: 'puzzle', title: '愤怒的小鸟', site: '拉弓弹射小鸟，飞行中发动技能摧毁堡垒', tip: '迅羽、分羽、冲羽、爆羽各有技能；看准弹道松手，飞行中再点发动。', canvasId: 'b2c3d4e5-2222-4f02-9b02-100000000001', component: loadGame(() => import('./games/slingBirds')), saves: '关卡解锁与星级保存在本机浏览器。' },
  { slug: 'hook-gold', category: 'arcade', title: '黄金矿工', site: '钩子摆动抓金块石头，限时达标，关间商店买道具', tip: '钻石分高体重轻；过关后用金币买怀表、强力钩等。', canvasId: 'b2c3d4e5-2222-4f02-9b02-100000000002', component: loadGame(() => import('./games/hookGold')), saves: '关卡进度保存在本机浏览器。' },
  { slug: 'ice-fire-pair', category: 'puzzle', title: '森林冰火人', site: '同屏合作，冰怕熔岩火怕水', tip: '两套按键/触控，一起踩按钮开门到各自出口。', canvasId: 'b2c3d4e5-2222-4f02-9b02-100000000003', component: loadGame(() => import('./games/iceFirePair')), saves: '关卡进度保存在本机浏览器。' },
  { slug: 'bubble-blast', category: 'arcade', title: '泡泡堂', site: '网格放泡泡十字爆炸，人机或同机双人', tip: '炸软墙可掉落射程/多泡/加速，别被火焰扫到。', canvasId: 'b2c3d4e5-2222-4f02-9b02-100000000004', component: loadGame(() => import('./games/bubbleBlast')), saves: '玩法偏好保存在本机浏览器。' },
  { slug: 'orb-track', category: 'arcade', title: '祖玛', site: '沿曲线轨道发射彩珠，三联同色消除', tip: '点珠串位置插入当前颜色，别让珠子进洞。', canvasId: 'b2c3d4e5-2222-4f02-9b02-100000000005', component: loadGame(() => import('./games/orbTrack')), saves: '最高分保存在本机浏览器。' },
  { slug: 'stick-brawl', category: 'arcade', title: '闪客快打', site: '横版火柴人近战清波次过关', tip: '左右移动跳跃出拳，一波波打倒来敌。', canvasId: 'b2c3d4e5-2222-4f02-9b02-100000000006', component: loadGame(() => import('./games/stickBrawl')), saves: '关卡进度保存在本机浏览器。' },
  { slug: 'cave-flight', category: 'arcade', title: '直升机穿洞', site: '按住上升松开下降，穿起伏洞壁比距离', tip: '和像素鸟不同：要持续按住才上升。', canvasId: 'b2c3d4e5-2222-4f02-9b02-100000000007', component: loadGame(() => import('./games/caveFlight')), saves: '最佳距离保存在本机浏览器。' },
  { slug: 'sleepwalk-guide', category: 'puzzle', title: '梦游先生', site: '角色自动前进，点机关改变路线到家', tip: '转向垫、桥、停步垫配合使用。', canvasId: 'b2c3d4e5-2222-4f02-9b02-100000000008', component: loadGame(() => import('./games/sleepwalkGuide')), saves: '关卡进度保存在本机浏览器。' },
  { slug: 'key-tower', category: 'strategy', title: '魔塔', site: '打怪捡钥匙开门，逐层登上八层魔塔', tip: '算好攻防再硬拼；八层高塔可通关。', canvasId: 'b2c3d4e5-2222-4f02-9b02-100000000009', component: loadGame(() => import('./games/keyTower')), saves: '通关进度保存在本机浏览器。' },
  { slug: 'deep-shaft', category: 'arcade', title: '是男人就下100层', site: '平台上升往下踩，避开顶刺与刺板', tip: '传送带、弹簧、窄板都有；别被顶到刺上。', canvasId: 'b2c3d4e5-2222-4f02-9b02-10000000000a', component: loadGame(() => import('./games/deepShaft')), saves: '最高层保存在本机浏览器。' },
  { slug: 'high-tower', category: 'arcade', title: '是男人就上100层', site: '左右移动跳跃往上爬，计层数', tip: '和是男人就下100层相反：这是向上跳。', canvasId: 'b2c3d4e5-2222-4f02-9b02-10000000000b', component: loadGame(() => import('./games/highTower')), saves: '最高层保存在本机浏览器。' },
  { slug: 'zhajinhua', category: 'board', title: '炸金花', site: '虚拟筹码三张比牌，闷牌/看牌/比牌', tip: '闷牌单注、看牌双倍；不同花 2-3-5 可吃豹子。纯虚拟筹码仅供娱乐。', canvasId: 'c3d4e5f6-3333-4f03-9b03-100000000001', component: loadGame(() => import('./games/zhajinhua')), saves: '虚拟筹码保存在本机 localStorage（zhajinhua-match）。' },
  { slug: 'pai-gow', category: 'board', title: '骨牌牌九', site: '32 张传统骨牌，配头尾两道对决', tip: '头道不能大于尾道，支持一键推荐配牌；全胜赢、一胜一负和局。纯虚拟筹码仅供娱乐。', canvasId: 'c3d4e5f6-3333-4f03-9b03-100000000002', component: loadGame(() => import('./games/paiGow')), saves: '虚拟筹码保存在本机 localStorage（pai-gow-match）。' },
  { slug: 'texas-holdem', category: 'board', title: '德州扑克', site: '四人盲注桌，四轮下注与 7 选 5 摊牌', tip: '支持过牌、跟注、加注、全押边池与平分底池。纯虚拟筹码仅供娱乐。', canvasId: 'c3d4e5f6-3333-4f03-9b03-100000000003', component: loadGame(() => import('./games/texasHoldem')), saves: '虚拟筹码保存在本机 localStorage（texas-holdem-match）。' },
  { slug: 'five-card-stud', category: 'board', title: '五张梭哈', site: '标准 52 张牌，一暗四明逐张加注', tip: '每轮由明牌最大者先说话，最后亮底牌比五张牌型。纯虚拟筹码仅供娱乐。', canvasId: 'c3d4e5f6-3333-4f03-9b03-100000000004', component: loadGame(() => import('./games/fiveCardStud')), saves: '虚拟筹码保存在本机 localStorage（five-card-stud-match）。' },
  { slug: 'roulette', category: 'board', title: '欧式轮盘', site: '单零 37 格转盘，单号/红黑/区间多注', tip: '单号 1:35，打/列 1:2，红黑单双大小 1:1；可重复上局下注。纯虚拟筹码仅供娱乐。', canvasId: 'c3d4e5f6-3333-4f03-9b03-100000000005', component: loadGame(() => import('./games/roulette')), saves: '虚拟筹码保存在本机 localStorage（roulette-match）。' },
  { slug: 'sic-bo', category: 'board', title: '骰宝', site: '三颗骰子押大小、单双、点数与豹子', tip: '大小单双遇豹子通吃，任意豹子 1:30，指定豹子 1:150。纯虚拟筹码仅供娱乐。', canvasId: 'c3d4e5f6-3333-4f03-9b03-100000000006', component: loadGame(() => import('./games/sicBo')), saves: '虚拟筹码保存在本机 localStorage（sic-bo-match）。' },
  { slug: 'baccarat', category: 'board', title: '百家乐', site: '6 副牌牌靴，标准第三张补牌表与路单', tip: '押庄 1:0.95、押闲 1:1、押和 1:8（和局庄闲退本金），附珠盘路与大路。纯虚拟筹码仅供娱乐。', canvasId: 'c3d4e5f6-3333-4f03-9b03-100000000007', component: loadGame(() => import('./games/baccarat')), saves: '虚拟筹码保存在本机 localStorage（baccarat-match）。' },
  { slug: 'general-duel', category: 'strategy', title: '名将演武', site: '五人身份局与 1v1 演武，武将技能与锦囊对战', tip: '支持主公/忠臣/反贼/内奸身份局与 1v1 演武，含距离、装备、锦囊与濒死求药。', canvasId: 'd4e5f6a7-4444-4f04-9b04-100000000001', component: loadGame(() => import('./games/generalDuel')), saves: '对局进度保存在本机 localStorage（general-duel-match）。' },
  { slug: 'spire-deck', category: 'strategy', title: '杀戮尖塔', site: '十层爬塔肉鸽构筑，双职业与意图攻防', tip: '铁卫与灵刃双职业，看敌方意图出牌，过关三选一、营地升级、商店删牌直面塔顶首领。', canvasId: 'd4e5f6a7-4444-4f04-9b04-100000000002', component: loadGame(() => import('./games/spireDeck')), saves: '攀塔进度保存在本机 localStorage（spire-deck-match）。' },
  { slug: 'joker-poker', category: 'strategy', title: '小丑牌', site: '八关扑克闯关，用特殊牌和秘卷叠加倍率得分', tip: '每关限定出牌与弃牌次数，凑标准扑克牌型，关间商店购买特殊牌和牌型升级秘卷滚雪球。', canvasId: 'd4e5f6a7-4444-4f04-9b04-100000000003', component: loadGame(() => import('./games/jokerPoker')), saves: '闯关进度保存在本机 localStorage（joker-poker-match）。' },
  { slug: 'mana-clash', category: 'strategy', title: '炉石传说', site: '1v1 随从法术对决，三套流派与五大关键词', tip: '每回合涨法力水晶，召唤随从与法术解场，含嘲讽、冲锋、圣盾、战吼与亡语机制。', canvasId: 'd4e5f6a7-4444-4f04-9b04-100000000004', component: loadGame(() => import('./games/manaClash')), saves: '对战进度保存在本机 localStorage（mana-clash-match）。' },
  { slug: 'lane-front', category: 'strategy', title: '漫威终极逆转', site: '六回合三条战线博弈，随机地形与光环配合', tip: '前 3 回合依次揭示地形规则，每回合能量 1→6，赢下至少两条战线取胜。', canvasId: 'd4e5f6a7-4444-4f04-9b04-100000000005', component: loadGame(() => import('./games/laneFront')), saves: '对局进度保存在本机 localStorage（lane-front-match）。' },
  { slug: 'realm-builder', category: 'strategy', title: '皇舆争霸', site: '公共市场牌库构筑，八种行动牌与王冠竞速', tip: '从公共供应区购买财宝、行动牌与王冠分数牌，算牌库循环与电脑竞速抢分。', canvasId: 'd4e5f6a7-4444-4f04-9b04-100000000006', component: loadGame(() => import('./games/realmBuilder')), saves: '对局进度保存在本机 localStorage（realm-builder-match）。' },
  { slug: 'sanguosha', category: 'strategy', title: '三国杀', site: '魏蜀吴群 12 位名将，花色判定区与经典锦囊装备', tip: '支持 5 人身份局与 1v1 单挑；含乐不思蜀、闪电、八卦阵、诸葛连弩、青龙偃月刀等经典牌。', canvasId: 'e5f6a7b8-5555-4f05-9b05-100000000001', component: loadGame(() => import('./games/sanguosha')), saves: '对局进度保存在本机 localStorage（sanguosha-match）。' },
  { slug: 'yingxiongsha', category: 'strategy', title: '英雄杀', site: '跨朝代 12 位历代名将，3v3 阵营战与 5 人身份局', tip: '含画地为牢、天雷、釜底抽薪、探囊取物、虎符、龙鳞刀、玉如意等特色牌与团战玩法。', canvasId: 'e5f6a7b8-5555-4f05-9b05-100000000002', component: loadGame(() => import('./games/yingxiongsha')), saves: '对局进度保存在本机 localStorage（yingxiongsha-match）。' },
];

export const bonus: GameEntry[] = [
  { slug: 'tinylang', title: 'TinyLang 玩具解释器', site: '页内语言解释器 · 示例、Tokens 与 AST', tip: '在页内运行示例，查看词法与语法树。', canvasId: '1a5318c3-f844-43c8-a428-e3fdeb7ace6c', component: loadGame(() => import('./games/tinylang')), bonus: true },
];

export const allEntries: GameEntry[] = [...games, ...bonus];

export function findGame(slug: string | undefined): GameEntry | undefined {
  if (!slug) return undefined;
  return allEntries.find((g: GameEntry) => g.slug === slug);
}

export function gamesInCategory(id: GameCategoryId): OfficialGameEntry[] {
  return games.filter((g: OfficialGameEntry) => g.category === id);
}
