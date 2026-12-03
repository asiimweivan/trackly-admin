import React, { useEffect, useMemo, useState } from "react";
import { Search, MessageCircle, Phone, Download } from "lucide-react";
import { planLabel, effectivePlan } from "../utils/plans";
import { adminApi } from "../api/admin";
import { waLink, telLink, downloadCsv, kDay, pdate } from "../utils/biz";

const NAVY = "#1B2A5A"; const TEAL = "#1DAA8A"; const GOLD = "#D4860A"; const GRAY = "#9CA3AF";

export default function Subscriptions() {
  const [data, setData]     = useState<any[]>([]);
  const [plans, setPlans]   = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal]   = useState<any>(null);
  const [form, setForm]     = useState({ planKey: "ibanze", billingCycle: "monthly" });
  const [msg, setMsg]       = useState("");
  const [saving, setSaving] = useState(false);
  const [q, setQ] = useState("");
  const [flt, setFlt] = useState("all");

  const daysLeft = (s: any) => { const d = pdate(s.currentPeriodEnd); return d ? Math.ceil((d.getTime() - Date.now()) / 864e5) : null; };
  const kind = (s: any) => {
    const st = String(s.status || "").toLowerCase(), has = effectivePlan(s.planKey, s.status) !== "ubuntu", dl = daysLeft(s);
    if (st.includes("pending")) return "pending";
    if (!has && ["expired", "cancelled", "past_due", "canceled"].includes(st)) return "expired";
    if (has && dl !== null && dl <= 7 && dl >= 0) return "expiring";
    if (has) return "active";
    return "free";
  };
  const FL: [string, string][] = [["all", "All"], ["pending", "Pending payment"], ["expiring", "Expiring in 7 days"], ["active", "Active"], ["expired", "Expired"], ["free", "Free (Ubuntu)"]];
  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return data
      .filter(s => (flt === "all" || kind(s) === flt) && (!t || String(s.businessName || "").toLowerCase().includes(t) || String(s.ownerPhone || "").includes(t)))
      .sort((a, b) => (daysLeft(a) ?? 9999) - (daysLeft(b) ?? 9999));
  }, [data, q, flt]); // eslint-disable-line react-hooks/exhaustive-deps
  const cnt = (k: string) => k === "all" ? data.length : data.filter(s => kind(s) === k).length;
  const exportCsv = () => downloadCsv(`trackly-subscriptions-${kDay(new Date().toISOString())}.csv`, [
    ["Business", "Phone", "Plan", "Status", "Billing", "Price (RWF)", "Period end"],
    ...rows.map(s => [s.businessName, s.ownerPhone, planLabel(s.planKey), s.status, s.billingCycle, s.priceRwf, s.currentPeriodEnd ? s.currentPeriodEnd.split("T")[0] : ""]),
  ]);

  const load = () => {
    setLoading(true);
    Promise.all([adminApi.getSubscriptions(), adminApi.getPlans()])
      .then(([subsRes, plansRes]) => {
        setData(subsRes.data);
        setPlans(plansRes.data);
        setLoading(false);
      }).catch(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(""), 3500);
    return () => clearTimeout(t);
  }, [msg]);

  const openEdit = (s: any) => {
    setModal(s);
    setForm({ planKey: s.planKey !== "none" ? s.planKey : "ibanze", billingCycle: s.billingCycle || "monthly" });
  };

  const activate = async () => {
    setSaving(true);
    try {
      // MOVE_TO_UBUNTU: Ubuntu is the free plan, so moving there ends the paid subscription
      if (form.planKey === "ubuntu") {
        if (modal.planKey !== "none" && modal.status !== "cancelled") await adminApi.cancelSubscription(modal.businessId);
        setMsg(`${modal.businessName} moved to the free Ubuntu plan.`);
      } else {
        await adminApi.activateSubscription({ businessId: modal.businessId, planKey: form.planKey, billingCycle: form.billingCycle });
        setMsg(`Subscription updated for ${modal.businessName}.`);
      }
      setModal(null);
      load();
    } catch { setMsg("Failed to update subscription."); }
    finally { setSaving(false); }
  };

  const cancel = async (businessId: string, businessName: string) => {
    if (!window.confirm(`Move ${businessName} to the free Ubuntu plan? Their paid plan ends now.`)) return;
    try {
      await adminApi.cancelSubscription(businessId);
      setMsg(`${businessName} moved to the free Ubuntu plan.`);
      load();
    } catch { setMsg("Failed to cancel subscription."); }
  };

  const planPrice = (key: string, cycle: string) => {
    const p = plans.find(pl => pl.key === key);
    if (!p) return 0;
    return cycle === "yearly" ? p.priceYearly : p.priceMonthly;
  };

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 900, color: NAVY, margin: 0 }}>Subscriptions</h1>
        <p style={{ color: GRAY, margin: "4px 0 0", fontSize: 13 }}>{rows.length} of {data.length} businesses &middot; soonest expiry first</p>
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
        <div style={{ position: "relative" }}>
          <Search size={16} color={GRAY} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)" }} />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search business or phone..." style={{ padding: "10px 16px 10px 38px", border: "1.5px solid #E5E7EB", borderRadius: 10, fontSize: 13, width: 260, maxWidth: "100%", outline: "none" }} />
        </div>
        <button onClick={exportCsv} disabled={!rows.length} style={{ display: "flex", alignItems: "center", gap: 6, padding: "10px 14px", border: "1.5px solid #E5E7EB", borderRadius: 10, background: "#fff", fontSize: 13, fontWeight: 700, color: NAVY, cursor: "pointer" }}><Download size={15} /> CSV</button>
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
        {FL.map(([k, l]) => (
          <button key={k} onClick={() => setFlt(k)} style={{ border: `1.5px solid ${flt === k ? NAVY : "#E5E7EB"}`, background: flt === k ? NAVY : "#fff", color: flt === k ? "#fff" : "#374151", borderRadius: 20, padding: "6px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>
            {l} <span style={{ opacity: 0.7 }}>{cnt(k)}</span>
          </button>
        ))}
      </div>

      {msg && <div style={{ background: NAVY, color: "#fff", padding: "12px 18px", borderRadius: 10, marginBottom: 18, fontSize: 13, fontWeight: 600 }}>{msg}</div>}

      {loading ? <p style={{ textAlign: "center", color: GRAY }}>Loading...</p> : (
        <div style={{ background: "#fff", borderRadius: 14, boxShadow: "0 2px 8px rgba(0,0,0,0.06)", overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 900 }}>
            <thead>
              <tr style={{ background: "#F9FAFB" }}>
                {["Business", "Phone", "Plan", "Status", "Billing", "Price", "Period End", "Actions"].map(h => (
                  <th key={h} style={{ padding: "12px 16px", textAlign: "left", fontSize: 11, fontWeight: 700, color: "#6B7280", letterSpacing: 0.5 }}>{h.toUpperCase()}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((s, i) => {
                const hasPlan = effectivePlan(s.planKey, s.status) !== "ubuntu";
                return (
                  <tr key={s.businessId} style={{ borderTop: "1px solid #F3F4F6", background: i % 2 === 0 ? "#fff" : "#FAFAFA" }}>
                    <td style={{ padding: "14px 16px", fontWeight: 700, color: NAVY, fontSize: 13 }}>{s.businessName}</td>
                    <td style={{ padding: "14px 16px", fontSize: 12, color: "#6B7280" }}>{s.ownerPhone}</td>
                    <td style={{ padding: "14px 16px" }}>
                      <span style={{ background: hasPlan ? "#EFF6FF" : "#F3F4F6", color: hasPlan ? NAVY : GRAY, padding: "4px 10px", borderRadius: 20, fontSize: 11, fontWeight: 700 }}>
                        {hasPlan ? planLabel(s.planKey).toUpperCase() : "UBUNTU (FREE)"}
                      </span>
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      <span style={{
                        background: kind(s) === "pending" ? "#FFFBEB" : s.status === "active" ? "#ECFDF5" : s.status === "trialing" ? "#FFF7ED" : s.status === "none" ? "#F3F4F6" : "#FEF2F2",
                        color: kind(s) === "pending" ? GOLD : s.status === "active" ? "#059669" : s.status === "trialing" ? "#D97706" : s.status === "none" ? GRAY : "#EF4444",
                        padding: "4px 10px", borderRadius: 20, fontSize: 11, fontWeight: 700
                      }}>
                        {hasPlan || kind(s) === "pending" ? String(s.status).replace(/_/g, " ") : "-"}
                      </span>
                    </td>
                    <td style={{ padding: "14px 16px", fontSize: 12, color: "#374151" }}>{hasPlan ? s.billingCycle : "-"}</td>
                    <td style={{ padding: "14px 16px", fontSize: 13, fontWeight: 700, color: NAVY }}>{hasPlan ? `${s.priceRwf?.toLocaleString()} RWF` : "-"}</td>
                    <td style={{ padding: "14px 16px", fontSize: 11, color: GRAY }}>{hasPlan && s.currentPeriodEnd ? s.currentPeriodEnd.split("T")[0] : "-"}{kind(s) === "expiring" && <div style={{ color: "#EF4444", fontWeight: 700 }}>{daysLeft(s)}d left</div>}</td>
                    <td style={{ padding: "14px 16px" }}>
                      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                        <button onClick={() => openEdit(s)} style={{ background: TEAL, color: "#fff", border: "none", borderRadius: 8, padding: "6px 12px", fontSize: 11, fontWeight: 700, cursor: "pointer" }}>
                          {hasPlan ? "Change Plan" : "Set Plan"}
                        </button>
                        {hasPlan && (
                          <button onClick={() => cancel(s.businessId, s.businessName)} style={{ background: "#FEF2F2", color: "#EF4444", border: "1px solid #FECACA", borderRadius: 8, padding: "6px 12px", fontSize: 11, fontWeight: 700, cursor: "pointer" }}>Move to Ubuntu</button>
                        )}
                        {waLink(s.ownerPhone) && <a href={waLink(s.ownerPhone, kind(s) === "pending" ? "Hello, this is Trackly. Your plan payment is still pending. You can start small at 3,000 RWF to unlock more features. Need help? Call 0785004175." : kind(s) === "expiring" ? "Hello, this is Trackly. Your plan ends soon. Renew to keep all your features. Need help? Call 0785004175." : "")} target="_blank" rel="noreferrer" title="WhatsApp" style={{ color: "#25D366", display: "flex", alignItems: "center" }}><MessageCircle size={18} /></a>}
                        {telLink(s.ownerPhone) && <a href={telLink(s.ownerPhone)} title="Call" style={{ color: NAVY, display: "flex", alignItems: "center" }}><Phone size={17} /></a>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {modal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }} onClick={() => setModal(null)}>
          <div style={{ background: "#fff", borderRadius: 16, padding: 32, width: 400 }} onClick={e => e.stopPropagation()}>
            <h2 style={{ fontSize: 18, fontWeight: 800, color: NAVY, margin: "0 0 8px" }}>{modal.planKey === "none" ? "Set Plan" : "Change Plan"}</h2>
            <p style={{ color: "#6B7280", fontSize: 13, margin: "0 0 24px" }}>{modal.businessName}</p>

            <label style={{ fontSize: 12, fontWeight: 700, color: "#374151", display: "block", marginBottom: 6 }}>PLAN</label>
            <select value={form.planKey} onChange={e => setForm({ ...form, planKey: e.target.value })}
              style={{ width: "100%", padding: "10px 14px", border: "1.5px solid #E5E7EB", borderRadius: 10, fontSize: 14, marginBottom: 16, outline: "none" }}>
              {!plans.some((p: any) => p.key === "ubuntu") && <option value="ubuntu">Ubuntu (Free) - move to the free plan</option>}
              {plans.map(p => (
                <option key={p.key} value={p.key}>
                  {planLabel(p.key)} - {p.priceMonthly.toLocaleString()} RWF/mo
                </option>
              ))}
            </select>

            <label style={{ fontSize: 12, fontWeight: 700, color: "#374151", display: "block", marginBottom: 6 }}>BILLING CYCLE</label>
            <select value={form.billingCycle} onChange={e => setForm({ ...form, billingCycle: e.target.value })}
              style={{ width: "100%", padding: "10px 14px", border: "1.5px solid #E5E7EB", borderRadius: 10, fontSize: 14, marginBottom: 8, outline: "none" }}>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
            <p style={{ fontSize: 12, color: GRAY, margin: "0 0 24px" }}>
              Price: {planPrice(form.planKey, form.billingCycle).toLocaleString()} RWF / {form.billingCycle === "yearly" ? "year" : "month"}
            </p>

            <div style={{ display: "flex", gap: 12 }}>
              <button onClick={activate} disabled={saving} style={{ flex: 1, padding: 14, background: NAVY, color: "#fff", border: "none", borderRadius: 10, fontWeight: 800, cursor: "pointer", opacity: saving ? 0.6 : 1 }}>
                {saving ? "Saving..." : "Activate"}
              </button>
              <button onClick={() => setModal(null)} style={{ flex: 1, padding: 14, background: "#F3F4F6", color: "#374151", border: "none", borderRadius: 10, fontWeight: 700, cursor: "pointer" }}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}