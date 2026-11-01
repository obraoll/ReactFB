import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { put } from "../api";

// Gestion du compte client : profil et mot de passe
export default function MonCompte() {
  const { utilisateur, mettreAJourSession } = useAuth();

  const [profil, setProfil] = useState({ nom: utilisateur.nom, email: utilisateur.email });
  const [messageProfil, setMessageProfil] = useState({ texte: "", erreur: false });

  const [mdp, setMdp] = useState({ ancien: "", nouveau: "", confirmation: "" });
  const [messageMdp, setMessageMdp] = useState({ texte: "", erreur: false });

  const enregistrerProfil = async (e) => {
    e.preventDefault();
    try {
      const { user } = await put("/compte", profil);
      mettreAJourSession(user);
      setMessageProfil({ texte: "Profil enregistré.", erreur: false });
    } catch (err) {
      setMessageProfil({ texte: err.message, erreur: true });
    }
  };

  const changerMotDePasse = async (e) => {
    e.preventDefault();
    if (mdp.nouveau !== mdp.confirmation) {
      setMessageMdp({ texte: "Les deux nouveaux mots de passe sont différents.", erreur: true });
      return;
    }
    try {
      const data = await put("/compte/mot-de-passe", { ancien: mdp.ancien, nouveau: mdp.nouveau });
      setMessageMdp({ texte: data.message, erreur: false });
    } catch (err) {
      setMessageMdp({ texte: err.message, erreur: true });
    } finally {
      setMdp({ ancien: "", nouveau: "", confirmation: "" });
    }
  };

  return (
    <div className="etroit">
      <h1 className="page-title">Mon compte</h1>

      <form className="bloc" onSubmit={enregistrerProfil}>
        <h2>Profil</h2>
        <input
          placeholder="Nom"
          value={profil.nom}
          onChange={(e) => setProfil({ ...profil, nom: e.target.value })}
        />
        <input
          type="email"
          placeholder="Email"
          value={profil.email}
          onChange={(e) => setProfil({ ...profil, email: e.target.value })}
        />
        {messageProfil.texte && (
          <p className={messageProfil.erreur ? "error" : "success"}>{messageProfil.texte}</p>
        )}
        <button className="main" type="submit" disabled={!profil.nom || !profil.email}>
          Enregistrer
        </button>
      </form>

      <form className="bloc" onSubmit={changerMotDePasse}>
        <h2>Mot de passe</h2>
        <input
          type="password"
          placeholder="Mot de passe actuel"
          value={mdp.ancien}
          onChange={(e) => setMdp({ ...mdp, ancien: e.target.value })}
          autoComplete="current-password"
        />
        <input
          type="password"
          placeholder="Nouveau mot de passe (8 caractères minimum)"
          value={mdp.nouveau}
          onChange={(e) => setMdp({ ...mdp, nouveau: e.target.value })}
          autoComplete="new-password"
        />
        <input
          type="password"
          placeholder="Confirmer le nouveau mot de passe"
          value={mdp.confirmation}
          onChange={(e) => setMdp({ ...mdp, confirmation: e.target.value })}
          autoComplete="new-password"
        />
        {messageMdp.texte && (
          <p className={messageMdp.erreur ? "error" : "success"}>{messageMdp.texte}</p>
        )}
        <button
          className="main"
          type="submit"
          disabled={!mdp.ancien || mdp.nouveau.length < 8 || !mdp.confirmation}
        >
          Changer le mot de passe
        </button>
      </form>
    </div>
  );
}
