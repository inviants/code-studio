
import {
  Trophy,
  Medal,
  Info,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

const letter = (i) => String.fromCharCode(65 + i);

const RANK_STYLE = {
  1: "bg-amber-400/15 text-amber-400",
  2: "bg-slate-300/15 text-slate-300",
  3: "bg-orange-400/15 text-orange-400",
};

function formatTime(seconds) {
  const totalMinutes = Math.floor(Number(seconds || 0) / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export default function Standings({
  contest,
  standings = [],
  loading,
  error,
  currentUserId,
  live,
}) {
  if (loading) {
    return (
      <div
        className="space-y-2 p-5"
        role="status"
        aria-label="Loading standings"
      >
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton h-12" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="px-6 py-14 text-center">
        <AlertCircle size={26} className="mx-auto text-danger" />

        <p className="mt-3 text-sm font-semibold text-ink">
          Standings unavailable
        </p>

        <p className="mx-auto mt-1 max-w-sm text-xs text-ink-3">
          {error}
        </p>
      </div>
    );
  }

  if (standings.length === 0) {
    return (
      <div className="px-6 py-14 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white/[0.05] text-ink-3">
          <Trophy size={22} />
        </span>

        <p className="mt-4 font-semibold text-ink">
          No participants yet
        </p>

        <p className="mt-1.5 text-sm text-ink-3">
          {live
            ? "Join the contest and be the first to solve a problem!"
            : "No registered participants found."}
        </p>
      </div>
    );
  }

  const problemSlugs = contest?.problem_slugs || [];

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-left">
          <thead className="border-b border-line bg-white/[0.02] text-[11px] uppercase tracking-wider text-ink-3">
            <tr>
              <th className="w-16 px-5 py-3.5 font-semibold">
                Rank
              </th>

              <th className="px-3 py-3.5 font-semibold">
                Participant
              </th>

              <th className="px-3 py-3.5 text-right font-semibold">
                Points
              </th>

              <th className="px-3 py-3.5 text-right font-semibold">
                Solved
              </th>

              <th className="px-3 py-3.5 text-right font-semibold">
                Time
              </th>

              {problemSlugs.map((slug, i) => (
                <th
                  key={slug}
                  className="w-14 px-2 py-3.5 text-center font-semibold"
                  title={slug}
                >
                  {letter(i)}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-line">
            {standings.map((row) => {
              const isMe =
                String(row.userId) === String(currentUserId);

              const solvedCount = Object.keys(
                row.problems || {}
              ).length;

              return (
                <tr
                  key={row.userId}
                  className={
                    isMe
                      ? "bg-brand-soft"
                      : "transition-colors hover:bg-white/[0.03]"
                  }
                >
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold ${
                        RANK_STYLE[row.rank] || "text-ink-2"
                      }`}
                    >
                      {row.rank <= 3 ? (
                        <Medal size={16} />
                      ) : (
                        row.rank
                      )}
                    </span>
                  </td>

                  <td className="px-3 py-3.5">
                    <span className="block text-sm font-semibold text-ink">
                      {row.name}

                      {isMe && (
                        <span className="ml-2 rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold text-white">
                          You
                        </span>
                      )}
                    </span>

                    {row.username && (
                      <span className="block text-xs text-ink-3">
                        @{row.username}
                      </span>
                    )}
                  </td>

                  <td className="px-3 py-3.5 text-right text-sm font-bold tabular-nums text-ink">
                    {row.points}
                  </td>

                  <td className="px-3 py-3.5 text-right text-sm tabular-nums text-ink">
                    <span className="inline-flex items-center gap-1 text-success">
                      <CheckCircle2 size={14} />
                      {solvedCount}
                    </span>
                  </td>

                  <td className="px-3 py-3.5 text-right text-sm tabular-nums text-ink-3">
                    {solvedCount > 0
                      ? formatTime(Number(row.penalty || 0) * 60)
                      : "–"}
                  </td>

                  {problemSlugs.map((slug) => (
                    <td
                      key={slug}
                      className="px-2 py-3.5 text-center"
                    >
                      {row.problems?.[slug]?.solved ? (
                        <CheckCircle2
                          size={17}
                          className="mx-auto text-success"
                        />
                      ) : (
                        <span className="text-ink-3/40">–</span>
                      )}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="flex items-start gap-2 border-t border-line px-5 py-3.5 text-xs leading-5 text-ink-3">
        <Info size={14} className="mt-0.5 shrink-0" />

        <span>
          Points: Easy 1, Medium 2, Hard 4. Only the first accepted
          submission per problem counts. Only registered participants'
          submissions made during the contest count.
          {live && " Leaderboard updates every 30 seconds."}
        </span>
      </p>
    </>
  );
}
