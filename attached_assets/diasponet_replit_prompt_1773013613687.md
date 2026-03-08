# PROMPT REPLIT — DIASPONET FORMULAIRE D'INSCRIPTION PRESTATAIRE

---

## CONTEXTE TECHNIQUE

Crée une application React (single-file, `App.jsx`) avec Tailwind CSS via CDN.
- Framework : React 18 avec hooks (`useState`, `useRef`, `useEffect`)
- Styles : Tailwind CSS uniquement (classes utilitaires, pas de CSS custom)
- Fonts : Manrope depuis Google Fonts (`@import` en haut du fichier ou balise `<link>` dans `index.html`)
- Couleur primaire : `#135bec` (bleu Diasponet)
- Pas de bibliothèques externes, pas de router, pas de state management
- L'application entière tourne dans un seul composant racine `export default function App()`
- Mobile-first, max-width `384px` centré sur fond `bg-slate-100`

---

## ARCHITECTURE GÉNÉRALE — FLUX DE NAVIGATION

L'application est un tunnel d'inscription linéaire avec 5 vues distinctes, contrôlées par des états React :

```
Vue 1 : Formulaire multi-étapes (étapes 1→2→3)
    ↓ bouton "Créer mon compte Diasponet"
Vue 2 : Page de confirmation (compte créé)
    ↓ bouton "Choisir mon plan"
Vue 3 : Page de sélection de plan (pricing)
    ↓ si plan payant → Vue 4 / si gratuit → Vue 5
Vue 4 : Page de saisie de carte bancaire
    ↓ bouton "Activer"
Vue 5 : Page de succès finale (dashboard simulé)
```

État racine :
```js
const [step, setStep] = useState(1);           // étape du formulaire (1, 2 ou 3)
const [data, setData] = useState({});           // toutes les données du formulaire
const [created, setCreated] = useState(false);  // compte créé → affiche confirmation
const [showPricing, setShowPricing] = useState(false); // affiche la page pricing
```

---

## VUE 1 — FORMULAIRE MULTI-ÉTAPES (3 étapes)

### Barre de progression commune (affichée en haut des 3 étapes)

- 3 cercles connectés par une ligne horizontale
- Cercle actif : `bg-blue-600 text-white ring-4 ring-blue-100`
- Cercle complété : `bg-blue-600 text-white` avec icône `✓`
- Cercle inactif : `bg-slate-100 text-slate-400`
- Ligne de connexion entre cercles : colorée en bleu si étape passée, grise sinon
- Libellés sous chaque cercle : "Identité culturelle" / "Votre business" / "Profession"
- Icônes des cercles : 🌍 / 🏢 / ✅
- Cliquable pour naviguer entre étapes déjà visitées

