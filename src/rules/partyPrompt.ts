/** 聚会抽题器：四套原创中文题库，真心话 / 大冒险 / 随机，抽过不重复，可按名单轮流。 */

export type PromptKind = 'truth' | 'dare';
export type PromptMode = 'truth' | 'dare' | 'random';
export type PackId = 'friends' | 'family' | 'couple' | 'team';

export type PromptPack = {
  id: PackId;
  label: string;
  truth: string[];
  dare: string[];
};

export const PROMPT_PACKS: PromptPack[] = [
  {
    id: 'friends',
    label: '朋友聚会',
    truth: [
      '你和在座的谁认识最久？第一次见面是什么场景？',
      '最近一次让你笑到停不下来的事是什么？',
      '如果能和在座一位朋友交换一天生活，你选谁？',
      '你手机里最舍不得删的一张照片拍的是什么？',
      '你做过最冲动但现在觉得值得的一件事是什么？',
      '说一个你一直想学、却还没开始的技能。',
      '你最喜欢的一道家常菜是什么？谁做的最好吃？',
      '如果明天突然多出一整天假期，你会怎么安排？',
      '你小时候最想成为什么样的人？现在呢？',
      '在座谁最可能在迷路时还能保持乐观？',
      '你最喜欢一年中的哪个季节？为什么？',
      '分享一个你最近发现的小店或好去处。',
      '你有没有一个坚持了很久的小习惯？',
      '如果可以给十年前的自己一句建议，你会说什么？',
      '你觉得自己最像哪种动物？为什么？',
      '最近让你觉得温暖的一件小事是什么？',
      '你最想去旅行的地方是哪里？想和谁一起去？',
      '你听过最多次、每次都还会单曲循环的歌是哪首？',
      '在座谁最适合当你的旅行搭子？理由是什么？',
      '你最得意的一项“隐藏技能”是什么？',
      '如果能拥有一种超能力，你最想要哪一种？',
      '说一件你曾经害怕、后来发现并不可怕的事。',
    ],
    dare: [
      '用三种不同的语气说“今天真开心”。',
      '模仿一种动物的动作，让大家猜是什么。',
      '用十个字以内夸一夸你右边的人。',
      '摆一个你认为最帅或最可爱的造型，保持五秒。',
      '说出在座每个人名字里的一个字，并各造一个词。',
      '和左边的人击掌，并一起喊一句加油口号。',
      '用唱歌的方式说出你今天吃了什么。',
      '做五个开合跳，边做边数数。',
      '表演一个“刚睡醒找不到手机”的场景。',
      '选一位朋友，和他一起摆一个合影姿势。',
      '倒着说出从一到十的数字。',
      '用三种水果的名字编一句顺口溜。',
      '学机器人走路，从座位走到门口再走回来。',
      '给大家讲一个十秒以内的冷笑话。',
      '用夸张的表情表演“中了大奖”。',
      '说出五种交通工具，每说一种就拍一下手。',
      '模仿一位老师上课点名的样子。',
      '和在座一位朋友对视，谁先笑谁再表演一次鬼脸。',
      '用身体比划一个成语，让大家猜。',
      '说出你最喜欢的一部电影，并用一句话推荐它。',
      '原地转一圈，然后摆一个胜利姿势。',
      '用播音腔介绍一下今天的聚会。',
    ],
  },
  {
    id: 'family',
    label: '家庭亲子',
    truth: [
      '你最喜欢家里的哪一个角落？为什么？',
      '家里谁做的饭最让你想念？是哪道菜？',
      '说一件家人曾经为你做的、让你很感动的事。',
      '你小时候最喜欢的玩具是什么？',
      '如果全家一起去旅行，你最想去哪里？',
      '你觉得家里谁最会讲笑话？',
      '你最近学会的一件新本领是什么？',
      '你最喜欢和家人一起做的一件事是什么？',
      '说说你最喜欢的一个节日，以及那天家里会做什么。',
      '如果可以给家里添一只小动物，你想养什么？',
      '你最喜欢的动画片或故事是什么？',
      '家里谁起床最早？谁最爱赖床？',
      '你想对家人说的一句感谢的话是什么？',
      '你最擅长帮家里做的一件家务是什么？',
      '说说你今年最开心的一天。',
      '你觉得自己和爸爸或妈妈哪里最像？',
      '如果能实现一个小愿望，你希望是什么？',
      '你最喜欢的水果是什么？喜欢怎么吃？',
      '说说一位你很佩服的家人，佩服他哪一点。',
      '你最想和家人一起学会的一项活动是什么？',
      '你小时候最怕的东西是什么？现在还怕吗？',
      '如果家里开一家小店，你想卖什么？',
    ],
    dare: [
      '给身边的一位家人一个大大的拥抱。',
      '学小猫叫三声，再学小狗叫三声。',
      '表演一个刷牙的动作，越认真越好。',
      '说出五种家里常见的东西，每说一种拍一下手。',
      '和家人一起做一个石头剪刀布，输的人做鬼脸。',
      '用夸张的动作表演“吃到很酸的柠檬”。',
      '唱一句你最喜欢的儿歌或歌曲。',
      '原地踮脚跳五下，并大声数出来。',
      '模仿家里某位家人的招牌动作，让大家猜是谁。',
      '对家人说三句不同的夸奖。',
      '用手指在空中画一个爱心，送给大家。',
      '表演“偷偷吃零食被发现”的样子。',
      '说出家里每个人最喜欢的一种颜色。',
      '做一个金鸡独立，坚持五秒。',
      '和一位家人一起摆出同一个姿势拍照。',
      '用三种表情表演：开心、惊讶、得意。',
      '讲一个你知道的小故事，控制在半分钟内。',
      '学大树一样站直，张开双臂保持五秒。',
      '倒着说“我爱我的家”这五个字。',
      '给大家表演一个你最拿手的才艺，十秒即可。',
      '找出房间里三样圆形的东西并指给大家看。',
      '用慢动作表演跑向终点线的样子。',
    ],
  },
  {
    id: 'couple',
    label: '情侣约会',
    truth: [
      '你还记得你们第一次见面时对方穿的衣服吗？',
      '对方做过哪件小事，让你觉得特别被在乎？',
      '你们之间有没有一个只有彼此才懂的暗号或玩笑？',
      '你最喜欢对方笑起来的样子吗？描述一下。',
      '如果一起计划一次短途旅行，你最想去哪里？',
      '对方的哪个习惯让你觉得很可爱？',
      '你们第一次一起吃的一顿饭是什么？',
      '你觉得两个人相处最重要的一件事是什么？',
      '说一件你一直想和对方一起完成的小事。',
      '对方送过你最有心意的礼物是什么？',
      '你最喜欢和对方一起度过的哪种周末？',
      '如果用一种天气形容对方，你会选什么？',
      '你什么时候第一次觉得“就是这个人了”？',
      '对方最擅长做的一件事是什么？',
      '你们有没有一首共同喜欢的歌？',
      '如果今天可以一起做一件新鲜事，你想做什么？',
      '你最欣赏对方性格里的哪一点？',
      '说说你们一起经历过最难忘的一个瞬间。',
      '你希望一年后的你们在做什么？',
      '对方哪句话曾经让你记到现在？',
      '你觉得对方最需要你陪伴的时候是什么时候？',
      '如果给对方写一张小便签，你最想写什么？',
    ],
    dare: [
      '看着对方的眼睛，认真说出三个优点。',
      '和对方一起比一个心形手势。',
      '用三种不同的语气叫对方的名字。',
      '给对方讲一个你珍藏的小故事。',
      '和对方击掌三次，每次说一句祝福。',
      '模仿对方平时的一个小动作，让对方猜。',
      '为对方哼一段歌，唱到对方笑为止。',
      '和对方背靠背站十秒，然后同时转身击掌。',
      '用一句话形容你们的今天，要带上对方的名字。',
      '和对方一起摆一个搞怪的合照姿势。',
      '轻轻握一下对方的手，说一句谢谢。',
      '表演“第一次约会紧张到说错话”的样子。',
      '说出对方最喜欢的三种食物。',
      '和对方玩一次石头剪刀布，赢的人可以指定一个合影姿势。',
      '用夸张的表情表演“收到对方消息时的开心”。',
      '给对方一个拥抱，并说一句今天的感谢。',
      '和对方一起完成一个简单的拍手节奏。',
      '描述一次理想的约会，限时二十秒。',
      '学对方说话的语气说一句“我们出发吧”。',
      '和对方对视，一起数到五再同时微笑。',
      '为对方取一个可爱的临时昵称，并解释原因。',
      '和对方一起用手指比出今天的日期。',
    ],
  },
  {
    id: 'team',
    label: '团建破冰',
    truth: [
      '用三个词介绍一下你自己。',
      '你加入现在的团队后，最有成就感的一件事是什么？',
      '工作之外，你最投入的一项爱好是什么？',
      '你觉得自己在团队里更像哪种角色？',
      '说一个你最近学到的新东西。',
      '如果可以和团队里任何一位交换一天工作，你选谁？',
      '你最喜欢的合作方式是什么样的？',
      '分享一个你解决难题时常用的小方法。',
      '你理想中的团建活动是什么样的？',
      '你最擅长但同事可能还不知道的一项技能是什么？',
      '说一位对你影响很大的人，以及他影响了你什么。',
      '如果团队要做一个公益小项目，你想做什么？',
      '你工作时最离不开的一样东西是什么？',
      '你更喜欢清晨工作还是夜晚工作？为什么？',
      '分享一次你被同事帮助、至今记得的经历。',
      '你觉得一个好团队最重要的特点是什么？',
      '你最近读过或看过、愿意推荐给大家的内容是什么？',
      '如果给新同事一条建议，你会说什么？',
      '你希望今年在工作上学到什么？',
      '说一个让你觉得团队很有凝聚力的瞬间。',
      '你放松压力最有效的方式是什么？',
      '如果用一种动物代表你的工作风格，你会选什么？',
    ],
    dare: [
      '站起来，向全场挥手并说一句“大家好”。',
      '用十秒介绍你身边的一位同事的优点。',
      '带领大家一起做一个伸展动作。',
      '说出团队里三位同事名字，并各配一个形容词。',
      '表演一个“项目顺利完成”的庆祝动作。',
      '和左右两边的人分别击掌。',
      '用播音腔播报一句今天的团建主题。',
      '做一个你认为最有精神的站姿，保持五秒。',
      '说出五种办公室常见物品。',
      '和一位同事合作，一起摆出字母“V”的造型。',
      '用三种表情表达“收到好消息”。',
      '即兴喊一句积极的团队口号。',
      '模仿闹钟响起时的反应。',
      '给大家比划一个职业动作，让大家猜职业。',
      '和全场一起拍手三下，节奏由你来定。',
      '用一句话夸一夸今天的组织者。',
      '表演“找到解决方案时灵光一闪”的样子。',
      '说出你所在城市的三个特点。',
      '原地踏步十下，同时保持微笑。',
      '选一位同事，互相说一句鼓励的话。',
      '用身体摆出一个字母，让大家猜。',
      '讲一个适合办公室分享的轻松小笑话。',
    ],
  },
];

