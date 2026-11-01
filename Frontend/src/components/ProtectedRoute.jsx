import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "../context/AuthContext";

// redirection : page de connexion de l'espace concerné (client ou admin)
export default function ProtectedRoute({ redirection = "/login" }) {
  const { estConnecte, chargement } = useAuth();
  // Page demandée : on y reviendra après la connexion (ex. /commande depuis le panier)
  const location = useLocation();

  // 1. La session n'est pas encore restaurée (useEffect de AuthProvider) : on attend
  if (chargement) {
    return <p className="info">Chargement...</p>;
  }

  // 2. Personne n'est connecté : retour à la page de connexion
  if (!estConnecte) {
    return <Navigate to={redirection} replace state={{ depuis: location.pathname }} />;
  }

  // 3. Connecté : on affiche la route enfant
  return <Outlet />;
}
