import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { therapyMedications } from "../util/therapyResearch.js";
import { apiRequest } from "../util/api.js";
import { getLanguage } from "../i18n/language.js";
import { useLanguage } from "../i18n/useLanguage.js";

const guides = Object.entries(therapyMedications).flatMap(([topicId, items]) => items.map((item) => ({ topicId, id: item.id, name: item.name })));

export default function AdminTherapyPrices() {
  useLanguage();
  const es = getLanguage() === "es";
  const say = (en, spanish) => es ? spanish : en;
  const [fees, setFees] = useState([]);
  const [prices, setPrices] = useState([]);
  const [selected, setSelected] = useState("");
  const [feeId, setFeeId] = useState("");
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    Promise.all([apiRequest("/api/admin/fees/medicationFees", { signal: controller.signal }), apiRequest("/api/therapy-prices", { signal: controller.signal })])
      .then(([catalog, data]) => { setFees(catalog.fees); setPrices(data.prices); setLoading(false); })
      .catch((failure) => { if (!controller.signal.aborted) { setError(failure.message); setLoading(false); } });
    return () => controller.abort();
  }, []);
  const guide = guides.find((item) => `${item.topicId}/${item.id}` === selected);
  function choose(value) {
    setSelected(value); setError(""); setMessage("");
    const price = prices.find((item) => `${item.topicId}/${item.medicationId}` === value);
    setFeeId(price?.feeId || ""); setAmount(price ? (price.priceCents / 100).toFixed(2) : "");
  }
  async function save(event) {
    event.preventDefault();
    if (!guide || !feeId || !/^\d{1,9}(\.\d{1,2})?$/.test(amount) || Number(amount) > 100000000) { setError(say("Select a catalog medication and enter a valid USD price with up to two decimal places.", "Selecciona un medicamento del catálogo e introduce un precio válido en dólares con hasta dos decimales.")); return; }
    setBusy(true); setError(""); setMessage("");
    try {
      const { price } = await apiRequest(`/api/therapy-prices/${guide.topicId}/${guide.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ feeId, priceCents: Math.round(Number(amount) * 100) }) });
      setPrices((current) => [...current.filter((item) => item.topicId !== guide.topicId || item.medicationId !== guide.id), price]);
      setMessage(say("Starting price saved.", "Precio inicial guardado."));
    } catch (failure) { setError(failure.message); } finally { setBusy(false); }
  }
  async function remove() {
    if (!guide) return;
    setBusy(true); setError(""); setMessage("");
    try {
      await apiRequest(`/api/therapy-prices/${guide.topicId}/${guide.id}`, { method: "DELETE" });
      setPrices((current) => current.filter((item) => item.topicId !== guide.topicId || item.medicationId !== guide.id));
      setFeeId(""); setAmount(""); setMessage(say("Starting price removed.", "Precio inicial eliminado."));
    } catch (failure) { setError(failure.message); } finally { setBusy(false); }
  }
  const hasPrice = prices.some((item) => `${item.topicId}/${item.medicationId}` === selected);
  return <section className="mx-auto max-w-4xl space-y-6">
    <header><h1 className="font-display text-3xl">{say("Therapy starting prices", "Precios iniciales de terapias")}</h1><p className="mt-3 text-sm text-aeviora-slate">{say("Choose a library medication, connect a catalog product, and set the price displayed on its guide. The button opens appointment booking.", "Elige un medicamento de la biblioteca, vincula un producto del catálogo y establece el precio que aparece en su guía. El botón abre la reserva de citas.")}</p><Link className="mt-3 inline-block text-sm text-aeviora-primary underline" to="/admin/fees">{say("Manage fee catalog", "Administrar catálogo de tarifas")}</Link></header>
    {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-800">{error}</p>}
    {message && <p role="status" className="rounded-xl bg-green-50 p-4 text-green-900">{message}</p>}
    {loading ? <p role="status">{say("Loading…", "Cargando…")}</p> : <form onSubmit={save} className="card space-y-5">
      <div><label className="label" htmlFor="therapy-guide">{say("Library medication", "Medicamento de la biblioteca")}</label><select id="therapy-guide" className="input" value={selected} onChange={(event) => choose(event.target.value)} required><option value="">{say("Select a medication", "Selecciona un medicamento")}</option>{guides.map((item) => <option key={`${item.topicId}/${item.id}`} value={`${item.topicId}/${item.id}`}>{item.name} — {item.topicId}</option>)}</select></div>
      {guide && <><div><label className="label" htmlFor="catalog-product">{say("Medication catalog product", "Producto del catálogo de medicamentos")}</label><select id="catalog-product" className="input" required value={feeId} onChange={(event) => setFeeId(event.target.value)}><option value="">{say("Select a catalog product", "Selecciona un producto del catálogo")}</option>{fees.map((fee) => <option key={fee._id} value={fee._id}>{fee.name} · {fee.strength} · {fee.sizeType}</option>)}</select></div>
      <div><label className="label" htmlFor="starting-price">{say("Starting price (USD)", "Precio inicial (USD)")}</label><input id="starting-price" className="input" type="number" min="0" max="100000000" step="0.01" required value={amount} onChange={(event) => setAmount(event.target.value)} /></div>
      <div className="flex flex-wrap gap-3"><button className="btn-primary disabled:opacity-50" disabled={busy} type="submit">{say("Save price", "Guardar precio")}</button>{hasPrice && <button type="button" className="btn-secondary disabled:opacity-50" disabled={busy} onClick={remove}>{say("Remove price", "Eliminar precio")}</button>}</div></>}
    </form>}
  </section>;
}
