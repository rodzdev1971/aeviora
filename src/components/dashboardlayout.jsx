import { t } from "../i18n/language.js";
import { useLanguage } from "../i18n/useLanguage.js";
import { apiRequest } from "../util/api";
import { Link, useNavigate, Outlet, useOutletContext } from "react-router-dom";
import {
  LayoutDashboard,
  User,
  LogOut,
  ShieldCheck,
  Mail,
  Users,
  CreditCard,
  CalendarDays,
  ChartNoAxesCombined,
  Gift,
} from "lucide-react";

export default function DashboardLayout() {
  useLanguage();
  const navigate = useNavigate();
  const { user } = useOutletContext();

  async function logout() {
    try {
      await apiRequest("/api/auth/logout", { method: "POST" });
      navigate("/login");
    } catch { alert(t("Unable to sign out. Please try again.")); }
  }

  // async function logout() {
  //   await fetch("http://localhost:5000/api/auth/logout", {
  //     method: "POST",
  //     credentials: "include",
  //   });
  
  //   navigate("/login");
  // }

  const links = [
    ...(user?.role === "provider" ? [{ label: "Provider workspace", href: "/provider", icon: <CalendarDays size={18} /> }] : []),
    { label: "Dashboard", href: "/dashboard", icon: <LayoutDashboard size={18} /> },
    { label: "Appointments", href: "/appointments", icon: <CalendarDays size={18} /> },
    { label: "Profile", href: "/profile", icon: <User size={18} /> },
    { label: "Membership plans", href: "/memberships", icon: <CreditCard size={18} aria-hidden="true" /> },
    { label: "Referral rewards", href: "/referrals", icon: <Gift size={18} aria-hidden="true" /> },
    ...(["admin", "provider"].includes(user?.role)
      ? [{ label: "Patient & User Directory", href: "/directory", icon: <Users size={18} aria-hidden="true" /> }]
      : []),
    ...(user?.role === "admin"
      ? [
          { label: "Admin", href: "/admin", icon: <ShieldCheck size={18} /> },
          { label: "Metrics & notifications", href: "/admin/metrics", icon: <ChartNoAxesCombined size={18} aria-hidden="true" /> },
          { label: "Providers & appointments", href: "/admin/appointments", icon: <CalendarDays size={18} /> },
          { label: "Membership payments", href: "/admin/payments", icon: <CreditCard size={18} /> },
          { label: "Affiliates & referral coupons", href: "/admin/referrals", icon: <Gift size={18} aria-hidden="true" /> },
          { label: "Email manager", href: "/admin/email-templates", icon: <Mail size={18} aria-hidden="true" /> },
          { label: "Benefits", href: "/admin/benefits", icon: <ShieldCheck size={18} /> },
          { label: "Fee catalogs", href: "/admin/fees", icon: <ShieldCheck size={18} /> },
          { label: "Therapy starting prices", href: "/admin/therapy-prices", icon: <CreditCard size={18} /> },
          { label: "Appointment pricing", href: "/admin/appointment-pricing", icon: <CreditCard size={18} /> },
          { label: "Manage memberships", href: "/admin/memberships", icon: <ShieldCheck size={18} /> },
        ]
      : []),
  ];

  return (
    <div className="min-h-screen bg-aeviora-cream">
    <div className="grid min-h-screen grid-cols-1 md:grid-cols-[260px_1fr]">

      {/* <!-- Left Aside Menu --> */}
      <aside className="bg-aeviora-black text-white md:sticky md:top-0 md:h-screen md:overflow-y-auto md:overscroll-contain">
        <div className="p-4">
        <Link to="/dashboard" className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-aeviora-gold text-xl font-bold text-aeviora-gold">{t("A")}</div>
          <div>
            <p className="font-display text-xl">{t("Aeviora")}</p>
            <p className="text-xs uppercase tracking-[0.2em] text-aeviora-gold">{t("Wellness Portal")}</p>
          </div>
        </Link>

          <nav className="flex gap-2 overflow-x-auto md:flex-col md:overflow-visible">
          {links.map((link) => (
            <Link
              key={link.href}
              to={link.href}
              className="flex items-center gap-3 rounded-2xl px-4 py-4 text-sm text-gray-200 hover:bg-white/10 hover:text-aeviora-gold"
            >
              {t(link.icon)}
              {t(link.label)}
            </Link>
          ))}
          </nav>
          <div className="mt-4 md:mt-auto">
            <div className="mb-4 rounded-2xl border border-aeviora-gold/30 p-4">
              <ShieldCheck className="mb-2 text-aeviora-gold" size={20} />
              <p className="text-xs text-gray-300">{t("Clinical information stays with your authorized healthcare portals.")}</p>
            </div>

            <button
              onClick={logout}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white/10 px-4 py-3 text-sm hover:bg-white/20"
            >
              <LogOut size={18} />{t("Logout")}</button>
          </div>
        </div>
      </aside>

      {/* <!-- Right Content Area --> */}
      <main className="min-w-0 p-4 md:p-8">
        {/* <div className="rounded-2xl bg-white p-2 shadow-sm">
          <div>
              <p className="text-xs uppercase tracking-[0.25em] text-aeviora-gold">
                Patient Portal
              </p>
              <h1 className="font-display text-2xl">Welcome back</h1>
          </div>
        </div> */}
        <div className=''>
          <Outlet context={{ user }} />
        </div>
      </main>
      {/* <div className=''>
        <Outlet />
      </div> */}
    </div>
  </div>
  );
}
