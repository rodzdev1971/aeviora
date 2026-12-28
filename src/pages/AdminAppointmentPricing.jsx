import { useEffect, useState } from "react";
import { apiRequest } from "../util/api.js";
import { getLanguage } from "../i18n/language.js";
import { useLanguage } from "../i18n/useLanguage.js";

export default function AdminAppointmentPricing() {
  useLanguage();
  const es = getLanguage() === "es";
  const say = (en, spanish) => es ? spanish : en;
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/api/appointment-pricing", { signal: controller.signal }).then((data) => {
      setAmount(data.consultationCents == null ? "" : (data.consultationCents / 100).toFixed(2)); setLoading(false);
    }).catch((failure) => { if (!controller.signal.aborted) { setError(failure.message); setLoading(false); } });
    return () => controller.abort();
  }, []);
  async function save(event) {
    event.preventDefault();
    if (!/^\d{1,9}(\.\d{1,2})?$/.test(amount) || Number(amount) > 100000000) { setError(say("Enter a valid price with up to two decimal places.", "Introduce un precio válido con hasta dos decimales.")); return; }
    setBusy(true); setError(""); setMessage("");
    try {
      await apiRequest("/api/appointment-pricing", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ consultationCents: Math.round(Number(amount) * 100) }) });
      setMessage(say("Consultation price saved.", "Precio de consulta guardado."));
    } catch (failure) { setError(failure.message); } finally { setBusy(false); }
  }
  return <section className="mx-auto max-w-3xl space-y-6"><header><h1 className="font-display text-3xl">{say("Appointment pricing", "Precio de citas")}</h1><p className="mt-3 text-sm text-aeviora-slate">{say("Set the consultation fee shown during appointment booking. Medication starting prices are managed separately under Therapy starting prices.", "Establece el costo de consulta que se muestra al reservar. Los precios iniciales de medicamentos se administran por separado en Precios iniciales de terapias.")}</p></header>
    {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-800">{error}</p>}{message && <p role="status" className="rounded-xl bg-green-50 p-4 text-green-900">{message}</p>}
    {loading ? <p role="status">{say("Loading…", "Cargando…")}</p> : <form onSubmit={save} className="card space-y-5"><div><label htmlFor="consultation-price" className="label">{say("Consultation fee (USD)", "Costo de consulta (USD)")}</label><input id="consultation-price" className="input" type="number" required min="0" max="100000000" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} /></div><button className="btn-primary disabled:opacity-50" disabled={busy} type="submit">{say("Save consultation fee", "Guardar costo de consulta")}</button></form>}
  </section>;
}
