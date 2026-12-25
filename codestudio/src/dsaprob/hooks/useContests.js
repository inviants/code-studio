
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../components/ui/Toast";
import { apiRequest } from "../../lib/api";

export function useContests() {
  const { user } = useAuth();
  const toast = useToast();

  const [contests, setContests] = useState([]);
  const [registered, setRegistered] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const userId = user?.id;

  const fetchAll = useCallback(async () => {
    if (!userId) {
      setRegistered(new Set());
      setContests([]);
      setLoading(false);
      return;
    }

    try {
      const [contestData, registrationData] = await Promise.all([
        apiRequest("/api/contests"),
        apiRequest("/api/contests/my-registrations"),
      ]);

      setContests(contestData.contests || []);

      const ids = (registrationData.registeredIds || []).map(String);
      setRegistered(new Set(ids));

      setError("");
    } catch (err) {
      setError(err.message || "Unable to load contests.");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    setLoading(true);
    fetchAll();
  }, [fetchAll]);

  const reload = () => {
    setLoading(true);
    return fetchAll();
  };

  const toggleRegistration = async (contest) => {
    if (!user) {
      toast.error("Please log in to join a contest.");
      return;
    }

    if (busyId) return;

    const id = String(contest.id);

    if (registered.has(id)) {
      toast.success("You have already joined this contest.");
      return;
    }

    const enteredCode = window.prompt(
      `Enter the access code for "${contest.title}"`
    );

    if (!enteredCode || !enteredCode.trim()) return;

    setBusyId(id);

    try {
      await apiRequest("/api/contests/join", {
        method: "POST",
        body: JSON.stringify({
          contest_code: enteredCode.trim().toUpperCase(),
        }),
      });

      setRegistered((prev) => {
        const next = new Set(prev);
        next.add(id);
        return next;
      });

      toast.success(`Successfully joined ${contest.title}.`);
    } catch (err) {
      toast.error(err.message || "Invalid code or unable to join contest.");
    } finally {
      setBusyId(null);
    }
  };

  return {
    contests,
    registered,
    loading,
    error,
    busyId,
    reload,
    toggleRegistration,
  };
}
