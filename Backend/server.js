import express from 'express';
import authRoutes from './routes/auth.routes.js';
import sejoursRoutes from './routes/sejours.routes.js';
import commandesRoutes from './routes/commandes.routes.js';
import notificationsRoutes from './routes/notifications.routes.js';
import panierRoutes from './routes/panier.routes.js';
import compteRoutes from './routes/compte.routes.js';
import utilisateursRoutes from './routes/utilisateurs.routes.js';
import { identifier } from './middlewares/acces.js';
import { annulerCommandesExpirees } from './controllers/commandes.controller.js';

const app = express();
const PORT = 3000;

// Lit le corps JSON envoyé par React (req.body)
// Pas besoin de cors : le proxy de Vite (vite.config.js) envoie /api vers ce serveur
app.use(express.json());

// Ajoute req.utilisateur à chaque requête (voir middlewares/acces.js)
app.use(identifier);

// Chaque routeur reçoit un préfixe : /api/inscription, /api/sejours, ...
app.use('/api', authRoutes);
app.use('/api/sejours', sejoursRoutes);
app.use('/api', commandesRoutes);
app.use('/api/panier', panierRoutes);
app.use('/api/compte', compteRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/utilisateurs', utilisateursRoutes);

app.get('/api/health', (req, res) => res.json({ ok: true }));

// Toutes les minutes : annule les commandes non payées dans le délai
setInterval(annulerCommandesExpirees, 60 * 1000);

app.listen(PORT, () => {
  console.log(`🚀 API prête sur http://localhost:${PORT}`);
});
