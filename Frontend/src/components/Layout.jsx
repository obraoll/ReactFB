import { Link, NavLink, Outlet, useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import { usePanier } from "../context/PanierContext";
import { useCompteur } from "../hooks/useCompteur";

// Partie commune du FrontOffice (espace client, ouvert aux visiteurs)
export default function Layout() {
  const { utilisateur, estConnecte, deconnecter } = useAuth();
  const { nombreArticles } = usePanier();
  const nonLues = useCompteur("/notifications", "nonLues", estConnecte);
  const navigate = useNavigate();

  const handleDeconnexion = () => {
    deconnecter();
    navigate("/login", { replace: true });
  };

  return (
    <>
      <header className="navbar">
        <Link to="/catalogue" className="navbar-logo">
          ReactFB Voyages
        </Link>

        {/* NavLink ajoute la classe "active" sur le lien de la page affichée */}
        <nav className="navbar-links">
          <NavLink to="/catalogue">Séjours</NavLink>
          <NavLink to="/panier">Panier ({nombreArticles})</NavLink>

          {estConnecte ? (
            <>
              <NavLink to="/mes-reservations">
                Mes réservations{nonLues > 0 && <span className="badge">{nonLues}</span>}
              </NavLink>
              <NavLink to="/mon-compte" className="navbar-user">
                {utilisateur.nom}
              </NavLink>
              <button onClick={handleDeconnexion}>Déconnexion</button>
            </>
          ) : (
            <>
              <NavLink to="/login">Connexion</NavLink>
              <NavLink to="/inscription">Inscription</NavLink>
            </>
          )}
        </nav>
      </header>

      <main className="page page-wide">
        <div className="container">
          {/* La page de la route enfant s'affiche ici */}
          <Outlet />
        </div>
      </main>
    </>
  );
}
