import { useEffect, useMemo, useState } from "react";
import { supabase } from "../supabaseClient";
import { useAuth } from "../context/AuthContext";
import Navbar from "../components/Navbar";
import StatusBadge from "../components/StatusBadge";

export default function StaffDashboard() {
  const { profile } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  async function loadData() {
    setLoading(true);
    const { data } = await supabase
      .from("appointments")
      .select("*, profiles!appointments_student_id_fkey(full_name, matricule)")
      .eq("bureau_id", profile.bureau_id)
      .order("appt_date", { ascending: true })
      .order("appt_time", { ascending: true });
    setAppointments(data || []);
    setLoading(false);
  }

  useEffect(() => {
    if (profile?.bureau_id) loadData();
    // eslint-disable-next-line
  }, [profile]);

  async function updateStatus(id, status) {
    await supabase.from("appointments").update({ status }).eq("id", id);
    loadData();
  }

  const today = new Date().toISOString().split("T")[0];
  const weekFromNow = new Date();
  weekFromNow.setDate(weekFromNow.getDate() + 7);
  const weekLimit = weekFromNow.toISOString().split("T")[0];

  const stats = useMemo(() => {
    const todayCount = appointments.filter((a) => a.appt_date === today && a.status !== "annule").length;
    const weekCount = appointments.filter((a) => a.appt_date >= today && a.appt_date <= weekLimit && a.status !== "annule").length;
    const total = appointments.filter((a) => a.status !== "annule").length;
    const late = appointments.filter((a) => a.retard).length;
    const respectRate = total > 0 ? Math.round(((total - late) / total) * 100) : 100;
    return { todayCount, weekCount, respectRate };
  }, [appointments, today, weekLimit]);

  if (!profile?.bureau_id) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-3xl mx-auto px-4 py-10 text-center text-gray-500">
          Ton compte n'est rattaché à aucun bureau. Contacte un administrateur.
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-navy mb-1">Tableau de bord — {profile.bureaux?.nom}</h1>
        <p className="text-sm text-gray-500 mb-6">Vue d'ensemble des rendez-vous de votre bureau.</p>

        <div className="grid grid-cols-3 gap-4 mb-8">
          <StatCard label="Aujourd'hui" value={stats.todayCount} />
          <StatCard label="Cette semaine" value={stats.weekCount} />
          <StatCard label="Taux de respect" value={`${stats.respectRate}%`} accent />
        </div>

        <div className="bg-white rounded-2xl shadow-sm p-6">
          <h2 className="text-lg font-bold text-navy mb-4">Rendez-vous</h2>
          {loading && <p className="text-gray-400 text-sm">Chargement...</p>}
          {!loading && appointments.length === 0 && (
            <p className="text-gray-400 text-sm">Aucun rendez-vous programmé.</p>
          )}
          <div className="space-y-3">
            {appointments.map((a) => (
              <div key={a.id} className="border border-gray-100 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-gray-800">{a.profiles?.full_name}</div>
                  <div className="text-xs text-gray-400">Matricule : {a.profiles?.matricule}</div>
                  <div className="text-sm text-gray-500 mt-1">
                    {new Date(a.appt_date).toLocaleDateString("fr-FR")} à {a.appt_time?.slice(0, 5)} — {a.motif}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={a.status} />
                  {a.status === "confirme" && (
                    <>
                      <button
                        onClick={() => updateStatus(a.id, "termine")}
                        className="text-xs bg-green text-white px-3 py-1.5 rounded-lg hover:opacity-90"
                      >
                        Marquer reçu
                      </button>
                      <button
                        onClick={() => updateStatus(a.id, "annule")}
                        className="text-xs bg-red-500 text-white px-3 py-1.5 rounded-lg hover:opacity-90"
                      >
                        Annuler
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, accent }) {
  return (
    <div className="bg-white rounded-2xl shadow-sm p-5 text-center">
      <div className={`text-3xl font-bold ${accent ? "text-green" : "text-navy"}`}>{value}</div>
      <div className="text-sm text-gray-500 mt-1">{label}</div>
    </div>
  );
}
