// Panier du client connecté, enregistré en base : il le retrouve sur n'importe quel appareil.
// Chaque réponse renvoie le panier complet, avec sous-totaux et total recalculés ici.
import db from "../db.js";
import { aujourdhui, ajouterJours, dateRegex } from "../utils/dates.js";

export const PERSONNES_MAX = 10;

// Vérifie la cohérence d'une ligne : renvoie le message d'erreur, ou "" si tout va bien
export function verifierLigne(sejour, dateDepart, personnes) {
  if (sejour.places === 0) return "Séjour complet.";
  if (!dateDepart) return "Choisissez une date de départ.";
  if (!dateRegex.test(dateDepart) || dateDepart <= aujourdhui()) {
    return "La date de départ doit être après aujourd'hui.";
  }
  if (personnes > sejour.places) return `Plus que ${sejour.places} place(s) disponible(s).`;
  return "";
}

// Relit le panier d'un client avec les prix et places à jour
function lirePanier(utilisateurId) {
  // Un séjour supprimé du catalogue disparaît du panier
  db.prepare(
    "DELETE FROM panier WHERE utilisateur_id = ? AND sejour_id NOT IN (SELECT id FROM sejours)"
  ).run(utilisateurId);

  const lignes = db
    .prepare(
      `SELECT s.id, s.nom, s.emoji, s.prix, s.duree, s.places, p.date_depart, p.personnes
       FROM panier p JOIN sejours s ON s.id = p.sejour_id
       WHERE p.utilisateur_id = ? ORDER BY p.rowid`
    )
    .all(utilisateurId)
    .map((l) => ({
      id: l.id,
      nom: l.nom,
      emoji: l.emoji,
      prix: l.prix,
      duree: l.duree,
      places: l.places,
      dateDepart: l.date_depart ?? "",
      dateRetour: l.date_depart ? ajouterJours(l.date_depart, l.duree) : "",
      personnes: l.personnes,
      sousTotal: l.prix * l.personnes,
      erreur: verifierLigne(l, l.date_depart, l.personnes),
    }));

  const total = lignes.reduce((somme, l) => somme + l.sousTotal, 0);
  const valide = lignes.length > 0 && lignes.every((l) => !l.erreur);
  return { lignes, total, valide };
}

function lireSejour(id) {
  return db.prepare("SELECT * FROM sejours WHERE id = ?").get(Number(id));
}

// GET /api/panier
export function voirPanier(req, res) {
  res.json(lirePanier(req.utilisateur.id));
}

// POST /api/panier/items : ajoute un séjour, ou une personne s'il est déjà présent.
// body : { sejourId, personnes?, dateDepart? } (dateDepart et personnes servent à reprendre
// le panier rempli en visiteur, au moment de la connexion)
export function ajouterAuPanier(req, res) {
  const sejour = lireSejour(req.body.sejourId);
  if (!sejour) return res.status(404).json({ message: "Séjour introuvable." });
  if (sejour.places === 0) return res.status(409).json({ message: "Séjour complet." });

  const max = Math.min(PERSONNES_MAX, sejour.places);
  const ajout = Math.max(1, Number(req.body.personnes) || 1);
  const dateRecue = String(req.body.dateDepart || "");
  const date = dateRegex.test(dateRecue) && dateRecue > aujourdhui() ? dateRecue : null;

  const existante = db
    .prepare("SELECT * FROM panier WHERE utilisateur_id = ? AND sejour_id = ?")
    .get(req.utilisateur.id, sejour.id);

  if (!existante) {
    db.prepare(
      "INSERT INTO panier (utilisateur_id, sejour_id, date_depart, personnes) VALUES (?, ?, ?, ?)"
    ).run(req.utilisateur.id, sejour.id, date, Math.min(max, ajout));
  } else {
    if (existante.personnes >= max) {
      return res.status(409).json({ message: `Maximum atteint pour « ${sejour.nom} ».` });
    }
    db.prepare(
      "UPDATE panier SET personnes = ?, date_depart = COALESCE(date_depart, ?) WHERE utilisateur_id = ? AND sejour_id = ?"
    ).run(Math.min(max, existante.personnes + ajout), date, req.utilisateur.id, sejour.id);
  }
  res.status(201).json(lirePanier(req.utilisateur.id));
}

// PATCH /api/panier/items/:id : modifie la date de départ et/ou le nombre de personnes.
// Une modification incohérente est refusée avec un message explicite (rien n'est enregistré).
export function modifierLignePanier(req, res) {
  const sejour = lireSejour(req.params.id);
  const ligne = db
    .prepare("SELECT * FROM panier WHERE utilisateur_id = ? AND sejour_id = ?")
    .get(req.utilisateur.id, Number(req.params.id));
  if (!sejour || !ligne) return res.status(404).json({ message: "Article absent du panier." });

  let dateDepart = ligne.date_depart;
  let personnes = ligne.personnes;

  if (req.body.dateDepart !== undefined) {
    dateDepart = String(req.body.dateDepart);
    if (!dateRegex.test(dateDepart) || dateDepart <= aujourdhui()) {
      return res.status(400).json({ message: "La date de départ doit être après aujourd'hui." });
    }
  }
  if (req.body.personnes !== undefined) {
    personnes = Number(req.body.personnes);
    if (!Number.isInteger(personnes) || personnes < 1 || personnes > PERSONNES_MAX) {
      return res.status(400).json({ message: `De 1 à ${PERSONNES_MAX} personnes par séjour.` });
    }
    if (personnes > sejour.places) {
      return res.status(409).json({
        message: `« ${sejour.nom} » : plus que ${sejour.places} place(s) disponible(s).`,
      });
    }
  }

  db.prepare(
    "UPDATE panier SET date_depart = ?, personnes = ? WHERE utilisateur_id = ? AND sejour_id = ?"
  ).run(dateDepart, personnes, req.utilisateur.id, sejour.id);
  res.json(lirePanier(req.utilisateur.id));
}

// DELETE /api/panier/items/:id : retire un séjour du panier
export function retirerDuPanier(req, res) {
  db.prepare("DELETE FROM panier WHERE utilisateur_id = ? AND sejour_id = ?").run(
    req.utilisateur.id,
    Number(req.params.id)
  );
  res.json(lirePanier(req.utilisateur.id));
}

// DELETE /api/panier : vide le panier
export function viderPanier(req, res) {
  db.prepare("DELETE FROM panier WHERE utilisateur_id = ?").run(req.utilisateur.id);
  res.json(lirePanier(req.utilisateur.id));
}
