import { Link, NavLink, Outlet, useNavigate } from "react-router";
import { useAuth } from "../../context/AuthContext";
import { useCompteur } from "../../hooks/useCompteur";

// Partie commune du BackOffice (espace vendeur), séparé de l'espace client
export default function AdminLayout() {
  const { utilisateur, deconnecter } = useAuth();
  // Notification vendeur : commandes payées qui attendent sa confirmation
  const aTraiter = useCompteur("/commandes/a-traiter", "nombre");
  const navigate = useNavigate();

  const handleDeconnexion = () => {
    deconnecter();
    navigate("/admin/login", { replace: true });
  };

  return (
    <>
      <header className="navbar">
        <Link to="/admin" className="navbar-logo">
          ReactFB <span className="navbar-tag">Vendeur</span>
        </Link>

        <nav className="navbar-links">
          <NavLink to="/admin/commandes">
            Commandes{aTraiter > 0 && <span className="badge">{aTraiter}</span>}
          </NavLink>
          <NavLink to="/admin/sejours">Séjours</NavLink>
          <NavLink to="/admin/utilisateurs">Utilisateurs</NavLink>

          <span className="navbar-user">{utilisateur.nom}</span>
          <button onClick={handleDeconnexion}>Déconnexion</button>
        </nav>
      </header>

      <main className="page page-wide">
        <div className="container">
          <Outlet />
        </div>
      </main>
    </>
  );
}
