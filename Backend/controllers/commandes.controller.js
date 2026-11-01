// Tunnel de réservation : commande -> paiement -> confirmation vendeur -> billets
import db from "../db.js";
import { aujourdhui, ajouterJours, dateRegex } from "../utils/dates.js";

// Une commande non payée après ce délai est annulée automatiquement
export const DELAI_PAIEMENT_MINUTES = 30;
const PERSONNES_MAX = 10;
const LONGUEUR_MAX_NOM = 256;
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Nombre de tentatives automatiques d'envoi d'email avant de déclarer l'échec
const TENTATIVES_MAX = 3;

// ---------- Simulations (pas de vrai prestataire : hors programme du cours) ----------

// Cartes de test du "prestataire" de paiement simulé.
// null = paiement accepté ; texte = motif du refus. Toute autre carte est refusée.
const CARTES_TEST = {
  "4242424242424242": null,
  "4000000000000002": "Carte refusée par la banque.",
  "4000000000000119": "Délai dépassé : le prestataire de paiement n'a pas répondu.",
};

// Un email se terminant par ce domaine simule une adresse injoignable (échec d'envoi)
const DOMAINE_ECHEC_EMAIL = "@echec.test";

// ---------- Outils ----------

function notifier(utilisateurId, message) {
  db.prepare("INSERT INTO notifications (utilisateur_id, message) VALUES (?, ?)").run(
    utilisateurId,
    message
  );
}

// Relit une commande complète : client, lignes, voyageurs, journaux de paiement et d'envoi
function lireCommande(id) {
  const commande = db
    .prepare(
      `SELECT c.*, u.nom AS client_nom, u.email AS client_email,
              datetime(c.cree_le, '+${DELAI_PAIEMENT_MINUTES} minutes') AS expire_le
       FROM commandes c JOIN utilisateurs u ON u.id = c.utilisateur_id
       WHERE c.id = ?`
    )
    .get(id);
  if (!commande) return undefined;

  const lignes = db
    .prepare("SELECT * FROM lignes_commande WHERE commande_id = ? ORDER BY id")
    .all(id);
  const voyageurs = db
    .prepare(
      `SELECT v.* FROM voyageurs v JOIN lignes_commande l ON l.id = v.ligne_id
       WHERE l.commande_id = ? ORDER BY v.id`
    )
    .all(id);
  for (const l of lignes) {
    l.voyageurs = voyageurs.filter((v) => v.ligne_id === l.id);
  }

  commande.lignes = lignes;
  commande.nombre_voyageurs = voyageurs.length;
  commande.paiements = db
    .prepare("SELECT * FROM paiements WHERE commande_id = ? ORDER BY id DESC")
    .all(id);
  commande.envois = db
    .prepare("SELECT * FROM envois WHERE commande_id = ? ORDER BY id DESC")
    .all(id);
  return commande;
}

// Charge la commande si l'utilisateur y a droit : le vendeur, ou son propriétaire.
// Sinon répond 404 / 403 et renvoie null.
function commandeAutorisee(req, res, id, { proprietaireSeulement = false } = {}) {
  const commande = lireCommande(Number(id));
  if (!commande) {
    res.status(404).json({ message: "Commande introuvable." });
    return null;
  }
  const estProprietaire = commande.utilisateur_id === req.utilisateur.id;
  const estVendeur = req.utilisateur.role === "admin";
  if (!estProprietaire && (proprietaireSeulement || !estVendeur)) {
    res.status(403).json({ message: "Accès refusé." });
    return null;
  }
  return commande;
}

// Annule les commandes non payées dont le délai est dépassé (appelée régulièrement)
export function annulerCommandesExpirees() {
  const expirees = db
    .prepare(
      `SELECT id, utilisateur_id FROM commandes
       WHERE statut = 'en_attente' AND statut_paiement != 'payee'
         AND datetime(cree_le, '+${DELAI_PAIEMENT_MINUTES} minutes') <= datetime('now')`
    )
    .all();

  for (const c of expirees) {
    db.prepare("UPDATE commandes SET statut = 'annulee' WHERE id = ?").run(c.id);
    notifier(
      c.utilisateur_id,
      `Réservation n°${c.id} annulée : paiement non reçu sous ${DELAI_PAIEMENT_MINUTES} minutes.`
    );
  }
  if (expirees.length > 0) {
    console.log(`⌛ ${expirees.length} commande(s) non payée(s) annulée(s)`);
  }
}

