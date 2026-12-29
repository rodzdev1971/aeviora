import { useEffect, useState } from "react";
import { CalendarDays } from "lucide-react";
import { Link } from "react-router-dom";
import { getLanguage } from "../i18n/language.js";
import { useLanguage } from "../i18n/useLanguage.js";
import { apiRequest } from "../util/api.js";
import { appointmentTime } from "../util/appointmentDisplay.js";

export default function UpcomingAppointments() {
  useLanguage();
  const language = getLanguage();
  const say = (en, es) => language === "es" ? es : en;
  const [zone] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone);
  const [appointments, setAppointments] = useState([]);
  const [status, setStatus] = useState("loading");
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/api/appointments/mine", { signal: controller.signal }).then((data) => {
      const now = Date.now();
      setAppointments(data.appointments.filter((slot) => slot.status === "booked" && new Date(slot.startsAt).getTime() > now)
        .sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt)));
      setStatus("ready");
    }).catch(() => { if (!controller.signal.aborted) setStatus("error"); });
    return () => controller.abort();
  }, [revision]);
  async function cancel(slot) {
    if (busy || !window.confirm(say("Cancel this appointment?", "¿Cancelar esta cita?"))) return;
    setBusy(true); setActionError(""); setMessage("");
    try {
      await apiRequest(`/api/appointments/providers/${slot.providerId}/slots/${slot._id}/cancel`, { method: "POST" });
      setAppointments((current) => current.filter((item) => item._id !== slot._id));
      setMessage(say("Appointment cancelled.", "Cita cancelada."));
    } catch (error) { setActionError(error.message); } finally { setBusy(false); }
  }
  const upcoming = appointments;
  return <section aria-labelledby="upcoming-appointments-heading" className="mb-7 rounded-3xl border-2 border-aeviora-gold bg-white p-5 shadow-md sm:p-7">
    <div className="flex items-start gap-4"><span className="rounded-2xl bg-aeviora-softSage p-3 text-aeviora-primary"><CalendarDays size={24} aria-hidden="true" /></span><div className="min-w-0 flex-1"><p className="text-xs font-semibold uppercase tracking-wider text-aeviora-primary">{say("Your care", "Tu atención")}</p><h2 id="upcoming-appointments-heading" className="mt-1 font-display text-2xl">{say("Upcoming appointments", "Próximas citas")}</h2></div></div>
    {status === "loading" ? <p role="status" className="mt-5 text-sm">{say("Loading your appointments…", "Cargando tus citas…")}</p> : status === "error" ? <div className="mt-5 text-sm" role="alert"><p>{say("Your appointments could not be loaded.", "No se pudieron cargar tus citas.")}</p><button type="button" className="mt-2 font-semibold text-aeviora-primary underline" onClick={() => { setStatus("loading"); setRevision((value) => value + 1); }}>{say("Try again", "Intentar de nuevo")}</button></div> : upcoming.length ? <>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2">{upcoming.slice(0, 4).map((slot) => <li key={slot._id} className="rounded-2xl bg-aeviora-ivory p-4"><p className="text-xs font-semibold uppercase tracking-wide text-aeviora-primary">{say("Confirmed appointment", "Cita confirmada")}</p><p className="mt-2 text-lg font-semibold">{appointmentTime(slot, zone, language)}</p><p className="mt-1 text-xs text-aeviora-slate">{zone}</p><div className="mt-4 flex flex-wrap gap-3"><Link to={`/appointments?rescheduleProvider=${encodeURIComponent(slot.providerId)}&rescheduleSlot=${encodeURIComponent(slot._id)}`} className="btn-primary">{say("Edit appointment", "Cambiar cita")}</Link><button type="button" disabled={busy} onClick={() => cancel(slot)} className="btn-outline disabled:opacity-50">{say("Cancel appointment", "Cancelar cita")}</button></div></li>)}</ul>
      {upcoming.length > 4 && <p className="mt-3 text-sm text-aeviora-slate">{say(`Showing 4 of ${upcoming.length} upcoming appointments.`, `Se muestran 4 de ${upcoming.length} próximas citas.`)}</p>}
      {upcoming.length > 4 && <Link to="/appointments" className="mt-3 inline-block font-semibold text-aeviora-primary underline">{say("View all appointments", "Ver todas las citas")}</Link>}
    </> : <div className="mt-5"><p className="text-sm text-aeviora-slate">{say("You have no upcoming appointments.", "No tienes próximas citas.")}</p><Link to="/appointments" className="btn-outline mt-4 inline-flex">{say("Book an appointment", "Reservar una cita")}</Link></div>}
    {actionError && <p role="alert" className="mt-4 text-sm text-red-700">{actionError}</p>}{message && <p role="status" className="mt-4 text-sm text-aeviora-primary">{message}</p>}
  </section>;
}
