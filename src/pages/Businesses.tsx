import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { planLabel, effectivePlan } from "../utils/plans";
import { Store, Search, BadgeCheck, Info, MessageCircle, Phone, Download, ChevronLeft, ChevronRight } from "lucide-react";
import { adminApi } from "../api/admin";
import { bizMsg } from "../utils/messages";
import { flags, loginMap, waLink, telLink, downloadCsv, kDay, NAVY, TEAL, GOLD, GRAY } from "../utils/biz";

const BLUE = "#1D9BF0";
const PLAN_COLORS: any = { ubuntu: "#94A3B8", ibanze: TEAL, iterambere: NAVY, inkunga: GOLD, none: GRAY };
const PAGE = 25;

const FILTERS: { key: string; label: string }[] = [
  { key: "all", label: "All" },
  { key: "never", label: "Never sold" },
  { key: "sold", label: "Has sold" },
  { key: "quiet", label: "Quiet 7d+" },
  { key: "pending", label: "Pending payment" },
  { key: "paid", label: "Paid plan" },
  { key: "free", label: "Free (Ubuntu)" },
  { key: "verified", label: "Verified" },
];

const SORTS: { key: string; label: string }[] = [
  { key: "newest", label: "Newest first" },
  { key: "revenue", label: "Revenue" },
  { key: "sales", label: "Sales" },
  { key: "login", label: "Last login" },
  { key: "name", label: "Name A-Z" },
];

