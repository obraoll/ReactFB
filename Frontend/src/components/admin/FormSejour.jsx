import { useState, useRef, useEffect } from "react";

const VIDE = {
  nom: "",
  destination: "",
  description: "",
  prix: "",
  duree: "",
  places: "",
  categorie: "",
  emoji: "",
};

// Formulaire contrôlé d'ajout / de modification d'un séjour.
// Le parent lui donne une "key" différente par séjour : changer de séjour recrée le
// composant, donc son état repart des valeurs du nouveau séjour.
export default function FormSejour({ sejour, onEnregistrer, onAnnuler }) {
  const [form, setForm] = useState(() =>
    sejour
      ? { ...sejour, prix: String(sejour.prix), duree: String(sejour.duree), places: String(sejour.places) }
      : VIDE
  );
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);

  const nomRef = useRef(null);

  // Focus sur le premier champ à chaque ouverture du formulaire
  useEffect(() => {
    nomRef.current?.focus();
  }, []);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErreur("");
    setEnvoi(true);
    try {
      await onEnregistrer({
        ...form,
        prix: Number(form.prix),
        duree: Number(form.duree),
        places: Number(form.places),
      });
      // Après un ajout, on vide le formulaire pour le séjour suivant
      if (!sejour) setForm(VIDE);
    } catch (err) {
      setErreur(err.message);
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <form className="form-produit" onSubmit={handleSubmit}>
      <h2>{sejour ? `Modifier « ${sejour.nom} »` : "Ajouter un séjour"}</h2>

      <input ref={nomRef} name="nom" placeholder="Nom" value={form.nom} onChange={handleChange} required />
      <input
        name="destination"
        placeholder="Destination (ville, pays)"
        value={form.destination}
        onChange={handleChange}
        required
      />
      <input
        name="description"
        placeholder="Description"
        value={form.description}
        onChange={handleChange}
        required
      />
      <div className="form-ligne">
        <input
          type="number"
          name="prix"
          placeholder="Prix / pers. (€)"
          min="0.01"
          step="0.01"
          value={form.prix}
          onChange={handleChange}
          required
        />
        <input
          type="number"
          name="duree"
          placeholder="Durée (jours)"
          min="1"
          value={form.duree}
          onChange={handleChange}
          required
        />
        <input
          type="number"
          name="places"
          placeholder="Places"
          min="0"
          value={form.places}
          onChange={handleChange}
          required
        />
      </div>
      <div className="form-ligne">
        <input
          name="categorie"
          placeholder="Catégorie"
          value={form.categorie}
          onChange={handleChange}
          required
        />
        <input name="emoji" placeholder="Emoji (✈️)" value={form.emoji} onChange={handleChange} />
      </div>

      {erreur && <p className="error">{erreur}</p>}

      <div className="form-ligne">
        <button className="main" type="submit" disabled={envoi}>
          {envoi ? "Enregistrement..." : sejour ? "Enregistrer" : "Ajouter"}
        </button>
        {sejour && (
          <button type="button" className="secondary" onClick={onAnnuler}>
            Annuler
          </button>
        )}
      </div>
    </form>
  );
}
