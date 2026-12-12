import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from "react";
import { router } from "expo-router";
import {
  ApiError,
  adminApi,
  backendApi,
  isOpen,
  slaState,
  staffApi,
  type ApiAnalytics,
  type ApiUser,
  type ApiUserFull,
  type ApiWorkOrder,
} from "@dreem-nest/api-client";
import { useSession } from "./session";

export type OrderFilter = "open" | "late" | "atRisk" | "unassigned" | "delivered" | "all";

interface AppData {
  orders: ApiWorkOrder[];
  drivers: ApiUser[];
  users: ApiUserFull[];
  analytics: ApiAnalytics | null;
  loading: boolean;
  refreshing: boolean;
  error: boolean;
  lastLoaded: Date | null;
  refresh: () => Promise<void>;
  /** Replace one order in place after an action on the detail screen. */
  upsertOrder: (wo: ApiWorkOrder) => void;
  setUsers: (users: ApiUserFull[]) => void;
}

const Ctx = createContext<AppData | null>(null);

const isStaff = (role?: string) => role === "admin" || role === "dispatch" || role === "dfp" || role === "warehouse";

/** Loads everything the signed-in user's tabs need, once, and shares it between tabs. */
export function AppDataProvider({ children }: PropsWithChildren): React.JSX.Element {
  const { token, user, signOut } = useSession();
  const [orders, setOrders] = useState<ApiWorkOrder[]>([]);
  const [drivers, setDrivers] = useState<ApiUser[]>([]);
  const [users, setUsers] = useState<ApiUserFull[]>([]);
  const [analytics, setAnalytics] = useState<ApiAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const [lastLoaded, setLastLoaded] = useState<Date | null>(null);

  const load = useCallback(async () => {
    if (!token || !user) return;
    try {
      const staff = isStaff(user.role);
      const [o, a, u] = await Promise.all([
        backendApi.workOrders(token),
        staff ? adminApi.analytics(token).catch(() => null) : Promise.resolve(null),
        staff ? adminApi.users(token).catch(() => [] as ApiUserFull[]) : Promise.resolve([] as ApiUserFull[]),
      ]);
      setOrders(o);
      setAnalytics(a);
      setUsers(u);
      setDrivers(u.filter((x) => x.role === "driver" && x.active !== false));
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
  }, [token, user, signOut]);

  // Reload whenever someone signs in; clear everything on sign-out.
  useEffect(() => {
    if (!token) {
      setOrders([]);
      setUsers([]);
      setDrivers([]);
      setAnalytics(null);
      setLastLoaded(null);
      return;
    }
    setLoading(true);
    void load().finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const upsertOrder = useCallback((wo: ApiWorkOrder) => {
    setOrders((prev) => prev.map((o) => (o.id === wo.id ? { ...o, ...wo } : o)));
  }, []);

  const value = useMemo(
    () => ({ orders, drivers, users, analytics, loading, refreshing, error, lastLoaded, refresh, upsertOrder, setUsers }),
    [orders, drivers, users, analytics, loading, refreshing, error, lastLoaded, refresh, upsertOrder]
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
