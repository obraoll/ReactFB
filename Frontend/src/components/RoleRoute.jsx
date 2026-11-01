import { Navigate, Outlet } from "react-router";
import { useAuth } from "../context/AuthContext";

// Gardien par rôle.
// visiteur = true : une personne non connectée peut aussi entrer (catalogue, panier).
// Sinon il est placé À L'INTÉRIEUR de ProtectedRoute : l'utilisateur est forcément connecté.
export default function RoleRoute({ role, visiteur = false }) {
  const { utilisateur, chargement, accueil } = useAuth();

  // La session n'est pas encore restaurée (useEffect de AuthProvider) : on attend
  if (chargement) {
    return <p className="info">Chargement...</p>;
  }

  if (!utilisateur) {
    return visiteur ? <Outlet /> : <Navigate to="/login" replace />;
  }
  console.log("[RoleRoute]", { attendu: role, actuel: utilisateur.role });

  // Mauvais espace : renvoi vers l'accueil de son propre espace
  if (utilisateur.role !== role) {
    return <Navigate to={accueil} replace />;
  }

  return <Outlet />;
}