export default function Businesses() {
  const [params, setParams] = useSearchParams();
  const filter = params.get("filter") || "all";
  const [data, setData] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState("");

  const load = () => {
    setLoading(true);
    Promise.all([adminApi.getBusinesses(), adminApi.getUsers().catch(() => ({ data: [] }))])
      .then(([b, u]: any[]) => { setData(b.data || []); setUsers(u.data || []); setLoading(false); })
      .catch(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);
  useEffect(() => { setPage(0); }, [search, filter, sort]);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(""), 3500);
    return () => clearTimeout(t);
  }, [msg]);

  const toggleVerified = async (b: any) => {
    if (!b.isVerified && !b.eligibleForVerification) {
      setMsg(`Cannot verify ${b.name}: ${b.verificationBlockers}`);
      return;
    }
    setBusyId(b.id);
    try {
      await adminApi.verifyBusiness(b.id, !b.isVerified);
      setMsg(`${b.name} ${!b.isVerified ? "verified" : "unverified"} successfully.`);
      load();
    } catch { setMsg(`Failed to update verification for ${b.name}.`); }
    finally { setBusyId(null); }
  };

  const logins = useMemo(() => loginMap(users), [users]);
  const rows = useMemo(() => data.map(b => ({ b, f: flags(b, logins) })), [data, logins]);

  const matches = (r: { b: any; f: ReturnType<typeof flags> }, k: string) => {
    switch (k) {
      case "never": return r.f.neverSold;
      case "sold": return r.f.sold;
      case "quiet": return r.f.quiet;
      case "pending": return r.f.pending;
      case "paid": return r.f.paid;
      case "free": return !r.f.paid;
      case "verified": return !!r.b.isVerified;
      default: return true;
    }
  };
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    FILTERS.forEach(f => { c[f.key] = rows.filter(r => matches(r, f.key)).length; });
    return c;
  }, [rows]); // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const l = rows.filter(r => matches(r, filter) && (!q ||
      String(r.b.name || "").toLowerCase().includes(q) ||
      String(r.b.ownerPhone || "").includes(q) ||
      String(r.b.ownerName || "").toLowerCase().includes(q)));
    const by: Record<string, (a: any, b: any) => number> = {
      newest: (a, b) => String(b.b.createdAt || "").localeCompare(String(a.b.createdAt || "")),
      revenue: (a, b) => Number(b.b.totalRevenue || 0) - Number(a.b.totalRevenue || 0),
      sales: (a, b) => Number(b.b.totalSales || 0) - Number(a.b.totalSales || 0),
      login: (a, b) => String(b.f.lastLogin || "").localeCompare(String(a.f.lastLogin || "")),
      name: (a, b) => String(a.b.name || "").localeCompare(String(b.b.name || "")),
    };
    return l.sort(by[sort] || by.newest);
  }, [rows, filter, search, sort]); // eslint-disable-line react-hooks/exhaustive-deps

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const shown = filtered.slice(page * PAGE, page * PAGE + PAGE);

  const exportCsv = () => downloadCsv(`trackly-businesses-${kDay(new Date().toISOString())}.csv`, [
    ["Business", "Owner", "Phone", "District", "Province", "Plan", "Status", "Sales", "Revenue (RWF)", "Last login", "Joined"],
    ...filtered.map(({ b, f }) => [b.name, b.ownerName, b.ownerPhone, b.district, b.province, planLabel(effectivePlan(b.planKey, b.subscriptionStatus)), b.subscriptionStatus, b.totalSales, b.totalRevenue, f.lastLogin ? kDay(f.lastLogin) : "", kDay(b.createdAt)]),
  ]);

  const chip = (active: boolean): React.CSSProperties => ({
    border: `1.5px solid ${active ? NAVY : "#E5E7EB"}`, background: active ? NAVY : "#fff", color: active ? "#fff" : "#374151",
    borderRadius: 20, padding: "6px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap",
  });
  const th: React.CSSProperties = { padding: "12px 16px", textAlign: "left", fontSize: 11, fontWeight: 700, color: "#6B7280", letterSpacing: 0.5, whiteSpace: "nowrap" };
  const failed = msg.includes("Cannot") || msg.includes("Failed");

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 900, color: NAVY, margin: 0, display: "flex", alignItems: "center", gap: 10 }}>
            <Store size={24} color={NAVY} /> Businesses
          </h1>
          <p style={{ color: GRAY, margin: "4px 0 0", fontSize: 13 }}>{filtered.length} of {data.length} businesses</p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <div style={{ position: "relative" }}>
            <Search size={16} color={GRAY} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)" }} />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name, owner or phone..."
              style={{ padding: "10px 16px 10px 38px", border: "1.5px solid #E5E7EB", borderRadius: 10, fontSize: 13, width: 280, maxWidth: "100%", outline: "none" }} />
          </div>
          <select value={sort} onChange={e => setSort(e.target.value)} style={{ padding: "10px 12px", border: "1.5px solid #E5E7EB", borderRadius: 10, fontSize: 13, background: "#fff" }}>
            {SORTS.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
          <button onClick={exportCsv} disabled={!filtered.length} style={{ display: "flex", alignItems: "center", gap: 6, padding: "10px 14px", border: "1.5px solid #E5E7EB", borderRadius: 10, background: "#fff", fontSize: 13, fontWeight: 700, color: NAVY, cursor: "pointer" }}>
            <Download size={15} /> CSV
          </button>
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
        {FILTERS.map(f => (
          <button key={f.key} style={chip(filter === f.key)} onClick={() => setParams(f.key === "all" ? {} : { filter: f.key })}>
            {f.label} <span style={{ opacity: 0.7 }}>{counts[f.key] ?? 0}</span>
          </button>
        ))}
      </div>

      {msg && <div style={{ background: failed ? "#FEF2F2" : "#ECFDF5", color: failed ? "#EF4444" : "#059669", padding: "12px 16px", borderRadius: 10, marginBottom: 16, fontWeight: 700, fontSize: 13 }}>{msg}</div>}

      {loading ? <p style={{ textAlign: "center", color: GRAY }}>Loading...</p> : (
        <div style={{ background: "#fff", borderRadius: 14, boxShadow: "0 2px 8px rgba(0,0,0,0.06)", overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 1100 }}>
            <thead>
              <tr style={{ background: "#F9FAFB" }}>
                {["Business", "Owner", "Location", "Plan", "Status", "Days left", "Revenue", "Sales", "Last login", "Verified", "Joined", "Contact"].map(h => (
                  <th key={h} style={th}>{h.toUpperCase()}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map(({ b, f }, i) => {
                const ep = effectivePlan(b.planKey, b.subscriptionStatus);
                const st = String(b.subscriptionStatus || "none");
                return (
                  <tr key={b.id} style={{ borderTop: "1px solid #F3F4F6", background: i % 2 === 0 ? "#fff" : "#FAFAFA" }}>
                    <td style={{ padding: "14px 16px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <div style={{ fontWeight: 700, color: NAVY, fontSize: 13 }}>{b.name}</div>
                        {b.isVerified && <BadgeCheck size={15} color={BLUE} />}
                      </div>
                      <div style={{ fontSize: 11, color: GRAY }}>{b.category}</div>
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      <div style={{ fontSize: 13, color: "#374151" }}>{b.ownerName}</div>
                      <div style={{ fontSize: 11, color: GRAY }}>{b.ownerPhone}</div>
                    </td>
                    <td style={{ padding: "14px 16px", fontSize: 12, color: "#6B7280" }}>{[b.district, b.province].filter(Boolean).join(", ")}</td>
                    <td style={{ padding: "14px 16px" }}>
                      <span style={{ background: PLAN_COLORS[ep] + "20", color: PLAN_COLORS[ep], padding: "4px 10px", borderRadius: 20, fontSize: 11, fontWeight: 700 }}>
                        {planLabel(ep).toUpperCase()}
                      </span>
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      <span style={{ background: st === "active" ? "#ECFDF5" : st === "none" ? "#F3F4F6" : f.pending ? "#FFFBEB" : "#FEF2F2", color: st === "active" ? "#059669" : st === "none" ? GRAY : f.pending ? GOLD : "#EF4444", padding: "4px 10px", borderRadius: 20, fontSize: 11, fontWeight: 700 }}>
                        {st === "none" ? "free" : st.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td style={{ padding: "14px 16px", fontSize: 12, color: b.daysRemaining <= 3 && b.daysRemaining > 0 ? "#EF4444" : "#374151", fontWeight: b.daysRemaining <= 3 && b.daysRemaining > 0 ? 700 : 400 }}>
                      {ep !== "ubuntu" ? `${b.daysRemaining}d` : "-"}
                    </td>
                    <td style={{ padding: "14px 16px", fontSize: 13, fontWeight: 700, color: NAVY }}>{Number(b.totalRevenue || 0).toLocaleString()} RWF</td>
                    <td style={{ padding: "14px 16px", fontSize: 13, color: f.neverSold ? "#EF4444" : "#374151", fontWeight: f.neverSold ? 700 : 400 }}>{b.totalSales ?? 0}</td>
                    <td style={{ padding: "14px 16px", fontSize: 12, color: f.quiet ? "#EF4444" : "#6B7280" }}>
                      {f.loginDays === null ? "-" : f.loginDays === 0 ? "today" : `${f.loginDays}d ago`}
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      <button
                        onClick={() => toggleVerified(b)}
                        disabled={busyId === b.id}
                        title={!b.isVerified && !b.eligibleForVerification ? b.verificationBlockers : ""}
                        style={{
                          display: "flex", alignItems: "center", gap: 5,
                          background: b.isVerified ? "#EFF6FF" : (b.eligibleForVerification ? "#ECFDF5" : "#F3F4F6"),
                          color: b.isVerified ? BLUE : (b.eligibleForVerification ? "#059669" : GRAY),
                          border: "none", borderRadius: 8, padding: "6px 10px", fontSize: 11, fontWeight: 700,
                          cursor: busyId === b.id ? "default" : "pointer", opacity: busyId === b.id ? 0.6 : 1,
                        }}>
                        {b.isVerified || b.eligibleForVerification ? <BadgeCheck size={13} /> : <Info size={13} />}
                        {b.isVerified ? "Verified" : (b.eligibleForVerification ? "Verify" : "Not eligible")}
                      </button>
                    </td>
                    <td style={{ padding: "14px 16px", fontSize: 11, color: GRAY }}>{kDay(b.createdAt)}</td>
                    <td style={{ padding: "14px 16px" }}>
                      <div style={{ display: "flex", gap: 10 }}>
                        {waLink(b.ownerPhone) && <a href={waLink(b.ownerPhone, bizMsg(b, f))} target="_blank" rel="noreferrer" title="WhatsApp" style={{ color: "#25D366", display: "flex" }}><MessageCircle size={18} /></a>}
                        {telLink(b.ownerPhone) && <a href={telLink(b.ownerPhone)} title="Call" style={{ color: NAVY, display: "flex" }}><Phone size={17} /></a>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filtered.length === 0 && <p style={{ textAlign: "center", padding: 40, color: GRAY }}>No businesses match.</p>}
          {filtered.length > PAGE && (
            <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 14, padding: 14, borderTop: "1px solid #F3F4F6" }}>
              <button disabled={page === 0} onClick={() => setPage(p => p - 1)} style={{ border: "none", background: "none", cursor: page === 0 ? "default" : "pointer", opacity: page === 0 ? 0.3 : 1, display: "flex" }}><ChevronLeft size={20} color={NAVY} /></button>
              <span style={{ fontSize: 13, color: "#374151" }}>Page {page + 1} of {pages}</span>
              <button disabled={page >= pages - 1} onClick={() => setPage(p => p + 1)} style={{ border: "none", background: "none", cursor: page >= pages - 1 ? "default" : "pointer", opacity: page >= pages - 1 ? 0.3 : 1, display: "flex" }}><ChevronRight size={20} color={NAVY} /></button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}