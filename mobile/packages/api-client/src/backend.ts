import { apiRequest } from "./httpClient";

/**
 * Types and calls that mirror the live NestJS backend exactly (backend/src/modules).
 * The older `shared-types` contracts were written before the backend existed and
 * use different shapes, so screens that talk to the real API use these instead.
 */

export type ApiUserRole = "admin" | "dispatch" | "dfp" | "merchant" | "warehouse" | "driver";

export interface ApiUser {
  id: string;
  email: string;
  fullName: string;
  role: ApiUserRole;
  zoneId: string | null;
}

export interface ApiLoginResponse {
  accessToken: string;
  user: ApiUser;
}

export type ApiWorkOrderType = "new" | "return";
export type ApiWorkOrderStatus = "pending" | "in_progress" | "delivered" | "problem" | "cancelled";
export type ApiStageName =
  | "wo_created"
  | "pickup_from_store"
  | "pickup_from_customer"
  | "warehouse_inbound"
  | "warehouse_outbound"
  | "out_for_delivery"
  | "out_for_delivery_to_store"
  | "delivered";

export interface ApiStage {
  id: string;
  name: ApiStageName;
  ownerLabel: string | null;
  enteredAt: string | null;
  completedAt: string | null;
  notes: string | null;
  createdAt: string;
}

export interface ApiEndCustomer {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  preferredTimeWindow: string | null;
}

export interface ApiAddress {
  id: string;
  label: string;
  addressLine: string;
  city: string;
  lat: number | null;
  lng: number | null;
}

export interface ApiWorkOrder {
  id: string;
  reference: string;
  type: ApiWorkOrderType;
  status: ApiWorkOrderStatus;
  merchantName: string;
  sourceChannel?: "salla" | "merchant_direct";
  currentStage: ApiStageName | null;
  slaHours: number;
  slaDeadline: string;
  slaBreached: boolean;
  assignedDfpId: string | null;
  assignedDriverId?: string | null;
  endCustomer: ApiEndCustomer;
  deliveryAddress: ApiAddress;
  stages: ApiStage[];
  createdAt: string;
  updatedAt: string;
}

/** Shape returned by the public tracking endpoint. */
export interface ApiTrackedOrder {
  id: string;
  reference: string;
  type: ApiWorkOrderType;
  status: ApiWorkOrderStatus;
  merchantName: string;
  currentStage: ApiStageName | null;
  slaDeadline: string;
  slaBreached: boolean;
  stages: ApiStage[];
  endCustomer: { fullName: string; phone: string };
  deliveryAddress: { addressLine: string; city: string };
  createdAt: string;
  updatedAt: string;
}

export interface WorkOrderQuery {
  status?: ApiWorkOrderStatus;
  type?: ApiWorkOrderType;
  reference?: string;
  assignedDfpId?: string;
}

export const backendApi = {
  login: (email: string, password: string) =>
    apiRequest<ApiLoginResponse>("/auth/login", { method: "POST", body: { email, password } }),

  workOrders: (token: string, query: WorkOrderQuery = {}) =>
    apiRequest<ApiWorkOrder[]>("/work-orders", { token, query: { ...query } }),

  workOrder: (token: string, id: string) =>
    apiRequest<ApiWorkOrder>(`/work-orders/${encodeURIComponent(id)}`, { token }),

  /** Public tracking by exact reference (no login); recipient details are masked by the server. */
  track: (reference: string) =>
    apiRequest<ApiTrackedOrder>(`/work-orders/track/${encodeURIComponent(reference.trim())}`),

  /** DFP sign-off: records who received it, satisfaction and remarks. */
  confirmDelivery: (
    token: string,
    body: { workOrderId: string; signedByName: string; satisfactionAnswers?: Record<string, string | number | boolean>; remarks?: string }
  ) => apiRequest<{ id: string }>("/fulfillment/delivery-confirmations", { method: "POST", body, token }),

  advanceStage: (token: string, id: string) =>
    apiRequest<ApiWorkOrder>(`/work-orders/${encodeURIComponent(id)}/advance`, {
      method: "PATCH",
      token,
    }),
};

