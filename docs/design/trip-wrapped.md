# « Trip Wrapped » : le récap de fin de voyage (ticket 14)

> Proposition de design du 2026-12-04, construite le même jour sur la branche `feat/14-trip-wrapped` (règles : `src/lib/trip-recap.ts`, écrans : `src/app/groups/[groupId]/trip-recap/`). L'image partagée est dessinée dans le navigateur. Maquette : [trip-wrapped-maquette.html](trip-wrapped-maquette.html). Chiffres d'exemple : groupe de démo « Londres entre amis ».

## Persona visé

Millennials CSP+ qui voyagent entre amis. Ils ont un budget confortable mais tiennent à l'équité. Ils sont ironiques sans être « cringe » et partagent dans la conversation du groupe plutôt que sur un réseau public.
Ton : complice et un peu pince-sans-rire, jamais moralisateur sur l'argent, pas d'argot Gen Z, peu d'emojis.

## Pistes explorées

| Piste | Pour | Contre | Verdict |
|---|---|---|---|
| A. Stories plein écran (façon Wrapped) | Effet « waouh », une info par écran, natif sur mobile | Plusieurs captures à envoyer | ✅ Retenue… |
| B. Une seule affiche récap | Une seule capture à envoyer | Pas de moment de découverte | ✅ …avec B comme **dernière carte** |
| C. Bloc dans l'onglet Statistiques | Simple, sans nouvel écran | Personne ne le partagera | ✅ Sert seulement de **point d'entrée** |

## Décisions

### 1. Quand un voyage est-il « fini » ?

Il n'y a **pas de statut « terminé » en base**, donc aucune migration. Il y a deux portes d'entrée :

- **Toujours accessible** depuis l'onglet Statistiques, dès **5 dépenses** (hors remboursements).
- **Bandeau mis en avant** en haut du groupe quand les trois conditions sont réunies :
  - tous les soldes sont réglés ;
  - la dernière dépense date d'au moins 2 jours ;
  - le groupe compte au moins 5 dépenses.

  Le bandeau se masque. Ce choix est gardé dans le navigateur, comme les favoris.

Options écartées :
- **Bouton « Clôturer le voyage »** : il faut un champ en base et savoir qui a le droit de clôturer. C'est à garder pour plus tard si le bandeau ne suffit pas.
- **Archivage** : il est propre à chaque navigateur, donc les autres membres ne verraient rien.
- **« 7 jours sans dépense »** : le récap s'afficherait au milieu d'un voyage calme.

Limite connue : une coloc soldée verra aussi le bandeau. Il se masque d'un geste.

### 2. Partager une image, jamais un lien

⚠️ Sans comptes, **connaître l'URL d'un groupe suffit pour le lire et le modifier**. Le bouton partage donc une **image** de la carte : partage natif du téléphone, sinon téléchargement. Aucune URL, aucun identifiant ni QR code n'apparaît sur les cartes. La carte qui irait dans le groupe montre seulement l'état global (« Tout le monde est quitte » ou « Encore 3 remboursements ») : ni nom ni montant dû.

### 3. Les cartes et leurs règles

Une carte est **sautée** quand elle n'a pas de sens. Il y en a 6 au maximum. Toutes les données existent déjà dans `src/lib/totals.ts`.

| # | Carte | Donnée | Sautée si… |
|---|---|---|---|
| 1 | Total | `getSpendingSummary` : total, nombre de dépenses ; total ÷ nombre de participants | jamais |
| 2 | Le plus gros payeur | `getSpendingByParticipant` : premier par `paid` | 1 seul participant ou égalité en tête |
| 3 | La plus grosse dépense | `getSpendingSummary.largestExpense` | jamais |
| 4 | La catégorie principale | `getSpendingByCategory` : première, hors « Général » | rien d'autre que « Général » |
| 5 | Qui sortait la carte | `getSpendingByParticipant` : premier par `paidCount` | égalité partielle en tête ; si **tous** sont à égalité → variante « égalité parfaite » |
| 6 | Affiche finale | reprise des cartes 1 à 4 + état des remboursements | jamais |

- **Pas de durée du voyage** : les dates sont faussées par les réservations faites à l'avance (à Londres, l'Eurostar est payé un mois avant).
- Les **remboursements sont exclus** de tous les chiffres, comme dans les statistiques actuelles.
- Montants dans la devise du groupe.

### 4. Écran stories (mobile d'abord)

- Plein écran, carte 9:16, avec une barre de progression en haut et une croix pour fermer.
- Tap à droite pour avancer, à gauche pour reculer. Les boutons ← → sont aussi visibles (clavier : flèches, Échap pour fermer). **Pas de défilement automatique.**
- Un seul grand chiffre ou prénom par carte. **Un montant ne se coupe jamais** : la taille du texte s'adapte à la largeur (« 3 931,60 € » doit tenir sur une ligne d'un petit téléphone). Le nom du groupe et « Spliit » figurent en pied de carte, pour que la capture se comprenne hors de l'app.
- Un aplat de couleur par carte (pas de dégradé sous le texte), avec un contraste ≥ 4.5:1. Le grand texte fait au moins 48 px et les boutons au moins 44 px. `prefers-reduced-motion` coupe les animations.
- Sur ordinateur, la même carte s'affiche centrée dans une fenêtre.

## Textes (fr / en)

Le vouvoiement reprend celui de l'app : « vous » s'adresse au groupe.