Boutons de navigation :
- "← Précédent" (visible dès l'étape 2) : bordure grise, fond blanc
- "Continuer →" (étapes 1 et 2) : fond `#135bec`, blanc, shadow bleue
- "Créer mon compte Diasponet" (étape 3) : fond `bg-amber-400 text-amber-950`, activé uniquement quand `canCreate === true`
- `canCreate` = `data.businessName && data.phone && data.street && data.city && data.province && data.postalCode && data.category && consentsAllChecked`

---

### ÉTAPE 1 — Identité culturelle

**Bannière d'info :** fond bleu clair, texte "🌍 Ces informations définissent qui vous trouve sur Diasponet. Elles alimentent le moteur de matching communautaire."

**Champ 1 : Pays d'origine** (obligatoire)
- Label : "Pays d'origine" + hint "Votre pays de naissance ou d'origine principale"
- Composant : `CountrySelect` — bouton déclencheur qui ouvre un dropdown custom
- Dropdown : champ de recherche auto-focus + liste scrollable (max-height 208px)
- Chaque ligne : drapeau emoji (text-xl) + nom du pays + code ISO (badge gris)
- Sélection : fond `bg-blue-50`, coche bleue `✓` à droite
- Après sélection : card de confirmation sous le bouton (drapeau grand + nom en gras + code ISO)
- Données : 120+ pays avec `{ code, name, flag }` — inclure absolument : Algérie, Maroc, Tunisie, Sénégal, Côte d'Ivoire, Mali, Congo RDC, Cameroun, Ghana, Nigeria, Haïti, Mexique, Brésil, Colombie, Liban, Syrie, Irak, Iran, Afghanistan, Inde, Pakistan, Bangladesh, Philippines, Vietnam, Chine, France, Belgique, Canada, USA, et ~100 autres

**Champ 2 : Ville / Région d'origine** (optionnel)
- Label + hint "Ville, région ou quartier d'origine — aide à affiner le matching"
- Input texte simple avec icône 📍, placeholder "Ex: Casablanca, Kabylie, Port-au-Prince..."

**Champ 3 : Communautés que vous servez** (obligatoire)
- Label + hint "Pays ET communautés spéciales — le filtre de recherche principal. Aucune limite."
- Composant : `CommunityMultiSelect` — même pattern que CountrySelect mais multi-sélection
- Bouton déclencheur affiche les badges sélectionnés (max 3 visibles + compteur "+N")
- Dropdown avec :
  - Champ de recherche en haut
  - Deux onglets si pas de recherche active : "🌍 Pays" / "🤝 Communautés"
  - Onglet Pays : même liste que CountrySelect
  - Onglet Communautés : liste groupée par catégorie (Identité, Autochtones, Statut migratoire, Diaspora, Religion & culture, Âge & famille, Accessibilité)
  - Si recherche active : fusion des deux listes avec séparateurs "PAYS" / "COMMUNAUTÉS"
  - Coche bleue sur les éléments sélectionnés
  - Footer : compteur + bouton "Confirmer"
- Communautés spéciales à inclure (minimum) :
  - Identité : LGBTQ+, LGBTQ+ racisé(e)s, Trans & non-binaire, Personnes métisses
  - Autochtones : Premières Nations, Métis, Inuit, Autochtones international
  - Statut migratoire : Personnes réfugiées, Demandeurs d'asile, Travailleurs temporaires, Étudiants internationaux
  - Diaspora : Communauté noire pan-africaine, Afro-caribéenne, Latinx, Asie du Sud, Asie de l'Est, Diaspora arabe
  - Religion : Communauté juive, musulmane, chrétienne diaspora, hindoue, sikhe
  - Famille : Aînés immigrants, Parents monoparentaux
  - Accessibilité : Personnes handicapées, Sourds & malentendants, Santé mentale & immigrants

**Champ 4 : Langues parlées** (obligatoire)
- Composant : `LanguageMultiSelect` — exactement même pattern que CommunityMultiSelect mais liste simple (pas d'onglets)
- Langues disponibles (18) : Français 🇫🇷, Anglais 🇬🇧, Arabe 🇸🇦, Espagnol 🇪🇸, Portugais 🇵🇹, Wolof 🇸🇳, Yoruba 🇳🇬, Swahili 🇰🇪, Créole haïtien 🇭🇹, Mandarin 🇨🇳, Hindi 🇮🇳, Tagalog 🇵🇭, Russe 🇷🇺, Turc 🇹🇷, Persan/Farsi 🇮🇷, Vietnamien 🇻🇳, Coréen 🇰🇷, Amharique 🇪🇹
- Pas de niveau de maîtrise — sélection simple

**Champ 5 : Dialectes parlés** (optionnel)
- Composant `DialectInput` :
  - Chips des dialectes déjà ajoutés (fond bleu clair, icône 🗣️, bouton × pour supprimer)
  - Input texte avec autocomplete : si 2+ caractères tapés → dropdown de suggestions (max 5) filtré sur 60+ dialectes prédéfinis
  - Suggestions : Darija (Maroc), Arabe algérien, Arabe tunisien, Arabe égyptien, Arabe syrien, Arabe libanais, Wolof, Pulaar, Mandingue, Bambara, Lingala, Swahili, Yoruba, Igbo, Haoussa, Twi/Akan, Créole haïtien, Créole martiniquais, Quechua, Tamazight, Kabyle, Hindi, Ourdou, Punjabi, Bengali, Tamil, Tagalog, Cantonais, Persan, Kurde, Arménien, etc.
  - Touche Entrée ou bouton "+ Ajouter" pour ajouter un dialecte custom
  - Note : "💡 Pas de suggestion ? Tapez librement et appuyez Entrée. Aucun dialecte exclu."

---

### ÉTAPE 2 — Votre business

**Bannière d'info :** "🏢 Ces informations apparaissent sur votre fiche publique et permettent à vos clients de vous trouver et de vous contacter."

**Champ 1 : Nom du business** (obligatoire)
- Hint "Le nom sous lequel vous exercez — nom de cabinet, de boutique, ou votre nom complet"
- Input avec icône 🏷️, placeholder "Ex: Cabinet Diallo, Coiffure Afro Montréal, Rachida Benali CPA..."

**Champ 2 : Numéro de téléphone** (obligatoire)
- Hint "Numéro principal de contact — visible sur votre profil public"
- Input type="tel" avec icône 📞, placeholder "+1 514 000-0000"

**Champ 3 : Site web** (optionnel)
- Input avec icône 🌐, placeholder "www.monbusiness.ca"

**Séparateur visuel :** ligne grise avec texte centré "Adresse du business"

**Champ 4 : Rue** (obligatoire)
- Input avec icône 📍, placeholder "Ex: 1234 rue Sainte-Catherine"

**Champs 5+6 : Ville + Code postal** (obligatoires, côte à côte)
- Ville : `flex-1`, placeholder "Ex: Montréal"
- Code postal : `width: 112px`, placeholder "H2X 1Y6", `toUpperCase()` automatique, `maxLength={7}`

**Champ 7 : Province** (obligatoire)
- `FocusSelect` avec flèche custom
- 13 provinces/territoires canadiens : Alberta, Colombie-Britannique, Île-du-Prince-Édouard, Manitoba, Nouveau-Brunswick, Nouvelle-Écosse, Nunavut, Ontario, Québec, Saskatchewan, Terre-Neuve-et-Labrador, Territoires du Nord-Ouest, Yukon

**Toggle : Masquer mon adresse complète**
- Composant `Toggle` : fond slate-50, bordure slate-200, label en gras + hint en dessous
- Hint : "Seule votre ville sera visible publiquement — idéal si vous travaillez à domicile ou à distance"
- Switch coulissant : rond blanc qui glisse de gauche (gris) à droite (bleu `#135bec`) avec `transition-all duration-300`
- Largeur switch : 48px, hauteur 24px, bouton interne 20px

---

### ÉTAPE 3 — Profession & création du compte

**Bannière d'info :** "✅ Dernière étape — précisez votre profession pour apparaître dans les bons résultats de recherche."

**Champ 1 : Catégorie professionnelle** (obligatoire)
- Pattern accordéon : chaque catégorie = bouton cliquable qui s'ouvre/ferme
- 10 catégories avec icônes :
  - ⚖️ Juridique → sous-spécialités : Avocat·e en immigration, Consultant·e en immigration, Notaire, Juriste d'entreprise, Médiateur·rice familial·e
  - 🏥 Santé → Médecin de famille, Dentiste, Psychologue/Thérapeute, Pharmacien·ne, Sage-femme, Infirmier·ère, Nutritionniste
  - 💰 Finance → Comptable/CPA, Conseiller·ère financier·ère, Courtier·ère hypothécaire, Planificateur·rice fiscal·e, Expert·e en fiscalité binationale
  - 🏠 Immobilier → Courtier·ère immobilier·ère, Gestionnaire de propriété, Évaluateur·rice, Inspecteur·rice en bâtiment
  - 📚 Éducation → Tuteur·rice académique, Coach carrière, Consultant·e universitaire, Enseignant·e de langue
  - 🔧 Artisanat & Services → Électricien·ne, Plombier·ère, Entrepreneur·e en rénovation, Déménageur·se
  - 💅 Beauté & Bien-être → Coiffure afro/ethnique, Esthéticien·ne, Coach sportif·ve, Massothérapeute
  - 🍽️ Restauration → Restaurant, Traiteur·se, Chef·fe à domicile, Épicerie ethnique
  - 🚗 Transport → Chauffeur·se privé·e, Transport médical, Déménagement international
  - 💻 Tech & Consulting → Développeur·se web/mobile, Marketing digital, Consultant·e en affaires, Traducteur·rice/Interprète
- Catégorie ouverte : fond `bg-blue-50 border-blue-500`, texte bleu
- Sous-spécialités affichées en chips (pills) cliquables, chip sélectionné = fond bleu
- Chip "✏️ Autre..." toujours présent en dernier → ouvre un input texte libre
- Bouton séparé "🔍 Je ne trouve pas ma catégorie" (style dashed orange) → ouvre 2 inputs : domaine + titre exact, avec message encourageant

**Champ 2 : Ordre professionnel** (optionnel)
- Hint "Si applicable — ex: Barreau du Québec, Ordre des médecins, CPA Canada"
- Input avec icône 🏛️
- Message dynamique sous le champ : si rempli → texte vert "✓ Badge « Ordre vérifié » affiché sur votre profil" / si vide → texte gris "Sans ordre, votre profil reste pleinement actif"

**Champ 3 : Numéro de licence / membre** (optionnel)
- Hint "Si applicable — accélère la vérification de votre dossier"
- Input avec icône 🔢, placeholder "Ex: BQ-2019-12345"
- Si rempli → texte vert "✓ Vérification accélérée"

**Champ 4 : Consentements légaux** (3 cases, toutes obligatoires)
- Case 1 : "J'accepte les Conditions d'utilisation professionnelles de Diasponet"
- Case 2 : "Je consens à la collecte de mes données personnelles (Loi 25 / LPRPDE)"
- Case 3 : "Je certifie que toutes les informations fournies sont exactes"
- Chaque case : fond `bg-slate-50`, bordure légère, `cursor-pointer`, survol `bg-blue-50`
- Checkbox `accent-blue-600`

---

## VUE 2 — PAGE DE CONFIRMATION

Fond : `bg-gradient-to-b from-blue-600 to-blue-800`, carte blanche centrée `rounded-3xl p-6 shadow-2xl`

Contenu dans la carte :
1. Emoji 🎉 dans un cercle `bg-gradient-to-br from-amber-400 to-amber-500` taille 80px
2. Titre "Bienvenue sur Diasponet !" + sous-titre "Votre compte business est créé et en cours de vérification."
3. Card "Votre profil" (fond slate-50) :
   - Avatar : cercle bleu avec initiale du business name en majuscule
   - Nom du business en gras + sous-catégorie en gris
   - Grille 2 colonnes : pays d'origine (drapeau), ville, téléphone, nombre de langues
4. Section "Prochaines étapes" (4 items) :
   - 📧 "Vérifiez votre courriel de confirmation" → fond emerald-50 (déjà fait)
   - ⏱️ "Complétez vos disponibilités & tarifs" → fond slate-50
   - ✨ "Rédigez votre accroche de profil" → fond slate-50
   - 🏅 "Obtenez votre badge Vérifié" → fond slate-50
5. Bouton "Choisir mon plan →" → déclenche `setShowPricing(true)`

---

## VUE 3 — PAGE DE SÉLECTION DU PLAN (PRICING)

Fond : même dégradé bleu que la confirmation

**Header :**
- "🌍 Diasponet" (petit, opacité 60%)
- Titre "Choisissez votre plan" (2xl, bold)
- Sous-titre "30 jours gratuits sur tous les plans payants"

**3 cartes de plan (empilées verticalement) :**

Chaque carte est cliquable (`onClick={() => setSelected(planId)}`), bordure colorée si sélectionnée.

**Plan 1 — Communauté** (gratuit)
- Header fond `bg-slate-50`
- Prix : "Gratuit"
- Bordure sélection : `border-slate-300`
- Features (✓ = disponible, ✗ = non disponible) :
  - ✓ Profil public visible
  - ✓ Jusqu'à 3 communautés
  - ✓ Messagerie de base
  - ✗ Résultats prioritaires
  - ✗ Badge Vérifié
  - ✗ Avis clients illimités
  - ✗ Analytiques du profil
  - ✗ Support prioritaire

**Plan 2 — Diaspora** (9,99$/mois) ← PLAN MIS EN AVANT
- Badge "⭐ Le plus populaire" (fond blanc, texte bleu, pill)
- Header fond `bg-blue-600`, texte blanc
- Prix "9,99$" blanc + "/mois après essai" (bleu clair)
- Légèrement agrandi : `scale-[1.02] shadow-xl`
- Bordure sélection : `border-blue-500`
- Features :
  - ✓ Profil public visible
  - ✓ Communautés illimitées
  - ✓ Messagerie de base
  - ✓ Résultats prioritaires
  - ✓ Badge Vérifié
  - ✓ Avis clients illimités
  - ✗ Analytiques du profil
  - ✗ Support prioritaire

**Plan 3 — Ambassadeur** (24,99$/mois)
- Badge "🏆 Visibilité maximale" (fond amber-950, texte amber-300)
- Header fond `bg-gradient-to-br from-amber-400 to-amber-500`
- Prix "24,99$" amber-950 + "/mois après essai"
- Bordure sélection : `border-amber-400`
- Features : tout ✓ (toutes les 8 features disponibles)

**Indicateur de sélection :** barre colorée en bas de la carte sélectionnée (1 ligne hauteur, couleur du plan)

**Section code promo** (card blanche séparée) :
- Titre "🎁 Code promotionnel ?"
- Input texte mono uppercase + bouton "Appliquer"
- Codes valides : "DIASPORA30", "BIENVENUE", "LAUNCH2025"
- Si valide → card verte "✓ Code appliqué — essai prolongé à 60 jours gratuits !"
- Si invalide → message rouge "Code invalide ou expiré."
- Le code promo allonge l'essai de 30 à 60 jours (variable `trialDays`)

**Bouton CTA principal** (h-14, rounded-2xl) :
- Plan gratuit : "Continuer gratuitement" → `setDone(true)` (passe à Vue 5)
- Plan payant : "Commencer — 30 jours gratuits" + sous-texte "X jours gratuits · puis X$/mois · Annulable" → `setShowPayment(true)` (passe à Vue 4)

---

## VUE 4 — PAGE SAISIE CARTE BANCAIRE

Fond : même dégradé bleu

**Header :**
- "Plan [Nom] · [trialDays] jours gratuits"
- Titre "Aucun débit aujourd'hui"
- Sous-titre "Votre carte ne sera débitée qu'après l'essai. Annulable à tout moment."

**Carte visuelle animée** (aperçu en temps réel de la carte) :
- Fond dégradé bleu foncé `linear-gradient(135deg, #135bec, #0a3fa0)`, arrondi, padding
- Logo 💳 en haut à droite
- Numéro de carte : affiche les chiffres saisis formatés en groupes de 4, complété par des `·` jusqu'à 19 caractères
- Titulaire : affiche le `businessName` saisi à l'étape 2
- Date expiration : affiche `expiry` ou "MM/AA"

**Champs de saisie :**
- Numéro de carte : input mono, formatage automatique "XXXX XXXX XXXX XXXX" (`maxLength={19}`)
- Expiration : input mono, formatage auto "MM/AA" (`maxLength={5}`)
- CVC : input mono, chiffres uniquement, `maxLength={3}`

**Résumé tarifaire** (card slate-50) :
- Ligne 1 : "Plan [Nom]" + "[prix]$/mois"
- Ligne 2 verte : "Essai gratuit [X] jours" + "–[1 mois / 2 mois]"
- Ligne 3 (séparée par bordure) : "Premier débit le [date calculée]" + "[prix]$"
- Date calculée : `new Date(Date.now() + trialDays * 24 * 60 * 60 * 1000).toLocaleDateString("fr-CA")`

**Boutons :**
- "← Retour" → revient à Vue 3
- "Activer 🔒" → activé uniquement si `cardNumber (16 chiffres) && expiry (5 chars) && cvc (3 chiffres)` → `setDone(true)` (Vue 5)

**Note de sécurité :** "🔒 Paiement sécurisé par Stripe · Annulable à tout moment"

---

## VUE 5 — PAGE DE SUCCÈS FINALE

Fond : même dégradé bleu, carte blanche centrée

Contenu :
1. Icône 🚀 dans cercle emerald (bg-gradient from-emerald-400)
2. Titre "C'est parti !" 
3. Message contextuel :
   - Si plan payant : "Plan [Nom] activé — [trialDays] jours gratuits. Aucun débit avant le [date]."
   - Si gratuit : "Profil gratuit actif. Upgradeable à tout moment depuis votre dashboard."
4. Card récapitulatif du plan :
   - Emoji du plan (🌱 gratuit / ⭐ Diaspora / 🏆 Ambassadeur)
   - Nom du plan en gras
   - Détail : "X jours gratuits, puis X$/mois" ou "Gratuit — toujours"
5. Les 4 prochaines étapes (même pattern que Vue 2)
6. Bouton "Accéder à mon tableau de bord →" (bleu, shadow)

---

## COMPOSANTS RÉUTILISABLES À IMPLÉMENTER

### `FieldLabel({ children, required, hint })`
Label en gras (sm) + astérisque rouge si required + hint en gris xs en dessous

### `FocusInput({ placeholder, type, value, onChange, icon, maxLength })`
Input h-12 rounded-xl border-slate-200, padding gauche si icon présente, focus ring bleu via `onFocus/onBlur` inline style (`box-shadow: 0 0 0 2px rgba(19,91,236,0.2); border-color: #135bec`)

### `FocusSelect({ children, value, onChange })`
Select h-12 rounded-xl avec flèche `▼` custom positionnée en absolute à droite, même focus ring que FocusInput

### `Toggle({ checked, onChange, label, hint })`
Bouton pill 48×24px, fond gris → bleu, bouton blanc 20px qui translate de left-0.5 à left-6 via `transition-all duration-300`

### `CountrySelect({ value, onChange, placeholder })`
Dropdown custom avec recherche. État `open` + `query`. `useRef` + `useEffect` pour fermer au clic extérieur.

### `CommunityMultiSelect({ selected, onChange })`
Dropdown multi-sélection avec onglets Pays/Communautés. Footer avec compteur + bouton Confirmer.

### `LanguageMultiSelect({ selected, onChange })`
Même pattern que CommunityMultiSelect, liste simple sans onglets.

### `DialectInput({ dialects, onChange })`
Chips + input + autocomplete dropdown. `onKeyDown` pour Entrée. `useEffect` pour suggestions.

---

## RÈGLES DE STYLE GLOBALES

```
Police : Manrope (Google Fonts) sur tout le document
Radius : rounded-xl (12px) pour tous les inputs/cards
Inputs height : h-12 (48px)
Espacements sections : space-y-5
Cards principales : bg-white rounded-2xl p-5 shadow-sm border border-slate-200
Bouton primaire : bg-[#135bec] text-white, shadow "0 4px 14px rgba(19,91,236,0.35)"
Bouton CTA final : bg-amber-400 text-amber-950, shadow "0 4px 14px rgba(212,175,55,0.4)"
Transitions : transition-all sur tous les éléments interactifs
Focus state : toujours via onFocus/onBlur inline (box-shadow + border-color)
Chips sélectionnés : bg-blue-600 text-white border-blue-600
Chips badges (tags) : bg-blue-50 text-blue-700 border-blue-100 rounded-full px-2 py-0.5 text-xs font-semibold
✓ check mark couleur : text-emerald-500 ou text-blue-600 selon contexte
✗ cross couleur : text-slate-200
```

---

## DONNÉES À INCLURE IMPÉRATIVEMENT

### Pays (120+)
Structure : `{ code: "DZ", name: "Algérie", flag: "🇩🇿" }`
Inclure tous les pays africains, MENA, Amérique latine, Asie du Sud-Est, Europe de l'Est, Caraïbes

### Communautés spéciales (30)
Structure : `{ code: "LGBTQ", name: "Communauté LGBTQ+", flag: "🏳️‍🌈", group: "Identité" }`

### Langues (18)
Structure : `{ code: "fr", name: "Français", flag: "🇫🇷" }`

### Dialectes (60+)
Tableau de strings — voir liste dans la section Étape 1

### Provinces canadiennes (13)
Tableau de strings

### Plans tarifaires (3)
Structure : `{ id, name, price, badge, color, headerBg, btnLabel, highlight, features: [{text, ok}] }`

### Codes promo valides
`["DIASPORA30", "BIENVENUE", "LAUNCH2025"]`

---

## POINTS D'ATTENTION CRITIQUES POUR REPLIT

1. **Pas de `<form>` HTML** — utiliser uniquement `onClick/onChange`
2. **Fermeture des dropdowns** — chaque dropdown custom doit avoir un `useRef` + `useEffect` qui écoute `mousedown` sur `document` et appelle `setOpen(false)` si le clic est hors du composant
3. **Z-index des dropdowns** — `z-50` sur tous les dropdowns pour qu'ils passent au-dessus du contenu suivant
4. **Scroll to top** — à chaque changement d'étape, `topRef.current?.scrollIntoView({ behavior: "smooth" })` avec un `setTimeout(..., 50)`
5. **Formatage carte bancaire** — regex `v.replace(/\D/g, "").slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ")` pour groupes de 4
6. **Formatage date d'expiration** — regex séparant MM/AA automatiquement
7. **canCreate** — le bouton final ne doit s'activer que si tous les champs obligatoires sont remplis ET les 3 consentements cochés
8. **Composant PricingPage** — défini comme fonction séparée AVANT le `export default`, pas inline
9. **Tailwind CDN** — si Replit n'a pas Tailwind configuré, ajouter dans `index.html` : `<script src="https://cdn.tailwindcss.com"></script>`
10. **Google Fonts** — ajouter dans `index.html` : `<link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">` et `body { font-family: 'Manrope', sans-serif; }`

---

## STRUCTURE DU FICHIER FINAL

```
// Imports React
// ── DONNÉES ──────────────────────────────────────
// ALL_COUNTRIES (array)
// SPECIAL_COMMUNITIES (array)
// DIALECT_SUGGESTIONS (array)
// LANGUAGES (array)
// PROVINCES_CA (array)
// PROFESSIONS (array)
// PLANS (array)
// ── COMPOSANTS UI ────────────────────────────────
// FieldLabel
// FocusInput
// FocusSelect
// Toggle
// CountrySelect
// CommunityMultiSelect
// LanguageMultiSelect
// DialectInput
// ── ÉTAPES ───────────────────────────────────────
// Step1
// Step2
// Step3
// ── PRICING ──────────────────────────────────────
// PricingPage
// ── APP PRINCIPALE ───────────────────────────────
// export default function App()
//   → useState: step, data, created, showPricing
//   → Vue 2 (confirmation) : if (created && !showPricing)
//   → Vue 3+4+5 (pricing) : if (showPricing)
//   → Vue 1 (formulaire) : render principal
```