/** Stages in the order they happened, as the backend's advance logic orders them. */
export function orderedStages(wo: Pick<ApiWorkOrder, "stages">): ApiStage[] {
  return [...(wo.stages ?? [])].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );
}

/** The stage the work order moves to on the next advance, or null at the end of the flow. */
export function nextStage(wo: ApiWorkOrder): ApiStageName | null {
  const stages = orderedStages(wo);
  const i = stages.findIndex((s) => s.name === wo.currentStage);
  return stages[i + 1]?.name ?? null;
}

export function isOpen(wo: ApiWorkOrder): boolean {
  return wo.status === "pending" || wo.status === "in_progress";
}

export type SlaStateName = "ON_TRACK" | "AT_RISK" | "BREACHED";

/** SLA state: breached past the deadline, at risk in the last quarter of the window (max 6h). */
export function slaState(wo: ApiWorkOrder, now = Date.now()): SlaStateName {
  const msLeft = new Date(wo.slaDeadline).getTime() - now;
  if (wo.slaBreached || msLeft <= 0) return "BREACHED";
  const riskWindow = Math.min(wo.slaHours * 0.25, 6) * 3_600_000;
  return msLeft <= riskWindow ? "AT_RISK" : "ON_TRACK";
}

/** Hours and minutes between now and the SLA deadline (absolute values), plus whether it is overdue. */
export function slaRemaining(wo: ApiWorkOrder, now = Date.now()): { hours: number; minutes: number; overdue: boolean } {
  const ms = new Date(wo.slaDeadline).getTime() - now;
  const abs = Math.abs(ms);
  return { hours: Math.floor(abs / 3_600_000), minutes: Math.floor((abs % 3_600_000) / 60_000), overdue: ms <= 0 };
}

export const staffApi = {
  /** Active users with the driver role, for assigning work orders. */
  drivers: (token: string) =>
    apiRequest<ApiUser[]>("/auth/users", { token, query: { role: "driver" } }).then((u) =>
      u.filter((d) => (d as ApiUser & { active?: boolean }).active !== false)
    ),
  assignDriver: (token: string, id: string, driverId: string | null) =>
    apiRequest<ApiWorkOrder>(`/work-orders/${encodeURIComponent(id)}/assign-driver`, {
      method: "PATCH",
      token,
      body: { driverId },
    }),
};

export interface ApiAnalytics {
  overview: {
    total: number;
    byStatus: Record<string, number>;
    slaComplianceRate: number;
    avgCompletionHours: number | null;
    deliveredToday: number;
    deliveredThisWeek: number;
  };
  volumeTrend: Array<{ date: string; count: number; delivered: number; breached: number }>;
  stageCycleTimes: Array<{ stage: string; avgHours: number | null; count: number }>;
  zonePerformance: Array<{
    zoneId: string;
    zoneName: string;
    woCount: number;
    slaBreachCount: number;
    slaBreachRate: number;
    avgCompletionHours: number | null;
  }>;
  problemAnalytics: {
    total: number;
    byStatus: Record<string, number>;
    bySource: Record<string, number>;
    avgResolutionHours: number | null;
  };
}

export interface ApiUserFull extends ApiUser {
  active: boolean;
}

export interface ApiDfp {
  id: string;
  zoneId: string;
  name: string;
  kind: "in_house" | "subcontractor";
  phone: string;
  lastLocationAt: string | null;
  active: boolean;
}

export interface ApiZone {
  id: string;
  name: string;
  region: string;
  defaultSlaHours: number;
  dfps?: ApiDfp[];
}

export type ApiProblemStatus = "open" | "in_review" | "resolved" | "escalated";

