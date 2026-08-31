import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { profile, signOut } = useAuth();

  const roleLabel = {
    etudiant: "Étudiant",
    personnel: "Personnel administratif",
    admin: "Administrateur",
  }[profile?.role] || "";

  return (
    <nav className="bg-navy text-white px-6 py-4 flex items-center justify-between shadow-md">
      <div className="flex items-center gap-2">
        <span className="text-xl font-bold">CampusGo</span>
        <span className="text-xs text-teal-200 italic hidden sm:inline">« Ton campus, en un clic. »</span>
      </div>
      <div className="flex items-center gap-4 text-sm">
        <div className="text-right hidden sm:block">
          <div className="font-medium">{profile?.full_name}</div>
          <div className="text-gray-300 text-xs">{roleLabel}</div>
        </div>
        <button
          onClick={signOut}
          className="bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg transition"
        >
          Déconnexion
        </button>
      </div>
    </nav>
  );
}
