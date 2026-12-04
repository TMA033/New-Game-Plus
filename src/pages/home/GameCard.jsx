import { Link } from "react-router-dom";
import ControllerIcon from "../../assets/Controller-Logo.png";
import { useLibraryContext } from "../../hooks/LibraryContext";

export function GameCard({ game, inBacklog, onToggleBacklog }) {
  const { isGamePending } = useLibraryContext();
  const isPending = isGamePending(game.id);

  const isUnreleased =
    game.releaseTimestamp != null && game.releaseTimestamp > Date.now();

  return (
    <div className="game-card">
      <Link to={`/games/${game.slug}`} className="game-card-link">
        <div className="card-thumb">
          <img
            className="game-image"
            src={game.image || ControllerIcon}
            alt={game.title}
          />
        </div>

        <div className="card-info">
          <div className="card-top-row">
            {game.score !== "N/A" && (
              <span
                className={`score-badge ${game.score >= 80 ? "high" : "medium"}`}
              >
                {game.score}
              </span>
            )}
          </div>

          <div className="card-title-details">
            <h3>{game.title}</h3>
            <p className="release-date">
              {isUnreleased ? `RELEASING: ${game.release}` : game.release}
            </p>
          </div>
        </div>
      </Link>

      <button
        type="button"
        className={inBacklog ? "in-backlog-button" : "add-to-backlog-button"}
        onClick={() => onToggleBacklog(game)}
        disabled={isPending}
      >
        {isPending
          ? "Please wait..."
          : inBacklog
            ? "In Backlog"
            : "Add To Backlog"}
      </button>
    </div>
  );
}
