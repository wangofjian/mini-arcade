import { Suspense, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { allEntries, findGame } from '../catalog';
import { NotFoundPage } from './NotFound';
import { LandscapeHint } from '../mobile/LandscapeHint';
import { loadHallPrefs, pushRecent, saveRecent } from '../rules/hallPrefs';

const KNOWN = new Set(allEntries.map((g) => g.slug));

export function GamePage() {
  const { slug } = useParams();
  const game = findGame(slug);
  const found = game?.slug;
  useEffect(() => {
    if (!found) return;
    const prefs = loadHallPrefs(KNOWN);
    saveRecent(pushRecent(prefs.recent, found));
  }, [found]);
  if (!game) return <NotFoundPage />;
  const Game = game.component;
  return (
    <div className="game-wrap">
      <LandscapeHint />
      {game.saves ? <p className="game-save-note">{game.saves}</p> : null}
      <Suspense fallback={<p className="game-loading">游戏加载中…</p>}>
        <Game />
      </Suspense>
      <p className="game-back-foot">
        <Link to="/">返回游戏厅</Link>
      </p>
    </div>
  );
}
