
import { NavLink } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext";

import {
  LayoutDashboard,
  BookOpen,
  FileCode2,
  Trophy,
  Code2,
  Swords,
  PanelLeftClose,
  PanelLeftOpen,
  LifeBuoy,
  X,
  ShieldCheck,
  Users,
} from "lucide-react";

import Logo from "../../../components/ui/Logo";

const navigation = [
  { name: "Dashboard", path: "/code-studio", icon: LayoutDashboard, end: true },
  { name: "DSA Problems", path: "/code-studio/problems", icon: BookOpen },
  { name: "Submissions", path: "/code-studio/submissions", icon: FileCode2 },
  { name: "Contests", path: "/code-studio/contests", icon: Swords },
  { name: "Leaderboard", path: "/code-studio/leaderboard", icon: Trophy },
  {
    name: "Programming Languages",
    path: "/code-studio/programming-languages",
    icon: Code2,
  },
];

const SUPPORT_MAIL = "mailto:inviants@gmail.com?subject=Code%20Studio%20Support";

function Tip({ children }) {
  return (
    <span
      role="tooltip"
      className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 hidden -translate-y-1/2 whitespace-nowrap rounded-lg border border-line-strong bg-surface-3 px-3 py-1.5 text-xs font-medium text-ink opacity-0 shadow-pop transition group-hover:opacity-100 group-focus-within:opacity-100 lg:block"
    >
      {children}
    </span>
  );
}

