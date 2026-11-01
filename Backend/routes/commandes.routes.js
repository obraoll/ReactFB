import { Router } from "express";
import {
  creerCommande,
  mesCommandes,
  voirCommande,
  payerCommande,
  billetsCommande,
  renvoyerBillets,
  listerCommandes,
  compterATraiter,
  confirmerCommande,
  refuserCommande,
} from "../controllers/commandes.controller.js";
import { exigerConnexion, exigerRole } from "../middlewares/acces.js";

const router = Router();

// Monté sur /api dans server.js. Les adresses reprennent celles des cartes Trello :
// /commandes (liste) et /commande/... (une commande)

// ---------- Listes ----------
router.get("/commandes", exigerRole("admin"), listerCommandes); // ?statut_paiement=payee
router.get("/commandes/a-traiter", exigerRole("admin"), compterATraiter);
router.get("/commandes/mes", exigerRole("client"), mesCommandes);

// ---------- Tunnel client ----------
router.post("/commande/voyageurs", exigerRole("client"), creerCommande);
router.post("/commande/paiement", exigerRole("client"), payerCommande);

// ---------- Vendeur ----------
router.post("/commande/confirmer", exigerRole("admin"), confirmerCommande);
router.post("/commande/refuser", exigerRole("admin"), refuserCommande);

// ---------- Une commande et ses billets ----------
router.get("/commande/:id", exigerConnexion, voirCommande);
router.get("/commande/:id/billets", exigerRole("client"), billetsCommande);
router.post("/commande/:id/billets/renvoyer", exigerConnexion, renvoyerBillets);

export default router;
