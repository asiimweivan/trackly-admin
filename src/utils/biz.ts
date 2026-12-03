import { effectivePlan } from "./plans";

export const digits = (p?: string | null) => String(p || "").replace(/\D/g, "");
export const last9 = (p?: string | null) => digits(p).slice(-9);

/** WhatsApp link for a Rwandan number (07xxxxxxxx, 7xxxxxxxx or +2507xxxxxxxx). */
export function waLink(phone?: string | null, text?: string): string {
  let d = digits(phone);
  if (d.length === 9) d = "250" + d;
  else if (d.length === 10 && d.startsWith("0")) d = "250" + d.slice(1);
  if (!d) return "";
  return `https://wa.me/${d}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
export const telLink = (phone?: string | null) => (digits(phone) ? `tel:+${digits(phone).length === 9 ? "250" + digits(phone) : digits(phone).startsWith("0") ? "250" + digits(phone).slice(1) : digits(phone)}` : "");

/** Parse an API timestamp (UTC when no zone is given). */
export function pdate(iso?: string | null): Date | null {
  if (!iso) return null;
  const d = new Date(/Z$|[+-]\d\d:?\d\d$/.test(iso) ? iso : iso + "Z");
  return isNaN(d.getTime()) ? null : d;
}
/** Calendar day (YYYY-MM-DD) in Kigali time, UTC+2. */
export function kDay(iso?: string | null): string {
  const d = pdate(iso);
  return d ? new Date(d.getTime() + 2 * 3600e3).toISOString().slice(0, 10) : "";
}
export const todayK = () => new Date(Date.now() + 2 * 3600e3).toISOString().slice(0, 10);
export function daysSince(iso?: string | null): number | null {
  const d = pdate(iso);
  return d ? Math.floor((Date.now() - d.getTime()) / 864e5) : null;
}
export function lastNDays(n: number): string[] {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push(new Date(Date.now() + 2 * 3600e3 - i * 864e5).toISOString().slice(0, 10));
  return out;
}

/** phone (last 9 digits) -> last login ISO, built from /admin/users. */
export function loginMap(users: any[]): Record<string, string> {
  const m: Record<string, string> = {};
  (users || []).forEach(u => {
    const k = last9(u.phone);
    if (k && u.lastLoginAt && (!m[k] || u.lastLoginAt > m[k])) m[k] = u.lastLoginAt;
  });
  return m;
}

export type BizFlags = { pending: boolean; paid: boolean; neverSold: boolean; sold: boolean; quiet: boolean; lastLogin: string | null; loginDays: number | null; ageDays: number | null };
export function flags(b: any, logins: Record<string, string>): BizFlags {
  const status = String(b.subscriptionStatus || "").toLowerCase();
  const ageDays = daysSince(b.createdAt);
  const lastLogin = logins[last9(b.ownerPhone)] || null;
  const loginDays = daysSince(lastLogin);
  const sold = Number(b.totalSales || 0) > 0;
  return {
    pending: status === "pending_payment",
    paid: effectivePlan(b.planKey, b.subscriptionStatus) !== "ubuntu",
    sold,
    neverSold: !sold && (ageDays ?? 0) >= 1,
    quiet: sold && loginDays !== null && loginDays >= 7,
    lastLogin, loginDays, ageDays,
  };
}

export function downloadCsv(name: string, rows: (string | number | null | undefined)[][]) {
  const esc = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const blob = new Blob(["﻿" + rows.map(r => r.map(esc).join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

export const NAVY = "#1B2A5A", TEAL = "#1DAA8A", GOLD = "#D4860A", PURPLE = "#8B5CF6", GRAY = "#9CA3AF", RED = "#EF4444";