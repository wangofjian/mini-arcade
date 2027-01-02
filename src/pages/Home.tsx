import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Grid, LinkCards, Page, Section, Table, Text, useGrokTheme } from '../compat/grok-canvas';
import {
  GAME_CATEGORIES,
  allEntries,
  bonus,
  games,
  type GameCategoryId,
  type GameEntry,
  type OfficialGameEntry,
} from '../catalog';
import {
  loadHallPrefs,
  matchesQuery,
  pushRecent,
  saveFavorites,
  saveRecent,
  toggleFavorite,
} from '../rules/hallPrefs';

type Filter = 'all' | 'favorites' | 'recent' | GameCategoryId;

const KNOWN = new Set(allEntries.map((g) => g.slug));

function HallCard({
  game,
  favorite,
  onToggleFavorite,
}: {
  game: GameEntry;
  favorite: boolean;
  onToggleFavorite: (slug: string) => void;
}) {
  return (
    <div className="hall-card">
      <Link className="gc-linkcard hall-card-link" to={'/games/' + game.slug}>
        <span className="gc-link-title">{game.title}</span>
        {game.site ? <span className="gc-link-site">{game.site}</span> : null}
      </Link>
      <button
        type="button"
        className={'hall-fav' + (favorite ? ' is-fav' : '')}
        aria-pressed={favorite}
        aria-label={(favorite ? '取消收藏 ' : '收藏 ') + game.title}
        title={favorite ? '取消收藏' : '收藏'}
        onClick={() => onToggleFavorite(game.slug)}
      >
        {favorite ? '★' : '☆'}
      </button>
    </div>
  );
}

function GameGrid({
  items,
  favorites,
  onToggleFavorite,
}: {
  items: GameEntry[];
  favorites: string[];
  onToggleFavorite: (slug: string) => void;
}) {
  return (
    <Grid columns={3}>
      {items.map((game) => (
        <HallCard
          key={game.slug}
          game={game}
          favorite={favorites.includes(game.slug)}
          onToggleFavorite={onToggleFavorite}
        />
      ))}
    </Grid>
  );
}

