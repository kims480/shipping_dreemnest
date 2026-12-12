import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from "react";
import { router } from "expo-router";
import {
  ApiError,
  adminApi,
  backendApi,
  isOpen,
  slaState,
  type ApiAnalytics,
  type ApiDfp,
  type ApiProblem,
  type ApiUser,
  type ApiUserFull,
  type ApiWorkOrder,
  type ApiZone,
} from "@dreem-nest/api-client";
import { useSession } from "./session";

export type OrderFilter = "open" | "late" | "atRisk" | "unassigned" | "delivered" | "cancelled" | "all";

interface AppData {
  orders: ApiWorkOrder[];
  drivers: ApiUser[];
  users: ApiUserFull[];
  problems: ApiProblem[];
  zones: ApiZone[];
  dfps: ApiDfp[];
  analytics: ApiAnalytics | null;
  loading: boolean;
  refreshing: boolean;
  error: boolean;
  lastLoaded: Date | null;
  refresh: () => Promise<void>;
  upsertOrder: (wo: ApiWorkOrder) => void;
  removeOrder: (id: string) => void;
  setUsers: (users: ApiUserFull[]) => void;
  setProblems: (p: ApiProblem[]) => void;
  setZones: (z: ApiZone[]) => void;
  setDfps: (d: ApiDfp[]) => void;
}

const Ctx = createContext<AppData | null>(null);

export const isStaff = (role?: string) => role === "admin" || role === "dispatch" || role === "dfp" || role === "warehouse";

/** Loads everything the signed-in user's tabs need and shares it between tabs. */
export function AppDataProvider({ children }: PropsWithChildren): React.JSX.Element {
  const { token, user, signOut } = useSession();
  const [orders, setOrders] = useState<ApiWorkOrder[]>([]);
  const [users, setUsers] = useState<ApiUserFull[]>([]);
  const [problems, setProblems] = useState<ApiProblem[]>([]);
  const [zones, setZones] = useState<ApiZone[]>([]);
  const [dfps, setDfps] = useState<ApiDfp[]>([]);
  const [analytics, setAnalytics] = useState<ApiAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const [lastLoaded, setLastLoaded] = useState<Date | null>(null);
  const role = user?.role;

  const load = useCallback(async () => {
    if (!token || !role) return;
    try {
      const staff = isStaff(role);
      const none = <T,>(v: T) => Promise.resolve(v);
      const [o, a, u, p, z, d] = await Promise.all([
        backendApi.workOrders(token),
        staff ? adminApi.analytics(token).catch(() => null) : none(null),
        staff ? adminApi.users(token).catch(() => [] as ApiUserFull[]) : none([] as ApiUserFull[]),
        staff ? adminApi.problems(token).catch(() => [] as ApiProblem[]) : none([] as ApiProblem[]),
        staff ? adminApi.zones(token).catch(() => [] as ApiZone[]) : none([] as ApiZone[]),
        staff ? adminApi.dfps(token).catch(() => [] as ApiDfp[]) : none([] as ApiDfp[]),
      ]);
      setOrders(Array.isArray(o) ? o : []);
      setAnalytics(a);
      setUsers(u);
      setProblems(p);
      setZones(z);
      setDfps(d);
      setError(false);
      setLastLoaded(new Date());
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await signOut();
        router.replace("/");
        return;
      }
      setError(true);
    }
  }, [token, role, signOut]);

  // Reload once both the token and the profile are known (they can arrive in separate renders),
  // and clear everything on sign-out.
  useEffect(() => {
    if (!token || !role) {
      setOrders([]);
      setUsers([]);
      setProblems([]);
      setZones([]);
      setDfps([]);
      setAnalytics(null);
      setLastLoaded(null);
      return;
    }
    setLoading(true);
    void load().finally(() => setLoading(false));
  }, [token, role, load]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const upsertOrder = useCallback((wo: ApiWorkOrder) => {
    setOrders((prev) => (prev.some((o) => o.id === wo.id) ? prev.map((o) => (o.id === wo.id ? { ...o, ...wo } : o)) : [wo, ...prev]));
  }, []);
  const removeOrder = useCallback((id: string) => setOrders((prev) => prev.filter((o) => o.id !== id)), []);

  const drivers = useMemo(() => users.filter((x) => x.role === "driver" && x.active !== false), [users]);

  const value = useMemo(
    () => ({
      orders,
      drivers,
      users,
      problems,
      zones,
      dfps,
      analytics,
      loading,
      refreshing,
      error,
      lastLoaded,
      refresh,
      upsertOrder,
      removeOrder,
      setUsers,
      setProblems,
      setZones,
      setDfps,
    }),
    [orders, drivers, users, problems, zones, dfps, analytics, loading, refreshing, error, lastLoaded, refresh, upsertOrder, removeOrder]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppData(): AppData {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAppData must be used inside AppDataProvider");
  return ctx;
}

export function matchesFilter(wo: ApiWorkOrder, f: OrderFilter): boolean {
  switch (f) {
    case "open":
      return isOpen(wo);
    case "late":
      return isOpen(wo) && slaState(wo) === "BREACHED";
    case "atRisk":
      return isOpen(wo) && slaState(wo) === "AT_RISK";
    case "unassigned":
      return isOpen(wo) && !wo.assignedDriverId;
    case "delivered":
      return wo.status === "delivered";
    case "cancelled":
      return wo.status === "cancelled";
    default:
      return true;
  }
}

export function matchesSearch(wo: ApiWorkOrder, q: string): boolean {
  const s = q.trim().toLowerCase();
  if (!s) return true;
  return [wo.reference, wo.endCustomer?.fullName, wo.endCustomer?.phone, wo.deliveryAddress?.city, wo.merchantName]
    .filter(Boolean)
    .some((v) => String(v).toLowerCase().includes(s));
}

/** Open orders first by SLA deadline, then the rest newest first. */
export function sortOrders(list: ApiWorkOrder[]): ApiWorkOrder[] {
  return [...list].sort((a, b) => {
    const ao = isOpen(a) ? 0 : 1;
    const bo = isOpen(b) ? 0 : 1;
    if (ao !== bo) return ao - bo;
    if (ao === 0) return new Date(a.slaDeadline).getTime() - new Date(b.slaDeadline).getTime();
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
}

export function isToday(iso: string): boolean {
  const d = new Date(iso);
  const n = new Date();
  return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate();
}

/** Best-effort message from an API error, for alerts. */
export function errorText(err: unknown, fallback: string): string {
  if (err instanceof ApiError) {
    const body = err.body as { message?: string | string[] } | undefined;
    const m = Array.isArray(body?.message) ? body?.message.join(", ") : body?.message;
    return m || err.message || fallback;
  }
  return fallback;
}
