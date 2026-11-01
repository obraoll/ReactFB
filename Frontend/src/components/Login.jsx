import { useState, useRef, useEffect } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";

// role : "client" (/login) ou "admin" (/admin/login), chaque espace a sa propre connexion
export default function Login({ role }) {
  const { connecter, deconnecter, estConnecte, accueil } = useAuth();
  const estEspaceAdmin = role === "admin";
  const navigate = useNavigate();
  // Page qui a demandé la connexion (envoyée par ProtectedRoute), sinon l'accueil de l'espace
  const location = useLocation();
  const destination = location.state?.depuis ?? (estEspaceAdmin ? "/admin" : "/catalogue");

  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);

  const emailRef = useRef(null);

  // Focus sur le champ email au chargement
  useEffect(() => {
    emailRef.current?.focus();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErreur("");
    setEnvoi(true);
    try {
      const user = await connecter(email.trim(), motDePasse);
      // Le compte doit appartenir à l'espace de cette page de connexion
      if (user.role !== role) {
        deconnecter();
        throw new Error(
          estEspaceAdmin
            ? "Ce compte n'est pas un compte administrateur."
            : "Les administrateurs se connectent sur /admin/login."
        );
      }
      navigate(destination, { replace: true });
    } catch (err) {
      setErreur(err.message);
      setMotDePasse("");
    } finally {
      setEnvoi(false);
    }
  };

  // Déjà connecté : inutile d'afficher le formulaire
  if (estConnecte) {
    return <Navigate to={accueil} replace />;
  }

  return (
    <main className="page">
      <div className="card">
        <form onSubmit={handleSubmit}>
          <h1>{estEspaceAdmin ? "Administration" : "Connexion"}</h1>

          <input
            ref={emailRef}
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
          />

          <input
            type="password"
            placeholder="Mot de passe"
            value={motDePasse}
            onChange={(e) => setMotDePasse(e.target.value)}
            autoComplete="current-password"
          />

          {erreur && <p className="error">{erreur}</p>}

          <button className="main" type="submit" disabled={!email || !motDePasse || envoi}>
            {envoi ? "Connexion..." : "Se connecter"}
          </button>

          {!estEspaceAdmin && (
            <p className="switch">
              Pas encore de compte ? <Link to="/inscription">Créer un compte</Link>
            </p>
          )}
        </form>
      </div>
    </main>
  );
}
