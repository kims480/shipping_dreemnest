import type { TFunction } from "i18next";
import { slaRemaining, type ApiWorkOrder } from "@dreem-nest/api-client";

/** "3h 20m left" / "Overdue 1h 5m" in the current language. */
export function slaLabel(wo: ApiWorkOrder, t: TFunction): string {
  const { hours, minutes, overdue } = slaRemaining(wo);
  return t(overdue ? "live.overdue" : "live.timeLeft", { h: hours, m: minutes });
}
