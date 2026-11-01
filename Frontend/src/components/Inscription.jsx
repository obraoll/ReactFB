import { useState, useRef, useEffect } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import { post } from "../api";

export default function Inscription() {
  const { connecter, estConnecte, accueil } = useAuth();
  const navigate = useNavigate();

  // Un seul état objet pour tout le formulaire
  const [form, setForm] = useState({ nom: "", email: "", motDePasse: "", confirmation: "" });
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);

  const nomRef = useRef(null);

  useEffect(() => {
    nomRef.current?.focus();
  }, []);

  // [e.target.name] : met à jour le champ dont le "name" correspond (spread de l'ancien objet)
  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.motDePasse !== form.confirmation) {
      setErreur("Les mots de passe ne correspondent pas.");
      return;
    }
    setErreur("");
    setEnvoi(true);
    try {
      await post("/inscription", {
        nom: form.nom,
        email: form.email,
        mot_de_passe: form.motDePasse,
      });
    } catch (err) {
      // Échec de l'inscription (email déjà utilisé, champ invalide...)
      setErreur(err.message);
      setEnvoi(false);
      return;
    }

    // Compte créé : on connecte directement l'utilisateur
    try {
      await connecter(form.email.trim(), form.motDePasse);
      navigate("/catalogue", { replace: true });
    } catch {
      // Le compte existe déjà : on ne présente pas ça comme un échec d'inscription
      setErreur("Compte créé, mais la connexion automatique a échoué. Connecte-toi.");
      setEnvoi(false);
    }
  };

  if (estConnecte) {
    return <Navigate to={accueil} replace />;
  }

  return (
    <main className="page">
      <div className="card">
        <form onSubmit={handleSubmit}>
          <h1>Inscription</h1>

          <input
            ref={nomRef}
            name="nom"
            placeholder="Nom"
            value={form.nom}
            onChange={handleChange}
            required
          />
          <input
            type="email"
            name="email"
            placeholder="Email"
            value={form.email}
            onChange={handleChange}
            autoComplete="username"
            required
          />
          <input
            type="password"
            name="motDePasse"
            placeholder="Mot de passe (8 caractères min.)"
            minLength={8}
            value={form.motDePasse}
            onChange={handleChange}
            autoComplete="new-password"
            required
          />
          <input
            type="password"
            name="confirmation"
            placeholder="Confirmer le mot de passe"
            value={form.confirmation}
            onChange={handleChange}
            autoComplete="new-password"
            required
          />

          {erreur && <p className="error">{erreur}</p>}

          <button className="main" type="submit" disabled={envoi}>
            {envoi ? "Création..." : "Créer mon compte"}
          </button>

          <p className="switch">
            Déjà un compte ? <Link to="/login">Se connecter</Link>
          </p>
        </form>
      </div>
    </main>
  );
}
