import { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import { post } from "../api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [utilisateur, setUtilisateur] = useState(null);
  const [chargement, setChargement] = useState(true);

  // Restaure la session au rechargement de la page (F5)
  useEffect(() => {
    const sauvegarde = localStorage.getItem("utilisateur");
    if (sauvegarde) {
      console.log("[useEffect] session restaurée");
      setUtilisateur(JSON.parse(sauvegarde));
    }
    setChargement(false);
  }, []);

  // Vérifie les identifiants auprès du serveur.
  // En cas d'échec, l'Error lancée par api.js remonte jusqu'à Login (message du serveur)
  const connecter = useCallback(async (email, motDePasse) => {
    const { user } = await post("/connexion", { email, mot_de_passe: motDePasse });
    // Le serveur ne renvoie jamais le mot de passe : la session contient id, nom, email, role
    setUtilisateur(user);
    localStorage.setItem("utilisateur", JSON.stringify(user));
    return user;
  }, []);

  // Après une modification du profil : la session garde le nouveau nom et le nouvel email
  const mettreAJourSession = useCallback((user) => {
    setUtilisateur(user);
    localStorage.setItem("utilisateur", JSON.stringify(user));
  }, []);

  const deconnecter = useCallback(() => {
    setUtilisateur(null);
    localStorage.removeItem("utilisateur");
  }, []);

  const value = useMemo(() => {
    console.log("[useMemo] value du contexte recalculée");
    return {
      utilisateur,
      estConnecte: utilisateur !== null,
      estAdmin: utilisateur?.role === "admin",
      // Page d'accueil de l'espace de l'utilisateur connecté
      accueil: utilisateur?.role === "admin" ? "/admin" : "/catalogue",
      chargement,
      connecter,
      deconnecter,
      mettreAJourSession,
    };
  }, [utilisateur, chargement, connecter, deconnecter, mettreAJourSession]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth doit être utilisé à l'intérieur de <AuthProvider>");
  }
  return ctx;
}
