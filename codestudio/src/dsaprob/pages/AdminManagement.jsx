
import { useEffect, useMemo, useState } from "react";
import {
  Users,
  ShieldCheck,
  UserRound,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { apiRequest } from "../../lib/api";

export default function AdminManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await apiRequest("/api/admin/users");
      setUsers(response.users || response.data?.users || []);
    } catch (err) {
      setError(err.message || "Failed to load users.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const filteredUsers = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return users;

    return users.filter((user) =>
      [
        user.full_name,
        user.username,
        user.email,
        user.role,
      ]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(term))
    );
  }, [users, search]);

  const changeRole = async (user) => {
    const newRole = user.role === "admin" ? "user" : "admin";

    const confirmed = window.confirm(
      `Are you sure you want to ${
        newRole === "admin" ? "promote" : "remove admin access from"
      } ${user.full_name || user.username || user.email}?`
    );

    if (!confirmed) return;

    try {
      setUpdatingId(user.id);
      setError("");
      setSuccess("");

      await apiRequest(`/api/admin/users/${user.id}/role`, {
        method: "PATCH",
        body: JSON.stringify({ role: newRole }),
      });

      setSuccess(
        `${user.full_name || user.email} is now ${
          newRole === "admin" ? "an Admin" : "a User"
        }.`
      );

      await fetchUsers();
    } catch (err) {
      setError(err.message || "Failed to update user role.");
    } finally {
      setUpdatingId(null);
    }
  };

  const admins = users.filter((user) => user.role === "admin").length;
  const regularUsers = users.filter((user) => user.role === "user").length;

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">
            Admin Management
          </h1>
          <p className="mt-1 text-sm text-ink-3">
            Manage user roles and administrator access.
          </p>
        </div>

        <button
          onClick={fetchUsers}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-line px-4 py-2 text-sm font-medium text-ink transition hover:bg-white/5 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-2xl border border-line bg-surface p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-ink-3">Total Users</p>
            <Users size={20} className="text-ink-3" />
          </div>
          <p className="mt-3 text-3xl font-bold text-ink">{users.length}</p>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-ink-3">Administrators</p>
            <ShieldCheck size={20} className="text-ink-3" />
          </div>
          <p className="mt-3 text-3xl font-bold text-ink">{admins}</p>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-ink-3">Regular Users</p>
            <UserRound size={20} className="text-ink-3" />
          </div>
          <p className="mt-3 text-3xl font-bold text-ink">
            {regularUsers}
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-500">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-600">
          {success}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="flex flex-col gap-4 border-b border-line p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-ink">Registered Users</h2>
            <p className="mt-1 text-sm text-ink-3">
              Promote users to Admin or remove their administrator access.
            </p>
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-3"
            />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email or role..."
              className="h-11 w-full rounded-xl border border-line bg-surface-2 pl-10 pr-10 text-sm text-ink outline-none transition placeholder:text-ink-3 focus:border-brand"
            />

            {search && (
              <button
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-3 hover:text-ink"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        <div className="px-5 py-3 text-xs text-ink-3">
          Showing {filteredUsers.length} of {users.length} users
        </div>

        {loading ? (
          <div className="flex justify-center p-12">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand border-t-transparent" />
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-10 text-center text-sm text-ink-3">
            {search
              ? `No users found matching "${search}".`
              : "No users found."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead className="border-b border-line bg-white/[0.03] text-ink-3">
                <tr>
                  <th className="px-5 py-4 font-medium">User</th>
                  <th className="px-5 py-4 font-medium">Email</th>
                  <th className="px-5 py-4 font-medium">Role</th>
                  <th className="px-5 py-4 text-right font-medium">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-line">
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-white/[0.02]">
                    <td className="px-5 py-4 font-medium text-ink">
                      {user.full_name || user.username || "Unnamed"}
                    </td>

                    <td className="px-5 py-4 text-ink-3">
                      {user.email}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          user.role === "super_admin"
                            ? "bg-purple-500/10 text-purple-500"
                            : user.role === "admin"
                              ? "bg-blue-500/10 text-blue-500"
                              : "bg-white/10 text-ink-3"
                        }`}
                      >
                        {user.role === "super_admin"
                          ? "Super Admin"
                          : user.role === "admin"
                            ? "Admin"
                            : "User"}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-right">
                      {user.role === "super_admin" ? (
                        <span className="text-xs font-medium text-ink-3">
                          Protected
                        </span>
                      ) : (
                        <button
                          onClick={() => changeRole(user)}
                          disabled={updatingId === user.id}
                          className={`rounded-lg px-3 py-2 text-xs font-semibold transition disabled:opacity-50 ${
                            user.role === "admin"
                              ? "border border-red-500/30 text-red-500 hover:bg-red-500/10"
                              : "bg-brand text-white hover:opacity-90"
                          }`}
                        >
                          {updatingId === user.id
                            ? "Updating..."
                            : user.role === "admin"
                              ? "Remove Admin"
                              : "Make Admin"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