export default function Sidebar({
  mobileMenu,
  setMobileMenu,
  collapsed,
  onToggleCollapsed,
  overlay = false,
}) {
  const { user } = useAuth();

  const isAdmin = ["admin", "super_admin"].includes(user?.role);
  const isSuperAdmin = user?.role === "super_admin";

  const closeMobile = () => setMobileMenu(false);

  const desktopClass = overlay
    ? ""
    : `lg:translate-x-0 ${collapsed ? "lg:w-[76px]" : "lg:w-[264px]"}`;

  const isCompact = collapsed && !overlay;

  const linkClass = ({ isActive }) =>
    `relative flex h-11 items-center gap-3 rounded-xl px-3 text-[13px] font-medium transition-colors ${
      isActive
        ? "bg-brand-soft text-ink before:absolute before:-left-3 before:top-2.5 before:h-6 before:w-[3px] before:rounded-r-full before:bg-brand"
        : "text-ink-3 hover:bg-white/[0.05] hover:text-ink"
    } ${isCompact ? "lg:justify-center lg:px-0" : ""}`;

  return (
    <>
      <aside
        id="app-sidebar"
        aria-label="Main navigation"
        className={`fixed bottom-0 left-0 flex w-[280px] flex-col border-r border-line bg-surface transition-[transform,width] duration-300 ease-out ${
          overlay ? "top-0 z-[60]" : "top-16 z-40"
        } ${mobileMenu ? "translate-x-0" : "-translate-x-full"} ${desktopClass}`}
      >
        {overlay && (
          <div className="flex h-16 items-center justify-between border-b border-line px-4">
            <Logo />
            <button
              type="button"
              onClick={closeMobile}
              aria-label="Close navigation"
              className="rounded-lg p-2 text-ink-3 transition hover:bg-white/10 hover:text-ink"
            >
              <X size={18} />
            </button>
          </div>
        )}

        <nav className="flex-1 overflow-y-auto overflow-x-hidden px-3 pb-3 pt-4">
          {!isCompact ? (
            <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-3/80">
              Workspace
            </p>
          ) : (
            <div className="mx-auto mb-2 hidden h-px w-8 bg-line lg:block" />
          )}

          <ul className="space-y-1">
            {navigation.map(({ name, path, icon: Icon, end }) => (
              <li key={name} className="group relative">
                <NavLink
                  to={path}
                  end={end}
                  onClick={closeMobile}
                  aria-label={isCompact ? name : undefined}
                  className={linkClass}
                >
                  <Icon size={18} strokeWidth={1.9} className="shrink-0" />
                  <span className={isCompact ? "lg:hidden" : ""}>
                    {name}
                  </span>
                </NavLink>

                {isCompact && <Tip>{name}</Tip>}
              </li>
            ))}
          </ul>

          {isAdmin && (
            <div className="mt-6">
              {!isCompact ? (
                <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-3/80">
                  Administration
                </p>
              ) : (
                <div className="mx-auto mb-2 hidden h-px w-8 bg-line lg:block" />
              )}

              <ul className="space-y-1">
                {/* Question Management */}
                <li className="group relative">
                  <NavLink
                    to="/code-studio/admin/problems"
                    onClick={closeMobile}
                    aria-label={isCompact ? "Question Management" : undefined}
                    className={linkClass}
                  >
                    <ShieldCheck size={18} strokeWidth={1.9} className="shrink-0" />
                    <span className={isCompact ? "lg:hidden" : ""}>
                      Question Management
                    </span>
                  </NavLink>
                  {isCompact && <Tip>Question Management</Tip>}
                </li>

                {/* Contest Management */}
                <li className="group relative">
                  <NavLink
                    to="/code-studio/admin/contests"
                    onClick={closeMobile}
                    aria-label={isCompact ? "Contest Management" : undefined}
                    className={linkClass}
                  >
                    <Swords size={18} strokeWidth={1.9} className="shrink-0" />
                    <span className={isCompact ? "lg:hidden" : ""}>
                      Contest Management
                    </span>
                  </NavLink>
                  {isCompact && <Tip>Contest Management</Tip>}
                </li>

                {/* Programming Languages */}
                <li className="group relative">
                  <NavLink
                    to="/code-studio/admin/programming-languages"
                    onClick={closeMobile}
                    aria-label={isCompact ? "Programming Languages" : undefined}
                    className={linkClass}
                  >
                    <Code2 size={18} strokeWidth={1.9} className="shrink-0" />
                    <span className={isCompact ? "lg:hidden" : ""}>
                      Programming Languages
                    </span>
                  </NavLink>
                  {isCompact && <Tip>Programming Languages</Tip>}
                </li>

                {/* Admin Management - Super Admin only */}
                {isSuperAdmin && (
                  <li className="group relative">
                    <NavLink
                      to="/code-studio/admin/management"
                      onClick={closeMobile}
                      aria-label={isCompact ? "Admin Management" : undefined}
                      className={linkClass}
                    >
                      <Users size={18} strokeWidth={1.9} className="shrink-0" />
                      <span className={isCompact ? "lg:hidden" : ""}>
                        Admin Management
                      </span>
                    </NavLink>
                    {isCompact && <Tip>Admin Management</Tip>}
                  </li>
                )}
              </ul>
            </div>
          )}
        </nav>

        <div className="space-y-2 border-t border-line p-3">
          <div className="group relative">
            <a
              href={SUPPORT_MAIL}
              aria-label={isCompact ? "Help & support" : undefined}
              className={`flex h-11 items-center gap-3 rounded-xl px-3 text-[13px] font-medium text-ink-3 transition-colors hover:bg-white/[0.05] hover:text-ink ${
                isCompact ? "lg:justify-center lg:px-0" : ""
              }`}
            >
              <LifeBuoy size={18} strokeWidth={1.9} className="shrink-0" />
              <span className={isCompact ? "lg:hidden" : ""}>
                Help &amp; Support
              </span>
            </a>
            {isCompact && <Tip>Help &amp; support</Tip>}
          </div>

          {!overlay && (
            <button
              type="button"
              onClick={onToggleCollapsed}
              aria-pressed={collapsed}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className={`hidden h-10 w-full items-center gap-3 rounded-xl px-3 text-[13px] font-medium text-ink-3 transition-colors hover:bg-white/[0.05] hover:text-ink lg:flex ${
                collapsed ? "justify-center px-0" : ""
              }`}
            >
              {collapsed ? (
                <PanelLeftOpen size={18} />
              ) : (
                <>
                  <PanelLeftClose size={18} />
                  Collapse
                </>
              )}
            </button>
          )}
        </div>
      </aside>

      {mobileMenu && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={closeMobile}
          className={`fixed inset-0 animate-fade-in ${
            overlay ? "z-[55]" : "z-30"
          } bg-black/60 backdrop-blur-[2px] ${
            overlay ? "" : "lg:hidden"
          }`}
        />
      )}
    </>
  );
}
