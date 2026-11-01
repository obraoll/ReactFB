import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Ouvre (ou crée) la base à côté de ce fichier : Backend/database.db
const db = new Database(path.join(__dirname, 'database.db'));
db.pragma('journal_mode = WAL');

// ---------- Utilisateurs ----------
db.exec(`
  CREATE TABLE IF NOT EXISTS utilisateurs (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    nom          TEXT NOT NULL,
    email        TEXT NOT NULL UNIQUE,
    mot_de_passe TEXT NOT NULL,
    role         TEXT NOT NULL DEFAULT 'client',
    cree_le      DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Base créée avant l'ajout des rôles : on ajoute la colonne "role" si elle manque
const colonnes = db.prepare('PRAGMA table_info(utilisateurs)').all();
if (!colonnes.some((c) => c.name === 'role')) {
  db.exec("ALTER TABLE utilisateurs ADD COLUMN role TEXT NOT NULL DEFAULT 'client'");
}

// Compte administrateur par défaut, créé une seule fois (s'il n'y a aucun admin)
const admin = db.prepare("SELECT id FROM utilisateurs WHERE role = 'admin'").get();
if (!admin) {
  db.prepare(
    "INSERT INTO utilisateurs (nom, email, mot_de_passe, role) VALUES (?, ?, ?, 'admin')"
  ).run('Admin', 'admin@reactfb.fr', bcrypt.hashSync('admin1234', 10));
  console.log('👑 Compte admin créé : admin@reactfb.fr / admin1234');
}

// ---------- Séjours (catalogue) ----------
// prix = prix par personne ; duree = nombre de jours ; places = places encore disponibles
db.exec(`
  CREATE TABLE IF NOT EXISTS sejours (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    nom         TEXT NOT NULL,
    destination TEXT NOT NULL,
    description TEXT NOT NULL,
    prix        REAL NOT NULL,
    duree       INTEGER NOT NULL,
    places      INTEGER NOT NULL,
    categorie   TEXT NOT NULL,
    emoji       TEXT NOT NULL DEFAULT '✈️'
  )
`);

// Séjours d'exemple, ajoutés une seule fois (si la table est vide)
const { total } = db.prepare('SELECT COUNT(*) AS total FROM sejours').get();
if (total === 0) {
  const insert = db.prepare(
    `INSERT INTO sejours (nom, destination, description, prix, duree, places, categorie, emoji)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const seed = db.transaction((rows) => rows.forEach((r) => insert.run(...r)));
  seed([
    ['Week-end à Rome', 'Rome, Italie', 'Colisée, Vatican et trattorias, hôtel 3★ en centre-ville.', 390, 3, 20, 'City break', '🏛️'],
    ['Plages de Crète', 'Héraklion, Grèce', 'Hôtel les pieds dans l’eau, demi-pension incluse.', 820, 7, 12, 'Plage', '🏖️'],
    ['Safari au Kenya', 'Masai Mara, Kenya', 'Trois safaris en 4x4 avec guide, lodge sous tente.', 2150, 8, 6, 'Aventure', '🦁'],
    ['Aurores boréales', 'Tromsø, Norvège', 'Chasse aux aurores, chiens de traîneau et fjords.', 1490, 5, 8, 'Aventure', '🌌'],
    ['Lisbonne authentique', 'Lisbonne, Portugal', 'Tram 28, Alfama et pastéis de nata, guesthouse.', 460, 4, 15, 'City break', '🚋'],
    ['Ski à Chamonix', 'Chamonix, France', 'Forfait 6 jours et chalet au pied des pistes.', 980, 7, 10, 'Montagne', '🎿'],
    ['Bali zen', 'Ubud, Indonésie', 'Rizières, temples et retraite yoga en villa.', 1780, 10, 9, 'Plage', '🌴'],
    ['Marrakech et désert', 'Marrakech, Maroc', 'Riad dans la médina et nuit en bivouac à Agafay.', 640, 5, 14, 'Aventure', '🐪'],
  ]);
}

// ---------- Panier du client connecté ----------
// Une ligne par séjour et par client (clé primaire double) : jamais de doublon
db.exec(`
  CREATE TABLE IF NOT EXISTS panier (
    utilisateur_id INTEGER NOT NULL REFERENCES utilisateurs(id),
    sejour_id      INTEGER NOT NULL,
    date_depart    TEXT,
    personnes      INTEGER NOT NULL DEFAULT 1,
    PRIMARY KEY (utilisateur_id, sejour_id)
  )
`);

// ---------- Commandes (tunnel de réservation) ----------
// statut          : en_attente -> confirmee | refusee | annulee
// statut_paiement : en_attente -> payee | echouee
// statut_billets  : non_emis -> emis -> envoye | echec
db.exec(`
  CREATE TABLE IF NOT EXISTS commandes (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    utilisateur_id  INTEGER NOT NULL REFERENCES utilisateurs(id),
    montant         REAL NOT NULL,
    mode_reception  TEXT NOT NULL,
    email_reception TEXT,
    statut          TEXT NOT NULL DEFAULT 'en_attente',
    statut_paiement TEXT NOT NULL DEFAULT 'en_attente',
    statut_billets  TEXT NOT NULL DEFAULT 'non_emis',
    cree_le         DATETIME DEFAULT CURRENT_TIMESTAMP,
    paye_le         DATETIME
  );

  -- Une ligne = un séjour du panier (nom et prix recopiés au moment de la commande)
  CREATE TABLE IF NOT EXISTS lignes_commande (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    commande_id INTEGER NOT NULL REFERENCES commandes(id),
    sejour_id   INTEGER NOT NULL,
    nom         TEXT NOT NULL,
    prix        REAL NOT NULL,
    date_depart TEXT NOT NULL,
    date_retour TEXT NOT NULL,
    personnes   INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS voyageurs (
    id       INTEGER PRIMARY KEY AUTOINCREMENT,
    ligne_id INTEGER NOT NULL REFERENCES lignes_commande(id),
    nom      TEXT NOT NULL,
    prenom   TEXT NOT NULL
  );

  -- Journal des tentatives de paiement : aucune donnée de carte n'est enregistrée
  CREATE TABLE IF NOT EXISTS paiements (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    commande_id INTEGER NOT NULL REFERENCES commandes(id),
    statut      TEXT NOT NULL,
    motif       TEXT,
    cree_le     DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Journal des envois de billets (réussis ou échoués), horodatés
  CREATE TABLE IF NOT EXISTS envois (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    commande_id   INTEGER NOT NULL REFERENCES commandes(id),
    mode          TEXT NOT NULL,
    statut        TEXT NOT NULL,
    message       TEXT NOT NULL,
    declenche_par TEXT NOT NULL,
    cree_le       DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Messages affichés au client dans son espace (réservation confirmée, billets envoyés...)
  CREATE TABLE IF NOT EXISTS notifications (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    utilisateur_id INTEGER NOT NULL REFERENCES utilisateurs(id),
    message        TEXT NOT NULL,
    lu             INTEGER NOT NULL DEFAULT 0,
    cree_le        DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

export default db;