export interface ApiProblem {
  id: string;
  workOrderId: string;
  source: "sla_breach" | "end_customer_complaint" | "dfp_reported" | "merchant_reported";
  status: ApiProblemStatus;
  category: string;
  description: string;
  assignedToUserId: string | null;
  resolutionNotes: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

export interface WorkOrderCreateBody {
  type: ApiWorkOrderType;
  merchantName: string;
  slaHours?: number;
  customer: {
    fullName: string;
    phone: string;
    email?: string;
    address: { label: string; addressLine: string; city: string };
  };
}

export interface WorkOrderUpdateBody {
  merchantName?: string;
  slaHours?: number;
  customer?: { fullName?: string; phone?: string };
  address?: { addressLine?: string; city?: string };
}

export interface UserBody {
  email?: string;
  password?: string;
  fullName?: string;
  role?: ApiUserRole;
  zoneId?: string | null;
  active?: boolean;
}

const id = (v: string) => encodeURIComponent(v);

export const adminApi = {
  analytics: (token: string) => apiRequest<ApiAnalytics>("/analytics/dashboard", { token }),
  users: (token: string) => apiRequest<ApiUserFull[]>("/auth/users", { token }),
  setUserActive: (token: string, userId: string, active: boolean) =>
    apiRequest<ApiUserFull>(`/auth/users/${id(userId)}`, { method: "PATCH", token, body: { active } }),
  createUser: (token: string, body: Required<Pick<UserBody, "email" | "password" | "fullName" | "role">> & { zoneId?: string }) =>
    apiRequest<ApiUserFull>("/auth/register", { method: "POST", token, body }),
  updateUser: (token: string, userId: string, body: UserBody) =>
    apiRequest<ApiUserFull>(`/auth/users/${id(userId)}`, { method: "PATCH", token, body }),
  deleteUser: (token: string, userId: string) => apiRequest<unknown>(`/auth/users/${id(userId)}`, { method: "DELETE", token }),

  createOrder: (token: string, body: WorkOrderCreateBody) => apiRequest<ApiWorkOrder>("/work-orders", { method: "POST", token, body }),
  updateOrder: (token: string, woId: string, body: WorkOrderUpdateBody) =>
    apiRequest<ApiWorkOrder>(`/work-orders/${id(woId)}`, { method: "PATCH", token, body }),
  cancelOrder: (token: string, woId: string) => apiRequest<ApiWorkOrder>(`/work-orders/${id(woId)}/cancel`, { method: "PATCH", token }),
  deleteOrder: (token: string, woId: string) => apiRequest<unknown>(`/work-orders/${id(woId)}`, { method: "DELETE", token }),

  zones: (token: string) => apiRequest<ApiZone[]>("/zones", { token }),
  updateZone: (token: string, zoneId: string, body: { name?: string; defaultSlaHours?: number }) =>
    apiRequest<ApiZone>(`/zones/${id(zoneId)}`, { method: "PATCH", token, body }),
  dfps: (token: string) => apiRequest<ApiDfp[]>("/zones/dfps", { token }),
  createDfp: (token: string, body: { name: string; phone: string; kind: string; zoneId: string }) =>
    apiRequest<ApiDfp>("/zones/dfps", { method: "POST", token, body }),
  updateDfp: (token: string, dfpId: string, body: { name?: string; phone?: string; kind?: string; active?: boolean }) =>
    apiRequest<ApiDfp>(`/zones/dfps/${id(dfpId)}`, { method: "PATCH", token, body }),

  problems: (token: string) => apiRequest<ApiProblem[]>("/problems", { token }),
  raiseProblem: (token: string, body: { workOrderId: string; source: ApiProblem["source"]; category: string; description: string }) =>
    apiRequest<ApiProblem>("/problems", { method: "POST", token, body }),
  resolveProblem: (token: string, problemId: string, resolutionNotes: string) =>
    apiRequest<ApiProblem>(`/problems/${id(problemId)}/resolve`, { method: "PATCH", token, body: { resolutionNotes } }),
};
