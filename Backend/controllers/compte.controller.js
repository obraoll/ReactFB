// Gestion de son propre compte (epic « Authentification et gestion de compte client »)
import db from "../db.js";
import bcrypt from "bcryptjs";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// PUT /api/compte : modifie le nom et l'email du compte connecté
export function modifierProfil(req, res) {
  const nom = String(req.body.nom || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();

  if (!nom || !email) {
    return res.status(400).json({ message: "Nom et email obligatoires." });
  }
  if (!emailRegex.test(email)) {
    return res.status(400).json({ message: "Email invalide." });
  }

  try {
    db.prepare("UPDATE utilisateurs SET nom = ?, email = ? WHERE id = ?").run(nom, email, req.utilisateur.id);
  } catch (err) {
    if (err.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return res.status(409).json({ message: "Cet email est déjà utilisé." });
    }
    console.error("Erreur profil :", err);
    return res.status(500).json({ message: "Erreur serveur." });
  }

  // Renvoie la session mise à jour (sans le mot de passe)
  res.json({ user: { id: req.utilisateur.id, nom, email, role: req.utilisateur.role } });
}

// PUT /api/compte/mot-de-passe : change le mot de passe (l'ancien est demandé)
export async function changerMotDePasse(req, res) {
  const ancien = String(req.body.ancien || "");
  const nouveau = String(req.body.nouveau || "");

  if (nouveau.length < 8) {
    return res.status(400).json({ message: "Nouveau mot de passe : 8 caractères minimum." });
  }

  const { mot_de_passe } = db
    .prepare("SELECT mot_de_passe FROM utilisateurs WHERE id = ?")
    .get(req.utilisateur.id);
  if (!(await bcrypt.compare(ancien, mot_de_passe))) {
    return res.status(401).json({ message: "Mot de passe actuel incorrect." });
  }

  const hash = await bcrypt.hash(nouveau, 10);
  db.prepare("UPDATE utilisateurs SET mot_de_passe = ? WHERE id = ?").run(hash, req.utilisateur.id);
  res.json({ message: "Mot de passe modifié." });
}
