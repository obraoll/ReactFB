# Récapitulatif des hooks du projet ReactFB

Ce document explique **chaque hook utilisé dans le projet** :

- où il est utilisé ;
- pourquoi c'est le bon outil ;
- pourquoi une autre solution aurait été moins bonne.

Toutes les définitions viennent des cours du dossier `Cours/` (useState, useEffect/useRef, useMemo, useCallback/memo, useContext, Router, TP Auth, TP Recherche, TP Panier).

> **La règle d'or (cours « Les Hooks »)** : un hook est une fonction React dont le nom commence par `use`. On l'appelle uniquement dans un composant fonction ou dans un hook personnalisé, **au niveau supérieur** : jamais dans une condition ni dans une boucle.

---

## Sommaire

1. [Vue d'ensemble : quel hook, où ?](#1-vue-densemble--quel-hook-où-)
2. [useState](#2-usestate)
3. [useEffect](#3-useeffect)
4. [useRef](#4-useref)
5. [useContext (+ createContext)](#5-usecontext--createcontext)
6. [useCallback](#6-usecallback)
7. [useMemo](#7-usememo)
8. [memo (le partenaire de useCallback)](#8-memo-le-partenaire-de-usecallback)
9. [Les hooks personnalisés : useAuth, usePanier, useDebounce](#9-les-hooks-personnalisés--useauth-usepanier-usedebounce)
10. [Les hooks de React Router : useNavigate, useSearchParams](#10-les-hooks-de-react-router--usenavigate-usesearchparams)
11. [Les hooks que l'on n'a PAS utilisés, et pourquoi](#11-les-hooks-que-lon-na-pas-utilisés-et-pourquoi)
12. [Attention : le React Compiler est activé](#12-attention--le-react-compiler-est-activé)
13. [Comment choisir le bon hook : la méthode](#13-comment-choisir-le-bon-hook--la-méthode)

---

## 1. Vue d'ensemble : quel hook, où ?

| Hook | Fichiers | Rôle dans le projet |
|---|---|---|
| `useState` | Presque tous les composants | Données qui changent et doivent mettre l'écran à jour |
| `useEffect` | AuthContext, PanierContext, Login, Inscription, Catalogue, useDebounce, admin | Se synchroniser avec l'extérieur : `localStorage`, API, clavier, URL, minuteur, focus |
| `useRef` | Login, Inscription, Catalogue, FormProduit | Atteindre un `<input>` pour lui donner le focus |
| `useContext` | AuthContext, PanierContext | Partager la session et le panier sans props |
| `useCallback` | AuthContext, PanierContext, AdminProduits | Garder la même référence de fonction |
| `useMemo` | AuthContext, PanierContext, Catalogue, AdminUtilisateurs | Mémoriser un calcul ou un objet |
| `memo` | ProduitCard, DetailPanier | Éviter de re-rendre une carte ou une ligne inchangée |
| `useDebounce` *(perso)* | Catalogue | Filtrer seulement après une pause de frappe |
| `useAuth` / `usePanier` *(perso)* | Tous les consommateurs | Lire un contexte de façon sûre |
| `useNavigate` | Login, Inscription, Layout | Changer de page depuis le code |
| `useSearchParams` | Catalogue | Garder la recherche dans l'URL (`?q=clavier`) |

### Le tableau à retenir (cours useEffect/useRef)

| | `useState` | `useRef` | `useEffect` |
|---|---|---|---|
| **Rôle** | Mémoriser une donnée **affichée** | Mémoriser une valeur ou un élément DOM **sans affichage** | Exécuter du code **après** le rendu (effet de bord) |
| **Déclenche un re-rendu ?** | Oui, à chaque changement | Non | Non (mais il peut modifier un state) |
| **Retour** | `[valeur, setter]` | `{ current }` | Rien, ou une fonction de nettoyage |

Pour choisir, on se pose une seule question : **« Est-ce que l'écran doit changer quand cette valeur change ? »**
- **Oui** → `useState`.
- **Non, je veux juste la garder ou atteindre le DOM** → `useRef`.
- **Je dois parler au monde extérieur** → `useEffect`.

---

## 2. useState

> **Cours** : *« useState est un Hook React qui permet d'ajouter une variable d'état à ton composant. »*
> `const [state, setState] = useState(initialState)`

### Où dans le projet

| Fichier | États | Pourquoi ce sont des états |
|---|---|---|
| [AuthContext.jsx](Frontend/src/context/AuthContext.jsx#L7-L8) | `utilisateur`, `chargement` | Toute l'application change d'aspect quand on se connecte |
| [PanierContext.jsx](Frontend/src/context/PanierContext.jsx#L22) | `lignes` | **Seule source de vérité** du panier |
| [Login.jsx](Frontend/src/components/Login.jsx#L9-L12) | `email`, `motDePasse`, `erreur`, `envoi` | Le champ doit afficher ce qu'on tape ; le message d'erreur et le bouton « Connexion... » doivent apparaître |
| [Inscription.jsx](Frontend/src/components/Inscription.jsx#L11) | `form` (objet), `erreur`, `envoi` | Formulaire à 4 champs |
| [Catalogue.jsx](Frontend/src/components/Catalogue.jsx#L14-L19) | `produits`, `chargement`, `erreur`, `saisie` | Liste reçue de l'API, et texte de la recherche |
| [AdminProduits.jsx](Frontend/src/components/admin/AdminProduits.jsx#L7-L11) | `produits`, `chargement`, `erreur`, `enEdition` | `enEdition` dit si le formulaire ajoute ou modifie |
| [FormProduit.jsx](Frontend/src/components/admin/FormProduit.jsx#L9) | `form`, `erreur`, `envoi` | Formulaire contrôlé |
| [useDebounce.js](Frontend/src/hooks/useDebounce.js#L5) | `valeurDebounce` | La valeur « validée » doit provoquer un nouveau filtrage |

### Pourquoi c'est le bon choix

Toutes ces données **changent** et l'**écran doit suivre**. C'est exactement la définition de `useState`.

**Les formulaires contrôlés** (Login, Inscription, FormProduit) : `value={email}` + `onChange={(e) => setEmail(e.target.value)}`. React est la seule source de vérité du champ, ce qui permet :
- de vider le mot de passe après une erreur (`setMotDePasse("")`) ;
- de vider le formulaire après un ajout (`setForm(VIDE)`) ;
- de désactiver le bouton tant qu'un champ est vide (`disabled={!email || !motDePasse}`).

**Un objet pour un gros formulaire** ([Inscription.jsx](Frontend/src/components/Inscription.jsx#L11)) : cours useState, *« l'opérateur de décomposition (spread) »*. Avec 4 champs, un seul `useState({ nom, email, ... })` et un seul `handleChange` :
```js
const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
```
On copie l'ancien objet (`...form`) puis on remplace **un** champ. Pour Login (2 champs), le TP Auth garde deux `useState` séparés : c'est plus lisible.

**La forme « valeur précédente »** ([PanierContext.jsx](Frontend/src/context/PanierContext.jsx#L34)) : `setLignes((prev) => ...)`.
- Deux clics très rapides sur « Ajouter » : avec `setLignes([...lignes, x])`, les deux clics liraient **le même** `lignes` (l'ancien) et un ajout serait perdu.
- Avec `prev`, React donne à chaque mise à jour la valeur la plus récente.
- Bonus : la fonction ne dépend plus de `lignes`, donc `useCallback(..., [])` peut garder une liste de dépendances vide (voir §6).

**L'immuabilité** (TP Panier, tâche 2.6) : on crée **un nouveau tableau** (`[...prev, ligne]`, `prev.map(...)`, `prev.filter(...)`) et **une nouvelle ligne** (`{ ...l, quantite: l.quantite + 1 }`).
- Si on modifiait `prev` directement (`prev.push(...)`), la référence ne changerait pas.
- React comparerait l'ancien et le nouveau tableau, les trouverait identiques, et **n'afficherait rien**.

**L'initialisation paresseuse** ([PanierContext.jsx](Frontend/src/context/PanierContext.jsx#L22), [FormProduit.jsx](Frontend/src/components/admin/FormProduit.jsx#L9)) : `useState(() => lireStockage(cle))`.
- On donne **une fonction** : React ne l'appelle qu'au **premier** rendu.
- Avec `useState(lireStockage(cle))`, le `localStorage` serait relu et le JSON re-parsé **à chaque rendu**, pour rien.

### Pourquoi pas autre chose

| Alternative | Pourquoi on ne l'a pas prise |
|---|---|
| Une variable normale (`let email = ""`) | Elle est remise à zéro à chaque rendu et sa modification ne relance pas l'affichage : le champ resterait vide |
| `useRef` pour les champs | Modifier une ref ne relance pas le rendu : le message d'erreur, le bouton désactivé et le compteur ne se mettraient pas à jour |
| Stocker `total` ou `nombreArticles` dans un `useState` | Ce sont des **valeurs dérivées** de `lignes`. Les stocker crée deux sources de vérité qu'il faut garder synchronisées à la main (risque d'oubli). On les **calcule** avec `useMemo` (§7) |
| `useReducer` pour le panier | Le cours le cite (famille « État ») et le TP Panier le propose en « pour aller plus loin ». C'est une bonne option quand les actions deviennent nombreuses, mais `useState` + des fonctions nommées (`ajouter`, `retirer`...) suffit ici et reste plus simple |

---

## 3. useEffect

> **Cours** : *« useEffect est le hook qui permet à un composant de se synchroniser avec quelque chose d'extérieur à React, en exécutant du code après l'affichage, avec un nettoyage facultatif. »*
> Mise en garde officielle : *« Si tu ne te synchronises pas avec un système externe, tu n'as probablement pas besoin d'un effet. »*

Chaque `useEffect` du projet parle donc à **quelque chose d'extérieur à React** :

| Fichier | Système externe | Dépendances | Nettoyage |
|---|---|---|---|
| [AuthContext.jsx](Frontend/src/context/AuthContext.jsx#L11) | `localStorage` (lecture de la session) | `[]` : une fois | — |
| [PanierContext.jsx](Frontend/src/context/PanierContext.jsx#L26) | `localStorage` (sauvegarde du panier) | `[cle, lignes]` | — |
| [Login.jsx](Frontend/src/components/Login.jsx#L17), [Inscription.jsx](Frontend/src/components/Inscription.jsx#L17), [FormProduit.jsx](Frontend/src/components/admin/FormProduit.jsx#L18) | Le DOM (focus) | `[]` | — |
| [Catalogue.jsx](Frontend/src/components/Catalogue.jsx#L26), [AdminUtilisateurs.jsx](Frontend/src/components/admin/AdminUtilisateurs.jsx#L9), [AdminProduits.jsx](Frontend/src/components/admin/AdminProduits.jsx#L26) | Le serveur (API `fetch`) | `[]` / `[charger]` | — |
| [Catalogue.jsx](Frontend/src/components/Catalogue.jsx#L34) | `window` (touche `/`) | `[]` | **Oui** : `removeEventListener` |
| [Catalogue.jsx](Frontend/src/components/Catalogue.jsx#L51) | L'URL du navigateur (`?q=`) | `[terme, params, setParams]` | — |
| [useDebounce.js](Frontend/src/hooks/useDebounce.js#L7) | Un minuteur `setTimeout` | `[valeur, delai]` | **Oui** : `clearTimeout` |

### Pourquoi c'est le bon choix, cas par cas

**1. Restaurer la session (AuthContext)**
- Lire `localStorage` est un **effet de bord** : le cours et le TP Auth le placent dans un `useEffect(..., [])`.
- Sans lui, un F5 fait perdre l'état React, et l'utilisateur est renvoyé sur `/login`.
- **Le piège du TP (étape 5)** : au tout premier rendu, l'effet ne s'est pas encore exécuté, donc `utilisateur` vaut `null`. Sans l'état `chargement`, `ProtectedRoute` croirait que personne n'est connecté et redirigerait **trop tôt**. Il affiche donc « Chargement... » tant que `chargement` vaut `true`.

**2. Sauvegarder le panier (PanierContext)**
- À chaque changement de `lignes`, on écrit dans `localStorage` : c'est une **synchronisation** de React vers l'extérieur, donc la mission exacte de `useEffect`.
- `if (!cle) return;` : on ne sauvegarde jamais sans utilisateur connecté.

> **Pourquoi le panier n'utilise PAS la même méthode que la session ?** (TP Panier, question 7.6)
> Si on lisait le panier dans un `useEffect`, `lignes` vaudrait `[]` au premier rendu. Or l'effet de **sauvegarde** s'exécute aussi au premier rendu : il écrirait `[]` dans le `localStorage` et **écraserait le panier sauvegardé** avant qu'on ait pu le lire.
> L'initialisation paresseuse `useState(() => lireStockage(cle))` lit le panier **pendant** le premier rendu : `lignes` contient tout de suite les bonnes données.

**3. Donner le focus (Login, Inscription, FormProduit)**
- Le cours useRef le dit : *« il ne faut pas lire ni écrire `ref.current` pendant le rendu : ces opérations se font dans un gestionnaire d'événement ou dans un effet. »*
- Pendant le rendu, l'`<input>` n'existe pas encore dans le DOM. Après l'affichage, si. D'où `useEffect(() => ref.current?.focus(), [])`.
- Le `?.` (TP Auth) évite un plantage quand le formulaire n'est pas affiché : par exemple, un utilisateur déjà connecté reçoit un `<Navigate>` à la place du formulaire.

**4. Charger les produits / utilisateurs depuis l'API**
- `fetch` est l'exemple type du cours (*« Fetch, abonnement, timer »*).
- `[]` : une seule fois, à l'affichage de la page.

**5. Le raccourci clavier `/` avec nettoyage**
- `window.addEventListener` branche React sur le navigateur.
- **Le nettoyage est obligatoire** (TP Recherche, étape 3) : sans `return () => window.removeEventListener(...)`, chaque passage sur le catalogue ajouterait un écouteur **de plus**, jamais retiré. Ce serait une fuite de mémoire, et la touche `/` déclencherait plusieurs fois le même code.

**6. Synchroniser l'URL**
- L'URL est un système externe à React.
- Le test `if ((params.get("q") ?? "") === terme) return;` évite une boucle infinie : on ne met l'URL à jour que si elle est **différente**.

**7. Le minuteur de useDebounce**
- `clearTimeout` dans le nettoyage annule le minuteur précédent quand on tape une nouvelle lettre.
- Sans lui, en tapant « cla », on filtrerait 3 fois (`c`, `cl`, `cla`) au lieu d'une (TP Recherche, étape 4).

### Pourquoi pas autre chose

| Alternative | Pourquoi on ne l'a pas prise |
|---|---|
| Faire le `fetch` directement dans le corps du composant | Il serait relancé **à chaque rendu**. Et comme il modifie un state, ce state provoque un rendu, qui relance le fetch : **boucle infinie** |
| `useEffect` **sans** tableau de dépendances | Cours : *« Si tu omets cet argument, l'effet s'exécute après chaque rendu. »* Un appel API ou un écouteur à chaque frappe serait inutile, voire faux |
| `useEffect` pour calculer le total du panier | Cours : pas de système externe, donc pas d'effet. On **calcule** pendant le rendu avec `useMemo` |
| `useLayoutEffect` | Le cours le réserve au cas où il faut agir **avant** que le navigateur redessine l'écran (mesures de taille, par exemple). Aucun de nos effets n'en a besoin, et il bloque l'affichage |

> **Normal en développement** : chaque log d'effet apparaît **deux fois**. Cours : *« En mode strict, React ajoute en développement un cycle supplémentaire de setup et de nettoyage. »* C'est voulu, pour vérifier que les nettoyages sont corrects.

---

## 4. useRef

> **Cours** : *« useRef est le hook qui permet à un composant de garder une valeur ou de pointer vers un élément du DOM entre deux rendus, sans que sa modification relance l'affichage. »*

### Où dans le projet

| Fichier | Ref | Usage |
|---|---|---|
| [Login.jsx](Frontend/src/components/Login.jsx#L14) | `emailRef` | Focus sur l'email à l'ouverture |
| [Inscription.jsx](Frontend/src/components/Inscription.jsx#L15) | `nomRef` | Focus sur le nom à l'ouverture (exemple « Formulaire avec useRef » du cours) |
| [FormProduit.jsx](Frontend/src/components/admin/FormProduit.jsx#L15) | `nomRef` | Focus sur le nom à chaque ouverture du formulaire admin |
| [Catalogue.jsx](Frontend/src/components/Catalogue.jsx#L21) | `inputRef` | Focus avec la touche `/` et après « Effacer » |

### Pourquoi c'est le bon choix

Donner le focus, c'est **agir sur un élément du DOM** (`input.focus()`). C'est le premier cas d'usage du cours : *« Accéder à un élément du DOM »*.

Le focus **n'est pas une donnée affichée** : il n'y a rien à re-rendre. `useRef` donne l'accès à l'élément **sans provoquer de rendu**.

**La prop `inputRef` et pas `ref`** ([BarreRecherche.jsx](Frontend/src/components/BarreRecherche.jsx#L2)) : le TP Recherche explique qu'en React 18, `ref` est un nom réservé qui n'est pas transmis aux composants (il faudrait `forwardRef`). Le nom `inputRef` contourne le problème simplement. La ref est créée dans le parent (`Catalogue`), qui en a besoin pour le raccourci clavier, puis passée à l'enfant.

### Pourquoi pas autre chose

| Alternative | Pourquoi on ne l'a pas prise |
|---|---|
| `useState` pour garder l'élément | TP Auth, preuve de l'étape 2 : stocker l'élément dans un state provoque un **rendu supplémentaire** inutile |
| `document.getElementById("email").focus()` | On contourne React. Ça casse si deux composants ont le même `id`, ou si l'élément n'est pas encore affiché. La ref est gérée par React : *« React place l'élément dans current quand il est affiché, et remet current à null quand il disparaît. »* |
| L'attribut HTML `autoFocus` | Il marche pour l'ouverture de la page, mais pas pour **redonner** le focus après un clic sur « Effacer » ou sur la touche `/`. Avec une ref, on a une seule méthode pour tous les cas |

---

## 5. useContext (+ createContext)

> **Cours** : *« useContext lit la valeur d'un Context sans passer par les props. Il évite le **prop drilling** : transmettre une donnée à travers des composants intermédiaires qui n'en ont pas besoin. »*
> Cas d'usage cités par le cours : *« Authentification et session utilisateur »*, *« Panier e-commerce »*.

### Où dans le projet

Les 3 étapes du cours, appliquées deux fois :

| Étape | Authentification | Panier |
|---|---|---|
| 1. Créer le contexte | `createContext(null)` [AuthContext.jsx](Frontend/src/context/AuthContext.jsx#L4) | `createContext(null)` [PanierContext.jsx](Frontend/src/context/PanierContext.jsx#L4) |
| 2. Le fournir | `<AuthProvider>` | `<PanierProvider>` |
| 3. Le consommer | `useAuth()` dans Login, Inscription, ProtectedRoute, RoleRoute, Layout | `usePanier()` dans Layout, Catalogue, Panier |

Dans [main.jsx](Frontend/src/main.jsx) :
```jsx
<BrowserRouter>
  <AuthProvider>          {/* qui est connecté ? */}
    <PanierProvider>      {/* son panier (a besoin de connaître l'utilisateur) */}
      <App />
```

### Pourquoi c'est le bon choix

- **La session est lue par 5 composants** très éloignés dans l'arbre : Login, Inscription, ProtectedRoute, RoleRoute, Layout.
- **Le panier est lu par 3 composants** : le compteur de l'en-tête (Layout), le catalogue et la page Panier.
- Le compteur `Panier (3)` de l'en-tête et la page Panier affichent **les mêmes données** sans aucune prop. Quand on supprime une ligne, le compteur suit tout seul.

**L'ordre des Providers compte** :
- `PanierProvider` est **dans** `AuthProvider`, car il appelle `useAuth()` pour obtenir l'email de l'utilisateur. Il s'en sert dans la clé `panier-<email>` (un panier par personne).
- `AuthProvider` est **dans** `BrowserRouter`, pour pouvoir utiliser `useNavigate` dans le provider plus tard (TP Auth, question 2).

### Pourquoi pas autre chose

| Alternative | Pourquoi on ne l'a pas prise |
|---|---|
| **Props** (passer `utilisateur` de parent en enfant) | Cours « Props vs useContext » : `App` devrait passer `utilisateur`, `deconnecter`, `lignes`, `ajouter`... à `Layout`, qui les passerait à `Catalogue`, qui les passerait à... Les composants intermédiaires (les routes) n'en ont pas besoin : c'est le **prop drilling** |
| Une variable globale (`window.utilisateur`) | Sa modification ne relance pas le rendu. Le contexte, lui, **abonne** les composants : quand la valeur change, ils se re-rendent |
| `localStorage` seul, lu partout | Même problème : pas de re-rendu, et une lecture du disque à chaque fois. `localStorage` sert seulement à **survivre au F5**, le contexte sert à **partager** |
| Mettre **tout** dans un contexte (recherche, formulaire...) | Non : la recherche ne concerne que `Catalogue`, donc elle reste un `useState` local. Un contexte re-rend **tous** ses consommateurs à chaque changement. On ne le réserve qu'aux données vraiment partagées |

**Ce qui compte vraiment** : `ProduitCard` ne lit **pas** le contexte. Elle reçoit `onAjouter` par props (TP Panier, question 5). Une carte qui lirait `usePanier()` se re-rendrait à **chaque** changement du panier, et `memo` ne servirait plus à rien (voir §8).

---

## 6. useCallback

> **Cours** : *« useCallback est un hook React qui mémorise une fonction pour qu'elle ne soit pas recréée à chaque rendu du composant. »*
> *« À chaque rendu, React recrée toutes les fonctions définies à l'intérieur du composant. »*

### Où dans le projet

| Fichier | Fonctions | Cas d'usage du cours |
|---|---|---|
| [AuthContext.jsx](Frontend/src/context/AuthContext.jsx#L22-L32) | `connecter`, `deconnecter` | Cas 3/4 : fonction exposée par un contexte (hook `useAuth`) |
| [PanierContext.jsx](Frontend/src/context/PanierContext.jsx#L32-L69) | `ajouter`, `changerQuantite`, `retirer`, `vider` | Cas 1 : passées en props à des enfants `memo` (`ProduitCard`, `DetailPanier`) |
| [AdminProduits.jsx](Frontend/src/components/admin/AdminProduits.jsx#L14) | `charger` | Cas 2 : dépendance d'un `useEffect` |

### Pourquoi c'est le bon choix

**Cas 1, panier + memo**
- `ProduitCard` est enveloppée dans `memo` : elle ne se re-rend que si ses props changent.
- Mais si `ajouter` était une **nouvelle fonction** à chaque rendu, la prop `onAjouter` changerait **toujours**. Alors les 9 cartes se re-rendraient à chaque ajout.
- Avec `useCallback(..., [])`, `ajouter` garde **la même référence**, et seule la carte dont la `quantite` change se re-rend.

**Cas 2, `charger` dans AdminProduits**
- `useEffect(() => { charger(); }, [charger])` : `charger` est une dépendance de l'effet.
- Sans `useCallback`, `charger` serait nouvelle à chaque rendu, donc l'effet se relancerait à chaque rendu. Or `charger` modifie un state, qui provoque un rendu... **boucle infinie** d'appels API.
- C'est exactement l'exemple `fetchData` du cours.

**Cas 3, fonctions d'un contexte**
- `connecter` et `deconnecter` entrent dans `value`.
- Si elles changeaient à chaque rendu, `value` changerait aussi, et **tous** les consommateurs se re-rendraient (TP Auth, étape 1, preuve avec le `tick`).

**Pourquoi `[]` suffit comme dépendances** (TP Panier, question 3) : les fonctions utilisent `setLignes((prev) => ...)` et ne lisent jamais `lignes` directement. Elles ne dépendent d'aucune valeur qui change, et `setLignes` est garanti stable par React.

### Pourquoi pas autre chose

| Alternative | Pourquoi on ne l'a pas prise |
|---|---|
| Une fonction normale (sans `useCallback`) | Nouvelle référence à chaque rendu : `memo` devient inutile, et `charger` boucle dans `useEffect` |
| `useMemo(() => () => {...}, [])` | Ça marche, mais c'est détourné. Cours : `useMemo` mémorise **la valeur retournée**, `useCallback` mémorise **la fonction**. Pour une fonction, on prend l'outil prévu |
| `useCallback` sur **toutes** les fonctions (`handleSubmit`, `effacer`...) | Inutile : ces fonctions ne sont ni passées à un enfant `memo`, ni dépendances d'un effet. `useCallback` a un coût (comparaison des dépendances) et rend le code moins lisible. On ne l'utilise que là où il sert |
| Déplacer `charger` **dans** le `useEffect` | Valable si la fonction ne servait qu'au montage. Mais ici on la rappelle aussi après chaque ajout, modification ou suppression. Elle doit donc vivre en dehors de l'effet |

---

## 7. useMemo

> **Cours** : *« useMemo est un hook React qui mémorise le résultat d'un calcul pour éviter de le refaire à chaque rendu du composant. »*
> Cas d'usage : *« 1. Calculs coûteux (filtre, tri, agrégation...) 2. Création d'objets ou tableaux passés en props à un composant mémorisé 3. Références stables pour éviter des re-renders inutiles »*

### Où dans le projet

| Fichier | Valeur | Dépendances | Cas du cours |
|---|---|---|---|
| [Catalogue.jsx](Frontend/src/components/Catalogue.jsx#L58) | `produitsFiltres` | `[produits, terme]` | 1 : filtre |
| [PanierContext.jsx](Frontend/src/context/PanierContext.jsx#L72-L87) | `nombreArticles`, `total`, `quantites` | `[lignes]` | 1 : agrégation (`reduce`) |
| [AuthContext.jsx](Frontend/src/context/AuthContext.jsx#L34), [PanierContext.jsx](Frontend/src/context/PanierContext.jsx#L89) | `value` du Provider | toutes ses valeurs | 3 : référence stable |
| [AdminUtilisateurs.jsx](Frontend/src/components/admin/AdminUtilisateurs.jsx#L17) | `nombreAdmins` | `[utilisateurs]` | 1 : agrégation |

### Pourquoi c'est le bon choix

**Le filtre du catalogue**
- `Catalogue` se re-rend **à chaque frappe** (state `saisie`), mais le filtre ne dépend que de `terme` (la valeur validée 300 ms après la frappe).
- Avec `[produits, terme]`, le filtre n'est **pas** refait pendant qu'on tape, seulement quand `terme` change.

**Les valeurs dérivées du panier** (TP Panier, question 1)
- `total` et `nombreArticles` se **calculent** à partir de `lignes`. On ne les stocke pas.
- Il n'y a qu'**une** source de vérité, impossible de l'oublier lors d'une mise à jour.
- `useMemo` évite de refaire le `reduce` quand le Provider se re-rend pour une autre raison.

**La `value` du Provider**
- Sans `useMemo`, `{ utilisateur, connecter, ... }` serait un **nouvel objet** à chaque rendu du Provider.
- Cours `memo` : les objets sont comparés **par référence**, donc React croirait que la valeur a changé et re-rendrait **tous** les consommateurs.
- `useMemo` garde le même objet tant que son contenu ne change pas.

**`quantites`** : un objet `{ id: quantite }`, qui permet à chaque carte de recevoir **un simple nombre** (`quantites[p.id]`) au lieu du tableau `lignes` entier. Un nombre est comparé par valeur, donc `memo` fonctionne.

> **Honnêtement** (TP Recherche, étape 2) : *« avec 12 produits, le gain est invisible. useMemo devient utile avec des milliers d'éléments ou un calcul coûteux. »* C'est encore plus vrai pour `nombreAdmins`. L'intérêt ici est de **savoir quand le calcul est refait**, et d'avoir un code prêt pour un vrai catalogue.

### Pourquoi pas autre chose

| Alternative | Pourquoi on ne l'a pas prise |
|---|---|
| Un `useState` + `useEffect` pour le total | Deux sources de vérité, un rendu en plus (l'effet s'exécute **après** l'affichage, donc l'écran affiche d'abord un total faux), et du code en plus. Le cours dit : pas de système externe, donc pas d'effet |
| Un calcul direct (sans `useMemo`) | Correct et suffisant pour 9 produits. Mais la `value` du contexte, elle, **doit** être stable, sinon on re-rend toute l'application. Pour le filtre, `useMemo` montre la séparation `saisie` / `terme` |
| `useCallback` | Il mémorise une **fonction** sans l'appeler. Ici on veut le **résultat** du calcul |

---

## 8. memo (le partenaire de useCallback)

> **Cours** : *« React.memo est une fonction de React qui enveloppe un composant pour lui éviter de se re-rendre quand ses props n'ont pas changé. »*
> *« La comparaison est superficielle : les valeurs primitives sont comparées par valeur, les objets, tableaux et fonctions par référence. »*

`memo` **n'est pas un hook** (il ne commence pas par `use`), mais il ne marche **qu'avec** `useCallback` et `useMemo`.

### Où dans le projet

- [ProduitCard.jsx](Frontend/src/components/ProduitCard.jsx#L32) : `export default memo(ProduitCard)`
- [DetailPanier.jsx](Frontend/src/components/DetailPanier.jsx#L40) : `export default memo(DetailPanier)`

### Pourquoi c'est le bon choix

Ce sont des composants **répétés dans une liste**. Un clic sur « Ajouter » d'une carte ne doit re-rendre **que cette carte**, pas les 9.

**La règle des props** : on passe à chaque carte des valeurs **primitives ou stables**.

| Prop | Type | Stable ? |
|---|---|---|
| `produit` | objet | Oui : vient de `produits`, qui ne change pas |
| `quantite` | nombre | Comparé par valeur |
| `max` | nombre | Constante |
| `onAjouter` | fonction | Oui grâce à `useCallback` |

### Le tableau de preuve (TP Recherche, étape 5)

| Variante | Rendus de cartes après un clic |
|---|---|
| `memo` + `useCallback` (notre code) | **1** |
| Sans `memo` | Toutes |
| `memo` mais sans `useCallback` | Toutes (la fonction change à chaque fois) |
| `memo` + `useCallback`, mais le tableau `lignes` passé en prop | Toutes (le tableau change à chaque ajout) |

**Conclusion : `memo` seul ne suffit pas.** Il faut aussi que **chaque prop** reste identique : c'est le rôle de `useCallback` (fonctions) et de `useMemo` (objets).

---

## 9. Les hooks personnalisés : useAuth, usePanier, useDebounce

> **TP Recherche** : *« Un hook personnalisé est une fonction dont le nom commence par `use` et qui appelle d'autres hooks. »*

### useAuth et usePanier

```js
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth doit être utilisé à l'intérieur de <AuthProvider>");
  return ctx;
}
```

**Pourquoi** :
1. **Message clair** : si un composant est placé hors du Provider, `useContext` renvoie `null` (la valeur par défaut de `createContext(null)`). Sans le test, on aurait l'erreur obscure `Cannot read properties of null`. Avec lui, l'erreur dit **exactement** quoi corriger.
2. **Simplicité** : les composants écrivent `useAuth()` au lieu d'importer à la fois `useContext` et `AuthContext`. Le contexte reste privé à son fichier.

**Pourquoi pas `useContext(AuthContext)` partout** : ça marche, mais sans protection contre l'oubli du Provider, avec deux imports dans chaque fichier, et en exposant un détail interne.

### useDebounce

[useDebounce.js](Frontend/src/hooks/useDebounce.js) renvoie la valeur **seulement après 300 ms sans changement**.

**Pourquoi un hook personnalisé** :
- La logique (`useState` + `useEffect` + `setTimeout` + `clearTimeout`) est **réutilisable** : elle pourrait servir à une recherche d'utilisateurs dans l'admin.
- Le `Catalogue` reste lisible : `const terme = useDebounce(saisie, 300);`.

**Pourquoi séparer `saisie` et `terme`** (TP Recherche, question 1) :
- `saisie` suit chaque touche, pour que le champ affiche ce qu'on tape.
- `terme` ne change qu'après une pause, et c'est lui qui déclenche le filtrage et la mise à jour de l'URL.
- Avec un appel serveur, ça ferait **1 requête au lieu de 10**.

**Pourquoi pas `useDeferredValue`** : le cours le cite dans la famille « Performance », et le TP propose de comparer en « pour aller plus loin ». Mais `useDeferredValue` ne fixe **aucun délai** : React choisit quand mettre à jour. Pour éviter des appels serveur pendant la frappe, il faut une **vraie pause mesurée**, ce que seul le debounce garantit.

---

## 10. Les hooks de React Router : useNavigate, useSearchParams

> **Cours Router** :
> | Hook | Rôle |
> |---|---|
> | `useNavigate()` | Rediriger par code (après un envoi de formulaire) |
> | `useSearchParams()` | Lire et modifier les filtres de l'URL (`?page=2`) |

### useNavigate

Utilisé dans [Login.jsx](Frontend/src/components/Login.jsx#L7), [Inscription.jsx](Frontend/src/components/Inscription.jsx#L8) et [Layout.jsx](Frontend/src/components/Layout.jsx#L8) : après une connexion réussie on va vers `/catalogue`, après une déconnexion vers `/login`.

**`useNavigate` ou `<Navigate />` ?** (TP Auth, étape 2)

| | `useNavigate()` | `<Navigate />` |
|---|---|---|
| Nature | Une **fonction** à appeler | Un **composant** à afficher |
| Quand | Dans un **événement** (après `await connecter(...)`) | Pendant le **rendu** (« si non connecté, affiche une redirection ») |
| Dans le projet | Login, Inscription, Layout | ProtectedRoute, RoleRoute, Login (déjà connecté), App (`*`) |

On ne peut pas afficher un composant au milieu d'un `handleSubmit`, et on ne doit pas appeler une fonction de navigation pendant le rendu. Chaque outil a donc sa place.

**Pourquoi `replace`** (TP Auth, question 3) : la page quittée n'est pas gardée dans l'historique. Après une déconnexion, le bouton « Précédent » ne ramène pas au catalogue. Et un visiteur non connecté redirigé vers `/login` ne revient pas en boucle sur `/catalogue`.

**Pourquoi pas `window.location.href = "/catalogue"`** : ça **recharge toute la page**. L'état React est perdu, et on perd l'intérêt d'une SPA (*« sans recharger la page »*, cours Router).

### useSearchParams

Utilisé dans [Catalogue.jsx](Frontend/src/components/Catalogue.jsx#L12) : la recherche est écrite dans l'URL (`/catalogue?q=clavier`).

**Pourquoi** :
- Un F5 garde la recherche.
- On peut **partager le lien**.
- Le bouton Précédent fonctionne.

**Pourquoi pas seulement `useState`** : la recherche serait perdue au rechargement et impossible à partager.

### Outlet et Navigate (composants, pas des hooks)

[ProtectedRoute.jsx](Frontend/src/components/ProtectedRoute.jsx) et [RoleRoute.jsx](Frontend/src/components/RoleRoute.jsx) sont des **routes de mise en page** : `<Outlet />` affiche la route enfant, `<Navigate />` redirige.

Une seule ligne dans [App.jsx](Frontend/src/App.jsx) protège **toutes** les routes enfants :
```
ProtectedRoute (connecté ?) → Layout (en-tête) → RoleRoute (admin ?) → AdminLayout → page
```
Pour protéger une nouvelle page, il suffit de la placer **dans** le bon parent, sans aucun code de plus.

---

## 11. Les hooks que l'on n'a PAS utilisés, et pourquoi

Savoir **ne pas** utiliser un hook fait aussi partie du choix.

| Hook | Ce qu'il fait (cours) | Pourquoi il n'est pas dans le projet |
|---|---|---|
| `useReducer` | État avec des actions (`dispatch`) | Utile quand les transitions deviennent nombreuses. Le panier a 4 actions simples : `useState` + `useCallback` reste plus lisible. Bonne évolution possible (TP Panier, « pour aller plus loin ») |
| `useLayoutEffect` | Effet **avant** que l'écran soit redessiné | Aucune mesure de taille ni de position à faire. Il bloquerait l'affichage pour rien |
| `useLocation` | Connaître l'adresse actuelle | **Choix volontaire du TP Auth**. Il servirait à revenir sur la page demandée après connexion. Ici, on va toujours vers `/catalogue` |
| `useParams` | Lire `/produits/:id` dans l'URL | Il n'y a pas de page « détail d'un produit ». Il deviendrait utile si on en ajoutait une |
| `useDeferredValue` | Différer une valeur | Remplacé par `useDebounce`, qui garantit un vrai délai (voir §9) |
| `useTransition` | Marquer une mise à jour comme non urgente | Aucun rendu assez lourd pour bloquer l'interface |
| `useActionState`, `useFormStatus` (React 19) | Formulaires avec actions | Cités dans le cours, mais non étudiés en TP. Les formulaires contrôlés `useState` + `onSubmit` sont la méthode des TP |
| `useId` | Identifiant unique pour `<label htmlFor>` | Les champs utilisent `placeholder`, sans `<label>` relié par `id` |

---

## 12. Attention : le React Compiler est activé

Dans [vite.config.js](Frontend/vite.config.js), le **React Compiler** est activé (`babel({ presets: [reactCompilerPreset()] })`, présent dans ton projet depuis sa création avec Vite).

**Ce qu'il fait** : il ajoute **automatiquement** l'équivalent de `memo`, `useCallback` et `useMemo` lors de la compilation.

**Conséquence pour les expériences des TP** : si tu enlèves un `useCallback` pour « prouver » son utilité, tu risques de **ne voir aucune différence**, parce que le compilateur le remet tout seul.

**Pour faire les preuves des TP** : retire temporairement la ligne `babel({ presets: [reactCompilerPreset()] })` du fichier `vite.config.js`, relance `npm run dev`, fais tes tests, puis remets-la.

**Pourquoi garder quand même les `useCallback` / `useMemo` à la main ?**
1. C'est ce que demandent les cours et les TP : il faut savoir le faire et l'expliquer.
2. Le code reste correct même si le compilateur est désactivé.
3. Le compilateur ne gère pas tous les cas : il ignore les composants qu'il juge non conformes aux règles.

---

## 13. Comment choisir le bon hook : la méthode

```
La valeur doit-elle changer l'écran ?
├── OUI → est-elle utilisée par plusieurs composants éloignés ?
│         ├── OUI → useState dans un Provider + useContext   (session, panier)
│         └── NON → useState local                            (formulaire, recherche)
│
├── NON, c'est un élément du DOM ou une valeur "de coulisse" → useRef   (focus)
│
├── Elle se CALCULE à partir d'autres valeurs ?
│         → aucun state ! calcul direct, ou useMemo si coûteux / passé en prop   (total, filtre)
│
├── Je dois parler à l'extérieur (API, localStorage, window, minuteur, URL) ?
│         → useEffect (+ nettoyage si j'abonne / démarre quelque chose)
│
├── Je passe une fonction à un enfant memo, ou dans les dépendances d'un effet ?
│         → useCallback
│
└── Je change de page ?
          ├── dans un événement (après un submit) → useNavigate()
          └── pendant le rendu (condition)         → <Navigate />
```

### Récapitulatif final

| Hook | Question à se poser | Réponse dans ReactFB |
|---|---|---|
| `useState` | Quelle donnée change et doit provoquer un nouveau rendu ? | Session, panier, champs de formulaire, liste de produits, recherche |
| `useContext` | Pourquoi ne pas passer la donnée par props ? | Session et panier sont lus par des composants éloignés (prop drilling évité) |
| `useEffect` | Que se passerait-il sans lui ? | Session perdue au F5, panier non sauvegardé, produits jamais chargés, écouteur clavier jamais retiré |
| `useRef` | Pourquoi une ref et pas un state ? | Le focus n'est pas une donnée affichée : pas besoin de re-rendu |
| `useCallback` | Pourquoi garder la même référence ? | Pour que `memo` fonctionne sur les cartes, et pour éviter la boucle dans `useEffect` (`charger`) |
| `useMemo` | Quand le calcul est-il refait ? | Seulement quand ses dépendances changent (`terme`, `lignes`...) |
| `memo` | Quand un composant est-il re-rendu ? | Seulement si une de ses props change, d'où des props primitives ou stables |
| `useDebounce` | Pourquoi séparer `saisie` et `terme` ? | Filtrer une fois après la pause, pas à chaque touche |
| `useNavigate` | Pourquoi pas `<Navigate />` ? | On navigue après un `await`, dans un événement, pas pendant le rendu |
| `useSearchParams` | Pourquoi mettre la recherche dans l'URL ? | Elle survit au F5 et le lien est partageable |

> **Limite à connaître** (TP Auth, étape 7) : `ProtectedRoute` et `RoleRoute` protègent **l'affichage**, pas les données. N'importe qui peut écrire `{"role":"admin"}` dans le `localStorage`, ou appeler l'API directement. La vraie sécurité se fait **côté serveur**, avec un jeton (JWT ou cookie HttpOnly) vérifié à chaque requête. Les gardiens React servent à **l'expérience utilisateur** : ne pas montrer une page inutilisable.