export function HomePage() {
  const theme = useGrokTheme();
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [prefs, setPrefs] = useState(() => loadHallPrefs(KNOWN));
  const { favorites, recent } = prefs;

  const onToggleFavorite = (slug: string) => {
    setPrefs((cur) => {
      const next = toggleFavorite(cur.favorites, slug);
      saveFavorites(next);
      return { ...cur, favorites: next };
    });
  };

  const clearRecent = () => {
    setPrefs((cur) => {
      saveRecent([]);
      return { ...cur, recent: [] };
    });
  };

  const bySlug = useMemo(() => new Map(allEntries.map((g) => [g.slug, g])), []);
  const q = query.trim();
  const selected = GAME_CATEGORIES.find((c) => c.id === filter) ?? null;

  // 先按分类（或收藏 / 最近）取候选，再叠加搜索词。
  let candidates: GameEntry[];
  if (filter === 'favorites') candidates = favorites.map((s) => bySlug.get(s)).filter((g): g is GameEntry => !!g);
  else if (filter === 'recent') candidates = recent.map((s) => bySlug.get(s)).filter((g): g is GameEntry => !!g);
  else if (selected) candidates = games.filter((g) => g.category === selected.id);
  else candidates = games;
  const matched = candidates.filter((g) => matchesQuery(g, q));

  const grouped = filter === 'all' || !!selected;
  const sections = grouped
    ? (selected ? [selected] : GAME_CATEGORIES)
        .map((category) => ({
          category,
          items: matched.filter((g): g is OfficialGameEntry => (g as OfficialGameEntry).category === category.id),
        }))
        .filter((section) => section.items.length > 0)
    : [];

  const recentEntries = recent.map((s) => bySlug.get(s)).filter((g): g is GameEntry => !!g);
  const favoriteEntries = favorites.map((s) => bySlug.get(s)).filter((g): g is GameEntry => !!g);
  const showQuickRows = filter === 'all' && !q;

  const chips: { id: Filter; label: string }[] = [
    { id: 'all', label: '全部' },
    { id: 'favorites', label: '★ 收藏' + (favorites.length ? ' ' + favorites.length : '') },
    { id: 'recent', label: '最近玩过' + (recent.length ? ' ' + recent.length : '') },
    ...GAME_CATEGORIES.map((c) => ({ id: c.id as Filter, label: c.label })),
  ];

  return (
    <Page
      title="小游戏厅"
      summary="一百一十六款小游戏，一个入口。选一张卡片，直接开玩。"
      width="wide"
      lang="zh-Hans"
    >
      <Text>
        <span style={{ color: theme.text.secondary }}>
          这里收齐了已做好的小游戏：想练反应就选街机，想慢慢琢磨就选益智。全部在本站内打开，不跳转到外部页面。手机竖屏也可以玩：多数游戏可点「全屏游玩」，街机类用半透明十字键，棋牌点选即可。横屏较扁时可转回竖屏，不必换到电脑。具体操作见各游戏内说明。
        </span>
      </Text>
      <Section heading="挑一款，开始玩">
        <div className="hall-search">
          <input
            type="search"
            className="hall-search-input"
            aria-label="搜索游戏"
            placeholder="搜索游戏名，如 将棋、数字"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {q ? (
            <button type="button" className="hall-filter" onClick={() => setQuery('')}>
              清除搜索
            </button>
          ) : null}
        </div>
        <div className="hall-filters" role="radiogroup" aria-label="按分类筛选游戏">
          {chips.map((chip) => (
            <button
              key={chip.id}
              type="button"
              role="radio"
              aria-checked={filter === chip.id}
              className={'hall-filter' + (filter === chip.id ? ' is-on' : '')}
              onClick={() => setFilter(chip.id)}
            >
              {chip.label}
            </button>
          ))}
        </div>
        <p className="hall-result-note" aria-live="polite">
          {q || filter !== 'all'
            ? '找到 ' + matched.length + ' 款' + (q ? '（搜索「' + q + '」）' : '')
            : '点卡片右上角的 ☆ 可收藏；收藏和最近玩过只保存在本机浏览器。'}
        </p>

        {showQuickRows && recentEntries.length > 0 ? (
          <div className="hall-group hall-quick">
            <h3 className="hall-group-heading">
              最近玩过
              <span className="hall-group-count">{recentEntries.length} 款</span>
              <button type="button" className="hall-mini-btn" onClick={clearRecent}>清空</button>
            </h3>
            <div className="hall-chips-row">
              {recentEntries.map((g) => (
                <Link key={g.slug} className="hall-chip-link" to={'/games/' + g.slug}>{g.title}</Link>
              ))}
            </div>
          </div>
        ) : null}
        {showQuickRows && favoriteEntries.length > 0 ? (
          <div className="hall-group hall-quick">
            <h3 className="hall-group-heading">
              我的收藏
              <span className="hall-group-count">{favoriteEntries.length} 款</span>
            </h3>
            <GameGrid items={favoriteEntries} favorites={favorites} onToggleFavorite={onToggleFavorite} />
          </div>
        ) : null}

        {matched.length === 0 ? (
          <p className="hall-empty">
            {filter === 'favorites' && favorites.length === 0
              ? '还没有收藏。点游戏卡片右上角的 ☆ 即可收藏。'
              : filter === 'recent' && recent.length === 0
                ? '还没有最近玩过的游戏。打开任意一款后会出现在这里。'
                : '没有符合条件的游戏，换个关键词或分类试试。'}
          </p>
        ) : null}

        {grouped
          ? sections.map((section) => (
              <div key={section.category.id} className="hall-group">
                <h3 className="hall-group-heading">
                  {section.category.label}
                  <span className="hall-group-count">{section.items.length} 款</span>
                </h3>
                <GameGrid items={section.items} favorites={favorites} onToggleFavorite={onToggleFavorite} />
              </div>
            ))
          : matched.length > 0 ? (
              <div className="hall-group">
                <GameGrid items={matched} favorites={favorites} onToggleFavorite={onToggleFavorite} />
              </div>
            ) : null}
      </Section>
      <Section heading="上手小贴士">
        <Table
          columns={['游戏', '一句话提示']}
          align={['start', 'start']}
          rows={matched.filter((g) => !g.bonus).map((game) => [game.title, game.tip])}
        />
      </Section>
      <Section heading="加映：写点小程序">
        <Text>不想打游戏？到 TinyLang 游乐场，试试页内语言解释器。</Text>
        {bonus.map((item) => (
          <LinkCards
            key={item.slug}
            links={[{ title: item.title, site: item.site, href: '/games/' + item.slug }]}
          />
        ))}
      </Section>
    </Page>
  );
}

