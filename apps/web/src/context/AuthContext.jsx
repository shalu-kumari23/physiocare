import { createContext, useCallback, useEffect, useState } from "react";
import { getStoredToken, setStoredToken } from "../services/apiClient.js";
import {
  fetchCurrentUser,
  loginAccount,
  logoutAccount,
  registerAccount
} from "../services/auth.service.js";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const hydrateUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const currentUser = await fetchCurrentUser();
      setUser(currentUser);
    } catch {
      setStoredToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    hydrateUser();

    const handleUnauthorized = () => {
      setStoredToken(null);
      setUser(null);
    };

    window.addEventListener("physiocare:unauthorized", handleUnauthorized);
    return () => {
      window.removeEventListener("physiocare:unauthorized", handleUnauthorized);
    };
  }, [hydrateUser]);

  const login = useCallback(async (credentials) => {
    const data = await loginAccount(credentials);
    setStoredToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await registerAccount(payload);
    setStoredToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      if (getStoredToken()) {
        await logoutAccount();
      }
    } catch {
      // Clear local session even if server logout call fails.
    } finally {
      setStoredToken(null);
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        loading,
        login,
        register,
        logout,
        refreshUser: hydrateUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
