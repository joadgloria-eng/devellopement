import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";

export default function Signup() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("etudiant");
  const [matricule, setMatricule] = useState("");
  const [bureauId, setBureauId] = useState("");
  const [bureaux, setBureaux] = useState([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    supabase
      .from("bureaux")
      .select("id, nom")
      .order("nom")
      .then(({ data }) => setBureaux(data || []));
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          role,
          matricule: role === "etudiant" ? matricule : null,
          bureau_id: role === "personnel" ? bureauId : null,
        },
      },
    });

    setLoading(false);
    if (error) {
      setError(error.message);
      return;
    }
    setSuccess(true);
    setTimeout(() => navigate("/login"), 2500);
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-navy px-4">
        <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-8 text-center">
          <h2 className="text-xl font-bold text-navy mb-2">Compte créé 🎉</h2>
          <p className="text-gray-600">
            Vérifie ta boîte mail pour confirmer ton adresse, puis connecte-toi. Redirection en cours...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-navy px-4 py-10">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-8">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-navy">CampusGo</h1>
          <p className="text-sm text-gray-500 italic">Créer un compte</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">Nom complet</label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">E-mail</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">Mot de passe</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">Je suis...</label>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setRole("etudiant")}
                className={`flex-1 py-2 rounded-lg border font-medium ${
                  role === "etudiant" ? "bg-teal text-white border-teal" : "border-gray-300 text-gray-600"
                }`}
              >
                Étudiant
              </button>
              <button
                type="button"
                onClick={() => setRole("personnel")}
                className={`flex-1 py-2 rounded-lg border font-medium ${
                  role === "personnel" ? "bg-teal text-white border-teal" : "border-gray-300 text-gray-600"
                }`}
              >
                Personnel admin.
              </button>
            </div>
          </div>

          {role === "etudiant" && (
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Matricule</label>
              <input
                required
                value={matricule}
                onChange={(e) => setMatricule(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal"
                placeholder="Ex : ET2026-00423"
              />
            </div>
          )}

          {role === "personnel" && (
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Bureau</label>
              <select
                required
                value={bureauId}
                onChange={(e) => setBureauId(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal"
              >
                <option value="">— Choisir un bureau —</option>
                {bureaux.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.nom}
                  </option>
                ))}
              </select>
            </div>
          )}

          {error && <p className="text-red-600 text-sm">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-navy text-white font-semibold py-2 rounded-lg hover:bg-teal transition disabled:opacity-60"
          >
            {loading ? "Création..." : "Créer mon compte"}
          </button>
        </form>
        <p className="text-sm text-gray-500 text-center mt-5">
          Déjà un compte ?{" "}
          <Link to="/login" className="text-teal font-semibold hover:underline">
            Se connecter
          </Link>
        </p>
      </div>
    </div>
  );
}
