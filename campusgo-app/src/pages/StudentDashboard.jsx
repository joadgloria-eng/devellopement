import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import { useAuth } from "../context/AuthContext";
import Navbar from "../components/Navbar";
import StatusBadge from "../components/StatusBadge";

const CRENEAUX_HORAIRES = ["08:00", "08:30", "09:00", "09:30", "10:00", "10:30", "11:00", "14:00", "14:30", "15:00", "15:30", "16:00"];

export default function StudentDashboard() {
  const { profile } = useAuth();
  const [bureaux, setBureaux] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [bureauId, setBureauId] = useState("");
  const [date, setDate] = useState("");
  const [heure, setHeure] = useState("");
  const [motif, setMotif] = useState("");
  const [message, setMessage] = useState({ type: "", text: "" });
  const [loading, setLoading] = useState(false);

  async function loadData() {
    const { data: b } = await supabase.from("bureaux").select("*").order("nom");
    setBureaux(b || []);

    const { data: a } = await supabase
      .from("appointments")
      .select("*, bureaux(nom)")
      .eq("student_id", profile.id)
      .order("appt_date", { ascending: true })
      .order("appt_time", { ascending: true });
    setAppointments(a || []);
  }

  useEffect(() => {
    if (profile?.id) loadData();
    // eslint-disable-next-line
  }, [profile]);

  async function handleBook(e) {
    e.preventDefault();
    setMessage({ type: "", text: "" });

    if (!bureauId || !date || !heure || !motif.trim()) {
      setMessage({ type: "error", text: "Merci de remplir tous les champs." });
      return;
    }

    setLoading(true);
    const { error } = await supabase.from("appointments").insert({
      student_id: profile.id,
      bureau_id: bureauId,
      appt_date: date,
      appt_time: heure,
      motif: motif.trim(),
      status: "confirme",
    });
    setLoading(false);

    if (error) {
      // Les règles métier (quota, unicité) sont appliquées côté base via trigger.
      setMessage({ type: "error", text: error.message.includes("quota") || error.message.includes("actif")
        ? error.message.replace("P0001: ", "")
        : "Impossible de réserver ce créneau. " + error.message });
      return;
    }

    setMessage({ type: "success", text: "Rendez-vous confirmé ✅" });
    setBureauId(""); setDate(""); setHeure(""); setMotif("");
    loadData();
  }

  async function handleCancel(id) {
    await supabase.from("appointments").update({ status: "annule" }).eq("id", id);
    loadData();
  }

  const today = new Date().toISOString().split("T")[0];

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 py-8 grid md:grid-cols-2 gap-8">
        {/* Booking form */}
        <div className="bg-white rounded-2xl shadow-sm p-6">
          <h2 className="text-lg font-bold text-navy mb-1">Prendre rendez-vous</h2>
          <p className="text-sm text-gray-500 mb-4">Choisis un bureau, une date et un créneau disponible.</p>

          <form onSubmit={handleBook} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Bureau</label>
              <select
                value={bureauId}
                onChange={(e) => setBureauId(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal"
              >
                <option value="">— Sélectionner —</option>
                {bureaux.map((b) => (
                  <option key={b.id} value={b.id}>{b.nom} (quota : {b.quota_jour}/jour)</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Date</label>
                <input
                  type="date"
                  min={today}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Heure</label>
                <select
                  value={heure}
                  onChange={(e) => setHeure(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal"
                >
                  <option value="">—</option>
                  {CRENEAUX_HORAIRES.map((h) => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Motif</label>
              <input
                value={motif}
                onChange={(e) => setMotif(e.target.value)}
                placeholder="Ex : Attestation de scolarité"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal"
              />
            </div>
            {message.text && (
              <p className={`text-sm ${message.type === "error" ? "text-red-600" : "text-green-600"}`}>{message.text}</p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-green text-white font-semibold py-2 rounded-lg hover:opacity-90 transition disabled:opacity-60"
            >
              {loading ? "Réservation..." : "Réserver le créneau"}
            </button>
          </form>
        </div>

        {/* My appointments */}
        <div className="bg-white rounded-2xl shadow-sm p-6">
          <h2 className="text-lg font-bold text-navy mb-4">Mes rendez-vous</h2>
          {appointments.length === 0 && <p className="text-gray-400 text-sm">Aucun rendez-vous pour l'instant.</p>}
          <ul className="space-y-3">
            {appointments.map((a) => (
              <li key={a.id} className="border border-gray-100 rounded-xl p-4 flex items-center justify-between">
                <div>
                  <div className="font-semibold text-gray-800">{a.bureaux?.nom}</div>
                  <div className="text-sm text-gray-500">
                    {new Date(a.appt_date).toLocaleDateString("fr-FR")} à {a.appt_time?.slice(0, 5)}
                  </div>
                  <div className="text-xs text-gray-400 mt-0.5">{a.motif}</div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <StatusBadge status={a.status} />
                  {a.status === "confirme" && (
                    <button
                      onClick={() => handleCancel(a.id)}
                      className="text-xs text-red-500 hover:underline"
                    >
                      Annuler
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
