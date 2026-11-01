// Importe la connexion à la base SQLite depuis db.js (export par défaut)
import db from "../db.js";

// GET /api/utilisateurs : liste des comptes (sans les mots de passe)
export function listerUtilisateurs(req, res) {
  const utilisateurs = db
    // On choisit les colonnes : la colonne mot_de_passe n'est jamais envoyée
    .prepare("SELECT id, nom, email, role, cree_le FROM utilisateurs ORDER BY id")
    .all();
  res.json({ utilisateurs });
}

// PUT /api/utilisateurs/:id/role : passe un compte en "client" ou en "admin" (vendeur)
export function changerRole(req, res) {
  const id = Number(req.params.id);
  const role = String(req.body.role || "");

  if (role !== "client" && role !== "admin") {
    return res.status(400).json({ message: "Rôle inconnu." });
  }
  // Évite qu'un vendeur se retire lui-même l'accès au BackOffice
  if (id === req.utilisateur.id) {
    return res.status(400).json({ message: "Vous ne pouvez pas modifier votre propre rôle." });
  }

  const info = db.prepare("UPDATE utilisateurs SET role = ? WHERE id = ?").run(role, id);
  if (info.changes === 0) {
    return res.status(404).json({ message: "Utilisateur introuvable." });
  }
  const utilisateur = db
    .prepare("SELECT id, nom, email, role, cree_le FROM utilisateurs WHERE id = ?")
    .get(id);
  res.json({ utilisateur });
}