// Ajoute une ligne horodatée au journal des envois de billets
function journaliser(commande, statut, message, declenchePar) {
  db.prepare(
    "INSERT INTO envois (commande_id, mode, statut, message, declenche_par) VALUES (?, ?, ?, ?, ?)"
  ).run(commande.id, commande.mode_reception, statut, message, declenchePar);
}

function changerStatutBillets(commande, statut) {
  db.prepare("UPDATE commandes SET statut_billets = ? WHERE id = ?").run(statut, commande.id);
}

// Émet les billets (un par voyageur) juste après la confirmation du vendeur
function emettreBillets(commande) {
  journaliser(commande, "emis", `${commande.nombre_voyageurs} billet(s) émis.`, "automatique");
  changerStatutBillets(commande, "emis");
}

// "Livre" les billets selon le mode choisi (simulation) et journalise chaque tentative.
// Par email : jusqu'à TENTATIVES_MAX essais automatiques avant de déclarer l'échec.
function livrerBillets(commande, declenchePar) {
  const id = commande.id;

  if (commande.mode_reception === "pdf") {
    const message = "Billets disponibles au téléchargement (PDF).";
    journaliser(commande, "emis", message, declenchePar);
    notifier(commande.utilisateur_id, `Réservation n°${id} : ${message}`);
    return message;
  }

  const email = commande.email_reception;
  for (let tentative = 1; tentative <= TENTATIVES_MAX; tentative++) {
    // Envoi simulé : une adresse du domaine DOMAINE_ECHEC_EMAIL est injoignable
    const reussi = !email.endsWith(DOMAINE_ECHEC_EMAIL);
    if (reussi) {
      const message = `Billets envoyés par email à ${email}.`;
      journaliser(commande, "envoye", `${message} (tentative ${tentative}/${TENTATIVES_MAX})`, declenchePar);
      changerStatutBillets(commande, "envoye");
      notifier(commande.utilisateur_id, `Réservation n°${id} : ${message}`);
      console.log(`🎫 Commande ${id} : ${message}`);
      return message;
    }
    journaliser(
      commande,
      "echec",
      `Tentative ${tentative}/${TENTATIVES_MAX} : échec d'envoi à ${email} (adresse injoignable).`,
      declenchePar
    );
  }

  const message = `Échec d'envoi à ${email} après ${TENTATIVES_MAX} tentatives.`;
  changerStatutBillets(commande, "echec");
  notifier(
    commande.utilisateur_id,
    `Réservation n°${id} : l'envoi de vos billets a échoué. Corrigez votre email puis relancez l'envoi, ou téléchargez le PDF.`
  );
  console.log(`🎫 Commande ${id} : ${message}`);
  return message;
}

// ---------- Client ----------

