import { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import { useAuth } from "./AuthContext";
import { get, post, patch, del } from "../api";
import { demain } from "../utils/texte";

const PanierContext = createContext(null);

// Nombre maximal de personnes par séjour dans le panier
const QUANTITE_MAX = 10;
const PREFIXE_CLE = "panier-";
// Panier d'un visiteur non connecté (US : « client visiteur ou connecté »)
const CLE_VISITEUR = PREFIXE_CLE + "visiteur";

// Lit le panier sauvegardé dans le navigateur ; panier vide si absent ou illisible
function lireStockage(cle) {
  console.log("[init] lecture du panier", cle);
  try {
    const valeur = JSON.parse(localStorage.getItem(cle));
    return Array.isArray(valeur) ? valeur : [];
  } catch {
    return [];
  }
}

// Vérifie la cohérence d'une ligne : renvoie le message d'erreur, ou "" si tout va bien
// (même règle que le serveur, Backend/controllers/panier.controller.js)
function validerLigne(ligne) {
  if (ligne.places === 0) return "Séjour complet.";
  if (!ligne.dateDepart) return "Choisissez une date de départ.";
  if (ligne.dateDepart < demain()) return "La date de départ doit être après aujourd'hui.";
  if (ligne.personnes > ligne.places) {
    return `Plus que ${ligne.places} place(s) disponible(s).`;
  }
  return "";
}

// Valeurs communes aux deux modes, calculées à partir des lignes (jamais stockées)
function useValeurPanier(lignes, total, erreurAction, actions) {
  // { 1: 3, 2: 1 } = 3 personnes pour le séjour 1 et 1 pour le séjour 2
  const quantites = useMemo(() => {
    const resultat = {};
    for (const l of lignes) resultat[l.id] = l.personnes;
    return resultat;
  }, [lignes]);

  // { 1: "Choisissez une date de départ." } : seulement les lignes incohérentes
  const erreurs = useMemo(() => {
    const resultat = {};
    for (const l of lignes) {
      const erreur = l.erreur ?? validerLigne(l);
      if (erreur) resultat[l.id] = erreur;
    }
    return resultat;
  }, [lignes]);

  const panierValide = lignes.length > 0 && Object.keys(erreurs).length === 0;

  return useMemo(() => {
    console.log("[useMemo] value du panier recalculée");
    return {
      lignes,
      quantites,
      nombreArticles: lignes.length,
      total,
      erreurs,
      panierValide,
      erreurAction,
      QUANTITE_MAX,
      ...actions,
    };
  }, [lignes, quantites, total, erreurs, panierValide, erreurAction, actions]);
}

// ---------- Mode 1 : client connecté, panier enregistré sur le serveur (API /panier) ----------
function PanierServeur({ children }) {
  const [panier, setPanier] = useState({ lignes: [], total: 0 });
  const [erreurAction, setErreurAction] = useState("");
  console.log("[rendu] PanierServeur, lignes =", panier.lignes);

  // Chaque appel renvoie le panier complet recalculé par le serveur.
  // Une modification refusée (date invalide, places insuffisantes) affiche le message du serveur.
  const executer = useCallback(async (requete) => {
    try {
      const data = await requete();
      setPanier({ lignes: data.lignes, total: data.total });
      setErreurAction("");
    } catch (err) {
      setErreurAction(err.message);
    }
  }, []);

  // Au montage : reprend le panier rempli en visiteur, puis lit le panier du compte
  useEffect(() => {
    const reprendre = async () => {
      const visiteur = lireStockage(CLE_VISITEUR);
      for (const l of visiteur) {
        await post("/panier/items", {
          sejourId: l.id,
          dateDepart: l.dateDepart,
          personnes: l.personnes,
        }).catch(() => {});
      }
      localStorage.removeItem(CLE_VISITEUR);
      return get("/panier");
    };
    console.log("[useEffect] chargement du panier depuis le serveur");
    executer(reprendre);
  }, [executer]);

  const actions = useMemo(
    () => ({
      ajouter: (sejour) => executer(() => post("/panier/items", { sejourId: sejour.id })),
      modifier: (id, champs) => executer(() => patch(`/panier/items/${id}`, champs)),
      retirer: (id) => executer(() => del(`/panier/items/${id}`)),
      vider: () => executer(() => del("/panier")),
      actualiser: () => executer(() => get("/panier")),
    }),
    [executer]
  );

  const value = useValeurPanier(panier.lignes, panier.total, erreurAction, actions);
  return <PanierContext.Provider value={value}>{children}</PanierContext.Provider>;
}

// ---------- Mode 2 : visiteur, panier gardé dans le navigateur (localStorage) ----------
function PanierLocal({ cle, children }) {
  // Initialisation paresseuse : lecture au premier rendu seulement
  const [lignes, setLignes] = useState(() => lireStockage(cle));
  const [erreurAction, setErreurAction] = useState("");
  console.log("[rendu] PanierLocal, lignes =", lignes);

  // Sauvegarde à chaque modification du panier
  useEffect(() => {
    console.log("[useEffect] panier sauvegardé");
    localStorage.setItem(cle, JSON.stringify(lignes));
  }, [cle, lignes]);

  const ajouter = useCallback((sejour) => {
    console.log("[panier] ajouter :", sejour.nom);
    setLignes((prev) => {
      const existante = prev.find((l) => l.id === sejour.id);
      // Cas 1 : séjour absent -> nouvelle ligne pour 1 personne, date à choisir
      if (!existante) {
        return [
          ...prev,
          {
            id: sejour.id,
            nom: sejour.nom,
            emoji: sejour.emoji,
            prix: sejour.prix,
            duree: sejour.duree,
            places: sejour.places,
            dateDepart: "",
            personnes: 1,
          },
        ];
      }
      // Cas 3 : maximum atteint (10 personnes ou plus de place) -> rien ne change
      if (existante.personnes >= Math.min(QUANTITE_MAX, sejour.places)) return prev;
      // Cas 2 : séjour déjà présent -> une personne de plus (nouvelle ligne, nouveau tableau)
      return prev.map((l) =>
        l.id === sejour.id ? { ...l, personnes: l.personnes + 1 } : l
      );
    });
  }, []);

  // Modifie la date de départ ou le nombre de personnes directement depuis le panier
  const modifier = useCallback((id, champs) => {
    setLignes((prev) => prev.map((l) => (l.id === id ? { ...l, ...champs } : l)));
  }, []);

  const retirer = useCallback((id) => {
    setLignes((prev) => prev.filter((l) => l.id !== id));
  }, []);

  const vider = useCallback(() => {
    setLignes([]);
  }, []);

  // Relit prix et places sur le serveur (disponibilité réelle).
  // Un séjour supprimé du catalogue disparaît du panier.
  const actualiser = useCallback(async () => {
    try {
      const { sejours } = await get("/sejours");
      setLignes((prev) =>
        prev
          .filter((l) => sejours.some((s) => s.id === l.id))
          .map((l) => {
            const s = sejours.find((s) => s.id === l.id);
            return { ...l, nom: s.nom, prix: s.prix, duree: s.duree, places: s.places };
          })
      );
      setErreurAction("");
    } catch (err) {
      setErreurAction(err.message);
    }
  }, []);

  const total = useMemo(
    () => lignes.reduce((somme, l) => somme + l.prix * l.personnes, 0),
    [lignes]
  );

  const actions = useMemo(
    () => ({ ajouter, modifier, retirer, vider, actualiser }),
    [ajouter, modifier, retirer, vider, actualiser]
  );

  const value = useValeurPanier(lignes, total, erreurAction, actions);
  return <PanierContext.Provider value={value}>{children}</PanierContext.Provider>;
}

// Enveloppe : choisit le mode selon l'utilisateur, et recrée le panier quand il change (prop key)
export function PanierProvider({ children }) {
  const { utilisateur } = useAuth();

  if (utilisateur?.role === "client") {
    return <PanierServeur key={utilisateur.id}>{children}</PanierServeur>;
  }
  const cle = utilisateur ? PREFIXE_CLE + utilisateur.email : CLE_VISITEUR;
  return (
    <PanierLocal key={cle} cle={cle}>
      {children}
    </PanierLocal>
  );
}

export function usePanier() {
  const ctx = useContext(PanierContext);
  if (!ctx) {
    throw new Error("usePanier doit être utilisé à l'intérieur de <PanierProvider>");
  }
  return ctx;
}
