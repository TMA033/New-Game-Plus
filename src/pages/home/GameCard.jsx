import { Link } from "react-router-dom";
import ControllerIcon from '../../assets/Controller-Logo.png';

export function GameCard({ game, inBacklog, onToggleBacklog }) {

  const handleClick = (e) => {
    e.preventDefault();
    e.stopPropagation();

    // Add to backlog logic will be here
    onToggleBacklog(game);
  }

  const isUnreleased = game.releaseTimestamp != null && game.releaseTimestamp > Date.now();

  return (
    <Link to={`/games/${game.slug}`} className="game-card-link">
      <div className="game-card">
        <div className="card-thumb">
          <img className="game-image" src={game.image || ControllerIcon} alt={game.title}></img>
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
          
          <button className={` ${inBacklog ? 'in-backlog-button' : 'add-to-backlog-button'}`} onClick={handleClick} >
            {inBacklog ? "In Backlog" : "Add To Backlog"}
          </button>

        </div>
      </div>
    </Link>
  );
}
