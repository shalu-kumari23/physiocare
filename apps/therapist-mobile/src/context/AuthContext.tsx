import React, {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState
} from "react";
import { onUnauthorizedSession } from "../services/apiClient";
import {
  fetchCurrentUser,
  loginTherapist,
  logoutAccount,
  registerTherapist
} from "../services/auth.service";
import { getMyTherapistProfile } from "../services/therapistApi.service";
import { getSecureToken, setSecureToken } from "../services/tokenStorage";
import type { AuthUser, TherapistProfile } from "../types/api";

export interface AuthContextValue {
  user: AuthUser | null;
  profile: TherapistProfile | null;
  loading: boolean;
  sessionMessage: string;
  clearSessionMessage: () => void;
  login: (payload: { email: string; password: string }) => Promise<AuthUser>;
  register: (payload: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<AuthUser>;
  logout: (reason?: string) => Promise<void>;
  refreshProfile: () => Promise<TherapistProfile | null>;
  setProfileState: (profile: TherapistProfile | null) => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

const THERAPIST_ONLY_MESSAGE =
  "Access restricted: This app is exclusively for verified and onboarding PhysioCare physiotherapists. Patients should use the PhysioCare Patient app.";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<TherapistProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionMessage, setSessionMessage] = useState("");

  const clearSessionMessage = useCallback(() => setSessionMessage(""), []);

  const refreshProfile = useCallback(async (): Promise<TherapistProfile | null> => {
    try {
      const next = await getMyTherapistProfile();
      setProfile(next);
      return next;
    } catch {
      return null;
    }
  }, []);

  const hydrateSession = useCallback(async () => {
    const token = await getSecureToken();
    if (!token) {
      setUser(null);
      setProfile(null);
      setLoading(false);
      return;
    }

    try {
      const me = await fetchCurrentUser();
      if (me.role !== "therapist") {
        await setSecureToken(null);
        setUser(null);
        setProfile(null);
        setSessionMessage(THERAPIST_ONLY_MESSAGE);
      } else {
        setUser(me);
        await refreshProfile();
      }
    } catch {
      await setSecureToken(null);
      setUser(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, [refreshProfile]);

  useEffect(() => {
    hydrateSession();
  }, [hydrateSession]);

  useEffect(() => {
    return onUnauthorizedSession(() => {
      setUser(null);
      setProfile(null);
      setSessionMessage("Your session has expired. Please sign in again.");
    });
  }, []);

  const login = useCallback(
    async (payload: { email: string; password: string }) => {
      setSessionMessage("");
      const data = await loginTherapist(payload);
      if (data.user.role !== "therapist") {
        await setSecureToken(null);
        throw new Error(THERAPIST_ONLY_MESSAGE);
      }
      await setSecureToken(data.token);
      setUser(data.user);
      await refreshProfile();
      return data.user;
    },
    [refreshProfile]
  );

  const register = useCallback(
    async (payload: {
      fullName: string;
      email: string;
      phone: string;
      password: string;
    }) => {
      setSessionMessage("");
      const data = await registerTherapist(payload);
      await setSecureToken(data.token);
      setUser(data.user);
      await refreshProfile();
      return data.user;
    },
    [refreshProfile]
  );

  const logout = useCallback(async (reason = "") => {
    try {
      await logoutAccount();
    } finally {
      await setSecureToken(null);
      setUser(null);
      setProfile(null);
      if (reason) {
        setSessionMessage(reason);
      }
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      loading,
      sessionMessage,
      clearSessionMessage,
      login,
      register,
      logout,
      refreshProfile,
      setProfileState: setProfile
    }),
    [
      user,
      profile,
      loading,
      sessionMessage,
      clearSessionMessage,
      login,
      register,
      logout,
      refreshProfile
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
