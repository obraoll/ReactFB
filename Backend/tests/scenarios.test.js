// Scénarios de test des US du backlog (tâches « Test ... » des cartes Trello).
// Prérequis : le serveur tourne (npm run dev). Lancement : npm test
// Les données créées ici (comptes, séjour, commandes) sont supprimées à la fin.
import assert from "node:assert/strict";
import db from "../db.js";

const API = "http://localhost:3000/api";
const SUFFIXE = Date.now();
let reussis = 0;
let echoues = 0;

// Appelle l'API ; `id` = utilisateur connecté (en-tête X-Utilisateur-Id)
async function appel(methode, route, { id, body } = {}) {
  const res = await fetch(API + route, {
    method: methode,
    headers: { "Content-Type": "application/json", "X-Utilisateur-Id": String(id ?? "") },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json() };
}

async function test(nom, fn) {
  try {
    await fn();
    reussis++;
    console.log(`  ✔ ${nom}`);
  } catch (err) {
    echoues++;
    console.log(`  ✘ ${nom}\n      ${err.message}`);
  }
}

async function creerClient(prenom) {
  const email = `${prenom}.${SUFFIXE}@test.reactfb`;
  await appel("POST", "/inscription", { body: { nom: prenom, email, mot_de_passe: "motdepasse" } });
  const { data } = await appel("POST", "/connexion", { body: { email, mot_de_passe: "motdepasse" } });
  return data.user;
}

function dateDans(jours) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + jours);
  return d.toISOString().slice(0, 10);
}

const CARTE_OK = { titulaire: "Test", numero: "4242 4242 4242 4242", expiration: "12/40", cvc: "123" };
const CARTE_REFUSEE = { ...CARTE_OK, numero: "4000 0000 0000 0002" };
const CARTE_TIMEOUT = { ...CARTE_OK, numero: "4000 0000 0000 0119" };

// ---------- Préparation ----------
const admin = db.prepare("SELECT id FROM utilisateurs WHERE role = 'admin' ORDER BY id").get();
const alice = await creerClient("alice");
const bob = await creerClient("bob");
const { data: creation } = await appel("POST", "/sejours", {
  id: admin.id,
  body: {
    nom: `Séjour de test ${SUFFIXE}`, destination: "Testville", description: "Test",
    prix: 100, duree: 4, places: 5, categorie: "Test", emoji: "🧪",
  },
});
const sejour = creation.sejour;

// Crée une commande pour `client` (voyageurs générés automatiquement)
async function commander(client, personnes, mode = "email", email = client.email) {
  const voyageurs = Array.from({ length: personnes }, (_, i) => ({ nom: "Test", prenom: `V${i + 1}` }));
  return appel("POST", "/commande/voyageurs", {
    id: client.id,
    body: {
      modeReception: mode,
      emailReception: email,
      lignes: [{ sejourId: sejour.id, dateDepart: dateDans(30), personnes, voyageurs }],
    },
  });
}

