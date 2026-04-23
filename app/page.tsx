"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function Home() {
  const [players, setPlayers] = useState<any[]>([]);
  const [matches, setMatches] = useState<any[]>([]);
  const [selectedRound, setSelectedRound] = useState<number | null>(null);

  const fetchData = async () => {
    const { data: playersData } = await supabase
      .from("players")
      .select("*")
      .order("point", { ascending: false });

    const { data: matchData } = await supabase
      .from("matches")
      .select("*")
      .order("round", { ascending: true });

    setPlayers(playersData || []);
    setMatches(matchData || []);
  };

  useEffect(() => {
    fetchData();

    const playersChannel = supabase
      .channel("players-realtime")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "players" },
        fetchData
      )
      .subscribe();

    const matchesChannel = supabase
      .channel("matches-realtime")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "matches" },
        fetchData
      )
      .subscribe();

    return () => {
      supabase.removeChannel(playersChannel);
      supabase.removeChannel(matchesChannel);
    };
  }, []);

  const getInitial = (name: string) => name?.charAt(0).toUpperCase();

  const getAvatarColor = (name: string) => {
    const colors = [
      "#6366f1",
      "#22c55e",
      "#f59e0b",
      "#ec4899",
      "#06b6d4",
      "#ef4444",
    ];
    return colors[name.length % colors.length];
  };

  const getRankings = (players: any[]) => {
    let lastPoint: number | null = null;
    let rank = 0;

    return players.map((p, index) => {
      if (p.point !== lastPoint) {
        rank = index + 1;
        lastPoint = p.point;
      }
      return { ...p, rank };
    });
  };

  const rankedPlayers = getRankings(players);
  const topPlayers = rankedPlayers.filter((p) => p.rank === 1);

  const getRowStyle = (rank: number) => {
    if (rank === 1) {
      return {
        background:
          "linear-gradient(135deg, rgba(59,130,246,0.35), rgba(37,99,235,0.2))",
        border: "1px solid rgba(59,130,246,0.6)",
      };
    }

    return {
      background: "rgba(255,255,255,0.05)",
      border: "1px solid rgba(255,255,255,0.08)",
    };
  };

  // 🔥 GROUP MATCHES
  const groupedMatches: Record<number, any[]> = {};
  matches.forEach((m) => {
    if (!groupedMatches[m.round]) groupedMatches[m.round] = [];
    groupedMatches[m.round].push(m);
  });

  const rounds = Object.keys(groupedMatches)
    .map(Number)
    .sort((a, b) => a - b);

  // 🔥 DEFAULT KE MATCH TERAKHIR
  useEffect(() => {
    if (rounds.length > 0 && selectedRound === null) {
      setSelectedRound(rounds[rounds.length - 1]);
    }
  }, [matches]);

  return (
    <main
      style={{
        minHeight: "100vh",
        background:
          "radial-gradient(circle at center, #222a6f, #131728 70%)",
        padding: 16,
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Inter', sans-serif",
        color: "#fff",
      }}
    >
      <div style={{ maxWidth: 600, margin: "0 auto" }}>
        
        {/* HEADER */}
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <img
            src="/billiard-logo.png"
            alt="logo"
            style={{ width: 120, height: 120, objectFit: "contain" }}
          />
          <h1 style={{ fontSize: 24, fontWeight: 700 }}>
            Liga 18 AW Billiard
          </h1>
        </div>

        {/* 🔥 TOP PLAYER */}
        {topPlayers.length > 0 && (
          <div
            style={{
              marginTop: 20,
              padding: 20,
              borderRadius: 20,
              background:
                "linear-gradient(135deg, rgba(255,140,0,0.25), rgba(255,119,0,0.25))",
              backdropFilter: "blur(20px)",
              border: "1px solid rgba(255,140,0,0.4)",
            }}
          >
            <div
              style={{
                fontSize: 14,
                fontWeight: 700,
                letterSpacing: 0.5,
                marginBottom: 12,
              }}
            >
              🔥 Top Player
            </div>

            <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
              {topPlayers.map((p) => (
                <div key={p.id} style={{ display: "flex", gap: 10 }}>
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: "50%",
                      background:
                        "linear-gradient(135deg, #ffb347, #ff7a18)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontWeight: 700,
                      color: "#1a1a1a",
                    }}
                  >
                    {getInitial(p.name)}
                  </div>

                  <div>
                    <div style={{ fontWeight: 600 }}>{p.name}</div>
                    <div>
                      <span style={{ fontSize: 18, fontWeight: 700 }}>
                        {p.point}
                      </span>{" "}
                      <span style={{ fontSize: 12, opacity: 0.7 }}>
                        poin
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 🏆 LEADERBOARD */}
        <div style={{ marginTop: 28 }}>
          <h2 style={{ marginBottom: 12, opacity: 0.85 }}>
            Leaderboard
          </h2>

          {rankedPlayers.map((p) => (
            <div
              key={p.id}
              style={{
                ...getRowStyle(p.rank),
                backdropFilter: "blur(14px)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: 14,
                marginBottom: 8,
                borderRadius: 14,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div
                  style={{
                    fontSize: 22,
                    fontWeight: 800,
                    minWidth: 32,
                    color: p.rank === 1 ? "#a3e635" : "#fff",
                  }}
                >
                  #{p.rank}
                </div>

                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: "50%",
                    background: getAvatarColor(p.name),
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 600,
                  }}
                >
                  {getInitial(p.name)}
                </div>

                <div>{p.name}</div>
              </div>

              <div>
                <span style={{ fontSize: 18, fontWeight: 700 }}>
                  {p.point}
                </span>{" "}
                <span style={{ fontSize: 12, opacity: 0.7 }}>
                  poin
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* 📜 MATCH HISTORY */}
        <div style={{ marginTop: 28 }}>
          <div
            style={{
              fontSize: 16,
              fontWeight: 700,
              marginBottom: 16,
              marginTop: 8,
            }}
          >
            Match History
          </div>

          {/* 🔥 DROPDOWN */}
          <select
            value={selectedRound ?? ""}
            onChange={(e) => setSelectedRound(Number(e.target.value))}
            style={{
              width: "100%",
              padding: 12,
              borderRadius: 12,
              marginBottom: 16,
              background: "rgba(255,255,255,0.08)",
              color: "#fff",
              border: "1px solid rgba(255,255,255,0.15)",
              fontWeight: 600,
            }}
          >
            {rounds.map((r) => (
              <option key={r} value={r}>
                Match {r}
              </option>
            ))}
          </select>

          {/* 🔥 LIST */}
          <div
            style={{
              borderRadius: 20,
              background: "rgba(255,255,255,0.05)",
              backdropFilter: "blur(16px)",
              border: "1px solid rgba(255,255,255,0.08)",
              padding: 12,
            }}
          >
            {groupedMatches[selectedRound || 0]?.map((m) => {
              const winner =
                m.score1 > m.score2
                  ? m.player1
                  : m.score2 > m.score1
                  ? m.player2
                  : null;

              return (
                <div
                  key={m.id}
                  style={{
                    padding: 10,
                    borderBottom:
                      "1px solid rgba(255,255,255,0.05)",
                  }}
                >
                  <span
                    style={{
                      color:
                        winner === m.player1
                          ? "#4ade80"
                          : "#ccc",
                    }}
                  >
                    {m.player1} ({m.score1})
                  </span>{" "}
                  vs{" "}
                  <span
                    style={{
                      color:
                        winner === m.player2
                          ? "#4ade80"
                          : "#ccc",
                    }}
                  >
                    {m.player2} ({m.score2})
                  </span>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </main>
  );
}