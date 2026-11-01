// Importe la connexion à la base SQLite depuis db.js (export par défaut)
// ("../" remonte d'un dossier : on sort de controllers/ pour atteindre la racine)
import db from "../db.js";
// bcrypt transforme le mot de passe en "hash" : on ne stocke jamais le mot de passe en clair
import bcrypt from "bcryptjs";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Fonction exportée : appelée par la route POST /api/inscription
// req = requête reçue, res = réponse à renvoyer
export async function inscription(req, res) {
  // Récupère les champs envoyés par React, nettoyés (espaces, majuscules de l'email)
  const nom = String(req.body.nom || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const motDePasse = String(req.body.mot_de_passe || "");

  // Validation : "return" arrête la fonction dès qu'un champ est invalide
  if (!nom || !email || !motDePasse) {
    return res.status(400).json({ message: "Tous les champs sont obligatoires." });
  }
  if (!emailRegex.test(email)) {
    return res.status(400).json({ message: "Email invalide." });
  }
  if (motDePasse.length < 8) {
    return res.status(400).json({ message: "Mot de passe : 8 caractères minimum." });
  }

  // try/catch : permet d'intercepter une erreur levée par la base de données
  try {
    const hash = await bcrypt.hash(motDePasse, 10);
    // Requête paramétrée : chaque "?" est remplacé par une valeur (protège de l'injection SQL)
    // Un nouveau compte est toujours "client" : seul un admin existant est "admin"
    const info = db
      .prepare("INSERT INTO utilisateurs (nom, email, mot_de_passe) VALUES (?, ?, ?)")
      .run(nom, email, hash);

    console.log(`✅ Nouvel utilisateur : ${nom} <${email}> (id ${info.lastInsertRowid})`);
    // Répond 201 (« créé »)
    res.status(201).json({ message: "Compte créé" });
  } catch (err) {
    // Si l'email existe déjà, SQLite lève une erreur de contrainte d'unicité
    if (err.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return res.status(409).json({ message: "Cet email est déjà utilisé." });
    }
    console.error("Erreur inscription :", err);
    // Répond 500 (erreur interne) sans révéler les détails au client
    res.status(500).json({ message: "Erreur serveur." });
  }
}

// Fonction exportée : appelée par la route POST /api/connexion
export async function connexion(req, res) {
  const email = String(req.body.email || "").trim().toLowerCase();
  const motDePasse = String(req.body.mot_de_passe || "");

  try {
    // .get() renvoie la première ligne trouvée, ou undefined s'il n'y en a aucune
    const user = db.prepare("SELECT * FROM utilisateurs WHERE email = ?").get(email);
    // Compare le mot de passe saisi avec le hash enregistré
    const ok = user && (await bcrypt.compare(motDePasse, user.mot_de_passe));

    if (!ok) {
      // Répond 401 (non autorisé) ; le message ne dit pas lequel des deux est faux
      return res.status(401).json({ message: "Email ou mot de passe incorrect." });
    }

    // On renvoie l'utilisateur SANS son mot de passe
    res.json({ user: { id: user.id, nom: user.nom, email: user.email, role: user.role } });
  } catch (err) {
    console.error("Erreur connexion :", err);
    res.status(500).json({ message: "Erreur serveur." });
  }
}
