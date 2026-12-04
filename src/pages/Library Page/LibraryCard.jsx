import { useLibraryContext } from "../../hooks/LibraryContext";

export function LibraryCard({ game, isDragging, onDragStart, onDragEnd, onRemove }) {
  const { isGamePending } = useLibraryContext();
  const isPending = isGamePending(game.id);

  return (
    <div
      className={`game-card-mini ${isDragging ? "is-dragging" : ""}`}
      draggable={!isPending}
      onDragStart={(e) => onDragStart(e, game.id)}
      onDragEnd={onDragEnd}
    >
      <div className="card-mini-thumb">
        <img src={game.image} alt={game.title} draggable={false} />
      </div>

      <div className="card-mini-info">
        <span className="card-mini-title" title={game.title}>
          {game.title}
        </span>

        <button
          type="button"
          className="btn-mini-remove"
          onClick={() => onRemove(game.id)}
          disabled={isPending}
        >
          {isPending ? "Please wait..." : "Remove"}
        </button>
      </div>
    </div>
  );
}