export type DeckCard = { kind: PromptKind; text: string };

export type PromptState = {
  pack: PackId;
  mode: PromptMode;
  /** 当前这一副里还没抽到的题 */
  deck: DeckCard[];
  /** 当前这一副的总题数 */
  deckSize: number;
  current: DeckCard | null;
  /** 刚刚是否因为抽完而重新洗牌 */
  reshuffled: boolean;
  players: string[];
  /** 当前高亮的玩家下标 */
  turn: number;
  /** 是否已经抽出过题（用于判断下一次抽题是否轮到下一位） */
  started: boolean;
  seed: number;
  drawnCount: number;
};

export function packOf(id: PackId): PromptPack {
  return PROMPT_PACKS.find((p) => p.id === id) ?? PROMPT_PACKS[0];
}

export function cardsFor(pack: PackId, mode: PromptMode): DeckCard[] {
  const p = packOf(pack);
  const truth = p.truth.map((text) => ({ kind: 'truth' as const, text }));
  const dare = p.dare.map((text) => ({ kind: 'dare' as const, text }));
  if (mode === 'truth') return truth;
  if (mode === 'dare') return dare;
  return [...truth, ...dare];
}

export function nextRand(seed: number): { seed: number; value: number } {
  let s = (seed + 0x6d2b79f5) >>> 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return { seed: s, value: ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
}

export function shuffleCards(cards: DeckCard[], seed: number): { cards: DeckCard[]; seed: number } {
  const a = cards.slice();
  let s = seed;
  for (let i = a.length - 1; i > 0; i--) {
    const r = nextRand(s);
    s = r.seed;
    const j = Math.floor(r.value * (i + 1));
    const t = a[i];
    a[i] = a[j];
    a[j] = t;
  }
  return { cards: a, seed: s };
}

function freshDeck(pack: PackId, mode: PromptMode, seed: number): { deck: DeckCard[]; seed: number } {
  const r = shuffleCards(cardsFor(pack, mode), seed);
  return { deck: r.cards, seed: r.seed };
}

export function createPrompt(seed = 20261230, pack: PackId = 'friends', mode: PromptMode = 'random'): PromptState {
  const f = freshDeck(pack, mode, seed);
  return { pack, mode, deck: f.deck, deckSize: f.deck.length, current: null, reshuffled: false, players: [], turn: 0, started: false, seed: f.seed, drawnCount: 0 };
}

export function setPack(s: PromptState, pack: PackId): PromptState {
  if (pack === s.pack) return s;
  const f = freshDeck(pack, s.mode, s.seed);
  return { ...s, pack, deck: f.deck, deckSize: f.deck.length, current: null, reshuffled: false, seed: f.seed, started: false };
}

export function setMode(s: PromptState, mode: PromptMode): PromptState {
  if (mode === s.mode) return s;
  const f = freshDeck(s.pack, mode, s.seed);
  return { ...s, mode, deck: f.deck, deckSize: f.deck.length, current: null, reshuffled: false, seed: f.seed, started: false };
}

export function setPlayers(s: PromptState, players: string[]): PromptState {
  const clean = players.map((p) => p.trim().slice(0, 8)).filter(Boolean).slice(0, 20);
  const turn = clean.length === 0 ? 0 : Math.min(s.turn, clean.length - 1);
  return { ...s, players: clean, turn, started: clean.length === s.players.length ? s.started : false };
}

function take(s: PromptState): { card: DeckCard; deck: DeckCard[]; seed: number; reshuffled: boolean } {
  let deck = s.deck;
  let seed = s.seed;
  let reshuffled = false;
  if (deck.length === 0) {
    const f = freshDeck(s.pack, s.mode, seed);
    deck = f.deck;
    seed = f.seed;
    reshuffled = true;
    // 重新洗牌后尽量不让第一张与上一题相同
    if (s.current && deck.length > 1 && deck[deck.length - 1].text === s.current.text) {
      deck = [deck[deck.length - 1], ...deck.slice(0, deck.length - 1)];
    }
  }
  const card = deck[deck.length - 1];
  return { card, deck: deck.slice(0, deck.length - 1), seed, reshuffled };
}

/** 抽一题：若已有题且有名单，则轮到下一位。 */
export function drawPrompt(s: PromptState): PromptState {
  const t = take(s);
  let turn = s.turn;
  if (s.started && s.players.length > 0) turn = (s.turn + 1) % s.players.length;
  return { ...s, deck: t.deck, seed: t.seed, current: t.card, reshuffled: t.reshuffled, turn, started: true, drawnCount: s.drawnCount + 1 };
}

/** 换一题：只换题，不换人。 */
export function swapPrompt(s: PromptState): PromptState {
  if (!s.current) return drawPrompt(s);
  const t = take(s);
  return { ...s, deck: t.deck, seed: t.seed, current: t.card, reshuffled: t.reshuffled, drawnCount: s.drawnCount + 1 };
}

export function remainingCount(s: PromptState): number {
  return s.deck.length;
}

export const KIND_LABEL: Record<PromptKind, string> = { truth: '真心话', dare: '大冒险' };
