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
  loginPatient,
  logoutAccount,
  registerPatient
} from "../services/auth.service";
import { getMyPatientProfile } from "../services/patientApi.service";
import { getSecureToken, setSecureToken } from "../services/tokenStorage";
import type { AuthUser, PatientProfile } from "../types/api";
import { extractApiError } from "../utils/formatters";

export interface AuthContextValue {
  user: AuthUser | null;
  profile: PatientProfile | null;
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
  refreshProfile: () => Promise<PatientProfile | null>;
  setProfileState: (profile: PatientProfile | null) => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

const PATIENT_ONLY_MESSAGE =
  "Access restricted: This app is exclusively for PhysioCare patients. Therapists and admins should use their dedicated portals.";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<PatientProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionMessage, setSessionMessage] = useState("");

  const clearSessionMessage = useCallback(() => setSessionMessage(""), []);

  const refreshProfile = useCallback(async (): Promise<PatientProfile | null> => {
    try {
      const next = await getMyPatientProfile();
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
      if (me.role !== "patient") {
        await setSecureToken(null);
        setUser(null);
        setProfile(null);
        setSessionMessage(PATIENT_ONLY_MESSAGE);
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
      const data = await loginPatient(payload);
      if (data.user.role !== "patient") {
        await setSecureToken(null);
        throw new Error(PATIENT_ONLY_MESSAGE);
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
      const data = await registerPatient(payload);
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

export { extractApiError };
