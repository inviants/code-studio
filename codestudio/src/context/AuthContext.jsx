
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";

import { apiRequest } from "../lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const updateAuthState = (userData, token) => {
    setUser(userData);

    setProfile({
      id: userData.id,
      full_name: userData.full_name,
      username: userData.username || "",
      email: userData.email,
      role: userData.role || "user",
      is_verified: userData.is_verified,
      created_at: userData.created_at,
    });

    setSession({ access_token: token });
  };

  const fetchProfile = useCallback(async () => {
    const token = localStorage.getItem("code_studio_token");

    if (!token) {
      setUser(null);
      setSession(null);
      setProfile(null);
      return;
    }

    try {
      const data = await apiRequest("/api/auth/profile");
      updateAuthState(data.user, token);
    } catch (error) {
      console.error("Profile fetch error:", error);

      if (error.status === 401 || error.status === 403) {
        localStorage.removeItem("code_studio_token");
        setUser(null);
        setSession(null);
        setProfile(null);
      }
    }
  }, []);

  useEffect(() => {
    const initializeAuth = async () => {
      try {
        await fetchProfile();
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();
  }, [fetchProfile]);

  const signUp = async ({ email, password, fullName }) => {
    try {
      const data = await apiRequest("/api/auth/signup", {
        method: "POST",
        body: JSON.stringify({
          fullName,
          email,
          password,
        }),
      });

      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  };

  const verifyEmail = async ({ email, otp }) => {
    try {
      const data = await apiRequest("/api/auth/verify-email", {
        method: "POST",
        body: JSON.stringify({ email, otp }),
      });

      localStorage.setItem("code_studio_token", data.token);
      updateAuthState(data.user, data.token);

      await fetchProfile();

      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  };

  const signIn = async ({ email, password }) => {
    try {
      const data = await apiRequest("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });

      localStorage.setItem("code_studio_token", data.token);
      updateAuthState(data.user, data.token);

      await fetchProfile();

      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  };

  const signOut = async () => {
    localStorage.removeItem("code_studio_token");

    setUser(null);
    setSession(null);
    setProfile(null);

    return { error: null };
  };

  const updateProfile = async ({ fullName, username }) => {
    try {
      const data = await apiRequest("/api/auth/profile", {
        method: "PATCH",
        body: JSON.stringify({
          fullName,
          username,
        }),
      });

      updateAuthState(
        data.user,
        localStorage.getItem("code_studio_token")
      );

      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  };

  const resetPassword = async () => ({
    error: new Error("Password reset is not available yet."),
  });

  const updatePassword = async () => ({
    error: new Error("Password update is not available yet."),
  });

  const signInWithGoogle = async () => ({
    error: new Error("Google login is not available yet."),
  });

  const value = {
    user,
    session,
    profile,
    loading,
    isAuthenticated: !!user,
    signUp,
    verifyEmail,
    signIn,
    signOut,
    signInWithGoogle,
    resetPassword,
    updatePassword,
    updateProfile,
    fetchProfile,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