try {
  console.log("\nUS1 — Panier");
  await test("ajout puis recalcul du sous-total et du total après modification", async () => {
    let r = await appel("POST", "/panier/items", { id: alice.id, body: { sejourId: sejour.id } });
    assert.equal(r.status, 201);
    assert.equal(r.data.total, 100);
    r = await appel("PATCH", `/panier/items/${sejour.id}`, {
      id: alice.id,
      body: { personnes: 3, dateDepart: dateDans(10) },
    });
    assert.equal(r.status, 200);
    assert.equal(r.data.lignes[0].sousTotal, 300);
    assert.equal(r.data.total, 300);
    assert.equal(r.data.valide, true);
  });
  await test("refus d'une date passée avec message explicite", async () => {
    const r = await appel("PATCH", `/panier/items/${sejour.id}`, {
      id: alice.id,
      body: { dateDepart: "2020-01-01" },
    });
    assert.equal(r.status, 400);
    assert.match(r.data.message, /date de départ/);
  });
  await test("refus d'une disponibilité insuffisante", async () => {
    const r = await appel("PATCH", `/panier/items/${sejour.id}`, { id: alice.id, body: { personnes: 6 } });
    assert.equal(r.status, 409); // 6 personnes pour 5 places
    assert.match(r.data.message, /place/);
    const r2 = await appel("PATCH", `/panier/items/${sejour.id}`, { id: alice.id, body: { personnes: 5 } });
    assert.equal(r2.status, 200);
  });
  await test("le panier reste en base (même client, nouvelle lecture)", async () => {
    const r = await appel("GET", "/panier", { id: alice.id });
    assert.equal(r.data.lignes.length, 1);
    assert.equal(r.data.lignes[0].personnes, 5);
  });
  await test("suppression d'un article", async () => {
    await appel("POST", "/panier/items", { id: bob.id, body: { sejourId: sejour.id } });
    const r = await appel("DELETE", `/panier/items/${sejour.id}`, { id: bob.id });
    assert.equal(r.data.lignes.length, 0);
  });

  console.log("\nUS2 — Identité des voyageurs et mode de réception");
  await test("blocage si le nombre de voyageurs ne correspond pas", async () => {
    const r = await appel("POST", "/commande/voyageurs", {
      id: alice.id,
      body: {
        modeReception: "pdf",
        lignes: [{ sejourId: sejour.id, dateDepart: dateDans(30), personnes: 2, voyageurs: [{ nom: "A", prenom: "B" }] }],
      },
    });
    assert.equal(r.status, 400);
  });
  await test("nom de plus de 256 caractères refusé", async () => {
    const r = await appel("POST", "/commande/voyageurs", {
      id: alice.id,
      body: {
        modeReception: "pdf",
        lignes: [{ sejourId: sejour.id, dateDepart: dateDans(30), personnes: 1, voyageurs: [{ nom: "x".repeat(257), prenom: "B" }] }],
      },
    });
    assert.equal(r.status, 400);
  });
  await test("mode de réception obligatoire (email ou PDF)", async () => {
    const r = await appel("POST", "/commande/voyageurs", {
      id: alice.id,
      body: { modeReception: "fax", lignes: [{ sejourId: sejour.id, dateDepart: dateDans(30), personnes: 1, voyageurs: [{ nom: "A", prenom: "B" }] }] },
    });
    assert.equal(r.status, 400);
  });

  console.log("\nUS3 — Paiement");
  const { data: c1 } = await commander(alice, 2);
  const commande = c1.commande;
  await test("paiement échoué (carte refusée) : motif renvoyé, panier conservé", async () => {
    const r = await appel("POST", "/commande/paiement", { id: alice.id, body: { commandeId: commande.id, ...CARTE_REFUSEE } });
    assert.equal(r.status, 402);
    assert.match(r.data.message, /refusée/);
    const panier = await appel("GET", "/panier", { id: alice.id });
    assert.equal(panier.data.lignes.length, 1);
  });
  await test("paiement échoué (timeout)", async () => {
    const r = await appel("POST", "/commande/paiement", { id: alice.id, body: { commandeId: commande.id, ...CARTE_TIMEOUT } });
    assert.equal(r.status, 402);
    assert.match(r.data.message, /Délai/);
  });
  await test("blocage de la confirmation sans paiement validé (US5)", async () => {
    const r = await appel("POST", "/commande/confirmer", { id: admin.id, body: { commandeId: commande.id } });
    assert.equal(r.status, 409);
  });
  await test("paiement réussi : commande payée et panier vidé", async () => {
    const r = await appel("POST", "/commande/paiement", { id: alice.id, body: { commandeId: commande.id, ...CARTE_OK } });
    assert.equal(r.status, 200);
    assert.equal(r.data.commande.statut_paiement, "payee");
    const panier = await appel("GET", "/panier", { id: alice.id });
    assert.equal(panier.data.lignes.length, 0);
  });
  await test("aucune donnée de carte enregistrée", async () => {
    const colonnes = db.prepare("PRAGMA table_info(paiements)").all().map((c) => c.name);
    assert.deepEqual(colonnes, ["id", "commande_id", "statut", "motif", "cree_le"]);
  });

  console.log("\nUS5 — Suivi des paiements (vendeur)");
  await test("affichage des statuts multiples et filtre par statut de paiement", async () => {
    await commander(bob, 1); // reste en attente
    const payees = await appel("GET", "/commandes?statut_paiement=payee", { id: admin.id });
    assert.ok(payees.data.commandes.every((c) => c.statut_paiement === "payee"));
    assert.ok(payees.data.commandes.some((c) => c.id === commande.id));
    const attente = await appel("GET", "/commandes?statut_paiement=en_attente", { id: admin.id });
    assert.ok(attente.data.commandes.every((c) => c.statut_paiement === "en_attente"));
  });
  await test("annulation automatique d'une commande non payée après le délai", async () => {
    const { data } = await commander(bob, 1);
    db.prepare("UPDATE commandes SET cree_le = datetime('now', '-31 minutes') WHERE id = ?").run(data.commande.id);
    const r = await appel("GET", `/commande/${data.commande.id}`, { id: bob.id });
    assert.equal(r.data.commande.statut, "annulee");
  });

  console.log("\nUS4 — Réception et confirmation par le vendeur");
  await test("notification vendeur : commande payée à traiter", async () => {
    const r = await appel("GET", "/commandes/a-traiter", { id: admin.id });
    assert.ok(r.data.nombre >= 1);
  });
  await test("seul un compte vendeur peut confirmer", async () => {
    const r = await appel("POST", "/commande/confirmer", { id: alice.id, body: { commandeId: commande.id } });
    assert.equal(r.status, 403);
  });
  await test("indisponibilité détectée à la confirmation : blocage avec message", async () => {
    const { data } = await commander(bob, 3, "pdf");
    await appel("POST", "/commande/paiement", { id: bob.id, body: { commandeId: data.commande.id, ...CARTE_OK } });
    db.prepare("UPDATE sejours SET places = 1 WHERE id = ?").run(sejour.id);
    const r = await appel("POST", "/commande/confirmer", { id: admin.id, body: { commandeId: data.commande.id } });
    db.prepare("UPDATE sejours SET places = 5 WHERE id = ?").run(sejour.id);
    assert.equal(r.status, 409);
    assert.match(r.data.message, /Indisponible/);
  });
  await test("workflow complet : confirmation, places décomptées, client notifié", async () => {
    const r = await appel("POST", "/commande/confirmer", { id: admin.id, body: { commandeId: commande.id } });
    assert.equal(r.status, 200);
    assert.equal(r.data.commande.statut, "confirmee");
    const s = db.prepare("SELECT places FROM sejours WHERE id = ?").get(sejour.id);
    assert.equal(s.places, 3);
    const notifs = await appel("GET", "/notifications", { id: alice.id });
    assert.ok(notifs.data.notifications.some((n) => /confirmée/.test(n.message)));
  });

  console.log("\nUS6 / US7 — Billets");
  await test("émission automatique puis envoi par email", async () => {
    const r = await appel("GET", `/commande/${commande.id}`, { id: alice.id });
    assert.equal(r.data.commande.statut_billets, "envoye");
    const statuts = r.data.commande.envois.map((e) => e.statut);
    assert.ok(statuts.includes("emis") && statuts.includes("envoye"));
  });
  await test("accès aux billets réservé au propriétaire", async () => {
    assert.equal((await appel("GET", `/commande/${commande.id}/billets`, { id: alice.id })).status, 200);
    assert.equal((await appel("GET", `/commande/${commande.id}/billets`, { id: bob.id })).status, 403);
    assert.equal((await appel("GET", `/commande/${commande.id}/billets`)).status, 401);
  });
  await test("échec d'envoi : 3 tentatives journalisées, puis renvoi par le client", async () => {
    const { data } = await commander(bob, 1, "email", `bob.${SUFFIXE}@echec.test`);
    const id = data.commande.id;
    await appel("POST", "/commande/paiement", { id: bob.id, body: { commandeId: id, ...CARTE_OK } });
    const r = await appel("POST", "/commande/confirmer", { id: admin.id, body: { commandeId: id } });
    assert.equal(r.data.commande.statut_billets, "echec");
    assert.equal(r.data.commande.envois.filter((e) => e.statut === "echec").length, 3);
    const renvoi = await appel("POST", `/commande/${id}/billets/renvoyer`, {
      id: bob.id,
      body: { email: `bob.${SUFFIXE}@exemple.fr` },
    });
    assert.equal(renvoi.data.commande.statut_billets, "envoye");
  });
  await test("renvoi manuel déclenché par le vendeur, journalisé avec horodatage", async () => {
    const r = await appel("POST", `/commande/${commande.id}/billets/renvoyer`, { id: admin.id, body: {} });
    assert.equal(r.status, 200);
    const dernier = r.data.commande.envois[0];
    assert.equal(dernier.declenche_par, "vendeur");
    assert.ok(dernier.cree_le);
  });
  await test("mode PDF : billets émis, téléchargeables", async () => {
    const { data } = await commander(alice, 1, "pdf");
    const id = data.commande.id;
    await appel("POST", "/commande/paiement", { id: alice.id, body: { commandeId: id, ...CARTE_OK } });
    const r = await appel("POST", "/commande/confirmer", { id: admin.id, body: { commandeId: id } });
    assert.equal(r.data.commande.statut_billets, "emis");
    const billets = await appel("GET", `/commande/${id}/billets`, { id: alice.id });
    assert.equal(billets.data.commande.lignes[0].voyageurs[0].prenom, "V1");
  });

  console.log("\nComptes et rôles");
  await test("le client modifie son profil", async () => {
    const r = await appel("PUT", "/compte", { id: alice.id, body: { nom: "Alice B.", email: alice.email } });
    assert.equal(r.data.user.nom, "Alice B.");
  });
  await test("changement de mot de passe : ancien vérifié", async () => {
    const faux = await appel("PUT", "/compte/mot-de-passe", { id: alice.id, body: { ancien: "faux", nouveau: "nouveaumdp" } });
    assert.equal(faux.status, 401);
    const ok = await appel("PUT", "/compte/mot-de-passe", { id: alice.id, body: { ancien: "motdepasse", nouveau: "nouveaumdp" } });
    assert.equal(ok.status, 200);
  });
  await test("le vendeur change le rôle d'un compte, mais pas le sien", async () => {
    const r = await appel("PUT", `/utilisateurs/${bob.id}/role`, { id: admin.id, body: { role: "admin" } });
    assert.equal(r.data.utilisateur.role, "admin");
    const soi = await appel("PUT", `/utilisateurs/${admin.id}/role`, { id: admin.id, body: { role: "client" } });
    assert.equal(soi.status, 400);
    const client = await appel("PUT", `/utilisateurs/${admin.id}/role`, { id: alice.id, body: { role: "client" } });
    assert.equal(client.status, 403);
  });
} finally {
  // ---------- Nettoyage ----------
  const ids = db.prepare("SELECT id FROM utilisateurs WHERE email LIKE ?").all(`%.${SUFFIXE}@test.reactfb`).map((u) => u.id);
  const nettoyer = db.transaction(() => {
    for (const uid of ids) {
      const commandes = db.prepare("SELECT id FROM commandes WHERE utilisateur_id = ?").all(uid);
      for (const { id } of commandes) {
        db.prepare("DELETE FROM voyageurs WHERE ligne_id IN (SELECT id FROM lignes_commande WHERE commande_id = ?)").run(id);
        for (const table of ["lignes_commande", "paiements", "envois"]) {
          db.prepare(`DELETE FROM ${table} WHERE commande_id = ?`).run(id);
        }
        db.prepare("DELETE FROM commandes WHERE id = ?").run(id);
      }
      for (const table of ["notifications", "panier"]) {
        db.prepare(`DELETE FROM ${table} WHERE utilisateur_id = ?`).run(uid);
      }
      db.prepare("DELETE FROM utilisateurs WHERE id = ?").run(uid);
    }
    db.prepare("DELETE FROM sejours WHERE id = ?").run(sejour.id);
  });
  nettoyer();
}

console.log(`\n${reussis} test(s) réussi(s), ${echoues} échoué(s)`);
process.exit(echoues > 0 ? 1 : 0);
