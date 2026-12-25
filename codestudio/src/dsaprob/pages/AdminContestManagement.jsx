import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  X,
  CalendarDays,
  Users,
  Trophy,
  Clock,
  AlertCircle,
  Copy,
  Check,
  KeyRound,
  Eye,
} from "lucide-react";
import { apiRequest } from "../../lib/api";

const emptyForm = {
  title: "",
  description: "",
  start_time: "",
  end_time: "",
  rules: "",
  problem_ids: [],
  contest_code: "",
};

const generateContestCode = () => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => chars[byte % chars.length]).join("");
};

const getStatus = (contest) => {
  const now = Date.now();

  if (now < new Date(contest.start_time).getTime()) return "Upcoming";
  if (now < new Date(contest.end_time).getTime()) return "Live";

  return "Completed";
};

const formatDate = (value) => {
  if (!value) return "—";

  return new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const toLocalInput = (value) => {
  if (!value) return "";

  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60000;

  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
};

export default function AdminContestManagement() {
  const [contests, setContests] = useState([]);
  const [problems, setProblems] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editLoading, setEditLoading] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [createdCode, setCreatedCode] = useState("");
  const [copiedCode, setCopiedCode] = useState("");

  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const [participantsOpen, setParticipantsOpen] = useState(false);
  const [participantsLoading, setParticipantsLoading] = useState(false);
  const [participantsError, setParticipantsError] = useState("");
  const [participants, setParticipants] = useState([]);
  const [selectedContest, setSelectedContest] = useState(null);

  const [standingsOpen, setStandingsOpen] = useState(false);
  const [standingsLoading, setStandingsLoading] = useState(false);
  const [standingsError, setStandingsError] = useState("");
  const [standings, setStandings] = useState([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [contestData, problemData] = await Promise.all([
        apiRequest("/api/contests"),
        apiRequest("/api/problems"),
      ]);

      setContests(contestData.contests || []);
      setProblems(problemData.problems || []);
    } catch (err) {
      setError(err.message || "Unable to load contest data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredContests = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return contests;

    return contests.filter((contest) =>
      `${contest.title} ${contest.description || ""} ${
        contest.contest_code || ""
      }`
        .toLowerCase()
        .includes(query)
    );
  }, [contests, search]);

  const openParticipants = async (contest) => {
    setSelectedContest(contest);
    setParticipants([]);
    setParticipantsError("");
    setParticipantsOpen(true);
    setParticipantsLoading(true);

    try {
      const data = await apiRequest(
        `/api/contests/${contest.id}/participants`
      );
      setParticipants(data.participants || []);
    } catch (err) {
      setParticipantsError(err.message || "Unable to load participants.");
    } finally {
      setParticipantsLoading(false);
    }
  };

  const closeParticipants = () => {
    if (participantsLoading) return;
    setParticipantsOpen(false);
    setSelectedContest(null);
    setParticipants([]);
    setParticipantsError("");
  };

  const openStandings = async (contest) => {
    setSelectedContest(contest);
    setStandings([]);
    setStandingsError("");
    setStandingsOpen(true);
    setStandingsLoading(true);

    try {
      const data = await apiRequest(
        `/api/contests/${contest.id}/leaderboard`
      );
      setStandings(data.leaderboard || []);
    } catch (err) {
      setStandingsError(err.message || "Unable to load contest standings.");
    } finally {
      setStandingsLoading(false);
    }
  };

  const closeStandings = () => {
    if (standingsLoading) return;
    setStandingsOpen(false);
    setSelectedContest(null);
    setStandings([]);
    setStandingsError("");
  };

  const formatSolveTime = (seconds) => {
    const totalMinutes = Math.floor(Number(seconds || 0) / 60);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  };

  const updateField = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const copyCode = async (code) => {
    if (!code) return;

    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);

      setTimeout(() => {
        setCopiedCode("");
      }, 2000);
    } catch {
      setError("Unable to copy code. Please copy it manually.");
    }
  };

  const openCreateModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setCreatedCode("");
    setModalOpen(true);
  };

  const openEditModal = async (contest) => {
    setError("");
    setSuccess("");
    setEditLoading(true);

    try {
      const data = await apiRequest(`/api/contests/${contest.id}`);
      const details = data.contest;

      setEditingId(contest.id);

      setForm({
        title: details.title || "",
        description: details.description || "",
        start_time: toLocalInput(details.start_time),
        end_time: toLocalInput(details.end_time),
        contest_code: contest.contest_code || "",
        rules: Array.isArray(details.rules)
          ? details.rules
              .map((rule) =>
                typeof rule === "string" ? rule : rule.text || ""
              )
              .join("\n")
          : "",
        problem_ids: (details.problems || [])
          .map((problem) => problem.id)
          .filter(Boolean),
      });

      setModalOpen(true);
    } catch (err) {
      setError(err.message || "Unable to load contest details.");
    } finally {
      setEditLoading(false);
    }
  };

  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const toggleProblem = (problemId) => {
    setForm((previous) => {
      const selected = previous.problem_ids.includes(problemId);

      return {
        ...previous,
        problem_ids: selected
          ? previous.problem_ids.filter((id) => id !== problemId)
          : [...previous.problem_ids, problemId],
      };
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");
    setCreatedCode("");

    if (!form.title.trim()) {
      setError("Contest title is required.");
      return;
    }

    if (!form.start_time || !form.end_time) {
      setError("Please select both start and end times.");
      return;
    }

    if (new Date(form.end_time) <= new Date(form.start_time)) {
      setError("End time must be after start time.");
      return;
    }

    setSaving(true);

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      start_time: new Date(form.start_time).toISOString(),
      end_time: new Date(form.end_time).toISOString(),
      rules: form.rules
        .split("\n")
        .map((rule) => rule.trim())
        .filter(Boolean),
      problem_ids: form.problem_ids,
      contest_code: form.contest_code.trim().toUpperCase(),
    };

    try {
      if (editingId) {
        await apiRequest(`/api/contests/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });

        setSuccess("Contest updated successfully.");
      } else {
        const data = await apiRequest("/api/contests", {
          method: "POST",
          body: JSON.stringify(payload),
        });

        setSuccess("Contest created successfully.");
        setCreatedCode(data.contest?.contest_code || "");
      }

      setModalOpen(false);
      setEditingId(null);
      setForm(emptyForm);

      await loadData();
    } catch (err) {
      setError(err.message || "Unable to save contest.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (contest) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${contest.title}"?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");
    setCreatedCode("");

    try {
      await apiRequest(`/api/contests/${contest.id}`, {
        method: "DELETE",
      });

      setSuccess("Contest deleted successfully.");
      await loadData();
    } catch (err) {
      setError(err.message || "Unable to delete contest.");
    }
  };

  const stats = {
    total: contests.length,
    upcoming: contests.filter((c) => getStatus(c) === "Upcoming").length,
    live: contests.filter((c) => getStatus(c) === "Live").length,
    participants: contests.reduce(
      (total, contest) => total + Number(contest.participants || 0),
      0
    ),
  };

  return (
    <div className="min-h-screen space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-brand">Administration</p>
          <h1 className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
            Contest Management
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Create, manage and schedule programming contests.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>

          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90"
          >
            <Plus size={17} />
            Create Contest
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          <AlertCircle size={17} />
          {error}
        </div>
      )}

      {success && (
        <div className="space-y-3 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700 dark:border-green-900 dark:bg-green-950/30 dark:text-green-300">
          <p>{success}</p>

          {createdCode && (
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide">
                  Contest Access Code
                </p>
                <p className="mt-1 text-lg font-bold tracking-widest">
                  {createdCode}
                </p>
              </div>

              <button
                onClick={() => copyCode(createdCode)}
                className="inline-flex items-center gap-2 rounded-lg border border-green-300 px-3 py-2 font-medium hover:bg-green-100 dark:border-green-800 dark:hover:bg-green-900/40"
              >
                {copiedCode === createdCode ? (
                  <Check size={15} />
                ) : (
                  <Copy size={15} />
                )}
                {copiedCode === createdCode ? "Copied" : "Copy Code"}
              </button>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Total Contests", value: stats.total, icon: Trophy },
          { label: "Upcoming", value: stats.upcoming, icon: CalendarDays },
          { label: "Live Now", value: stats.live, icon: Clock },
          { label: "Participants", value: stats.participants, icon: Users },
        ].map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
              className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {stat.label}
                </p>
                <Icon size={18} className="text-brand" />
              </div>

              <p className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">
                {stat.value}
              </p>
            </div>
          );
        })}
      </div>

      <div className="rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <div className="flex flex-col justify-between gap-3 border-b border-gray-200 p-4 dark:border-gray-800 sm:flex-row sm:items-center">
          <h2 className="font-semibold text-gray-900 dark:text-white">
            All Contests
          </h2>

          <div className="relative w-full sm:max-w-xs">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search contests..."
              className="w-full rounded-lg border border-gray-200 bg-transparent py-2 pl-9 pr-3 text-sm outline-none focus:border-brand dark:border-gray-700 dark:text-white"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-gray-500">
            Loading contests...
          </div>
        ) : filteredContests.length === 0 ? (
          <div className="p-12 text-center">
            <Trophy className="mx-auto mb-3 text-gray-400" size={30} />
            <p className="font-medium text-gray-700 dark:text-gray-200">
              No contests found
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Create a contest to get started.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-800/60 dark:text-gray-400">
                <tr>
                  <th className="px-5 py-3">Contest</th>
                  <th className="px-5 py-3">Access Code</th>
                  <th className="px-5 py-3">Schedule</th>
                  <th className="px-5 py-3">Problems</th>
                  <th className="px-5 py-3">Participants</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {filteredContests.map((contest) => {
                  const status = getStatus(contest);

                  return (
                    <tr key={contest.id}>
                      <td className="px-5 py-4">
                        <p className="font-semibold text-gray-900 dark:text-white">
                          {contest.title}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {contest.slug || contest.id}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        {contest.contest_code ? (
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-semibold tracking-wider text-gray-800 dark:text-gray-200">
                              {contest.contest_code}
                            </span>
                            <button
                              onClick={() => copyCode(contest.contest_code)}
                              title="Copy access code"
                              className="rounded p-1 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
                            >
                              {copiedCode === contest.contest_code ? (
                                <Check size={15} />
                              ) : (
                                <Copy size={15} />
                              )}
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">
                            Not available
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4 text-gray-600 dark:text-gray-300">
                        <p>{formatDate(contest.start_time)}</p>
                        <p className="mt-1 text-xs text-gray-400">
                          to {formatDate(contest.end_time)}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-gray-600 dark:text-gray-300">
                        {contest.problem_count ?? 0}
                      </td>

                      <td className="px-5 py-4 text-gray-600 dark:text-gray-300">
                        {contest.participants ?? 0}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                            status === "Live"
                              ? "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300"
                              : status === "Upcoming"
                                ? "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                                : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"
                          }`}
                        >
                          {status}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => openParticipants(contest)}
                            title="View participants"
                            className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                          >
                            <Eye size={15} />
                          </button>

                          <button
                            onClick={() => openStandings(contest)}
                            title="View standings"
                            className="rounded-lg border border-amber-200 p-2 text-amber-600 hover:bg-amber-50 dark:border-amber-900 dark:text-amber-400 dark:hover:bg-amber-950/30"
                          >
                            <Trophy size={15} />
                          </button>

                          <button
                            onClick={() => openEditModal(contest)}
                            disabled={editLoading}
                            title="Edit contest"
                            className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                          >
                            <Pencil size={15} />
                          </button>

                          <button
                            onClick={() => handleDelete(contest)}
                            title="Delete contest"
                            className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-950/30"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {participantsOpen && (
        <div className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-black/50 p-4 sm:items-center">
          <div className="my-6 w-full max-w-3xl rounded-xl bg-white shadow-xl dark:bg-gray-900">
            <div className="flex items-center justify-between border-b border-gray-200 p-5 dark:border-gray-800">
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                  Contest Participants
                </h2>
                <p className="mt-1 truncate text-sm text-gray-500">
                  {selectedContest?.title || "Selected contest"}
                </p>
              </div>

              <button
                onClick={closeParticipants}
                disabled={participantsLoading}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50 dark:hover:bg-gray-800"
                aria-label="Close participants"
              >
                <X size={19} />
              </button>
            </div>

            <div className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Registered participants
                </p>
                <span className="rounded-full bg-brand/10 px-3 py-1 text-sm font-semibold text-brand">
                  {participants.length} total
                </span>
              </div>

              {participantsLoading ? (
                <div className="p-10 text-center text-sm text-gray-500">
                  Loading participants...
                </div>
              ) : participantsError ? (
                <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                  <AlertCircle size={17} />
                  {participantsError}
                </div>
              ) : participants.length === 0 ? (
                <div className="rounded-lg border border-dashed border-gray-300 p-10 text-center dark:border-gray-700">
                  <Users className="mx-auto mb-3 text-gray-400" size={30} />
                  <p className="font-medium text-gray-700 dark:text-gray-200">
                    No participants yet
                  </p>
                  <p className="mt-1 text-sm text-gray-500">
                    Participants will appear here after they join this contest.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-800">
                  <table className="w-full min-w-[560px] text-left text-sm">
                    <thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-800/60 dark:text-gray-400">
                      <tr>
                        <th className="px-4 py-3">Name</th>
                        <th className="px-4 py-3">Username</th>
                        <th className="px-4 py-3">Email</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                      {participants.map((participant) => (
                        <tr key={participant.user_id}>
                          <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">
                            {participant.full_name || participant.username || "Unnamed user"}
                          </td>
                          <td className="px-4 py-3 text-gray-600 dark:text-gray-300">
                            {participant.username || "—"}
                          </td>
                          <td className="px-4 py-3 text-gray-600 dark:text-gray-300">
                            {participant.email || "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="flex justify-end border-t border-gray-100 p-5 dark:border-gray-800">
              <button
                onClick={closeParticipants}
                disabled={participantsLoading}
                className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {standingsOpen && (
        <div className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-black/50 p-4 sm:items-center">
          <div className="my-6 w-full max-w-5xl rounded-xl bg-white shadow-xl dark:bg-gray-900">
            <div className="flex items-center justify-between border-b border-gray-200 p-5 dark:border-gray-800">
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                  Contest Standings
                </h2>
                <p className="mt-1 truncate text-sm text-gray-500">
                  {selectedContest?.title || "Selected contest"}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => selectedContest && openStandings(selectedContest)}
                  disabled={standingsLoading}
                  title="Refresh standings"
                  className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                >
                  <RefreshCw size={16} className={standingsLoading ? "animate-spin" : ""} />
                </button>

                <button
                  onClick={closeStandings}
                  disabled={standingsLoading}
                  className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50 dark:hover:bg-gray-800"
                  aria-label="Close standings"
                >
                  <X size={19} />
                </button>
              </div>
            </div>

            <div className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Registered participants ranked by contest points
                </p>
                <span className="rounded-full bg-brand/10 px-3 py-1 text-sm font-semibold text-brand">
                  {standings.length} participants
                </span>
              </div>

              {standingsLoading ? (
                <div className="p-10 text-center text-sm text-gray-500">
                  Loading standings...
                </div>
              ) : standingsError ? (
                <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                  <AlertCircle size={17} />
                  {standingsError}
                </div>
              ) : standings.length === 0 ? (
                <div className="rounded-lg border border-dashed border-gray-300 p-10 text-center dark:border-gray-700">
                  <Trophy className="mx-auto mb-3 text-gray-400" size={30} />
                  <p className="font-medium text-gray-700 dark:text-gray-200">
                    No participants yet
                  </p>
                  <p className="mt-1 text-sm text-gray-500">
                    Registered participants will appear here.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-800">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-800/60 dark:text-gray-400">
                      <tr>
                        <th className="px-4 py-3">Rank</th>
                        <th className="px-4 py-3">Participant</th>
                        <th className="px-4 py-3 text-right">Solved</th>
                        <th className="px-4 py-3 text-right">Points</th>
                        <th className="px-4 py-3 text-right">Solve Time</th>
                        <th className="px-4 py-3">Solved Problems</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                      {standings.map((row) => (
                        <tr key={row.user_id}>
                          <td className="px-4 py-3 font-semibold text-gray-900 dark:text-white">
                            #{row.rank}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-medium text-gray-900 dark:text-white">
                              {row.full_name || row.username || "Unknown"}
                            </p>
                            <p className="text-xs text-gray-500">
                              {row.username ? `@${row.username}` : ""}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums text-gray-700 dark:text-gray-300">
                            {row.solved_count ?? 0}
                          </td>
                          <td className="px-4 py-3 text-right font-bold tabular-nums text-gray-900 dark:text-white">
                            {row.points ?? 0}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums text-gray-600 dark:text-gray-300">
                            {Number(row.solved_count) > 0
                              ? formatSolveTime(row.total_solve_time_seconds)
                              : "—"}
                          </td>
                          <td className="px-4 py-3">
                            {Array.isArray(row.solved_problems) && row.solved_problems.length > 0 ? (
                              <div className="flex max-w-xs flex-wrap gap-1.5">
                                {row.solved_problems.map((problem) => (
                                  <span
                                    key={problem.problem_id}
                                    title={`${problem.problem_title} (${problem.difficulty || "Unspecified"})`}
                                    className="rounded-md bg-green-100 px-2 py-1 text-xs font-medium text-green-700 dark:bg-green-950/50 dark:text-green-300"
                                  >
                                    {problem.problem_title || "Solved"}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-gray-400">—</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <p className="mt-3 text-xs leading-5 text-gray-500">
                Scoring: Easy 1 point, Medium 2 points, Hard 4 points. Only the first accepted submission per problem during the contest counts.
              </p>
            </div>

            <div className="flex justify-end border-t border-gray-100 p-5 dark:border-gray-800">
              <button
                onClick={closeStandings}
                disabled={standingsLoading}
                className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4 sm:items-center">
          <div className="my-6 w-full max-w-2xl rounded-xl bg-white shadow-xl dark:bg-gray-900">
            <div className="flex items-center justify-between border-b border-gray-200 p-5 dark:border-gray-800">
              <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                  {editingId ? "Edit Contest" : "Create Contest"}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Configure contest details and problems.
                </p>
              </div>

              <button
                onClick={closeModal}
                disabled={saving}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-5">
              {error && (
                <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">
                  {error}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-200">
                  Contest Title *
                </label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => updateField("title", e.target.value)}
                  placeholder="e.g. Weekly Coding Challenge"
                  className="w-full rounded-lg border border-gray-200 bg-transparent px-3 py-2.5 text-sm outline-none focus:border-brand dark:border-gray-700 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-200">
                  Contest Access Code
                </label>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    value={form.contest_code}
                    onChange={(e) =>
                      updateField(
                        "contest_code",
                        e.target.value.toUpperCase().replace(/\s/g, "")
                      )
                    }
                    placeholder="Enter your own code or generate one"
                    maxLength={32}
                    className="w-full rounded-lg border border-gray-200 bg-transparent px-3 py-2.5 font-mono text-sm uppercase tracking-wider outline-none focus:border-brand dark:border-gray-700 dark:text-white"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      updateField("contest_code", generateContestCode())
                    }
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                  >
                    <KeyRound size={16} />
                    Generate Code
                  </button>
                </div>

                <p className="mt-1 text-xs text-gray-400">
                  Enter your own code or generate a random code. Leave blank
                  to let the server generate one.
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-200">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => updateField("description", e.target.value)}
                  placeholder="Describe this contest..."
                  className="w-full resize-y rounded-lg border border-gray-200 bg-transparent px-3 py-2.5 text-sm outline-none focus:border-brand dark:border-gray-700 dark:text-white"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-200">
                    Start Time *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={form.start_time}
                    onChange={(e) => updateField("start_time", e.target.value)}
                    className="w-full rounded-lg border border-gray-200 bg-transparent px-3 py-2.5 text-sm outline-none focus:border-brand dark:border-gray-700 dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-200">
                    End Time *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={form.end_time}
                    onChange={(e) => updateField("end_time", e.target.value)}
                    className="w-full rounded-lg border border-gray-200 bg-transparent px-3 py-2.5 text-sm outline-none focus:border-brand dark:border-gray-700 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-200">
                  Contest Rules
                </label>
                <textarea
                  rows={4}
                  value={form.rules}
                  onChange={(e) => updateField("rules", e.target.value)}
                  placeholder={"One rule per line\nExample: No plagiarism"}
                  className="w-full resize-y rounded-lg border border-gray-200 bg-transparent px-3 py-2.5 text-sm outline-none focus:border-brand dark:border-gray-700 dark:text-white"
                />
                <p className="mt-1 text-xs text-gray-400">
                  Enter one rule per line.
                </p>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-200">
                    Select Problems
                  </label>
                  <span className="text-xs text-gray-500">
                    {form.problem_ids.length} selected
                  </span>
                </div>

                <div className="max-h-56 overflow-y-auto rounded-lg border border-gray-200 dark:border-gray-700">
                  {problems.length === 0 ? (
                    <p className="p-4 text-sm text-gray-500">
                      No problems found.
                    </p>
                  ) : (
                    problems.map((problem) => (
                      <label
                        key={problem.id}
                        className="flex cursor-pointer items-center gap-3 border-b border-gray-100 px-4 py-3 last:border-0 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800/50"
                      >
                        <input
                          type="checkbox"
                          checked={form.problem_ids.includes(problem.id)}
                          onChange={() => toggleProblem(problem.id)}
                          className="h-4 w-4 accent-brand"
                        />

                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-gray-800 dark:text-gray-200">
                            {problem.title || "Untitled problem"}
                          </span>
                          <span className="text-xs text-gray-500">
                            {problem.difficulty || "Unspecified difficulty"}
                          </span>
                        </span>
                      </label>
                    ))
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-gray-100 pt-4 dark:border-gray-800">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Save Changes"
                      : "Create Contest"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}