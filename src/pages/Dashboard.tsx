import React, { useEffect, useState } from "react";
import { Store, CreditCard, Users, Wallet, BarChart3, Zap, Bell, Handshake } from "lucide-react";
import { Link } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { adminApi } from "../api/admin";
import Attention from "../components/Attention";
import { flags, loginMap, kDay, lastNDays } from "../utils/biz";
import { effectivePlan } from "../utils/plans";

const TEAL = "#1DAA8A";
const NAVY = "#1B2A5A";
const GOLD = "#D4860A";
const PURPLE = "#8B5CF6";
const GRAY = "#9CA3AF";

interface Stats {
  totalBusinesses: number;
  activeSubscriptions: number;
  totalUsers: number;
  totalAgents: number;
  newBusinessesToday: number;
  newBusinessesThisMonth: number;
  totalRevenueThisMonth: number;
  totalRevenueAllTime: number;
  ibanzePlanCount: number;
  iteramberePlanCount: number;
  inkungaPlanCount: number;
  trialCount: number;
  expiredCount: number;
  payingBusinesses: number;
}

function StatCard({ icon, label, value, sub, color }: any) {
  return (
    <div style={{ background: "#fff", borderRadius: 14, padding: 24, boxShadow: "0 2px 8px rgba(0,0,0,0.06)", borderLeft: `4px solid ${color}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <p style={{ margin: 0, fontSize: 12, color: GRAY, fontWeight: 700, letterSpacing: 0.5 }}>{label}</p>
          <p style={{ margin: "8px 0 4px", fontSize: 28, fontWeight: 900, color: NAVY }}>{value}</p>
          {sub && <p style={{ margin: 0, fontSize: 12, color: "#6B7280" }}>{sub}</p>}
        </div>
        <div style={{ width: 44, height: 44, borderRadius: 12, background: color + "15", display: "flex", alignItems: "center", justifyContent: "center" }}>
          {icon}
        </div>
      </div>
    </div>
  );
}

function PlanBar({ label, count, total, color }: any) {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
        <span style={{ fontSize: 13, fontWeight: 700, color: NAVY }}>{label}</span>
        <span style={{ fontSize: 13, color: "#6B7280" }}>{count} businesses</span>
      </div>
      <div style={{ background: "#F3F4F6", borderRadius: 8, height: 10 }}>
        <div style={{ width: `${pct}%`, background: color, borderRadius: 8, height: 10, transition: "width 0.5s" }} />
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [biz, setBiz] = useState<any[]>([]);
  const [planList, setPlanList] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);

  useEffect(() => {
    Promise.all([
      adminApi.getDashboard(),
      adminApi.getBusinesses().catch(() => ({ data: [] })),
      adminApi.getPlans().catch(() => ({ data: [] })),
      adminApi.getUsers().catch(() => ({ data: [] })),
    ]).then(([res, bz, pl, us]: any[]) => { setStats(res.data); setBiz(bz.data || []); setPlanList(pl.data || []); setUsers(us.data || []); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ textAlign: "center", padding: 60, color: GRAY, fontSize: 16 }}>Loading dashboard...</div>;
  if (!stats) return <div style={{ textAlign: "center", padding: 60, color: "#EF4444" }}>Failed to load stats.</div>;

  const eff: any = { ubuntu: 0, ibanze: 0, iterambere: 0, inkunga: 0 };
  biz.forEach((b: any) => { eff[effectivePlan(b.planKey, b.subscriptionStatus)]++; });
  const totalPlans = Math.max(1, eff.ubuntu + eff.ibanze + eff.iterambere + eff.inkunga);
  const priceOf = (k: string, d: number) => { const p = planList.find((x: any) => x.key === k); return (p ? p.priceMonthly : d).toLocaleString(); };

  const logins = loginMap(users);
  const F = biz.map(b => ({ b, f: flags(b, logins) }));
  const sold = F.filter(x => x.f.sold).length, paid = F.filter(x => x.f.paid).length;
  const days = lastNDays(30), perDay: Record<string, number> = {};
  biz.forEach(b => { const d = kDay(b.createdAt); if (d) perDay[d] = (perDay[d] || 0) + 1; });
  const daily = days.map(d => ({ d: d.slice(5), n: perDay[d] || 0 }));
  const last7 = days.slice(-7).reduce((a, d) => a + (perDay[d] || 0), 0);
  const toItem = (x: any, note: string) => ({ id: x.b.id, name: x.b.name, owner: x.b.ownerName || "", phone: x.b.ownerPhone || "", note });
  const pendingL = F.filter(x => x.f.pending), neverL = F.filter(x => x.f.neverSold && !x.f.pending), quietL = F.filter(x => x.f.quiet);
  const pct = (n: number) => biz.length ? Math.round((n / biz.length) * 100) : 0;

  const quickActions = [
    { label: "View All Businesses", desc: "See all registered businesses", icon: <Store size={20} color={TEAL} />, color: TEAL, path: "/businesses" },
    { label: "Manage Subscriptions", desc: "Activate, change or cancel plans", icon: <CreditCard size={20} color={NAVY} />, color: NAVY, path: "/subscriptions" },
    { label: "Send Notification", desc: "Push notification to all users", icon: <Bell size={20} color={GOLD} />, color: GOLD, path: "/notifications" },
    { label: "View Agents", desc: "Monitor agent performance", icon: <Handshake size={20} color={PURPLE} />, color: PURPLE, path: "/agents" },
  ];

  return (
    <div>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 26, fontWeight: 900, color: NAVY, margin: 0 }}>Dashboard</h1>
        <p style={{ color: GRAY, margin: "4px 0 0", fontSize: 14 }}>Trackly platform overview &middot; {new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 20, marginBottom: 28 }}>
        <StatCard icon={<Store size={22} color={TEAL} />} label="TOTAL BUSINESSES" value={stats.totalBusinesses} sub={`+${stats.newBusinessesToday} today`} color={TEAL} />
        <StatCard icon={<CreditCard size={22} color={NAVY} />} label="ACTIVE SUBSCRIPTIONS" value={stats.activeSubscriptions} sub={`${eff.ubuntu} on free Ubuntu`} color={NAVY} />
        <StatCard icon={<Users size={22} color={GOLD} />} label="TOTAL USERS" value={stats.totalUsers} sub={`${stats.totalAgents} agents`} color={GOLD} />
        <StatCard icon={<Wallet size={22} color={PURPLE} />} label="REVENUE THIS MONTH (PAID)" value={`${stats.totalRevenueThisMonth.toLocaleString()} RWF`} sub={`All time: ${stats.totalRevenueAllTime.toLocaleString()} RWF \u00b7 ${stats.payingBusinesses ?? 0} paying`} color={PURPLE} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(320px,1fr))", gap: 20, marginBottom: 28 }}>
        <div style={{ background: "#fff", borderRadius: 14, padding: 24, boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}>
          <h2 style={{ fontSize: 16, fontWeight: 800, color: NAVY, margin: "0 0 4px" }}>New businesses, last 30 days</h2>
          <p style={{ margin: "0 0 12px", fontSize: 12, color: GRAY }}>{last7} in the last 7 days</p>
          <ResponsiveContainer width="100%" height={190}>
            <BarChart data={daily}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
              <XAxis dataKey="d" tick={{ fontSize: 10 }} interval={4} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} width={28} />
              <Tooltip formatter={(v: any) => [v, "Signups"]} />
              <Bar dataKey="n" fill={TEAL} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div style={{ background: "#fff", borderRadius: 14, padding: 24, boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}>
          <h2 style={{ fontSize: 16, fontWeight: 800, color: NAVY, margin: "0 0 4px" }}>Activation funnel</h2>
          <p style={{ margin: "0 0 18px", fontSize: 12, color: GRAY }}>How many signups become sellers and payers</p>
          <PlanBar label={`Signed up (${biz.length})`} count={biz.length} total={Math.max(1, biz.length)} color="#94A3B8" />
          <PlanBar label={`Sold at least once (${pct(sold)}%)`} count={sold} total={Math.max(1, biz.length)} color={TEAL} />
          <PlanBar label={`On a paid plan (${pct(paid)}%)`} count={paid} total={Math.max(1, biz.length)} color={GOLD} />
        </div>
      </div>

      <h2 style={{ fontSize: 16, fontWeight: 800, color: NAVY, margin: "0 0 12px" }}>Needs attention</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 20, marginBottom: 28 }}>
        <Attention title="Pending payment" color={GOLD} total={pendingL.length} to="/businesses?filter=pending" items={pendingL.slice(0, 5).map(x => toItem(x, "payment not completed"))}
          wa={i => `Hello ${i.owner.split(" ")[0]}, this is Trackly. Your plan payment is still pending. You can start small at 3,000 RWF to unlock more features. Need help? Call 0785004175.`} />
        <Attention title="Signed up, never sold" color={PURPLE} total={neverL.length} to="/businesses?filter=never" items={neverL.slice(0, 5).map(x => toItem(x, `joined ${x.f.ageDays}d ago`))}
          wa={i => `Hello ${i.owner.split(" ")[0]}, this is Trackly. Record your first sale in seconds: tap "Gurisha byihuse", type what you sold and the amount. Need help? Call 0785004175.`} />
        <Attention title="Quiet for 7+ days" color="#EF4444" total={quietL.length} to="/businesses?filter=quiet" items={quietL.slice(0, 5).map(x => toItem(x, `last login ${x.f.loginDays}d ago`))}
          wa={i => `Hello ${i.owner.split(" ")[0]}, this is Trackly. We have not seen you for a while. Is everything fine? Call 0785004175 or email support@ivanexo.com and we will help.`} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(320px,1fr))", gap: 20 }}>
        <div style={{ background: "#fff", borderRadius: 14, padding: 24, boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}>
          <h2 style={{ fontSize: 16, fontWeight: 800, color: NAVY, margin: "0 0 20px", display: "flex", alignItems: "center", gap: 8 }}>
            <BarChart3 size={18} color={NAVY} /> Subscription Plans
          </h2>
          <PlanBar label="Ubuntu (Free)" count={eff.ubuntu} total={totalPlans} color="#94A3B8" />
          <PlanBar label={`Ibanze (${priceOf("ibanze", 3000)} RWF/mo)`} count={eff.ibanze} total={totalPlans} color={TEAL} />
          <PlanBar label={`Iterambere (${priceOf("iterambere", 6000)} RWF/mo)`} count={eff.iterambere} total={totalPlans} color={NAVY} />
          <PlanBar label={`Agaciro (${priceOf("inkunga", 10000)} RWF/mo)`} count={eff.inkunga} total={totalPlans} color={GOLD} />
          <div style={{ marginTop: 20, padding: 16, background: "#F9FAFB", borderRadius: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ fontSize: 13, color: "#6B7280" }}>Expired / Past Due</span>
              <span style={{ fontSize: 13, fontWeight: 700, color: "#EF4444" }}>{stats.expiredCount}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8 }}>
              <span style={{ fontSize: 13, color: "#6B7280" }}>New this month</span>
              <span style={{ fontSize: 13, fontWeight: 700, color: TEAL }}>{stats.newBusinessesThisMonth}</span>
            </div>
          </div>
        </div>

        <div style={{ background: "#fff", borderRadius: 14, padding: 24, boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}>
          <h2 style={{ fontSize: 16, fontWeight: 800, color: NAVY, margin: "0 0 20px", display: "flex", alignItems: "center", gap: 8 }}>
            <Zap size={18} color={NAVY} /> Quick Actions
          </h2>
          {quickActions.map(a => (
            <Link key={a.path} to={a.path} style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 14px", borderRadius: 10, marginBottom: 8, background: "#F9FAFB", textDecoration: "none", border: "1px solid #E5E7EB" }}>
              <div style={{ width: 40, height: 40, background: a.color + "18", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center" }}>{a.icon}</div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: NAVY }}>{a.label}</div>
                <div style={{ fontSize: 11, color: GRAY }}>{a.desc}</div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}