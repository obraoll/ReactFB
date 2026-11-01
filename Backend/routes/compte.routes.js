import { Router } from "express";
import { modifierProfil, changerMotDePasse } from "../controllers/compte.controller.js";
import { exigerConnexion } from "../middlewares/acces.js";

const router = Router();

// Le préfixe /api/compte est ajouté dans server.js
router.put("/", exigerConnexion, modifierProfil);
router.put("/mot-de-passe", exigerConnexion, changerMotDePasse);

export default router;