| Élément | Français | English |
|---|---|---|
| Bandeau — titre | {group}, c'est bouclé. | {group} is a wrap. |
| Bandeau — texte | Tout le monde est quitte. Votre récap de voyage est prêt. | Everyone's square. Your trip recap is ready. |
| Bandeau — boutons | Voir le récap · Plus tard | See the recap · Later |
| Statistiques — titre | Récap du voyage | Trip recap |
| Statistiques — texte | Les chiffres qui finiront dans la conversation du groupe. | The numbers headed for your group chat. |
| Statistiques — bouton | Ouvrir le récap | Open the recap |
| Statistiques — pas assez de dépenses | Le récap s'ouvre à partir de 5 dépenses. Encore {n} à ajouter. | The recap unlocks at 5 expenses. {n} to go. |
| Carte 1 — étiquette | Le voyage en un chiffre | The trip in one number |
| Carte 1 — texte | Soit {perPerson} par personne en moyenne, sur {count} dépenses. | That's {perPerson} each on average, across {count} expenses. |
| Carte 2 — étiquette | Le mécène du voyage | The trip's patron |
| Carte 2 — texte | a avancé {amount}. Le premier verre du prochain voyage est pour vous. | fronted {amount}. First round on the next trip is on you all. |
| Carte 3 — étiquette | La plus grosse ligne | The biggest line |
| Carte 3 — texte | {title}, payé par {name}. | {title}, paid by {name}. |
| Carte 4 — étiquette | Là où est parti l'argent | Where the money went |
| Carte 4 — texte | {percent} du budget, devant {second}. | {percent} of the budget, ahead of {second}. |
| Carte 5 — étiquette | Toujours la carte à la main | Always first to pay |
| Carte 5 — texte | a payé {n} fois sur {total}. Réflexe ou générosité ? | paid {n} times out of {total}. Reflex or generosity? |
| Carte 5 — égalité parfaite | Égalité parfaite : chacun a payé {n} fois. Groupe exemplaire. | Dead heat: everyone paid {n} times. Model group. |
| Carte 6 — titre | {group}, le récap | {group}, the recap |
| Carte 6 — soldé | Tout le monde est quitte. On remet ça quand ? | Everyone's square. When's the next one? |
| Carte 6 — non soldé | Encore {n} remboursements avant de tourner la page. | {n} paybacks left before you turn the page. |
| Carte 6 — lien (hors image) | Voir qui doit quoi | See who owes what |
| Bouton partage | Partager l'image | Share image |
| Repli (pas de partage natif) | Enregistrer l'image | Save image |
| Succès | Image enregistrée. Direction la conversation du groupe. | Image saved. Off to the group chat. |
| Erreur | Impossible de créer l'image. Une capture d'écran fait aussi l'affaire. | Couldn't create the image. A screenshot works too. |
| Accessibilité | Carte précédente · Carte suivante · Fermer le récap · Carte {i} sur {n} | Previous card · Next card · Close recap · Card {i} of {n} |

Choix de ton :
- **« Le mécène »** valorise celui qui a avancé l'argent sans culpabiliser les autres.
- **« Réflexe ou générosité ? »** pose une question taquine qui fait réagir le groupe sans juger.
- **« On remet ça quand ? »** donne une raison de revenir dans l'app : c'est le but du ticket.
- **À éviter** : « qui a payé le moins », les montants dus nominatifs sur l'image, « slay », « vibe check ».

Note de traduction : « mécène » et « c'est bouclé » sont des expressions. Les traducteurs doivent viser le sens (« celui qui a avancé l'argent », « c'est terminé »), pas le mot à mot.

## Questions ouvertes

1. Afficher la carte 5 même quand elle doublonne la carte 2 (même personne) ? Proposition : oui, l'insistance fait sourire.
2. Faut-il générer l'image côté serveur (plus fiable) ou dans le navigateur (plus simple) ? C'est à trancher au cadrage technique.
3. L'événement de statistiques d'usage « récap ouvert / partagé » ne doit contenir aucun identifiant de groupe (règle du dépôt).

## Évolution du 2026-12-04 : carnet polaroid et photos

Décidé avec Lydia, pour mieux parler aux trentenaires voyageurs :

- **Style « carnet polaroid »** : fond papier, photo dans un polaroid penché tenu par un morceau de scotch, légende manuscrite (police libre Caveat, hébergée par l'app), chiffre surligné au marqueur, tampon « Soldé » ou « À solder » sur l'affiche finale.
- **Photos fournies pour la démo seulement** : l'app ne connaît pas la destination d'un groupe. Les 4 voyages de démo ont une photo gratuite Unsplash, créditée sur chaque carte : Londres (Tadas Petrokas), Copenhague (Nick Karvounis), Étretat (Vale G), San Francisco (Briggs Boyd). Elles sont dans `public/trip-recap/`. Une même photo est recadrée différemment sur chaque carte, comme une pellicule.
- **Sans photo**, le polaroid est un aplat de couleur où le nom du groupe est écrit à la main.
- Écartées pour l'instant : les photos du téléphone de chacun, une banque d'images automatique (compte Unsplash + champ « destination » en base) et les photos jointes aux dépenses (stockage S3 payant).

## Retouche du 2026-12-04 : touche « brunch » (inspirée de berrybrunch.es)

Retouche légère du carnet polaroid, demandée par Lydia : on garde les polaroids et l'écriture à la main, et on prend l'énergie pop du site (inspiration seulement, rien de leur marque) :

- **Couleurs** : fuchsia (`#d1006f`) et jaune citron (`#f5df4e`) sur un papier crème plus clair, encres de cartes plus vives.
- **Bande fuchsia au bord ondulé** en bas de chaque carte, comme un coup de pinceau, qui porte la légende et les boutons.
- **Bouton de partage en pilule citron**, flèches en cercles blancs.
- **Chiffre surligné au citron**, barre de progression, tampon et polaroids de l'affiche en fuchsia.
