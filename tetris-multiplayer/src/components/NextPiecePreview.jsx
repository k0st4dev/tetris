export default function NextPiecePreview({ grid }) {
  return (
    <div className="next">
      <div>Next piece:</div>
      <div className="next-grid">
        {grid.map((row, r) =>
          row.map((cell, c) => (
            <div
              key={`${r}-${c}`}
              className="next-cell"
              style={{
                backgroundColor: cell ? "#38bdf8" : "transparent",
              }}
            />
          ))
        )}
      </div>
    </div>
  );
}
