import React, { useEffect, useMemo, useState } from "react";
import { planLabel } from "../utils/plans";
import { Wallet, ReceiptText, Building2, Gift, Search, Download, MessageCircle, Phone } from "lucide-react";
import { adminApi } from "../api/admin";
import { waLink, telLink, downloadCsv, kDay } from "../utils/biz";

const NAVY = "#1B2A5A"; const TEAL = "#1DAA8A"; const GOLD = "#D4860A"; const GRAY = "#9CA3AF";

const SOURCE: Record<string, { label: string; bg: string; fg: string }> = {
  online:   { label: "Mobile money",  bg: "#ECFDF5", fg: "#059669" },
  manual:   { label: "Manual (ref)",  bg: "#FEF3C7", fg: "#B45309" },
  backfill: { label: "Backfilled",    bg: "#EFF6FF", fg: NAVY },
};

const th: React.CSSProperties = { padding: "12px 16px", textAlign: "left", fontSize: 11, fontWeight: 700, color: "#6B7280", letterSpacing: 0.5, whiteSpace: "nowrap" };
const td: React.CSSProperties = { padding: "12px 16px", fontSize: 13 };
const box: React.CSSProperties = { background: "#fff", borderRadius: 12, boxShadow: "0 2px 8px rgba(0,0,0,0.05)", overflow: "hidden", marginBottom: 24 };

