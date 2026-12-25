
/* eslint-disable react-refresh/only-export-components */
import { lazy } from "react";
import { Navigate, Outlet, Route } from "react-router-dom";

import { useAuth } from "../context/AuthContext";

import DSALayout from "./layouts/DSALayout";
import CodeStudioProvider from "./CodeStudioProvider";
import CodeStudioGuard from "../CodeStudio/Components/CodeStudioGuard";
import AuthLayout from "../Pages/auth/AuthLayout";

const Login = lazy(() => import("../Pages/auth/Login"));
const Signup = lazy(() => import("../Pages/auth/Signup"));
const ForgotPassword = lazy(() => import("../Pages/auth/ForgotPassword"));
const ResetPassword = lazy(() => import("../Pages/auth/ResetPassword"));

const Dashboard = lazy(() => import("./pages/Dashboard"));
const Problems = lazy(() => import("./pages/Problems"));
const ProblemWorkspace = lazy(() => import("./pages/ProblemWorkspace"));
const Submissions = lazy(() => import("./pages/Submissions"));
const Leaderboard = lazy(() => import("./pages/Leaderboard"));
const ProgrammingLanguages = lazy(() => import("./pages/ProgrammingLanguages"));
const Contests = lazy(() => import("./pages/Contests"));
const ContestDetail = lazy(() => import("./pages/ContestDetail"));
const Profile = lazy(() => import("./pages/profile"));

const AdminProblems = lazy(() => import("./pages/AdminProblems"));
const AdminManagement = lazy(() => import("./pages/AdminManagement"));
const AdminContestManagement = lazy(
  () => import("./pages/AdminContestManagement")
);
const AdminProgrammingLanguages = lazy(
  () => import("./pages/AdminProgrammingLanguages")
);

const NotFound = lazy(() => import("./pages/NotFound"));

function AdminRouteGuard() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/code-studio/login" replace />;
  }

  if (!["admin", "super_admin"].includes(user.role)) {
    return <Navigate to="/code-studio" replace />;
  }

  return <Outlet />;
}

function SuperAdminRouteGuard() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/code-studio/login" replace />;
  }

  if (user.role !== "super_admin") {
    return <Navigate to="/code-studio" replace />;
  }

  return <Outlet />;
}

export function getDSARoutes() {
  return (
    <Route
      path="/code-studio"
      element={
        <CodeStudioProvider>
          <Outlet />
        </CodeStudioProvider>
      }
    >
      <Route element={<AuthLayout />}>
        <Route path="login" element={<Login />} />
        <Route path="signup" element={<Signup />} />
        <Route path="forgot-password" element={<ForgotPassword />} />
        <Route path="reset-password" element={<ResetPassword />} />
      </Route>

      <Route element={<CodeStudioGuard />}>
        <Route element={<DSALayout />}>
          <Route index element={<Dashboard />} />

          <Route path="problems" element={<Problems />} />
          <Route path="problems/:slug" element={<ProblemWorkspace />} />
          <Route path="submissions" element={<Submissions />} />
          <Route path="leaderboard" element={<Leaderboard />} />
          <Route path="contests" element={<Contests />} />
          <Route path="contests/:slug" element={<ContestDetail />} />

          <Route
            path="programming-languages"
            element={<ProgrammingLanguages />}
          />

          <Route path="profile" element={<Profile />} />

          <Route element={<AdminRouteGuard />}>
            <Route path="admin/problems" element={<AdminProblems />} />
            <Route
              path="admin/contests"
              element={<AdminContestManagement />}
            />
            <Route
              path="admin/programming-languages"
              element={<AdminProgrammingLanguages />}
            />
          </Route>

          <Route element={<SuperAdminRouteGuard />}>
            <Route
              path="admin/management"
              element={<AdminManagement />}
            />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Route>
  );
}
