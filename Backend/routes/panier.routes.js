import { Router } from "express";
import {
  voirPanier,
  ajouterAuPanier,
  modifierLignePanier,
  retirerDuPanier,
  viderPanier,
} from "../controllers/panier.controller.js";
import { exigerRole } from "../middlewares/acces.js";

const router = Router();

// Le préfixe /api/panier est ajouté dans server.js (client connecté uniquement ;
// le panier d'un visiteur reste dans son navigateur jusqu'à sa connexion)
router.get("/", exigerRole("client"), voirPanier);
router.delete("/", exigerRole("client"), viderPanier);
router.post("/items", exigerRole("client"), ajouterAuPanier);
router.patch("/items/:id", exigerRole("client"), modifierLignePanier);
router.delete("/items/:id", exigerRole("client"), retirerDuPanier);

export default router;
