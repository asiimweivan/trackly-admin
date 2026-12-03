// Trackly lifecycle messaging job.
// Reads businesses/users from the admin API, decides who needs which message, sends it
// through /admin/notifications/send (push or e-mail), and remembers what it sent.
// Safe by default: DRY_RUN=true only prints what it WOULD send.
import fs from "node:fs";
import path from "node:path";
import { MESSAGES, FOOTER } from "./messages.mjs";

const API_BASE = process.env.API_BASE || "https://trackly-backend-1.onrender.com/api/v1";
const PHONE = process.env.ADMIN_PHONE;
const PASSWORD = process.env.ADMIN_PASSWORD;
const DRY_RUN = (process.env.DRY_RUN ?? "true").toLowerCase() !== "false";
const STATE_FILE = process.env.STATE_FILE || ".lifecycle/state.json";
const MAX_SEND = Number(process.env.MAX_SEND || 30);
const NOW = process.env.LC_NOW ? new Date(process.env.LC_NOW) : new Date();
const OWN_PHONES = (process.env.SKIP_PHONES || "+250785004175,0785004175").split(",").map(s => s.trim());

const H = 3600e3, D = 24 * H;
const COOLDOWN = 3 * D;          // at most one message per business every 3 days
const MAX_UNANSWERED = 3;        // stop after 3 messages with no sign of activity
const PAYMENT_WORDS = /(pay|plan|upgrade|renew|subscri|price|rwf|momo|airtel|iterambere|agaciro|ibanze|inkunga)/i;

const log = (...a) => console.log(...a);
const ms = v => (v ? new Date(v).getTime() : 0) || 0;
const normPhone = p => String(p || "").replace(/\D/g, "").replace(/^250/, "0");

async function api(method, url, body, token, tries = 4) {
  for (let i = 1; i <= tries; i++) {
    try {
      const r = await fetch(API_BASE + url, {
        method,
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(60000),   // never hang on a sleeping backend
      });
      if (r.status === 401 || r.status === 403) throw Object.assign(new Error("auth " + r.status), { fatal: true });
      if (!r.ok) throw new Error(method + " " + url + " -> " + r.status + " " + (await r.text()).slice(0, 200));
      const t = await r.text();
      return t ? JSON.parse(t) : {};
    } catch (e) {
      if (e.fatal || i === tries) throw e;
      await new Promise(res => setTimeout(res, 15000 * i)); // Render free tier can take a minute to wake up
    }
  }
}
const list = r => (Array.isArray(r) ? r : r?.content || r?.data || []);

function kigaliParts(d) {
  const f = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Kigali", hour: "2-digit", weekday: "short", hour12: false }).formatToParts(d);
  return { hour: Number(f.find(p => p.type === "hour").value) % 24, weekday: f.find(p => p.type === "weekday").value };
}

function loadState() {
  try { return JSON.parse(fs.readFileSync(STATE_FILE, "utf8")); } catch { return { biz: {}, runs: 0 }; }
}
function saveState(s) {
  fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
  fs.writeFileSync(STATE_FILE, JSON.stringify(s, null, 1));
}
// Optional: LANGS_JSON = {"0788000000":"en","0781111111":"fr"} (phone in local format). Default is rw.
// Keep it in a GitHub secret, never in the repo: the repo is public.
function languages() {
  try { return JSON.parse(process.env.LANGS_JSON || "{}"); } catch { return {}; }
}
const PUBLIC_LOG = process.env.GITHUB_ACTIONS === "true";   // public repo: never print names or phones

const TITLES = new Set(["dr", "dr.", "mr", "mr.", "mrs", "mrs.", "ms", "ms.", "eng", "eng.", "prof", "prof."]);
const cap = w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
const FRIEND = { rw: "nshuti", en: "friend", fr: "cher client" };
// Rwandan names are often "SURNAME Firstname": prefer the first word that is not ALL CAPS.
function firstName(full, lang) {
  const t = String(full || "").trim().split(/\s+/).filter(w => w && !TITLES.has(w.toLowerCase()));
  if (!t.length) return FRIEND[lang] || FRIEND.rw;
  const mixed = t.find(w => w.length > 1 && w !== w.toUpperCase());
  if (mixed) return cap(mixed);
  return cap(t.length > 1 && t[1].length > 2 ? t[1] : t[0]);
}

function render(key, lang, vars) {
  const m = MESSAGES[key];
  const t = m[lang] || m.rw;
  const f = x => x.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ""));
  let channel = m.channel;
  const title = f(t.title), body = f(t.body) + " " + (FOOTER[lang] || FOOTER.rw);
  if (channel === "push" && PAYMENT_WORDS.test(title + " " + body)) channel = "email";
  return { title, body, channel };
}