// POST /api/commande/voyageurs : crée la commande à partir du panier + identité des voyageurs
// body : { modeReception, emailReception, lignes: [{ sejourId, dateDepart, personnes, voyageurs: [{ nom, prenom }] }] }
export function creerCommande(req, res) {
  const modeReception = String(req.body.modeReception || "");
  const emailReception = String(req.body.emailReception || "").trim().toLowerCase();
  const lignesRecues = Array.isArray(req.body.lignes) ? req.body.lignes : [];

  if (lignesRecues.length === 0) {
    return res.status(400).json({ message: "Le panier est vide." });
  }
  if (modeReception !== "email" && modeReception !== "pdf") {
    return res.status(400).json({ message: "Choisissez un mode de réception : email ou PDF." });
  }
  if (modeReception === "email" && !emailRegex.test(emailReception)) {
    return res.status(400).json({ message: "Email de réception invalide." });
  }

  // Validation de chaque ligne (security by design : on ne fait jamais confiance au front)
  const lignes = [];
  for (const recue of lignesRecues) {
    const sejour = db.prepare("SELECT * FROM sejours WHERE id = ?").get(Number(recue.sejourId));
    if (!sejour) {
      return res.status(400).json({ message: "Un séjour du panier n'existe plus." });
    }
    const dateDepart = String(recue.dateDepart || "");
    if (!dateRegex.test(dateDepart) || dateDepart <= aujourdhui()) {
      return res.status(400).json({ message: `« ${sejour.nom} » : date de départ invalide.` });
    }
    const personnes = Number(recue.personnes);
    if (!Number.isInteger(personnes) || personnes < 1 || personnes > PERSONNES_MAX) {
      return res
        .status(400)
        .json({ message: `« ${sejour.nom} » : de 1 à ${PERSONNES_MAX} personnes.` });
    }
    if (personnes > sejour.places) {
      return res.status(409).json({
        message: `« ${sejour.nom} » : il ne reste que ${sejour.places} place(s).`,
      });
    }

    const voyageurs = Array.isArray(recue.voyageurs) ? recue.voyageurs : [];
    if (voyageurs.length !== personnes) {
      return res.status(400).json({
        message: `« ${sejour.nom} » : ${voyageurs.length} voyageur(s) saisi(s) pour ${personnes} personne(s).`,
      });
    }
    const voyageursNettoyes = [];
    for (const v of voyageurs) {
      const nom = String(v.nom || "").trim();
      const prenom = String(v.prenom || "").trim();
      if (!nom || !prenom) {
        return res.status(400).json({ message: "Nom et prénom de chaque voyageur obligatoires." });
      }
      if (nom.length > LONGUEUR_MAX_NOM || prenom.length > LONGUEUR_MAX_NOM) {
        return res
          .status(400)
          .json({ message: `Nom et prénom : ${LONGUEUR_MAX_NOM} caractères maximum.` });
      }
      voyageursNettoyes.push({ nom, prenom });
    }

    lignes.push({
      sejour,
      dateDepart,
      dateRetour: ajouterJours(dateDepart, sejour.duree),
      personnes,
      voyageurs: voyageursNettoyes,
    });
  }

  // Le montant est recalculé avec les prix de la base, jamais ceux envoyés par le navigateur
  const montant = lignes.reduce((somme, l) => somme + l.sejour.prix * l.personnes, 0);

  // Transaction : tout est enregistré, ou rien du tout
  const enregistrer = db.transaction(() => {
    const info = db
      .prepare(
        "INSERT INTO commandes (utilisateur_id, montant, mode_reception, email_reception) VALUES (?, ?, ?, ?)"
      )
      .run(req.utilisateur.id, montant, modeReception, modeReception === "email" ? emailReception : null);
    const commandeId = info.lastInsertRowid;

    for (const l of lignes) {
      const ligne = db
        .prepare(
          `INSERT INTO lignes_commande (commande_id, sejour_id, nom, prix, date_depart, date_retour, personnes)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .run(commandeId, l.sejour.id, l.sejour.nom, l.sejour.prix, l.dateDepart, l.dateRetour, l.personnes);
      for (const v of l.voyageurs) {
        db.prepare("INSERT INTO voyageurs (ligne_id, nom, prenom) VALUES (?, ?, ?)").run(
          ligne.lastInsertRowid,
          v.nom,
          v.prenom
        );
      }
    }
    return commandeId;
  });

  const commandeId = enregistrer();
  console.log(`🧾 Nouvelle commande ${commandeId} de ${req.utilisateur.email}`);
  res.status(201).json({ commande: lireCommande(commandeId) });
}

// GET /api/commandes/mes : les commandes du client connecté
export function mesCommandes(req, res) {
  annulerCommandesExpirees();
  const ids = db
    .prepare("SELECT id FROM commandes WHERE utilisateur_id = ? ORDER BY id DESC")
    .all(req.utilisateur.id);
  res.json({ commandes: ids.map((c) => lireCommande(c.id)) });
}

// GET /api/commande/:id : une commande (propriétaire ou vendeur)
export function voirCommande(req, res) {
  annulerCommandesExpirees();
  const commande = commandeAutorisee(req, res, req.params.id);
  if (commande) res.json({ commande });
}

// POST /api/commande/paiement : paiement simulé (propriétaire uniquement)
// body : { commandeId, titulaire, numero, expiration, cvc }
// Les données de carte servent seulement à la simulation : elles ne sont JAMAIS enregistrées.
export function payerCommande(req, res) {
  annulerCommandesExpirees();
  const commande = commandeAutorisee(req, res, req.body.commandeId, { proprietaireSeulement: true });
  if (!commande) return;

  if (commande.statut !== "en_attente") {
    return res.status(409).json({ message: "Cette commande ne peut plus être payée." });
  }
  if (commande.statut_paiement === "payee") {
    return res.status(409).json({ message: "Cette commande est déjà payée." });
  }

  const titulaire = String(req.body.titulaire || "").trim();
  const numero = String(req.body.numero || "").replace(/\s/g, "");
  const expiration = String(req.body.expiration || "").trim();
  const cvc = String(req.body.cvc || "").trim();

  if (!titulaire || !/^\d{16}$/.test(numero) || !/^\d{2}\/\d{2}$/.test(expiration) || !/^\d{3}$/.test(cvc)) {
    return res.status(400).json({ message: "Informations de carte incomplètes ou mal saisies." });
  }

  // Réponse du prestataire simulé
  let motif = numero in CARTES_TEST ? CARTES_TEST[numero] : "Carte refusée par la banque.";
  const [mois, annee] = expiration.split("/").map(Number);
  const finValidite = new Date(2000 + annee, mois, 1); // 1er jour du mois suivant
  if (mois < 1 || mois > 12 || finValidite <= new Date()) {
    motif = "Carte expirée.";
  }

  db.prepare("INSERT INTO paiements (commande_id, statut, motif) VALUES (?, ?, ?)").run(
    commande.id,
    motif ? "echoue" : "reussi",
    motif
  );

  if (motif) {
    db.prepare("UPDATE commandes SET statut_paiement = 'echouee' WHERE id = ?").run(commande.id);
    console.log(`💳 Paiement refusé pour la commande ${commande.id} : ${motif}`);
    return res.status(402).json({ message: motif });
  }

  db.prepare(
    "UPDATE commandes SET statut_paiement = 'payee', paye_le = CURRENT_TIMESTAMP WHERE id = ?"
  ).run(commande.id);
  // Paiement réussi : la commande est garantie, le panier du client est vidé
  db.prepare("DELETE FROM panier WHERE utilisateur_id = ?").run(commande.utilisateur_id);
  console.log(`💳 Commande ${commande.id} payée`);
  res.json({ commande: lireCommande(commande.id) });
}

// GET /api/commande/:id/billets : billets d'une commande confirmée (propriétaire uniquement)
export function billetsCommande(req, res) {
  const commande = commandeAutorisee(req, res, req.params.id, { proprietaireSeulement: true });
  if (!commande) return;

  if (commande.statut !== "confirmee") {
    return res.status(409).json({ message: "Les billets sont émis après la confirmation du vendeur." });
  }
  res.json({ commande });
}

// POST /api/commande/:id/billets/renvoyer : nouvel envoi (propriétaire ou vendeur)
// Le client peut corriger son email de réception : body { email }
export function renvoyerBillets(req, res) {
  const commande = commandeAutorisee(req, res, req.params.id);
  if (!commande) return;

  if (commande.statut !== "confirmee") {
    return res.status(409).json({ message: "Les billets ne sont pas encore émis." });
  }

  const estProprietaire = commande.utilisateur_id === req.utilisateur.id;
  const nouvelEmail = String(req.body.email || "").trim().toLowerCase();
  if (nouvelEmail && estProprietaire && commande.mode_reception === "email") {
    if (!emailRegex.test(nouvelEmail)) {
      return res.status(400).json({ message: "Email invalide." });
    }
    db.prepare("UPDATE commandes SET email_reception = ? WHERE id = ?").run(nouvelEmail, commande.id);
    commande.email_reception = nouvelEmail;
  }

  const message = livrerBillets(commande, estProprietaire ? "client" : "vendeur");
  res.json({ message, commande: lireCommande(commande.id) });
}

// ---------- Vendeur ----------

// GET /api/commandes?statut_paiement=payee : toutes les commandes, filtre facultatif
export function listerCommandes(req, res) {
  annulerCommandesExpirees();
  const filtre = req.query.statut_paiement;
  const ids = ["en_attente", "payee", "echouee"].includes(filtre)
    ? db.prepare("SELECT id FROM commandes WHERE statut_paiement = ? ORDER BY id DESC").all(filtre)
    : db.prepare("SELECT id FROM commandes ORDER BY id DESC").all();
  res.json({ commandes: ids.map((c) => lireCommande(c.id)) });
}

// GET /api/commandes/a-traiter : nombre de commandes payées en attente de confirmation
export function compterATraiter(req, res) {
  annulerCommandesExpirees();
  const { nombre } = db
    .prepare(
      "SELECT COUNT(*) AS nombre FROM commandes WHERE statut = 'en_attente' AND statut_paiement = 'payee'"
    )
    .get();
  res.json({ nombre });
}

// POST /api/commande/confirmer : le vendeur confirme la réservation. body : { commandeId }
export function confirmerCommande(req, res) {
  const commande = commandeAutorisee(req, res, req.body.commandeId);
  if (!commande) return;

  if (commande.statut !== "en_attente") {
    return res.status(409).json({ message: "Cette commande a déjà été traitée." });
  }
  if (commande.statut_paiement !== "payee") {
    return res.status(409).json({ message: "Paiement non validé : la réservation ne peut pas être confirmée." });
  }

  // Revérifie la disponibilité réelle au moment de la confirmation
  const demandees = {};
  for (const l of commande.lignes) {
    demandees[l.sejour_id] = (demandees[l.sejour_id] ?? 0) + l.personnes;
  }
  for (const [sejourId, personnes] of Object.entries(demandees)) {
    const sejour = db.prepare("SELECT nom, places FROM sejours WHERE id = ?").get(Number(sejourId));
    if (!sejour) {
      return res.status(409).json({ message: "Un séjour de cette commande n'existe plus." });
    }
    if (sejour.places < personnes) {
      return res.status(409).json({
        message: `Indisponible : « ${sejour.nom} » n'a plus que ${sejour.places} place(s) pour ${personnes} demandée(s).`,
      });
    }
  }

  const confirmer = db.transaction(() => {
    for (const [sejourId, personnes] of Object.entries(demandees)) {
      db.prepare("UPDATE sejours SET places = places - ? WHERE id = ?").run(personnes, Number(sejourId));
    }
    db.prepare("UPDATE commandes SET statut = 'confirmee' WHERE id = ?").run(commande.id);
  });
  confirmer();

  notifier(commande.utilisateur_id, `Réservation n°${commande.id} confirmée par le vendeur.`);
  // La confirmation déclenche l'émission des billets, puis leur remise au client
  emettreBillets(commande);
  livrerBillets(commande, "automatique");
  res.json({ commande: lireCommande(commande.id) });
}

// POST /api/commande/refuser : le vendeur refuse la réservation. body : { commandeId }
export function refuserCommande(req, res) {
  const commande = commandeAutorisee(req, res, req.body.commandeId);
  if (!commande) return;

  if (commande.statut !== "en_attente") {
    return res.status(409).json({ message: "Cette commande a déjà été traitée." });
  }

  db.prepare("UPDATE commandes SET statut = 'refusee' WHERE id = ?").run(commande.id);
  notifier(
    commande.utilisateur_id,
    commande.statut_paiement === "payee"
      ? `Réservation n°${commande.id} refusée par le vendeur. Votre paiement sera remboursé.`
      : `Réservation n°${commande.id} refusée par le vendeur.`
  );
  res.json({ commande: lireCommande(commande.id) });
}
