import { Router } from "express";
import {
  listerSejours,
  creerSejour,
  modifierSejour,
  supprimerSejour,
} from "../controllers/sejours.controller.js";
import { exigerRole } from "../middlewares/acces.js";

const router = Router();

// Le préfixe /api/sejours est ajouté dans server.js
// Lecture publique (visiteurs compris), modifications réservées au vendeur
router.get("/", listerSejours);
router.post("/", exigerRole("admin"), creerSejour);
router.put("/:id", exigerRole("admin"), modifierSejour);
router.delete("/:id", exigerRole("admin"), supprimerSejour);

export default router;