export default function Payments() {
  const [payments, setPayments] = useState<any[]>([]);
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [month, setMonth] = useState("all");

  useEffect(() => {
    Promise.all([
      adminApi.getPayments().then(r => r.data).catch(() => []),
      adminApi.getSubscriptions().then(r => r.data).catch(() => []),
    ]).then(([p, s]) => { setPayments(p); setSubscriptions(s); setLoading(false); });
  }, []);

  const { thisMonth, allTime, payingIds } = useMemo(() => {
    const start = new Date(); start.setDate(1); start.setHours(0, 0, 0, 0);
    let m = 0, a = 0; const ids = new Set<string>();
    payments.forEach(p => {
      a += p.amountRwf || 0; ids.add(p.businessId);
      if (new Date(p.paidAt) >= start) m += p.amountRwf || 0;
    });
    return { thisMonth: m, allTime: a, payingIds: ids };
  }, [payments]);

  const months = useMemo(() => Array.from(new Set(payments.map(p => kDay(p.paidAt).slice(0, 7)).filter(Boolean))).sort().reverse(), [payments]);
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return [...payments]
      .filter(p => (month === "all" || kDay(p.paidAt).slice(0, 7) === month) && (!t || String(p.businessName || "").toLowerCase().includes(t) || String(p.reference || "").toLowerCase().includes(t)))
      .sort((a, b) => String(b.paidAt || "").localeCompare(String(a.paidAt || "")));
  }, [payments, q, month]);
  const shownTotal = shown.reduce((a, p) => a + (p.amountRwf || 0), 0);
  const waiting = useMemo(() => subscriptions.filter(s => String(s.status || "").toLowerCase().includes("pending")), [subscriptions]);
  const exportCsv = () => downloadCsv(`trackly-payments-${month}.csv`, [
    ["Date", "Business", "Plan", "Billing", "Amount (RWF)", "Source", "Reference"],
    ...shown.map(p => [(p.paidAt || "").replace("T", " ").slice(0, 16), p.businessName, planLabel(p.planKey), p.billingCycle, p.amountRwf, p.source, p.reference]),
  ]);

  const granted = useMemo(() => subscriptions.filter(s =>
    s.planKey && s.planKey !== "none" && s.planKey !== "ubuntu" &&
    (s.status === "active" || s.status === "trialing") && !payingIds.has(s.businessId)), [subscriptions, payingIds]);

  const cards = [
    { label: "Revenue this month", value: `${thisMonth.toLocaleString()} RWF`, icon: <Wallet size={22} color={TEAL} />, color: TEAL },
    { label: "Revenue all time", value: `${allTime.toLocaleString()} RWF`, icon: <ReceiptText size={22} color={NAVY} />, color: NAVY },
    { label: "Paying businesses", value: payingIds.size, icon: <Building2 size={22} color={GOLD} />, color: GOLD },
    { label: "Plans without payment", value: granted.length, icon: <Gift size={22} color="#8B5CF6" />, color: "#8B5CF6" },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 22, fontWeight: 900, color: NAVY, margin: 0, display: "flex", alignItems: "center", gap: 10 }}>
          <Wallet size={22} color={NAVY} /> Payments
        </h1>
        <p style={{ color: GRAY, margin: "4px 0 0", fontSize: 13 }}>Only money that was really confirmed. Plans an admin granted are never counted as revenue.</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 16, marginBottom: 24 }}>
        {cards.map(c => (
          <div key={c.label} style={{ background: "#fff", borderRadius: 12, padding: 20, boxShadow: "0 2px 8px rgba(0,0,0,0.05)", borderLeft: `4px solid ${c.color}` }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: c.color + "15", display: "flex", alignItems: "center", justifyContent: "center" }}>{c.icon}</div>
            <div style={{ fontSize: 11, color: GRAY, fontWeight: 700, marginTop: 10 }}>{c.label.toUpperCase()}</div>
            <div style={{ fontSize: 22, fontWeight: 900, color: NAVY, marginTop: 4 }}>{c.value}</div>
          </div>
        ))}
      </div>

      <div style={box}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid #F3F4F6", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: NAVY }}>Confirmed payments</h3>
          <span style={{ fontSize: 12, color: GRAY }}>{shown.length} payment{shown.length === 1 ? "" : "s"} &middot; {shownTotal.toLocaleString()} RWF</span>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", padding: "12px 20px", borderBottom: "1px solid #F3F4F6" }}>
          <div style={{ position: "relative" }}>
            <Search size={15} color={GRAY} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }} />
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Business or reference..." style={{ padding: "8px 14px 8px 34px", border: "1.5px solid #E5E7EB", borderRadius: 10, fontSize: 13, width: 230, maxWidth: "100%", outline: "none" }} />
          </div>
          <select value={month} onChange={e => setMonth(e.target.value)} style={{ padding: "8px 12px", border: "1.5px solid #E5E7EB", borderRadius: 10, fontSize: 13, background: "#fff" }}>
            <option value="all">All months</option>
            {months.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
          <button onClick={exportCsv} disabled={!shown.length} style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 12px", border: "1.5px solid #E5E7EB", borderRadius: 10, background: "#fff", fontSize: 13, fontWeight: 700, color: NAVY, cursor: "pointer" }}><Download size={14} /> CSV</button>
        </div>
        {loading ? <p style={{ textAlign: "center", padding: 40, color: GRAY }}>Loading...</p> : payments.length === 0 ? (
          <p style={{ textAlign: "center", padding: 40, color: GRAY }}>No confirmed payments yet.</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead><tr style={{ background: "#F9FAFB" }}>
                {["Date", "Business", "Plan", "Billing", "Amount", "Source", "Reference"].map(h => <th key={h} style={th}>{h.toUpperCase()}</th>)}
              </tr></thead>
              <tbody>
                {shown.map(p => {
                  const src = SOURCE[p.source] || { label: p.source, bg: "#F3F4F6", fg: "#4B5563" };
                  return (
                    <tr key={p.id} style={{ borderTop: "1px solid #F3F4F6" }}>
                      <td style={{ ...td, color: "#6B7280", fontSize: 12 }}>{(p.paidAt || "").replace("T", " ").slice(0, 16)}</td>
                      <td style={{ ...td, fontWeight: 700, color: NAVY }}>{p.businessName}</td>
                      <td style={td}><span style={{ background: "#EFF6FF", color: NAVY, padding: "3px 8px", borderRadius: 20, fontSize: 11, fontWeight: 700 }}>{planLabel(p.planKey).toUpperCase()}</span></td>
                      <td style={{ ...td, color: "#6B7280", fontSize: 12 }}>{p.billingCycle}</td>
                      <td style={{ ...td, fontWeight: 800, color: TEAL }}>{(p.amountRwf || 0).toLocaleString()} RWF</td>
                      <td style={td}><span style={{ background: src.bg, color: src.fg, padding: "3px 8px", borderRadius: 20, fontSize: 11, fontWeight: 700 }}>{src.label}</span></td>
                      <td style={{ ...td, color: GRAY, fontSize: 11 }}>{p.reference || "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {waiting.length > 0 && (
        <div style={box}>
          <div style={{ padding: "16px 20px", borderBottom: "1px solid #F3F4F6" }}>
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: NAVY }}>Waiting to pay ({waiting.length})</h3>
            <p style={{ margin: "4px 0 0", fontSize: 12, color: GRAY }}>Chose a plan but the payment is not confirmed yet. Not counted as revenue.</p>
          </div>
          {waiting.map(s => (
            <div key={s.businessId} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 20px", borderTop: "1px solid #F3F4F6" }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, color: NAVY, fontSize: 13 }}>{s.businessName}</div>
                <div style={{ fontSize: 11, color: GRAY }}>{planLabel(s.planKey)} &middot; {s.ownerPhone}</div>
              </div>
              {waLink(s.ownerPhone) && <a href={waLink(s.ownerPhone, "Hello, this is Trackly. Your plan payment is still pending. You can start small at 3,000 RWF to unlock more features. Need help? Call 0785004175.")} target="_blank" rel="noreferrer" title="WhatsApp" style={{ color: "#25D366", display: "flex" }}><MessageCircle size={18} /></a>}
              {telLink(s.ownerPhone) && <a href={telLink(s.ownerPhone)} title="Call" style={{ color: NAVY, display: "flex" }}><Phone size={17} /></a>}
            </div>
          ))}
        </div>
      )}

      <div style={box}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid #F3F4F6" }}>
          <h3 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: NAVY }}>Paid plans with no payment</h3>
          <p style={{ margin: "4px 0 0", fontSize: 12, color: GRAY }}>Granted by an admin or on a trial. These are not counted as revenue.</p>
        </div>
        {granted.length === 0 ? <p style={{ textAlign: "center", padding: 30, color: GRAY }}>None.</p> : (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr style={{ background: "#F9FAFB" }}>
              {["Business", "Plan", "Status", "Period end"].map(h => <th key={h} style={th}>{h.toUpperCase()}</th>)}
            </tr></thead>
            <tbody>
              {granted.map(s => (
                <tr key={s.businessId} style={{ borderTop: "1px solid #F3F4F6" }}>
                  <td style={{ ...td, fontWeight: 700, color: NAVY }}>{s.businessName}</td>
                  <td style={td}><span style={{ background: "#F5F3FF", color: "#7C3AED", padding: "3px 8px", borderRadius: 20, fontSize: 11, fontWeight: 700 }}>{planLabel(s.planKey).toUpperCase()}</span></td>
                  <td style={{ ...td, color: "#6B7280", fontSize: 12 }}>{s.status}</td>
                  <td style={{ ...td, color: GRAY, fontSize: 11 }}>{s.currentPeriodEnd?.split("T")[0] || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}