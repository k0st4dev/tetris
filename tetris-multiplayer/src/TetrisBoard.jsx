import { useState, useEffect } from "react";
import {
  ROWS,
  COLS,
  SHAPES,
  COLORS,
  LINES_PER_LEVEL,
  BASE_SPEED,
  SPEED_INCREASE,
} from "./constants";
import { db } from "./firebase";
import { ref, onChildAdded, push } from "firebase/database";

function randomPiece() {
  const keys = Object.keys(SHAPES);
  const type = keys[Math.floor(Math.random() * keys.length)];
  const rotation = 0;
  return {
    type,
    rotation,
    x: 3,
    y: 0,
  };
}

function rotate(piece, dir = 1) {
  const total = SHAPES[piece.type].length;
  return { ...piece, rotation: (piece.rotation + dir + total) % total };
}

function getMatrix(piece) {
  return SHAPES[piece.type][piece.rotation];
}

// add "lines basura" at the bottom and push board up
function addGarbageLines(board, count) {
  let newBoard = board.map((row) => [...row]);

  for (let i = 0; i < count; i++) {
    // two different random holes
    const hole1 = Math.floor(Math.random() * COLS);
    let hole2 = Math.floor(Math.random() * COLS);
    while (hole2 === hole1) {
      hole2 = Math.floor(Math.random() * COLS);
    }

    const garbageRow = Array.from({ length: COLS }, (_, idx) =>
      idx === hole1 || idx === hole2 ? null : "G"
    );

    // remove top row, add garbage row at bottom
    newBoard.shift();
    newBoard.push(garbageRow);
  }

  return newBoard;
}

const TetrisBoard = ({
  paused,
  gameOver,
  setGameOver,
  setLines,
  nextPiece,
  setNextPiece,
  level,
  setLevel,
  onRequestPauseToggle,
  onGameOver,
  username,
}) => {
  const [board, setBoard] = useState(
    Array.from({ length: ROWS }, () => Array(COLS).fill(null))
  );

  const [piece, setPiece] = useState(randomPiece());

  // initialize next piece on first render
  useEffect(() => {
    if (!nextPiece) {
      setNextPiece(randomPiece());
    }
  }, [nextPiece, setNextPiece]);

  // listen to attack events from other players
  useEffect(() => {
    const attacksRef = ref(db, "attacks");

    const unsubscribe = onChildAdded(attacksRef, (snap) => {
      const attack = snap.val();
      if (!attack) return;

      // ignore own attacks
      if (attack.attacker === username) return;

      const lines = Number(attack.lines) || 0;
      if (lines > 0) {
        setBoard((prev) => addGarbageLines(prev, lines));
      }
    });

    return () => unsubscribe();
  }, [username]);

  const collide = (b, p, offX = 0, offY = 0) => {
    const m = getMatrix(p);
    for (let y = 0; y < m.length; y++) {
      for (let x = 0; x < m[y].length; x++) {
        if (!m[y][x]) continue;

        const nx = p.x + x + offX;
        const ny = p.y + y + offY;

        if (ny < 0) continue;

        if (nx < 0 || nx >= COLS || ny >= ROWS) return true;

        if (b[ny][nx]) return true;
      }
    }
    return false;
  };

  const merge = (b, p) => {
    const m = getMatrix(p);
    const newBoard = b.map((r) => r.slice());

    for (let y = 0; y < m.length; y++) {
      for (let x = 0; x < m[y].length; x++) {
        if (m[y][x]) {
          const ny = p.y + y;
          const nx = p.x + x;
          if (ny >= 0) newBoard[ny][nx] = p.type;
        }
      }
    }
    return newBoard;
  };

  const clearLines = (b) => {
    const rowsKept = b.filter((r) => r.some((c) => !c));
    const cleared = ROWS - rowsKept.length;

    const newRows = Array.from({ length: cleared }, () =>
      Array(COLS).fill(null)
    );

    return { newBoard: [...newRows, ...rowsKept], cleared };
  };

  const applyClearedLines = (cleared) => {
    if (cleared <= 0) return;

    setLines((prev) => {
      const newTotal = prev + cleared;
      const newLevel = Math.floor(newTotal / LINES_PER_LEVEL) + 1;
      if (newLevel !== level) {
        setLevel(newLevel);
      }
      return newTotal;
    });
  };

  const sendAttack = (cleared) => {
    if (cleared <= 0 || !username) return;

    const attacksRef = ref(db, "attacks");
    push(attacksRef, {
      attacker: username,
      lines: cleared,
      createdAt: Date.now(),
    });
  };

  const spawn = () => {
    const current = nextPiece || randomPiece();

    if (collide(board, current, 0, 0)) {
      setGameOver(true);
      if (onGameOver) onGameOver();
      return;
    }

    setPiece(current);

    const upcoming = randomPiece();
    setNextPiece(upcoming);
  };

  const stepDown = () => {
    if (gameOver || paused) return;

    if (!collide(board, piece, 0, 1)) {
      setPiece((prev) => ({ ...prev, y: prev.y + 1 }));
    } else {
      const merged = merge(board, piece);
      const { newBoard, cleared } = clearLines(merged);
      setBoard(newBoard);
      applyClearedLines(cleared);
      sendAttack(cleared);
      spawn();
    }
  };

  // dynamic speed based on level
  useEffect(() => {
    if (gameOver || paused) return;

    const currentSpeed = BASE_SPEED * Math.pow(SPEED_INCREASE, level - 1);

    const interval = setInterval(stepDown, currentSpeed);
    return () => clearInterval(interval);
  });

  useEffect(() => {
    const handleKeyDown = (e) => {
      const keys = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"];
      if (keys.includes(e.key) || keys.includes(e.code)) e.preventDefault();

      if (e.code === "KeyP") {
        if (onRequestPauseToggle) onRequestPauseToggle();
        return;
      }

      if (gameOver || paused) return;

      if (e.key === "ArrowLeft" && !collide(board, piece, -1, 0))
        setPiece((p) => ({ ...p, x: p.x - 1 }));

      if (e.key === "ArrowRight" && !collide(board, piece, 1, 0))
        setPiece((p) => ({ ...p, x: p.x + 1 }));

      if (e.key === "ArrowDown") stepDown();

      if (e.key === "ArrowUp") {
        const rotated = rotate(piece);
        if (!collide(board, rotated, 0, 0)) setPiece(rotated);
      }

      if (e.code === "Space") {
        let dy = 0;
        while (!collide(board, piece, 0, dy + 1)) dy++;

        const landed = { ...piece, y: piece.y + dy };
        const merged = merge(board, landed);
        const { newBoard, cleared } = clearLines(merged);

        setBoard(newBoard);
        applyClearedLines(cleared);
        sendAttack(cleared);
        spawn();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [board, piece, gameOver, paused]);

  const getRenderBoard = (board, piece) => {
    const temp = board.map((row) => [...row]);
    const m = getMatrix(piece);

    for (let y = 0; y < m.length; y++) {
      for (let x = 0; x < m[y].length; x++) {
        if (!m[y][x]) continue;

        const ny = piece.y + y;
        const nx = piece.x + x;
        if (ny >= 0 && ny < ROWS && nx >= 0 && nx < COLS) {
          temp[ny][nx] = piece.type;
        }
      }
    }
    return temp;
  };

  return (
    <div className="board">
      {getRenderBoard(board, piece).map((row, r) =>
        row.map((cell, c) => (
          <div
            key={`${r}-${c}`}
            className="cell"
            style={{
              backgroundColor: cell ? COLORS[cell] : "transparent",
            }}
          />
        ))
      )}
    </div>
  );
};

export default TetrisBoard;
