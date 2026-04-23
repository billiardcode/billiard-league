"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function AdminPage() {
  const [players, setPlayers] = useState<any[]>([]);
  const [filtered, setFiltered] = useState<any[]>([]);
  const [open, setOpen] = useState<"p1" | "p2" | null>(null);
  const [search, setSearch] = useState("");

  const [roundOptions, setRoundOptions] = useState<number[]>([]);
  const [round, setRound] = useState<number | null>(null);

  const [player1, setPlayer1] = useState("");
  const [player2, setPlayer2] = useState("");
  const [score1, setScore1] = useState<number | null>(null);
  const [score2, setScore2] = useState<number | null>(null);

  const [isPostponed, setIsPostponed] = useState(false);

  const [error, setError] = useState("");

  const scoreOptions = [0, 1, 2, 3, 4, 5, 6];

  const fetchData = async () => {
    const { data: playersData } = await supabase
      .from("players")
      .select("*");

    const sorted = (playersData || []).sort((a, b) =>
      a.name.localeCompare(b.name, "en", { sensitivity: "base" })
    );

    setPlayers(sorted);
    setFiltered(sorted);

    const totalRounds = sorted.length - 1;
    const matchPerRound = Math.floor(sorted.length / 2);

    const { data: matchesData } = await supabase
      .from("matches")
      .select("round, score1, score2");

    const matches = matchesData || [];

    const roundMap: Record<number, any[]> = {};

    matches.forEach((m: any) => {
      if (!roundMap[m.round]) roundMap[m.round] = [];
      roundMap[m.round].push(m);
    });

    const activeRounds = new Set<number>();
    const completedRounds = new Set<number>();

    Object.entries(roundMap).forEach(([r, games]) => {
      const round = Number(r);

      const finishedGames = games.filter(
        (g) => !(g.score1 === 0 && g.score2 === 0)
      );

      if (games.length < matchPerRound) activeRounds.add(round);
      else if (finishedGames.length < matchPerRound)
        activeRounds.add(round);
      else completedRounds.add(round);
    });

    let startRound = 1;

    if (completedRounds.size > 0) {
      const maxCompleted = Math.max(...Array.from(completedRounds));
      startRound = maxCompleted + 1;
    }

    const nextRounds = [startRound, startRound + 1].filter(
      (r) => r <= totalRounds
    );

    const allowed = Array.from(
      new Set<number>([...Array.from(activeRounds), ...nextRounds])
    ).sort((a, b) => a - b);

    setRoundOptions(allowed);
    if (allowed.length > 0) setRound(allowed[0]);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSearch = (val: string) => {
    setSearch(val);
    setFiltered(
      players.filter((p) =>
        p.name.toLowerCase().includes(val.toLowerCase())
      )
    );
  };

  const selectPlayer = (name: string) => {
    if (open === "p1") setPlayer1(name);
    if (open === "p2") setPlayer2(name);
    setOpen(null);
    setSearch("");
  };

  // 🔥 AUTO SET 0-0 kalau laga tunda
  useEffect(() => {
    if (isPostponed) {
      setScore1(0);
      setScore2(0);
    } else {
      setScore1(null);
      setScore2(null);
    }
  }, [isPostponed]);

  const handleSubmit = async () => {
    setError("");

    if (!round) return setError("Pilih match dulu");
    if (!player1 || !player2) return setError("Pilih player dulu");
    if (player1 === player2) return setError("Player tidak boleh sama");

    if (!isPostponed) {
      if (score1 === null || score2 === null)
        return setError("Isi skor dulu");

      if (score1 === 0 && score2 === 0) {
        return setError("Kok 0-0?? Apa ini laga tunda??");
      }

      if (score1 === score2) {
        return setError("Kok sama?? Siapa yang menang dong?? 😅");
      }
    }

    const pairKey = [player1, player2].sort().join("-");

    const { error: insertError } = await supabase.from("matches").insert({
      player1,
      player2,
      score1,
      score2,
      round,
      pair_key: pairKey,
    });

    if (insertError) return setError(insertError.message);

    // 🔥 SKIP POINT kalau laga tunda
    if (!isPostponed) {
      let winner = score1! > score2! ? player1 : player2;

      const { data: current } = await supabase
        .from("players")
        .select("id, point")
        .ilike("name", winner)
        .maybeSingle();

      if (current) {
        await supabase
          .from("players")
          .update({ point: current.point + 1 })
          .eq("id", current.id);
      }

      alert(`✅ ${winner} +1 point`);
    } else {
      alert("⏸️ Laga ditunda (tidak ada poin)");
    }

    setPlayer1("");
    setPlayer2("");
    setScore1(null);
    setScore2(null);
    setIsPostponed(false);

    fetchData();
  };

  return (
    <main style={main}>
      <div style={{ maxWidth: 520, margin: "0 auto" }}>
        <h1 style={{ fontSize: 26, fontWeight: 700 }}>
          🎱 Input Match
        </h1>

        <div style={card}>
          <Label>Match ke-</Label>
          <select
            value={round ?? ""}
            onChange={(e) => setRound(Number(e.target.value))}
            style={input}
          >
            <option value="">Pilih Match</option>
            {roundOptions.map((r) => (
              <option key={r} value={r}>
                Match {r}
              </option>
            ))}
          </select>

          {/* PLAYER 1 */}
          <div style={row}>
            <div style={playerBox} onClick={() => setOpen("p1")}>
              {player1 || "Player 1"}
            </div>

            <select
              value={score1 ?? ""}
              disabled={isPostponed}
              onChange={(e) => setScore1(Number(e.target.value))}
              style={score}
            >
              <option value="">-</option>
              {scoreOptions.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>

          {/* PLAYER 2 */}
          <div style={row}>
            <div style={playerBox} onClick={() => setOpen("p2")}>
              {player2 || "Player 2"}
            </div>

            <select
              value={score2 ?? ""}
              disabled={isPostponed}
              onChange={(e) => setScore2(Number(e.target.value))}
              style={score}
            >
              <option value="">-</option>
              {scoreOptions.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>

          {/* 🔥 CHECKBOX LAGA TUNDA */}
          {player1 && player2 && (
            <label style={{ display: "flex", gap: 8, marginBottom: 12 }}>
              <input
                type="checkbox"
                checked={isPostponed}
                onChange={(e) => setIsPostponed(e.target.checked)}
              />
              Laga Tunda
            </label>
          )}

          {error && <div style={errorStyle}>{error}</div>}

          <button onClick={handleSubmit} style={button}>
            Save Match
          </button>

          {/* DROPDOWN PLAYER */}
          {open && (
            <div style={dropdown}>
              <input
                placeholder="Search..."
                value={search}
                onChange={(e) => handleSearch(e.target.value)}
                style={searchInput}
              />

              <div style={{ maxHeight: 240, overflow: "auto" }}>
                {filtered.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => selectPlayer(p.name)}
                    style={item}
                  >
                    {p.name}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

/* STYLE tetap */
const main = {
  minHeight: "100vh",
  background: "linear-gradient(135deg, #eef2ff, #f8fafc)",
  padding: 20,
  fontFamily: "Inter, sans-serif",
};

const card = {
  marginTop: 20,
  background: "rgba(255,255,255,0.7)",
  backdropFilter: "blur(20px)",
  padding: 20,
  borderRadius: 20,
  position: "relative" as const,
};

const input = {
  width: "100%",
  padding: 12,
  borderRadius: 12,
  border: "1px solid #e5e7eb",
  marginBottom: 16,
};

const row = {
  display: "flex",
  gap: 10,
  marginBottom: 14,
};

const playerBox = {
  width: "60%",
  padding: 14,
  borderRadius: 14,
  border: "1px solid #e5e7eb",
  background: "#fff",
  cursor: "pointer",
};

const score = {
  width: "40%",
  borderRadius: 14,
  border: "1px solid #e5e7eb",
  textAlign: "center" as const,
  fontWeight: 700,
};

const errorStyle = {
  background: "#fee2e2",
  color: "#b91c1c",
  padding: 10,
  borderRadius: 10,
  marginBottom: 10,
  fontSize: 14,
};

const dropdown = {
  position: "absolute" as const,
  top: 140,
  left: 0,
  right: 0,
  background: "#fff",
  borderRadius: 16,
  border: "1px solid #e5e7eb",
  boxShadow: "0 20px 40px rgba(0,0,0,0.1)",
  padding: 10,
  zIndex: 10,
};

const searchInput = {
  width: "100%",
  padding: 10,
  borderRadius: 10,
  border: "1px solid #eee",
  marginBottom: 10,
};

const item = {
  padding: 10,
  borderRadius: 10,
  cursor: "pointer",
};

const button = {
  width: "100%",
  padding: 14,
  borderRadius: 14,
  border: "none",
  background: "#4f46e5",
  color: "#fff",
  fontWeight: 600,
};

const Label = ({ children }: any) => (
  <div style={{ fontSize: 13, marginBottom: 6, opacity: 0.6 }}>
    {children}
  </div>
);