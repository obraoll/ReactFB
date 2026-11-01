// Importe la connexion à la base SQLite depuis db.js (export par défaut)
import db from "../db.js";

// Vérifie et nettoie les champs d'un séjour envoyés par React.
// Renvoie { erreur } si un champ est invalide, sinon { sejour }
function lireSejour(body) {
  const sejour = {
    nom: String(body.nom || "").trim(),
    destination: String(body.destination || "").trim(),
    description: String(body.description || "").trim(),
    categorie: String(body.categorie || "").trim(),
    emoji: String(body.emoji || "").trim() || "✈️",
    prix: Number(body.prix),
    duree: Number(body.duree),
    places: Number(body.places),
  };

  if (!sejour.nom || !sejour.destination || !sejour.description || !sejour.categorie) {
    return { erreur: "Nom, destination, description et catégorie sont obligatoires." };
  }
  if (!Number.isFinite(sejour.prix) || sejour.prix <= 0) {
    return { erreur: "Le prix doit être un nombre supérieur à 0." };
  }
  if (!Number.isInteger(sejour.duree) || sejour.duree < 1) {
    return { erreur: "La durée doit être un nombre entier de jours (1 minimum)." };
  }
  if (!Number.isInteger(sejour.places) || sejour.places < 0) {
    return { erreur: "Le nombre de places doit être un entier positif ou nul." };
  }
  return { sejour };
}

// GET /api/sejours : tous les séjours (public)
export function listerSejours(req, res) {
  const sejours = db.prepare("SELECT * FROM sejours ORDER BY id").all();
  res.json({ sejours });
}

// POST /api/sejours : ajoute un séjour (vendeur)
export function creerSejour(req, res) {
  const { erreur, sejour } = lireSejour(req.body);
  if (erreur) return res.status(400).json({ message: erreur });

  const info = db
    .prepare(
      `INSERT INTO sejours (nom, destination, description, prix, duree, places, categorie, emoji)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      sejour.nom, sejour.destination, sejour.description, sejour.prix,
      sejour.duree, sejour.places, sejour.categorie, sejour.emoji
    );

  res.status(201).json({ sejour: { id: info.lastInsertRowid, ...sejour } });
}

// PUT /api/sejours/:id : modifie un séjour (vendeur)
export function modifierSejour(req, res) {
  const id = Number(req.params.id);
  const { erreur, sejour } = lireSejour(req.body);
  if (erreur) return res.status(400).json({ message: erreur });

  const info = db
    .prepare(
      `UPDATE sejours SET nom = ?, destination = ?, description = ?, prix = ?, duree = ?,
       places = ?, categorie = ?, emoji = ? WHERE id = ?`
    )
    .run(
      sejour.nom, sejour.destination, sejour.description, sejour.prix,
      sejour.duree, sejour.places, sejour.categorie, sejour.emoji, id
    );

  if (info.changes === 0) {
    return res.status(404).json({ message: "Séjour introuvable." });
  }
  res.json({ sejour: { id, ...sejour } });
}

// DELETE /api/sejours/:id : supprime un séjour (vendeur)
// Les commandes déjà passées gardent une copie du nom et du prix (lignes_commande)
export function supprimerSejour(req, res) {
  const id = Number(req.params.id);
  const info = db.prepare("DELETE FROM sejours WHERE id = ?").run(id);

  if (info.changes === 0) {
    return res.status(404).json({ message: "Séjour introuvable." });
  }
  res.json({ message: "Séjour supprimé" });
}
