// Contrôle d'accès SIMPLE (pédagogique) :
// React envoie l'id de l'utilisateur connecté dans l'en-tête "X-Utilisateur-Id",
// et le serveur relit son rôle dans la base au lieu de faire confiance au navigateur.
// ⚠️ Ce n'est pas une vraie sécurité : n'importe qui peut écrire un autre id dans l'en-tête.
// En production, on utiliserait une session ou un jeton signé (hors du programme du cours).
import db from "../db.js";

// Middleware global : ajoute req.utilisateur (ou undefined si personne n'est connecté)
export function identifier(req, res, next) {
  const id = Number(req.get("X-Utilisateur-Id"));
  req.utilisateur = id
    ? db.prepare("SELECT id, nom, email, role FROM utilisateurs WHERE id = ?").get(id)
    : undefined;
  next();
}

// Refuse la requête si personne n'est connecté (401)
export function exigerConnexion(req, res, next) {
  if (!req.utilisateur) {
    return res.status(401).json({ message: "Vous devez être connecté." });
  }
  next();
}

// Renvoie un middleware qui refuse la requête si le rôle ne correspond pas (403)
export function exigerRole(role) {
  return (req, res, next) => {
    if (!req.utilisateur) {
      return res.status(401).json({ message: "Vous devez être connecté." });
    }
    if (req.utilisateur.role !== role) {
      return res.status(403).json({ message: "Accès refusé." });
    }
    next();
  };
}
