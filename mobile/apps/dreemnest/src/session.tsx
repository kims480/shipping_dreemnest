import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from "react";
import * as SecureStore from "expo-secure-store";
import i18n, { changeAppLanguage, SUPPORTED_LOCALES } from "@dreem-nest/i18n";
import type { SupportedLocale } from "@dreem-nest/shared-types";
import { ApiError, backendApi, type ApiUser, type ApiUserRole } from "@dreem-nest/api-client";

/** Staff screen each role lands on after login. Merchants have no mobile screens yet. */
export function homeFor(role: ApiUserRole): "/jobs" | "/dashboard" | null {
  if (role === "driver") return "/jobs";
  if (role === "dfp" || role === "admin" || role === "dispatch" || role === "warehouse") return "/dashboard";
  return null;
}

const TOKEN_KEY = "dn_token";
const USER_KEY = "dn_user";
const LANG_KEY = "dn_language";

export type LoginFailure = "credentials" | "network" | "role";

interface SessionValue {
  ready: boolean;
  token: string | null;
  user: ApiUser | null;
  signIn: (email: string, password: string) => Promise<LoginFailure | null>;
  signOut: () => Promise<void>;
  setLanguage: (locale: SupportedLocale) => Promise<boolean>;
}

const SessionContext = createContext<SessionValue | null>(null);

/** Keeps the signed-in staff member's JWT and profile in the device's secure storage. */
export function SessionProvider({ children }: PropsWithChildren): React.JSX.Element {
  const [ready, setReady] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<ApiUser | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const [savedToken, savedUser, savedLang] = await Promise.all([
          SecureStore.getItemAsync(TOKEN_KEY),
          SecureStore.getItemAsync(USER_KEY),
          SecureStore.getItemAsync(LANG_KEY),
        ]);
        if (savedLang && (SUPPORTED_LOCALES as string[]).includes(savedLang) && savedLang !== i18n.language) {
          await changeAppLanguage(savedLang as SupportedLocale);
        }
        if (savedToken && savedUser) {
          setToken(savedToken);
          setUser(JSON.parse(savedUser) as ApiUser);
        }
      } finally {
        setReady(true);
      }
    })();
  }, []);

  const signIn = useCallback(async (email: string, password: string): Promise<LoginFailure | null> => {
    try {
      const res = await backendApi.login(email.trim().toLowerCase(), password);
      if (!homeFor(res.user.role)) return "role";
      await SecureStore.setItemAsync(TOKEN_KEY, res.accessToken);
      await SecureStore.setItemAsync(USER_KEY, JSON.stringify(res.user));
      setToken(res.accessToken);
      setUser(res.user);
      return null;
    } catch (err) {
      return err instanceof ApiError && err.status >= 400 && err.status < 500 ? "credentials" : "network";
    }
  }, []);

  const signOut = useCallback(async () => {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    await SecureStore.deleteItemAsync(USER_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const setLanguage = useCallback(async (locale: SupportedLocale) => {
    await SecureStore.setItemAsync(LANG_KEY, locale);
    return changeAppLanguage(locale);
  }, []);

  const value = useMemo(
    () => ({ ready, token, user, signIn, signOut, setLanguage }),
    [ready, token, user, signIn, signOut, setLanguage]
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession must be used inside SessionProvider");
  return ctx;
}
