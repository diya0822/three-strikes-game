import type { RunView } from "@/game/view";
import { countTap } from "./countTap";
import MatchbookCover from "./MatchbookCover";
import ScreenHeading from "./ScreenHeading";
import ShareGamePair from "./ShareGamePair";

type Props = { run: RunView; onSeeBoards: () => void };

export default function ResultsScreen({ run, onSeeBoards }: Props) {
  return (
    <main className="screen results-screen" data-burned-out={run.lives <= 0}>
      <div className="column long">
        <ScreenHeading>Matchbooks pocketed: {run.pocketed.length}</ScreenHeading>
        <p className="lead"><strong>{run.score.toLocaleString("en-US")} points</strong> · You got to matchbook {run.roundNumber}</p>

        {/* Above the matchbooks, so a long list never pushes these off the screen. */}
        <ShareGamePair run={run}>
          <button
            className="main-button"
            onClick={() => {
              countTap(run.id, "see-leaderboard");
              onSeeBoards();
            }}
          >
            See the leaderboard
          </button>
        </ShareGamePair>

        {run.pocketed.length > 0 && (
          <ul className="haul" aria-label="Matchbooks you pocketed">
            {run.pocketed.map(({ name, neighborhood, cover }, i) => (
              <li key={name} style={{ animationDelay: `${i * 90}ms` }}>
                <span className="haul-picture"><img src={cover} alt="" draggable={false} /></span>
                <strong>{name}</strong>
                <small>{neighborhood}</small>
              </li>
            ))}
          </ul>
        )}

        {run.lives <= 0 && run.answer && (
          <div className="missed">
            <div className="tablecloth">
              <MatchbookCover src={run.cover} />
            </div>
            <p>
              <small>The one that got away</small>
              <strong>{run.answer.name}</strong>
              <small>{run.answer.neighborhood}</small>
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
