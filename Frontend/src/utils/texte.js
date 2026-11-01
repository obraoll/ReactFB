// Met en minuscules et retire les accents : "Écran" devient "ecran"
export function normaliser(texte) {
  return texte
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

// 89.9 devient "89,90 €"
export function formatPrix(prix) {
  return prix.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
}

// "2026-11-10" devient "10/11/2026" (date seule, sans décalage horaire)
export function formatDate(date) {
  const [annee, mois, jour] = date.split("-");
  return `${jour}/${mois}/${annee}`;
}

// Date et heure enregistrées par SQLite (UTC) : "2026-11-01 20:15:00" -> heure locale
export function formatDateHeure(dateSqlite) {
  return new Date(dateSqlite.replace(" ", "T") + "Z").toLocaleString("fr-FR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

// "2026-11-10" + 3 jours = "2026-11-13"
export function ajouterJours(date, jours) {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + jours);
  return d.toISOString().slice(0, 10);
}

// Date de demain au format AAAA-MM-JJ (premier départ possible)
export function demain() {
  return ajouterJours(new Date().toISOString().slice(0, 10), 1);
}
