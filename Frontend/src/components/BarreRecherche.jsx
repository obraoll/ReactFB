// Composant contrôlé : la valeur vit dans le parent (Catalogue)
export default function BarreRecherche({ valeur, onChange, onEffacer, inputRef }) {
  return (
    <div className="search-bar">
      <input
        ref={inputRef}
        type="text"
        placeholder='Destination, séjour... (touche "/")'
        value={valeur}
        onChange={(e) => onChange(e.target.value)}
      />
      <button type="button" className="secondary" onClick={onEffacer} disabled={!valeur}>
        Effacer
      </button>
    </div>
  );
}
