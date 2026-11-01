// Dates au format AAAA-MM-JJ (celui de <input type="date">)

export const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

// Date du jour
export function aujourdhui() {
  return new Date().toISOString().slice(0, 10);
}

// "2026-11-10" + 3 jours = "2026-11-13"
export function ajouterJours(date, jours) {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + jours);
  return d.toISOString().slice(0, 10);
}
