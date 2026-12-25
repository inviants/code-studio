
import { useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";

// Fetch leaderboard directly from the Express/PostgreSQL backend.
export function useStandings(contest, problems, { enabled, live }) {
  const [standings, setStandings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const contestId = contest?.id;

  useEffect(() => {
    if (!enabled || !contestId) {
      setStandings([]);
      setLoading(false);
      return;
    }

    let active = true;

    const fetchStandings = async () => {
      try {
        const data = await apiRequest(
          `/api/contests/${contestId}/leaderboard`
        );

        const rows = (data.leaderboard || []).map((row) => {
          const solvedProblems = {};

          (row.solved_problems || []).forEach((solved) => {
            const problem = problems?.find(
              (item) =>
                String(item.id) === String(solved.problem_id)
            );

            const slug = problem?.slug;

            if (slug) {
              solvedProblems[slug] = {
                solved: true,
                wrong: 0,
                at: solved.solved_at,
              };
            }
          });

          return {
            userId: String(row.user_id),
            name: row.full_name || row.username || "Unknown",
            username: row.username,
            rank: Number(row.rank),
            points: Number(row.points),
            penalty: Math.floor(
              Number(row.total_solve_time_seconds || 0) / 60
            ),
            solved: Number(row.solved_count) > 0,
            problems: solvedProblems,
          };
        });

        if (active) {
          setStandings(rows);
          setError("");
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to load standings.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    setLoading(true);
    fetchStandings();

    const interval = live
      ? setInterval(fetchStandings, 30000)
      : null;

    return () => {
      active = false;
      if (interval) clearInterval(interval);
    };
  }, [contestId, enabled, live, problems]);

  return { standings, loading, error };
}
