# ReactFB Voyages

Site e-commerce de réservation de séjours (projet React BAC+3) : un espace client (catalogue, panier, réservation, paiement, billets) et un espace vendeur (commandes, séjours, utilisateurs).

**Stack :** React 19 + React Router + Vite pour le frontend ; Node, Express et SQLite (better-sqlite3) pour le backend.

## Lancer le projet

Deux terminaux :

```bash
# Terminal 1 : API sur http://localhost:3000
cd Backend
npm install
npm run dev

# Terminal 2 : site sur http://localhost:5173
cd Frontend
npm install
npm run dev
```

La base `Backend/database.db` est créée automatiquement au premier lancement, avec des séjours d'exemple et un compte vendeur.

## Comptes

| Espace | Adresse | Identifiants |
|---|---|---|
| Client | http://localhost:5173/login | créer un compte via « Inscription » |
| Vendeur | http://localhost:5173/admin/login | `admin@reactfb.fr` / `admin1234` |

## User stories couvertes (backlog Trello)

1. **Panier** : consultation, modification des dates et du nombre de personnes, recalcul immédiat, panier enregistré en base (`/api/panier`).
2. **Voyageurs** : identité de chaque voyageur et mode de réception des billets (email ou PDF).
3. **Paiement** : paiement simulé, avec motif en cas d'échec et nouvel essai sans perdre le panier.
4. **Confirmation vendeur** : notification, confirmation ou refus, revérification des places.
5. **Suivi des paiements** : filtre par statut, confirmation bloquée sans paiement, annulation automatique après 30 minutes.
6. **Réception des billets (client)** : statut émis / envoyés / échec, renvoi, téléchargement en PDF.
7. **Suivi des billets (vendeur)** : statut de livraison, renvoi manuel, journal horodaté.

Plus : gestion du compte client (`/mon-compte`) et gestion des rôles par le vendeur.

## Simulations (pas de vrai prestataire)

- **Paiement** : carte `4242 4242 4242 4242` acceptée, `4000 0000 0000 0002` refusée, `4000 0000 0000 0119` délai dépassé. Aucune donnée de carte n'est enregistrée.
- **Email** : une adresse se terminant par `@echec.test` simule un envoi impossible (3 tentatives automatiques, puis échec).
- **PDF** : la page des billets s'enregistre en PDF avec l'impression du navigateur.

## Tests

Avec le backend lancé :

```bash
cd Backend
npm test
```

Le script rejoue les scénarios de test des user stories, puis supprime les données qu'il a créées.

## Limite connue

Le contrôle d'accès est volontairement simple : le navigateur envoie l'id de l'utilisateur connecté, et le serveur relit son rôle en base. Ce n'est pas une vraie sécurité (il faudrait une session ou un jeton signé). Le site tourne aussi en HTTP en local, pas en HTTPS.

## Documentation

- [Choix des hooks React](docs/HOOKS.md) : où chaque hook est utilisé et pourquoi.
