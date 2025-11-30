import { useEffect, useState } from "react";
import {
  ref,
  onValue,
  set,
  remove,
  serverTimestamp,
  onDisconnect,
} from "firebase/database";
import { db } from "./firebase";
import { API_BASE_URL } from "./config";

export default function Lobby({ username, setUsername }) {
  const [nameInput, setNameInput] = useState(username || "");
  const [players, setPlayers] = useState([]);
  const [lastResult, setLastResult] = useState(null);
  const [ranking, setRanking] = useState([]);

  // Register player when username is set
  useEffect(() => {
    if (!username) return;

    const playerRef = ref(db, `players/${username}`);

    // Mark player as connected
    set(playerRef, {
      name: username,
      joinedAt: serverTimestamp(),
    });

    // Make sure Firebase removes this player if the connection drops
    const disconnect = onDisconnect(playerRef);
    disconnect.remove();

    // Cleanup if React unmounts normally (e.g. user changes username)
    return () => {
      disconnect.cancel();
      remove(playerRef);
    };
  }, [username]);

  // Listen for connected players
  useEffect(() => {
    const playersRef = ref(db, "players");
    const unsubscribe = onValue(playersRef, (snap) => {
      const data = snap.val() || {};
      setPlayers(Object.values(data));
    });
    return () => unsubscribe();
  }, []);

  const confirmName = () => {
    const trimmed = nameInput.trim();
    if (!trimmed) return;
    setUsername(trimmed);
    localStorage.setItem("tetris-username", trimmed);
  };

  const handleNameKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      confirmName();
    }
  };

  const startGame = () => {
    const stateRef = ref(db, "game/state");
    set(stateRef, "running");
  };

  // Allow ENTER to start game from lobby
  useEffect(() => {
    if (!username) return;

    const handler = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        startGame();
      }
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [username]);

  useEffect(() => {
    const lastRef = ref(db, "game/lastResult");
    return onValue(lastRef, (snap) => {
      setLastResult(snap.val());
    });
  }, []);

  useEffect(() => {
    async function loadRanking() {
      try {
        const response = await fetch(`${API_BASE_URL}/ranking`);
        const data = await response.json();
        setRanking(data);
      } catch (err) {
        console.error("Failed to load ranking", err);
      }
    }
    loadRanking();
    const stateRef = ref(db, "game/state");
    return onValue(stateRef, (snap) => {
      if (snap.val() === "gameover") {
        loadRanking();
      }
    });
  }, []);

  // ---------- RENDER ----------

  // 1) Username screen
  if (!username) {
    return (
      <div className="app">
        <div className="panel">
          <h2>Enter username</h2>
          <input
            type="text"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            onKeyDown={handleNameKeyDown}
            placeholder="Your name"
            style={{ padding: "8px", fontSize: "16px" }}
          />
          <button className="btn" onClick={confirmName}>
            Continue
          </button>
        </div>
      </div>
    );
  }

  // 2) Lobby screen
  return (
    <div className="app">
      <div className="panel">
        <h2>Lobby</h2>

        <div>
          <h3>Connected players:</h3>
          {players.map((p) => (
            <div key={p.name}>{p.name}</div>
          ))}
        </div>

        <p>Press ENTER or click start to begin</p>

        <button className="btn" onClick={startGame}>
          Start Game
        </button>
        <button
          className="btn"
          style={{ marginTop: "10px" }}
          onClick={() => set(ref(db, "game/state"), "waiting")}
        >
          Reset Lobby
        </button>

        {lastResult && (
          <div style={{ marginTop: "20px" }}>
            <h3>Last game result:</h3>
            <p>
              {lastResult.name} — Level {lastResult.level}, {lastResult.lines}{" "}
              lines
            </p>
          </div>
        )}

        <div style={{ marginTop: "20px" }}>
          <h3>Ranking:</h3>
          {ranking.length === 0 && <p>No records yet</p>}
          {ranking.map((entry) => (
            <div key={entry.id}>
              {entry.name} — {entry.lines} lines (Level {entry.level})
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
