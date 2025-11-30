import { useState, useEffect } from "react";
import TetrisBoard from "./TetrisBoard";
import Lobby from "./Lobby";
import { SHAPES } from "./constants";
import { db } from "./firebase";
import { ref, onValue, set, remove } from "firebase/database";
import NextPiecePreview from "./components/NextPiecePreview";
import ControlsHelp from "./components/ControlsHelp";
import StatBox from "./components/StatBox";
import { API_BASE_URL } from "./config";

async function submitScore(name, level, lines) {
  try {
    const response = await fetch(`${API_BASE_URL}/ranking`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, level, lines }),
    });

    if (!response.ok) {
      console.error("Ranking API error");
      return null;
    }

    return await response.json();
  } catch (err) {
    console.error("Failed to submit ranking:", err);
    return null;
  }
}

function buildNextGrid(nextPiece) {
  const size = 4;
  const grid = Array.from({ length: size }, () => Array(size).fill(0));

  if (!nextPiece) return grid;

  const matrix = SHAPES[nextPiece.type][nextPiece.rotation];
  const height = matrix.length;
  const width = matrix[0].length;

  const offsetY = Math.floor((size - height) / 2);
  const offsetX = Math.floor((size - width) / 2);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (matrix[y][x]) {
        const gy = y + offsetY;
        const gx = x + offsetX;
        if (gy >= 0 && gy < size && gx >= 0 && gx < size) {
          grid[gy][gx] = 1;
        }
      }
    }
  }

  return grid;
}

function App() {
  const storedName = localStorage.getItem("tetris-username") || "";
  const [username, setUsername] = useState(storedName);

  const [inLobby, setInLobby] = useState(true);

  const [lines, setLines] = useState(0);
  const [level, setLevel] = useState(1);
  const [nextPiece, setNextPiece] = useState(null);
  const [paused, setPaused] = useState(false);
  const [gameOver, setGameOver] = useState(false);

  const [gameState, setGameState] = useState("waiting"); // waiting | running | paused | gameover
  const [gameInstance, setGameInstance] = useState(0); // force remount board each game

  // Subscribe to global game state in Firebase
  useEffect(() => {
    const stateRef = ref(db, "game/state");
    const unsubscribe = onValue(stateRef, (snap) => {
      const value = snap.val() || "waiting";
      setGameState(value);

      if (value === "running") {
        remove(ref(db, "attacks"));
        setInLobby(false);
        setPaused(false);
        setGameOver(false);
        setLines(0);
        setLevel(1);
        setNextPiece(null);
        setGameInstance((prev) => prev + 1); // new game instance
      } else if (value === "paused") {
        setPaused(true);
      } else if (value === "waiting") {
        setInLobby(true);
        setPaused(false);
        setGameOver(false);
      } else if (value === "gameover") {
        setGameOver(true);
        setPaused(false);
        setInLobby(true); // back to lobby after match
      }
    });

    return () => unsubscribe();
  }, []);

  const handlePauseToggle = () => {
    if (gameState === "running") {
      set(ref(db, "game/state"), "paused");
    } else if (gameState === "paused") {
      set(ref(db, "game/state"), "running");
    }
  };

  const handleGameOver = async () => {
    if (gameState === "gameover") return;

    // 1. submit ranking
    const result = await submitScore(username, level, lines);

    // 2. store last match result in Firebase
    if (result) {
      await set(ref(db, "game/lastResult"), {
        name: username,
        level,
        lines,
        createdAt: Date.now(),
      });
    }

    // 3. broadcast game over
    set(ref(db, "game/state"), "gameover");
  };

  if (!username || inLobby) {
    return <Lobby username={username} setUsername={setUsername} />;
  }

  return (
    <div className="app">
      <div className="layout">
        {/* main board */}
        <div>
          <h1 className="title">React Tetris</h1>
          <TetrisBoard
            key={gameInstance}
            paused={paused}
            gameOver={gameOver}
            setGameOver={setGameOver}
            setLines={setLines}
            nextPiece={nextPiece}
            setNextPiece={setNextPiece}
            level={level}
            setLevel={setLevel}
            onRequestPauseToggle={handlePauseToggle}
            onGameOver={handleGameOver}
            username={username}
          />
        </div>

        {/* side panel */}
        <div className="panel">
          {gameState === "paused" && <div className="banner pause">Paused</div>}
          {gameOver && <div className="banner over">Game Over</div>}

          <StatBox label="Lines" value={lines} />
          <StatBox label="Level" value={level} />

          <NextPiecePreview grid={buildNextGrid(nextPiece)} />

          <ControlsHelp />
        </div>
      </div>
    </div>
  );
}

export default App;