function decide(b, st, now, lastActive, weekly) {
  const sales = Number(b.totalSales || 0);
  const age = now - ms(b.createdAt);
  const idle = now - lastActive;
  const sent = st.sent || {};
  const since = k => (sent[k] ? now - sent[k] : Infinity);
  const status = String(b.subscriptionStatus || "");

  if (status === "pending_payment") {
    st.pendingSince = st.pendingSince || now;
    const p = now - st.pendingSince;
    if (p >= 1 * D && since("pending") > 3 * D && (st.pendingCount || 0) < 2) return "pending";
  } else st.pendingSince = null;

  const paying = status === "active" && !["ubuntu", "free", "none", ""].includes(String(b.planKey || "").toLowerCase());
  if (paying) return weekly && sales > 0 ? "weekly" : null;

  if (st.prevSales === 0 && sales >= 1 && !sent.firstSale) return "firstSale";
  if (sales === 0 && age >= 1 * H && age < 3 * D && !sent.welcome) return "welcome";
  if (weekly && st.weekSales != null && sales > st.weekSales) return "weekly";
  if (sales >= 1 && idle >= 30 * D && since("quiet30") > 30 * D) return "quiet30";
  if (sales >= 1 && idle >= 7 * D && idle < 30 * D && since("quiet7") > 7 * D) return "quiet7";
  if (sales >= 1 && sales <= 2 && idle >= 3 * D && idle < 7 * D && since("quiet3") > 7 * D) return "quiet3";
  return null;
}

async function main() {
  if (!PHONE || !PASSWORD) throw new Error("Set ADMIN_PHONE and ADMIN_PASSWORD");
  const now = NOW.getTime();
  const { hour, weekday } = kigaliParts(NOW);
  const quiet = hour < 8 || hour >= 20;
  const weekly = weekday === "Sun" && hour >= 17 && hour < 19;

  const login = await api("POST", "/auth/login", { phone: PHONE, password: PASSWORD });
  const token = login.accessToken;
  if (!token) throw new Error("login failed: no accessToken");
  const businesses = list(await api("GET", "/admin/businesses", null, token));
  const users = list(await api("GET", "/admin/users", null, token));
  const loginByPhone = new Map(users.map(u => [normPhone(u.phone), ms(u.lastLoginAt)]));
  const langs = languages();

  const state = loadState();
  state.runs = (state.runs || 0) + 1;
  let sentCount = 0;
  const plan = [];

  for (const b of businesses) {
    const phone = normPhone(b.ownerPhone);
    if (OWN_PHONES.some(p => normPhone(p) === phone)) continue;
    const st = (state.biz[b.id] = state.biz[b.id] || { sent: {}, unanswered: 0 });
    const sales = Number(b.totalSales || 0);

    if (st.prevSales != null && sales > st.prevSales) st.lastSaleAt = now;
    const lastActive = Math.max(ms(b.createdAt), ms(st.lastSaleAt), loginByPhone.get(phone) || 0);
    if (st.lastMsgAt && lastActive > st.lastMsgAt) st.unanswered = 0;   // they came back after our message

    let key = null;
    key = decide(b, st, now, lastActive, weekly);
    if (weekly && !st.weekAt) st.weekAt = now;

    const blocked =
      !key ||
      quiet ||
      sentCount >= MAX_SEND ||
      (st.lastMsgAt && now - st.lastMsgAt < COOLDOWN && key !== "firstSale") ||
      (st.unanswered >= MAX_UNANSWERED && key !== "pending");

    if (key && !blocked) {
      const lang = langs[phone] || langs[b.ownerPhone] || "rw";
      const first = firstName(b.ownerName, lang);
      const wkSales = Math.max(0, sales - (st.weekSales ?? sales));
      const wkRev = Math.max(0, Number(b.totalRevenue || 0) - (st.weekRevenue ?? Number(b.totalRevenue || 0)));
      const msg = render(key, lang, { name: first, amount: wkRev.toLocaleString("en-US").replace(/,/g, "."), count: wkSales });
      if (key === "weekly" && wkSales === 0) { /* nothing sold this week */ }
      else {
        plan.push({ id: b.id, business: b.name, phone: b.ownerPhone, rule: key, lang, channel: msg.channel });
        if (!DRY_RUN) {
          try {
            await api("POST", "/admin/notifications/send",
              { title: msg.title, body: msg.body, targetType: "business", targetValue: b.id, channel: msg.channel }, token, 2);
            st.sent[key] = now; st.lastMsgAt = now; st.unanswered = (st.unanswered || 0) + 1; sentCount++;
            if (key === "pending") st.pendingCount = (st.pendingCount || 0) + 1;
          } catch (e) { log("SEND FAILED", PUBLIC_LOG ? "id.." + String(b.id).slice(-4) : b.name, e.message); }
        } else sentCount++;
      }
    }
    if (weekly) { st.weekSales = sales; st.weekRevenue = Number(b.totalRevenue || 0); }
    st.prevSales = sales;
  }

  log(`${NOW.toISOString()} dryRun=${DRY_RUN} quiet=${quiet} weekly=${weekly} businesses=${businesses.length} messages=${plan.length}`);
  for (const p of plan) log(PUBLIC_LOG
    ? ` - ${p.rule.padEnd(9)} ${p.channel.padEnd(5)} ${p.lang} id..${String(p.id).slice(-4)}`
    : ` - ${p.rule.padEnd(9)} ${p.channel.padEnd(5)} ${p.lang} ${p.business} (${p.phone})`);
  if (!DRY_RUN || process.env.SAVE_STATE_ON_DRY === "true") saveState(state);
  else log("(dry run: state not saved)");
}

main().catch(e => { console.error("FAILED:", e.message); process.exit(1); });