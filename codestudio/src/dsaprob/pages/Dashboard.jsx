
import { useMemo, useEffect, useState, useCallback } from "react";
import { AlertCircle } from "lucide-react";

import { useProblems } from "../hooks/useProblems";
import { useAuth } from "../../context/AuthContext";
import { apiRequest } from "../../lib/api";

import WelcomeSection from "../components/dashboard/WelcomeSection";
import PersonalProgress from "../components/dashboard/PersonalProgress";
import ContinueLearning from "../components/dashboard/ContinueLearning";
import ProblemLibrary from "../components/dashboard/ProblemLibrary";
import ProgrammingLanguagesCard from "../components/dashboard/ProgrammingLanguagesCard";
import UpNext from "../components/dashboard/UpNext";

const POINTS = {
  easy: 1,
  medium: 2,
  hard: 4,
};

function Dashboard() {
  const { problems = [], loading, error, refetch } = useProblems();
  const { user } = useAuth();

  const userId = user?.id ?? null;

  const [userStats, setUserStats] = useState({
    solvedIds: [],
    attemptedIds: [],
    bookmarks: 0,
    totalSubmissions: 0,
    acceptedSubmissions: 0,
    loading: false,
  });

  const fetchUserStats = useCallback(async () => {
    if (!userId) {
      setUserStats({
        solvedIds: [],
        attemptedIds: [],
        bookmarks: 0,
        totalSubmissions: 0,
        acceptedSubmissions: 0,
        loading: false,
      });
      return;
    }

    setUserStats((prev) => ({
      ...prev,
      loading: true,
    }));

    try {
      const response = await apiRequest("/api/submissions/me");

      if (!response.success || !response.progress) {
        throw new Error("Invalid progress response from server.");
      }

      const progress = response.progress;

      setUserStats({
        solvedIds: Array.isArray(progress.solvedIds)
          ? progress.solvedIds.map(String)
          : [],

        attemptedIds: Array.isArray(progress.attemptedIds)
          ? progress.attemptedIds.map(String)
          : [],

        bookmarks: 0,

        totalSubmissions: Number(progress.totalSubmissions) || 0,

        acceptedSubmissions:
          Number(progress.acceptedSubmissions) || 0,

        loading: false,
      });
    } catch (err) {
      console.error("Dashboard progress error:", err);

      setUserStats((prev) => ({
        ...prev,
        loading: false,
      }));
    }
  }, [userId]);

  useEffect(() => {
    fetchUserStats();

    const handleFocus = () => {
      fetchUserStats();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        fetchUserStats();
      }
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, [fetchUserStats]);

  const stats = useMemo(() => {
    const validProblems = problems.filter(Boolean);

    const total = validProblems.length;

    const easy = validProblems.filter(
      (p) => String(p.difficulty || "").toLowerCase() === "easy"
    ).length;

    const medium = validProblems.filter(
      (p) => String(p.difficulty || "").toLowerCase() === "medium"
    ).length;

    const hard = validProblems.filter(
      (p) => String(p.difficulty || "").toLowerCase() === "hard"
    ).length;

    const topics = new Set(
      validProblems
        .map((p) => p.topic)
        .filter(Boolean)
        .flatMap((topic) =>
          topic.split(",").map((t) => t.trim()).filter(Boolean)
        )
    );

    const solvedIdSet = new Set(userStats.solvedIds);

    const solvedProblems = validProblems.filter((problem) => {
      const problemId = problem.id ?? problem.slug;

      if (problemId == null) return false;

      return solvedIdSet.has(String(problemId));
    });

    const points = solvedProblems.reduce((totalPoints, problem) => {
      const difficulty = String(problem.difficulty || "")
        .trim()
        .toLowerCase();

      return totalPoints + (POINTS[difficulty] || 0);
    }, 0);

    const solved = solvedProblems.length;

    const solvedBy = {
      easy: 0,
      medium: 0,
      hard: 0,
    };

    solvedProblems.forEach((problem) => {
      const key = String(problem.difficulty || "").toLowerCase();

      if (key in solvedBy) {
        solvedBy[key] += 1;
      }
    });

    const progress = total
      ? Math.min(100, Math.round((solved / total) * 100))
      : 0;

    return {
      total,
      easy,
      medium,
      hard,
      topics: topics.size,
      solved,
      solvedBy,
      points,
      bookmarks: userStats.bookmarks,
      progress,
      attempted: userStats.attemptedIds.length,
      totalSubmissions: userStats.totalSubmissions,
      acceptedSubmissions: userStats.acceptedSubmissions,
    };
  }, [problems, userStats]);

  if (loading) {
    return (
      <div
        className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
        role="status"
        aria-label="Loading dashboard"
      >
        <div className="skeleton h-56" />

        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-28" />
          ))}
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          <div className="skeleton h-72 lg:col-span-2" />
          <div className="skeleton h-72" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center px-5 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-danger/10 text-danger">
          <AlertCircle size={26} />
        </span>

        <h2 className="mt-5 text-xl font-bold text-ink">
          Unable to load dashboard
        </h2>

        <p className="mt-2 max-w-md text-sm text-ink-3">
          {error}
        </p>

        <button
          onClick={refetch}
          className="mt-6 inline-flex h-11 items-center rounded-xl bg-brand px-6 text-sm font-semibold text-white transition hover:bg-brand-hover"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:space-y-6 sm:px-6 lg:px-8 lg:py-8">
      <WelcomeSection
        solved={stats.solved}
        total={stats.total}
      />

      <PersonalProgress
        stats={stats}
        loading={userStats.loading}
      />

      <div className="grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-3">
        <div className="space-y-5 sm:space-y-6 lg:col-span-2">
          <ContinueLearning stats={stats} />
          <ProgrammingLanguagesCard />
        </div>

        <div className="space-y-5 sm:space-y-6">
          <ProblemLibrary
            stats={stats}
            loading={userStats.loading}
          />

          <UpNext
            problems={problems}
            solvedIds={userStats.solvedIds}
          />
        </div>
      </div>

      <footer className="flex flex-col items-center justify-between gap-2 border-t border-line pt-6 text-xs text-ink-3 sm:flex-row">
        <p>© 2026 INVIANTS Code Studio</p>
        <p>Built for developers who love problem solving.</p>
      </footer>
    </div>
  );
}

export default Dashboard;
