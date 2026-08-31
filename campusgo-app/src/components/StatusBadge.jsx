const STYLES = {
  confirme: "bg-green-100 text-green-700",
  annule: "bg-red-100 text-red-700",
  termine: "bg-gray-100 text-gray-600",
};

const LABELS = {
  confirme: "Confirmé",
  annule: "Annulé",
  termine: "Terminé",
};

export default function StatusBadge({ status }) {
  return (
    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${STYLES[status] || "bg-gray-100 text-gray-600"}`}>
      {LABELS[status] || status}
    </span>
  );
}
