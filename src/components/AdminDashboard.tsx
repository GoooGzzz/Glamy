import { useEffect, useState, type FormEvent } from "react";

type AdminUser = { id: string; email: string | null; phone: string | null; full_name: string; platform_role: string };
type Overview = { counts: { customers: number; vendors: number; pendingVendors: number; products: number; pendingProducts: number; orders: number; pendingOrders: number; appointments: number; pendingAppointments: number }; recentOrders: { order_number: string; customer_name: string; total_minor: number; order_status: string; payment_status: string; created_at: string }[]; recentVendors: { display_name: string; status: string; created_at: string }[] };
const demo = { revenue: "86,450", orders: "142", partners: "31", customers: "1,284", conversion: "3.8%", fulfilment: "94.2%" };
async function api(url: string, init?: RequestInit) {
  const response = await fetch(url, { credentials: "same-origin", ...init, headers: { ...(init?.body ? { "Content-Type": "application/json" } : {}), ...init?.headers } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}
const sections = [
  ["overview", "Overview", "نظرة عامة", "◫"], ["orders", "Orders", "الطلبات", "▤"], ["vendors", "Partners", "الشركاء", "◇"],
  ["catalogue", "Catalogue", "الكتالوج", "▦"], ["appointments", "Appointments", "المواعيد", "◷"], ["customers", "Customers", "العميلات", "◎"],
  ["finance", "Finance", "المالية", "⌁"], ["settings", "Settings", "الإعدادات", "⚙"]
] as const;
export default function AdminDashboard() {
  const [language, setLanguage] = useState<"en"|"ar">("en");
  const [user, setUser] = useState<AdminUser|null>(null);
  const [overview, setOverview] = useState<Overview|null>(null);
  const [section, setSection] = useState("overview");
  const [identifier, setIdentifier] = useState("M.seraj");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const ar = language === "ar";
  const loadOverview = async () => { const data = await api("/api/admin/overview"); setOverview(data); };
  const verifySession = async () => {
    try { const data = await api("/api/auth/me"); if (data.user?.platform_role === "admin") { setUser(data.user); await loadOverview(); } }
    catch { /* Admin must sign in; no client-side role is trusted. */ }
  };
  useEffect(() => { void verifySession(); }, []);
  const login = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const data = await api("/api/auth/login", { method: "POST", body: JSON.stringify({ identifier, password }) });
      if (data.user?.platform_role !== "admin") { await api("/api/auth/logout", { method: "POST", body: "{}" }); throw new Error(ar ? "هذا الحساب لا يملك صلاحيات الإدارة." : "This account does not have administrator access."); }
      setUser(data.user); setPassword(""); await loadOverview();
    } catch (e) { setError(e instanceof Error ? e.message : "Sign-in failed"); }
    finally { setBusy(false); }
  };
  const logout = async () => { await api("/api/auth/logout", { method: "POST", body: "{}" }); setUser(null); setOverview(null); };
  const title = sections.find(x => x[0] === section)?.[ar ? 2 : 1] ?? "Overview";
  if (!user) return <main className="admin-login-shell" dir={ar ? "rtl" : "ltr"}>
    <div className="admin-login-art"><span className="admin-art-orbit orbit-one"/><span className="admin-art-orbit orbit-two"/><div className="admin-login-monogram">G<span>✳</span></div><div className="admin-art-caption">GLAMY / CONTROL ROOM<br/><small>THE BUSINESS OF BEAUTY</small></div></div>
    <section className="admin-login-card"><div className="admin-login-top"><a className="admin-brand" href="/">GLAMY<span>✳</span></a><button onClick={() => setLanguage(ar ? "en" : "ar")}>{ar ? "EN" : "عربي"}</button></div><span className="admin-eyebrow">PRIVATE ADMINISTRATION</span><h1>{ar ? "مرحباً بعودتك" : "Welcome back."}</h1><p>{ar ? "سجّل الدخول إلى مركز إدارة GLAMY." : "Sign in to your GLAMY operations centre."}</p><form onSubmit={login}><label>{ar ? "اسم المستخدم أو البريد الإلكتروني" : "Username or email"}<input value={identifier} onChange={e => setIdentifier(e.target.value)} autoComplete="username" required /></label><label>{ar ? "كلمة المرور" : "Password"}<input type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" required /></label>{error && <div className="admin-error" role="alert">{error}</div>}<button className="admin-submit" disabled={busy}>{busy ? (ar ? "جارٍ التحقق…" : "Verifying…") : (ar ? "دخول آمن" : "Secure sign in")}<span>↗</span></button></form><div className="admin-login-foot"><span>ENCRYPTED SESSION</span><span>GLAMY © 2026</span></div></section>
  </main>;
  const c = overview?.counts;
  const statCards = [
    ["Total orders", c?.orders ?? 0, "↗", "orders"], ["Registered customers", c?.customers ?? 0, "◎", "customers"],
    ["Active partners", c?.vendors ?? 0, "◇", "vendors"], ["Catalogue products", c?.products ?? 0, "▦", "catalogue"],
    ["Orders awaiting action", c?.pendingOrders ?? 0, "!", "orders"], ["Partner applications", c?.pendingVendors ?? 0, "◷", "vendors"],
  ];
  return <main className="admin-app" dir={ar ? "rtl" : "ltr"}>
    <aside className="admin-sidebar"><a href="/" className="admin-brand">GLAMY<span>✳</span><small>ADMINISTRATION</small></a><div className="admin-side-label">{ar ? "مساحة العمل" : "WORKSPACE"}</div><nav>{sections.map(([id,en,arabic,icon]) => <button key={id} className={section===id?"active":""} onClick={() => setSection(id)}><span>{icon}</span>{ar?arabic:en}{id==="orders"&&c?.pendingOrders ? <i>{c.pendingOrders}</i>:null}</button>)}</nav><div className="admin-sidebar-bottom"><div className="admin-avatar">{user.full_name.slice(0,1).toUpperCase()}</div><div><strong>{user.full_name}</strong><small>Platform administrator</small></div><button onClick={() => void logout()} aria-label="Sign out">↗</button></div></aside>
    <section className="admin-main"><header className="admin-topbar"><div><span className="admin-eyebrow">GLAMY / CONTROL ROOM</span><h1>{title}</h1></div><div className="admin-top-actions"><span className="admin-status"><i/> {ar ? "جلسة آمنة" : "Secure session"}</span><button onClick={() => setLanguage(ar?"en":"ar")}>{ar?"EN":"عربي"}</button><a href="/">View storefront ↗</a></div></header>
      <div className="admin-content">
        <div className="admin-welcome"><div><span>FRIDAY · BUSINESS OVERVIEW</span><h2>{ar?"مساحة الإدارة، برؤية كاملة.":"A clearer view of every moving part."}</h2><p>{ar?"إدارة العملاء والشركاء والطلبات والكتالوج من مركز واحد.":"Manage customers, partners, orders and the catalogue from one command centre."}</p></div><div className="admin-welcome-seal">G<span>✳</span><small>BEAUTY<br/>IN CONTROL</small></div></div>
        <div className="admin-demo-banner"><span>DEMO MODE</span><p>Illustrative scenario figures are fictional. Live database metrics below appear only after production D1 is configured.</p></div>
        <div className="admin-section-title"><div><span>01 / PERFORMANCE SNAPSHOT</span><h2>Business at a glance</h2></div><span>SCENARIO DATA · NOT LIVE</span></div>
        <div className="admin-kpi-grid">{Object.entries(demo).map(([key,value],i)=><article className="admin-kpi" key={key}><span>{["Illustrative gross sales","Sample orders","Sample partner stores","Sample customer accounts","Scenario conversion","Scenario fulfilment"][i]}</span><strong>{value}{i===0&&<small> EGP</small>}</strong><i>{["↗ 12.4%","↗ 8.1%","↗ 4 partners","↗ 16.2%","↗ 0.6 pts","↗ 2.3 pts"][i]}</i></article>)}</div>
        <div className="admin-section-title"><div><span>02 / CONNECTED OPERATIONS</span><h2>Live platform records</h2></div><button onClick={() => void loadOverview().catch(e=>setError(e.message))}>↻ Refresh data</button></div>
        {overview ? <div className="admin-kpi-grid live">{statCards.map(([label,value,icon])=><article className="admin-kpi" key={String(label)}><span>{label}</span><strong>{value}</strong><i>{icon} Database count</i></article>)}</div> : <div className="admin-empty-state"><strong>Production database not connected</strong><p>Connect and migrate Cloudflare D1 to populate real customers, orders, partners, catalogue and appointment records. The demo scenario above remains clearly separated from live data.</p></div>}
        <div className="admin-two-col"><section className="admin-panel"><div className="admin-panel-head"><div><span>03 / ORDER PIPELINE</span><h3>Recent orders</h3></div><button onClick={()=>setSection("orders")}>View all ↗</button></div>{overview?.recentOrders.length ? <div className="admin-table-wrap"><table><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th></tr></thead><tbody>{overview.recentOrders.map(o=><tr key={o.order_number}><td>{o.order_number}</td><td>{o.customer_name}</td><td>{(o.total_minor/100).toLocaleString("en-EG")} EGP</td><td><span className="admin-pill">{o.order_status}</span></td></tr>)}</tbody></table></div>:<p className="admin-empty-copy">No live order records yet. Sample scenario is not a real transaction.</p>}</section>
        <section className="admin-panel"><div className="admin-panel-head"><div><span>04 / PARTNER NETWORK</span><h3>Partner applications</h3></div><button onClick={()=>setSection("vendors")}>Manage ↗</button></div>{overview?.recentVendors.length ? overview.recentVendors.map((v,i)=><div className="admin-partner-row" key={v.display_name+i}><span className="admin-partner-mark">{v.display_name.slice(0,1)}</span><div><strong>{v.display_name}</strong><small>{new Date(v.created_at).toLocaleDateString()}</small></div><span className="admin-pill">{v.status}</span></div>):<p className="admin-empty-copy">Partner onboarding records will appear here when D1 is connected.</p>}</section></div>
        <div className="admin-footer-note">GLAMY ADMIN · ROLE-RESTRICTED API · FICTIONAL PREVIEW DATA IS LABELLED</div>
      </div>
    </section>
  </main>;
}
