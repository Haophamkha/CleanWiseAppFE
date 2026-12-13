import type { TFunction } from "i18next";
import type { ComplaintPolicy } from "../types/Complaint";

export function policyLabel(policy: ComplaintPolicy | undefined, t: TFunction) {
  if (!policy) return "";
  const days = policy.hours % 24 === 0 && ![24, 48].includes(policy.hours);
  const duration = t(days ? "{{count}} ngày" : "{{count}} giờ", { count: days ? policy.hours / 24 : policy.hours });
  return t("Trong vòng {{duration}} kể từ {{anchor}}.", { duration, anchor: t(policy.anchor_label) });
}
