import { useEffect, useState } from "react";
import { CalendarDays, MapPin, Video } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { apiRequest } from "../util/api.js";
import { useLanguage } from "../i18n/useLanguage.js";
import { getLanguage } from "../i18n/language.js";
import { appointmentTime, appointmentDate, appointmentClock, scheduleRange } from "../util/appointmentDisplay.js";
import { US_STATES } from "../../shared/usStates.js";
import { therapyMedications } from "../util/therapyResearch.js";

export default function Appointments() {
  useLanguage();
  const language = getLanguage();
  const say = (en, es) => language === "es" ? es : en;
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const rescheduleProvider = searchParams.get("rescheduleProvider");
  const rescheduleSlot = searchParams.get("rescheduleSlot");
  const rescheduling = Boolean(rescheduleProvider || rescheduleSlot);
  const topicId = searchParams.get("topic");
  const medicationId = searchParams.get("medication");
  const hasMedication = Boolean(topicId || medicationId);
  const medication = (therapyMedications[topicId] || []).find((item) => item.id === medicationId);
  const [pricing, setPricing] = useState({ loading: true, consultationCents: null, medicationCents: null, failed: false });
  useEffect(() => {
    const controller = new AbortController();
    Promise.all([apiRequest("/api/appointment-pricing", { signal: controller.signal }), ...(hasMedication ? [apiRequest("/api/therapy-prices", { signal: controller.signal })] : [])])
      .then(([consultation, products]) => {
        const product = products?.prices.find((item) => item.topicId === topicId && item.medicationId === medicationId);
        setPricing({ loading: false, consultationCents: consultation.consultationCents, medicationCents: product?.priceCents ?? null, failed: false });
      }).catch(() => { if (!controller.signal.aborted) setPricing({ loading: false, consultationCents: null, medicationCents: null, failed: true }); });
    return () => controller.abort();
  }, [topicId, medicationId, hasMedication]);
  const money = (cents) => new Intl.NumberFormat(language === "es" ? "es-US" : "en-US", { style: "currency", currency: "USD" }).format(cents / 100);
  const [zone] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone);
  const [date, setDate] = useState("");
  const [dates, setDates] = useState([]);
  const [datesLoading, setDatesLoading] = useState(false);
  const [providers, setProviders] = useState([]);
  const [providerId, setProviderId] = useState("");
  const [slots, setSlots] = useState([]);
  const [mine, setMine] = useState([]);
  const [mode, setMode] = useState("");
  const [patientState, setPatientState] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState(null);
  const [revision, setRevision] = useState(0);
  const original = mine.find((item) => item.providerId === rescheduleProvider && item._id === rescheduleSlot && item.status === "booked");
  const selectedDate = dates.some((item) => item.date === date) ? date : "";
  useEffect(() => {
    const controller = new AbortController();
    Promise.all([apiRequest("/api/appointments/providers", { signal: controller.signal }), apiRequest("/api/appointments/mine", { signal: controller.signal })])
      .then(([list, appointments]) => { setProviders(list.providers); setMine(appointments.appointments); setLoadFailed(false); setLoading(false); })
      .catch((failure) => { if (!controller.signal.aborted) { setError(failure.message); setLoadFailed(true); setLoading(false); } });
    return () => controller.abort();
  }, [revision]);
  useEffect(() => {
    if (!providerId) return;
    const controller = new AbortController();
    const query = new URLSearchParams({ timeZone: zone, ...(mode ? { mode } : {}) });
    apiRequest(`/api/appointments/providers/${providerId}/available-dates?${query}`, { signal: controller.signal })
      .then((data) => { if (!controller.signal.aborted) { setDates(data.dates); setDatesLoading(false); } })
      .catch((failure) => { if (!controller.signal.aborted) { setDates([]); setError(failure.message); setDatesLoading(false); } });
    return () => controller.abort();
  }, [providerId, mode, zone, revision]);
  useEffect(() => {
    if (!providerId || !selectedDate) return;
    const controller = new AbortController();
    Promise.resolve().then(() => {
      const query = scheduleRange(selectedDate, zone, 1);
      return apiRequest(`/api/appointments/providers/${providerId}/slots?${query}`, { signal: controller.signal });
    })
      .then((data) => { if (!controller.signal.aborted) { setSlots(data.slots); setSlotsLoading(false); } })
      .catch((failure) => { if (!controller.signal.aborted) { setError(failure.message); setSlotsLoading(false); } });
    return () => controller.abort();
  }, [providerId, selectedDate, zone, revision]);
  const provider = providers.find((item) => item._id === providerId);
  const eligibleProviders = providers.filter((item) => item.active && item.authorizedStates?.includes(patientState));
  const available = selectedDate ? slots.filter((slot) => !mode || slot.mode === mode) : [];
  function refresh(preserveError = false) { if (!preserveError) setError(""); setLoading(true); setSlots([]); setDatesLoading(Boolean(providerId)); setSlotsLoading(Boolean(providerId && selectedDate)); setSelected(null); setRevision((value) => value + 1); }
  function editAppointment(slot) {
    setError(""); setMessage(""); setSelected(null);
    setSearchParams((current) => { const next = new URLSearchParams(current); next.set("rescheduleProvider", slot.providerId); next.set("rescheduleSlot", slot._id); return next; });
  }
  function stopEditing() {
    setSelected(null);
    setSearchParams((current) => { const next = new URLSearchParams(current); next.delete("rescheduleProvider"); next.delete("rescheduleSlot"); return next; });
  }
  async function action(slot, operation) {
    if (busy) return;
    if (operation === "cancel" && !window.confirm(say("Cancel this appointment?", "¿Cancelar esta cita?"))) return;
    if (operation === "book" && rescheduling && !original) { setError(say("The original appointment is no longer available to change. Refresh and review your appointments.", "La cita original ya no está disponible para cambiar. Actualiza y revisa tus citas.")); return; }
    setBusy(true); setError(""); setMessage("");
    try {
      let cancellationFailed = false;
      await apiRequest(`/api/appointments/providers/${slot.providerId}/slots/${slot._id}/${operation}`, {
        method: "POST", ...(operation === "book" ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify({ patientState }) } : {}),
      });
      if (operation === "book" && rescheduling) {
        try {
          await apiRequest(`/api/appointments/providers/${original.providerId}/slots/${original._id}/cancel`, { method: "POST" });
          setMessage(say("Your new appointment is confirmed and the previous appointment was cancelled.", "Tu nueva cita está confirmada y la cita anterior fue cancelada."));
        } catch {
          cancellationFailed = true;
          setError(say("Your new appointment is confirmed, but the previous appointment could not be cancelled. Review both appointments below and cancel the previous one or contact the office.", "Tu nueva cita está confirmada, pero no se pudo cancelar la cita anterior. Revisa ambas citas abajo y cancela la anterior o contacta a la oficina."));
        }
        navigate("/appointments", { replace: true });
      } else {
        if (operation === "cancel" && original?._id === slot._id && original?.providerId === slot.providerId) stopEditing();
        setMessage(operation === "book" ? say("Your appointment is confirmed. See the details below.", "Tu cita está confirmada. Consulta los detalles a continuación.") : say("Appointment cancelled.", "Cita cancelada."));
      }
      refresh(cancellationFailed);
    } catch (failure) { setError(failure.message); setSelected(null); setLoading(true); setSlots([]); setDatesLoading(Boolean(providerId)); setSlotsLoading(Boolean(providerId && selectedDate)); setRevision((value) => value + 1); }
    finally { setBusy(false); }
  }
  const status = (slot) => slot.status === "cancelled" ? say("Cancelled", "Cancelada") : new Date(slot.endsAt) < new Date() ? say("Past appointment", "Cita pasada") : say("Confirmed", "Confirmada");
  const upcoming = mine.filter((slot) => slot.status === "booked" && new Date(slot.endsAt) > new Date());
  const history = mine.filter((slot) => !upcoming.includes(slot));
  function appointmentCard(slot) {
    const canChange = slot.status === "booked" && new Date(slot.startsAt) > new Date();
    return <article key={slot._id} className="card"><div className="flex flex-wrap justify-between gap-3"><h3 className="font-semibold">{slot.providerName}</h3><span className="text-sm font-semibold">{status(slot)}</span></div><p className="mt-2">{appointmentTime(slot, zone, language)} ({zone})</p><p className="mt-2 text-sm">{slot.mode === "telehealth" ? say("Telehealth", "Teleconsulta") : slot.location}</p>{slot.status === "cancelled" && <p className="mt-2 text-sm text-aeviora-slate">{["admin", "provider"].includes(slot.cancelledBy) ? say("Cancelled by the office. Choose a new available time or contact the office.", "Cancelada por la oficina. Elige otro horario disponible o contacta a la oficina.") : say("You cancelled this appointment.", "Cancelaste esta cita.")}</p>}<div className="mt-4 flex flex-wrap gap-3">{slot.status === "booked" && new Date(slot.endsAt) > new Date() && slot.meetingUrl && <a href={slot.meetingUrl} target="_blank" rel="noopener noreferrer" className="btn-primary">{say("Open telehealth room", "Abrir sala de teleconsulta")}</a>}{canChange && <><button type="button" disabled={busy || loading} onClick={() => editAppointment(slot)} className="btn-primary disabled:opacity-50">{say("Edit appointment", "Cambiar cita")}</button><button type="button" disabled={busy || loading} onClick={() => action(slot, "cancel")} className="btn-secondary disabled:opacity-50">{say("Cancel appointment", "Cancelar cita")}</button></>}</div></article>;
  }
  return <section className="mx-auto max-w-5xl space-y-6">
    <header><p className="text-xs uppercase tracking-widest text-aeviora-gold">Aeviora Wellness</p><h1 className="mt-2 font-display text-3xl">{say("Book an appointment", "Reservar una cita")}</h1><p className="mt-3 text-sm text-aeviora-slate">{say("Choose a professional and an available time for telehealth or an in-person visit.", "Elige un profesional y un horario disponible para una visita virtual o presencial.")}</p></header>
    {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-800">{error} <button type="button" onClick={() => refresh()} className="underline">{say("Refresh", "Actualizar")}</button></p>}
    {message && <p role="status" className="rounded-xl bg-green-50 p-4 text-green-900">{message}</p>}
    <section className="rounded-3xl border border-aeviora-gold bg-white p-6" aria-labelledby="appointment-fees">
      <h2 id="appointment-fees" className="font-display text-2xl">{say("Appointment cost estimate", "Estimación del costo de la cita")}</h2>
      {pricing.loading ? <p role="status" className="mt-3">{say("Loading prices…", "Cargando precios…")}</p> : pricing.failed ? <p role="alert" className="mt-3">{say("Prices could not be loaded. Refresh the page or contact the office before booking.", "No se pudieron cargar los precios. Actualiza la página o contacta a la oficina antes de reservar.")}</p> : <>
        <dl className="mt-4 space-y-3 text-sm"><div className="flex justify-between gap-4"><dt>{say("Consultation fee", "Costo de consulta")}</dt><dd className="font-semibold">{pricing.consultationCents == null ? say("Not available", "No disponible") : money(pricing.consultationCents)}</dd></div>
          {hasMedication && <div className="flex justify-between gap-4"><dt>{medication?.name || say("Selected medication", "Medicamento seleccionado")} · {say("starting price", "precio inicial")}</dt><dd className="font-semibold">{pricing.medicationCents == null ? say("Not available", "No disponible") : money(pricing.medicationCents)}</dd></div>}
          <div className="flex justify-between gap-4 border-t border-aeviora-border pt-3 text-base"><dt className="font-semibold">{hasMedication ? say("Estimated total starting at", "Total estimado desde") : say("Estimated consultation total", "Total estimado de consulta")}</dt><dd className="font-bold">{pricing.consultationCents == null || (hasMedication && pricing.medicationCents == null) ? say("Not available", "No disponible") : money(pricing.consultationCents + (hasMedication ? pricing.medicationCents : 0))}</dd></div></dl>
        <p className="mt-4 text-sm leading-6 text-aeviora-slate">{say("The consultation fee covers your visit with a clinician.", "El costo de consulta cubre tu visita con un profesional.")} {hasMedication && say("The medication amount is a starting price; the actual product and price depend on your clinical evaluation and may vary.", "El importe del medicamento es un precio inicial; el producto y precio reales dependen de tu evaluación clínica y pueden variar.")} {say("Prices may change. Booking does not collect payment; contact the office for billing details.", "Los precios pueden cambiar. La reserva no cobra el pago; contacta a la oficina para detalles de facturación.")}</p>
      </>}
    </section>
    <section className="space-y-4" aria-labelledby="my-appointments"><h2 id="my-appointments" className="flex items-center gap-2 font-display text-2xl"><CalendarDays aria-hidden="true" />{say("Your confirmed appointments", "Tus citas confirmadas")}</h2>
      {loading ? <p role="status">{say("Loading your appointments…", "Cargando tus citas…")}</p> : loadFailed ? <p>{say("Appointments could not be loaded. Refresh before booking.", "No se pudieron cargar las citas. Actualiza antes de reservar.")}</p> : upcoming.length ? upcoming.map(appointmentCard) : <p className="card">{say("You have no upcoming appointments.", "No tienes próximas citas.")}</p>}
    </section>
    {rescheduling && <div className="rounded-xl border border-aeviora-gold bg-white p-4 text-sm"><p className="font-semibold">{say("Change your appointment", "Cambiar tu cita")}</p><p className="mt-2">{say("Choose a new time below. Your current appointment stays confirmed until the new time is booked; we will then try to cancel the previous appointment.", "Elige un nuevo horario abajo. Tu cita actual permanece confirmada hasta reservar el nuevo horario; después intentaremos cancelar la cita anterior.")}</p>{!loading && !original && <p role="alert" className="mt-2 text-red-700">{say("The original appointment could not be found. Review your appointments and try again.", "No se encontró la cita original. Revisa tus citas e inténtalo de nuevo.")}</p>}<button type="button" onClick={stopEditing} disabled={busy} className="mt-3 font-semibold text-aeviora-primary underline disabled:opacity-50">{say("Keep current appointment", "Mantener la cita actual")}</button></div>}
    {!loading && !loadFailed && (rescheduling ? Boolean(original) : !upcoming.length) && <section className="card space-y-5" aria-labelledby="available-slots">
      <h2 id="available-slots" className="font-display text-2xl">{say("Available appointments", "Citas disponibles")}</h2>
      <label className="label block max-w-xl">{say("State where you will attend the appointment", "Estado donde estarás durante la cita")}<select required className="input mt-2" value={patientState} disabled={loading || busy} onChange={(event) => {
        setPatientState(event.target.value); setProviderId(""); setDate(""); setDates([]); setSlots([]); setSelected(null); setDatesLoading(false); setSlotsLoading(false); setError("");
      }}><option value="">{say("Choose your consultation state", "Elige el estado de tu consulta")}</option>{US_STATES.map(([code, name]) => <option key={code} value={code}>{name}</option>)}</select></label>
      <p className="text-sm text-aeviora-slate">{say("For telehealth, select the state where you will physically be during the visit. For in-person care, select the visit location's state.", "Para teleconsulta, selecciona el estado donde estarás físicamente durante la visita. Para atención presencial, selecciona el estado del lugar de la visita.")}</p>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="label">{say("Professional", "Profesional")}<select className="input mt-2" value={providerId} disabled={loading || busy || !patientState} onChange={(event) => {
          setProviderId(event.target.value); setDate(""); setDates([]); setSelected(null); setSlots([]); setSlotsLoading(false); setDatesLoading(Boolean(event.target.value)); setError("");
        }}><option value="">{say("Choose a provider", "Elige un profesional")}</option>{eligibleProviders.map((item) => <option key={item._id} value={item._id}>{item.name} · {item.specialty}</option>)}</select></label>
        <label className="label">{say("Visit type", "Tipo de visita")}<select className="input mt-2" value={mode} disabled={!providerId || busy} onChange={(event) => {
          setMode(event.target.value); setDate(""); setDates([]); setSelected(null); setSlots([]); setSlotsLoading(false); setDatesLoading(Boolean(providerId)); setError("");
        }}><option value="">{say("All types", "Todos los tipos")}</option><option value="telehealth">{say("Telehealth", "Teleconsulta")}</option><option value="in_person">{say("In person", "Presencial")}</option></select></label>
        <label className="label">{say("Appointment date", "Fecha de la cita")}<select className="input mt-2" value={selectedDate} disabled={!providerId || datesLoading || busy || !dates.length} onChange={(event) => {
          setDate(event.target.value); setSelected(null); setSlots([]); setSlotsLoading(Boolean(event.target.value)); setError("");
        }}><option value="">{datesLoading ? say("Loading dates…", "Cargando fechas…") : say("Choose a date", "Elige una fecha")}</option>{dates.map((item) => <option key={item.date} value={item.date}>{appointmentDate(item.date, language)} · {item.count} {item.count === 1 ? say("available time", "horario disponible") : say("available times", "horarios disponibles")}</option>)}</select></label>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-aeviora-slate">{say("All dates and times shown in", "Todas las fechas y horas se muestran en")} <strong>{zone}</strong>. {say("Choose a date to see that day's available times.", "Elige una fecha para ver los horarios disponibles de ese día.")}</p><button type="button" disabled={busy || loading || datesLoading} onClick={() => refresh()} className="text-sm underline disabled:opacity-50">{say("Refresh availability", "Actualizar disponibilidad")}</button></div>
      {provider && <div className="rounded-xl bg-aeviora-ivory p-4"><h3 className="font-semibold">{provider.name}{provider.credentials && `, ${provider.credentials}`}</h3><p className="text-sm">{provider.specialty}</p><p className="mt-2 whitespace-pre-line text-sm text-aeviora-slate">{provider.bio}</p></div>}
      {loading || datesLoading || (selectedDate && slotsLoading) ? <p role="status">{say("Loading appointments…", "Cargando citas…")}</p>
        : !patientState ? <p role="status">{say("Choose your consultation state to find authorized providers.", "Elige el estado de tu consulta para encontrar profesionales autorizados.")}</p>
        : !eligibleProviders.length ? <p>{say("No providers are currently available for this state. Contact the office for help.", "No hay profesionales disponibles para este estado. Contacta a la oficina.")}</p>
        : !providerId ? <p className="text-sm text-aeviora-slate">{say("Select a provider to see available dates.", "Selecciona un profesional para ver las fechas disponibles.")}</p>
        : !dates.length ? <p role="status">{say("No available dates for this visit type. Try another visit type or provider.", "No hay fechas disponibles para este tipo de visita. Prueba otro tipo de visita o profesional.")}</p>
        : !selectedDate ? <p className="text-sm text-aeviora-slate">{say("Choose an appointment date above to see the available times.", "Elige arriba una fecha para ver los horarios disponibles.")}</p>
        : !available.length ? <p role="status">{say("No times are available on this date. Choose another date or refresh availability.", "No hay horarios disponibles en esta fecha. Elige otra fecha o actualiza la disponibilidad.")}</p>
        : <section aria-labelledby="daily-times" className="space-y-3"><h3 id="daily-times" className="font-semibold">{appointmentDate(selectedDate, language)}</h3><div className="grid gap-3 sm:grid-cols-2">{available.map((slot) => <button key={slot._id} type="button" disabled={busy} aria-pressed={selected?._id === slot._id} onClick={() => setSelected(slot)} className={`rounded-2xl border p-4 text-left hover:border-aeviora-primary ${selected?._id === slot._id ? "border-aeviora-primary bg-aeviora-softSage" : "border-aeviora-border"}`}><span className="block font-semibold">{appointmentClock(slot, zone, language)}</span><span className="mt-2 flex items-center gap-2 text-sm">{slot.mode === "telehealth" ? <Video size={16} aria-hidden="true" /> : <MapPin size={16} aria-hidden="true" />}{slot.mode === "telehealth" ? say("Telehealth", "Teleconsulta") : slot.location}</span><span className="mt-2 block text-xs text-aeviora-slate">{Math.round((new Date(slot.endsAt) - new Date(slot.startsAt)) / 60000)} {say("minutes", "minutos")}</span></button>)}</div></section>}
      {selected && <div className="rounded-2xl border border-aeviora-primary p-5"><h3 className="font-semibold">{say("Confirm your selection", "Confirma tu selección")}</h3><p className="mt-2 text-sm">{selected.providerName} · {appointmentTime(selected, zone, language)} ({zone})</p><p className="mt-2 text-sm">{selected.mode === "telehealth" ? say("Your telehealth link will appear after booking.", "El enlace de teleconsulta aparecerá después de reservar.") : selected.location}</p><button type="button" disabled={busy} onClick={() => action(selected, "book")} className="btn-primary mt-4 disabled:opacity-50">{busy ? say("Booking…", "Reservando…") : say("Confirm appointment", "Confirmar cita")}</button></div>}
    </section>}
    {!loading && !loadFailed && history.length > 0 && <section className="space-y-4" aria-labelledby="appointment-history"><h2 id="appointment-history" className="font-display text-2xl">{say("Appointment history", "Historial de citas")}</h2><p className="text-sm text-aeviora-slate">{say("Past and cancelled appointments from the last 90 days.", "Citas pasadas y canceladas de los últimos 90 días.")}</p>{history.map(appointmentCard)}</section>}
  </section>;
}
