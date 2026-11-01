import { useState, useEffect } from "react";
import { useLocation } from "react-router";
import { get } from "../api";

// Lit un nombre sur le serveur (ex. notifications non lues), à chaque changement de page
// puis toutes les 15 secondes. `actif` = false : aucune requête (visiteur non connecté).
export function useCompteur(route, champ, actif = true) {
  const [nombre, setNombre] = useState(0);
  const { pathname } = useLocation();

  useEffect(() => {
    if (!actif) return;
    const lire = () =>
      get(route)
        .then((data) => setNombre(data[champ]))
        .catch(() => {});
    lire();
    const id = setInterval(lire, 15000);
    // Nettoyage : on arrête le minuteur en quittant la page
    return () => clearInterval(id);
  }, [route, champ, actif, pathname]);

  return actif ? nombre : 0;
}
