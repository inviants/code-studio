
import { useCallback, useEffect, useMemo, useState } from "react";

import {
  Trophy,
  Medal,
  TrendingUp,
  Crown,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import { apiRequest } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import PageHeader from "../../components/ui/PageHeader";

function Leaderboard() {
  const { user } = useAuth();

  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchLeaderboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await apiRequest("/api/submissions/leaderboard");

      if (!Array.isArray(response.leaderboard)) {
        throw new Error("Invalid leaderboard API response.");
      }

      const rankings = response.leaderboard.map((item) => ({
        id: String(item.id),
        name: item.full_name || item.username || "Anonymous Developer",
        username: item.username
          ? `@${String(item.username).replace(/^@/, "")}`
          : `User ${String(item.id).slice(0, 8)}`,
        solved: Number(item.solved_count) || 0,
        points: Number(item.points) || 0,
        rank: Number(item.rank) || 0,
      }));

      setLeaderboard(rankings);
    } catch (err) {
      console.error("Leaderboard Error:", err);
      setError(err.message || "Unable to load leaderboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLeaderboard();
  }, [fetchLeaderboard]);

  const currentUser = useMemo(
    () => leaderboard.find((item) => item.id === String(user?.id)),
    [leaderboard, user?.id]
  );

  const totalSolved = leaderboard.reduce(
    (total, item) => total + item.solved,
    0
  );

  const totalParticipants = leaderboard.length;

  // Loading screen
  if (loading) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center">
        <LoaderCircle
          size={32}
          className="animate-spin text-gray-500"
        />
        <p className="mt-4 text-sm text-gray-500">
          Loading leaderboard...
        </p>
      </div>
    );
  }

  // Error screen
  if (error) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center bg-[#f8fafc] px-5 text-center dark:bg-[#111111]">
        <AlertCircle size={35} className="text-red-500" />

        <h2 className="mt-4 text-xl font-bold text-gray-900 dark:text-white">
          Unable to load leaderboard
        </h2>

        <p className="mt-2 text-sm text-gray-500">{error}</p>

        <button
          onClick={fetchLeaderboard}
          disabled={loading}
          className="mt-6 flex items-center gap-2 rounded-xl bg-gray-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-gray-700 disabled:opacity-50"
        >
          <RefreshCw size={16} />
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-7xl">
        {/* HEADER */}
        <PageHeader
          eyebrow="Community"
          title="Leader"
          highlight="board"
          description="See how you rank among the coding community."
          actions={
            <button
              onClick={fetchLeaderboard}
              disabled={loading}
              className="flex h-11 items-center gap-2 rounded-xl border border-line-strong bg-surface px-4 text-sm font-medium text-ink transition hover:bg-surface-2 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          }
        />

        {/* HERO */}
        <div className="mb-8 rounded-2xl bg-gray-900 p-7 text-white sm:p-9">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <div className="mb-4 flex items-center gap-2 text-sm text-gray-300">
                <Trophy size={18} className="text-yellow-400" />
                COMMUNITY RANKINGS
              </div>

              <h2 className="text-3xl font-bold">
                Compete. Learn. Grow.
              </h2>

              <p className="mt-3 max-w-lg text-sm leading-6 text-gray-400">
                Solve more problems, earn points, improve your skills
                and climb the INVIANTS leaderboard.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/10 p-5 sm:min-w-44">
              <p className="text-xs text-gray-400">
                YOUR CURRENT RANK
              </p>

              <p className="mt-2 text-4xl font-bold">
                {currentUser ? `#${currentUser.rank}` : "#--"}
              </p>

              <p className="mt-1 text-xs text-gray-400">
                {currentUser
                  ? `${currentUser.points.toLocaleString()} points`
                  : "Login and start solving"}
              </p>
            </div>
          </div>
        </div>

        {/* STATS */}
        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-[#191919]">
            <Trophy className="mb-4 text-yellow-500" size={22} />

            <p className="text-sm text-gray-500 dark:text-gray-400">
              Total Participants
            </p>

            <h3 className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
              {totalParticipants}
            </h3>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-[#191919]">
            <Medal className="mb-4 text-violet-500" size={22} />

            <p className="text-sm text-gray-500 dark:text-gray-400">
              Problems Solved
            </p>

            <h3 className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
              {totalSolved.toLocaleString()}
            </h3>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-[#191919]">
            <TrendingUp className="mb-4 text-emerald-500" size={22} />

            <p className="text-sm text-gray-500 dark:text-gray-400">
              Your Points
            </p>

            <h3 className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
              {currentUser ? currentUser.points.toLocaleString() : 0}
            </h3>
          </div>
        </div>

        {/* RANKINGS */}
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-white/10 dark:bg-[#191919]">
          <div className="flex items-center justify-between border-b border-gray-100 p-6 dark:border-white/10">
            <div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                Top Developers
              </h2>

              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Ranked by total points
              </p>
            </div>

            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
              PUBLIC
            </span>
          </div>

          {leaderboard.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <Trophy
                size={35}
                className="mx-auto text-gray-300"
              />

              <h3 className="mt-4 font-semibold text-gray-800 dark:text-white">
                No rankings yet
              </h3>

              <p className="mt-2 text-sm text-gray-500">
                No public profile records are available yet.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left">
                <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-400 dark:bg-white/5">
                  <tr>
                    <th className="px-6 py-4">Rank</th>
                    <th className="px-6 py-4">Developer</th>
                    <th className="px-6 py-4">Problems Solved</th>
                    <th className="px-6 py-4">Points</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100 dark:divide-white/10">
                  {leaderboard.map((item) => {
                    const isCurrentUser =
                      item.id === String(user?.id);

                    return (
                      <tr
                        key={item.id}
                        className={`transition hover:bg-gray-50 dark:hover:bg-white/5 ${
                          isCurrentUser
                            ? "bg-blue-50/60 dark:bg-blue-500/5"
                            : ""
                        }`}
                      >
                        {/* RANK */}
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2 font-semibold text-gray-700 dark:text-gray-300">
                            {item.rank === 1 ? (
                              <Crown
                                size={19}
                                className="text-yellow-500"
                              />
                            ) : (
                              <span className="w-[19px] text-center">
                                {item.rank}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* DEVELOPER */}
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-sm font-bold text-gray-600 dark:bg-white/10 dark:text-white">
                              {item.name.charAt(0).toUpperCase()}
                            </div>

                            <div>
                              <p className="text-sm font-semibold text-gray-900 dark:text-white">
                                {item.name}

                                {isCurrentUser && (
                                  <span className="ml-2 rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                                    YOU
                                  </span>
                                )}
                              </p>

                              <p className="mt-1 text-xs text-gray-400">
                                {item.username}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* SOLVED */}
                        <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300">
                          {item.solved}
                        </td>

                        {/* POINTS */}
                        <td className="px-6 py-4 text-sm font-bold text-gray-900 dark:text-white">
                          {item.points.toLocaleString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* FOOTER */}
          <div className="border-t border-gray-100 px-6 py-4 text-xs text-gray-400 dark:border-white/10">
            Rankings are calculated using unique Accepted submissions.
            Easy: 1 point · Medium: 2 points · Hard: 4 points.
          </div>
        </div>
      </div>
    </div>
  );
}

export default Leaderboard;
