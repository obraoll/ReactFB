import { useState, useMemo, useRef, useEffect } from "react";
import { useSearchParams } from "react-router";
import { usePanier } from "../context/PanierContext";
import { get } from "../api";
import { normaliser } from "../utils/texte";
import { useDebounce } from "../hooks/useDebounce";
import BarreRecherche from "./BarreRecherche";
import SejourCard from "./SejourCard";

export default function Catalogue() {
  const { ajouter, quantites, QUANTITE_MAX } = usePanier();
  const [params, setParams] = useSearchParams();

  const [sejours, setSejours] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");

  // saisie = ce que tape l'utilisateur ; terme = valeur validée après 300 ms sans frappe
  const [saisie, setSaisie] = useState(params.get("q") ?? "");
  const terme = useDebounce(saisie, 300);
  const inputRef = useRef(null);

  console.log("[rendu] Catalogue, saisie =", saisie, "| terme =", terme);

  // Catégorie choisie, gardée dans l'URL comme la recherche : /catalogue?categorie=Plage
  const categorie = params.get("categorie") ?? "";

  // Charge les séjours depuis la base, une fois au montage
  useEffect(() => {
    get("/sejours")
      .then((data) => setSejours(data.sejours))
      .catch((err) => setErreur(err.message))
      .finally(() => setChargement(false));
  }, []);

  // Raccourci clavier : la touche "/" donne le focus à la barre de recherche
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target.tagName;
      if (e.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    console.log("[useEffect] écouteur clavier ajouté");
    window.addEventListener("keydown", onKeyDown);
    return () => {
      console.log("[useEffect] écouteur clavier retiré");
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  // Synchronise l'URL avec le terme validé : /catalogue?q=clavier
  useEffect(() => {
    if ((params.get("q") ?? "") === terme) return;
    console.log("[useEffect] mise à jour de l'URL :", terme);
    setParams(
      (prev) => {
        const suivants = new URLSearchParams(prev);
        if (terme) suivants.set("q", terme);
        else suivants.delete("q");
        return suivants;
      },
      { replace: true }
    );
  }, [terme, params, setParams]);

  const choisirCategorie = (valeur) => {
    setParams(
      (prev) => {
        const suivants = new URLSearchParams(prev);
        if (valeur) suivants.set("categorie", valeur);
        else suivants.delete("categorie");
        return suivants;
      },
      { replace: true }
    );
  };

  // Liste des catégories, déduite des séjours (sans doublon)
  const categories = useMemo(
    () => [...new Set(sejours.map((s) => s.categorie))].sort(),
    [sejours]
  );

  // Filtre sur le nom, la destination et la catégorie, sans tenir compte des majuscules ni des accents
  const sejoursFiltres = useMemo(() => {
    console.log("[useMemo] filtrage pour :", terme, categorie);
    const t = normaliser(terme);
    return sejours.filter(
      (s) =>
        (!categorie || s.categorie === categorie) &&
        (normaliser(s.nom).includes(t) ||
          normaliser(s.destination).includes(t) ||
          normaliser(s.categorie).includes(t))
    );
  }, [sejours, terme, categorie]);

  const effacer = () => {
    setSaisie("");
    inputRef.current?.focus();
  };

  return (
    <div>
      <h1 className="page-title">Nos séjours</h1>

      <BarreRecherche
        valeur={saisie}
        onChange={setSaisie}
        onEffacer={effacer}
        inputRef={inputRef}
      />

      <div className="chips">
        <button
          type="button"
          className={`chip ${categorie === "" ? "active" : ""}`}
          onClick={() => choisirCategorie("")}
        >
          Tous
        </button>
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            className={`chip ${categorie === c ? "active" : ""}`}
            onClick={() => choisirCategorie(c)}
          >
            {c}
          </button>
        ))}
      </div>

      {chargement && <p className="info">Chargement des séjours...</p>}
      {erreur && <p className="error info">{erreur}</p>}

      {!chargement && !erreur && (
        <>
          <p className="info">
            {sejoursFiltres.length} résultat(s)
            {saisie !== terme && <small> — recherche en cours...</small>}
          </p>
          {sejoursFiltres.length === 0 && (
            <p className="info">Aucun séjour ne correspond à votre recherche.</p>
          )}
        </>
      )}

      <div className="product-grid">
        {sejoursFiltres.map((s) => (
          <SejourCard
            key={s.id}
            sejour={s}
            quantite={quantites[s.id] ?? 0}
            max={Math.min(QUANTITE_MAX, s.places)}
            onAjouter={ajouter}
          />
        ))}
      </div>
    </div>
  );
}
