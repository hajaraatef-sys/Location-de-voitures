# AutoRent - Location de voitures

Projet pédagogique HTML et CSS présentant une page de location de voitures.

## Fonctionnalités

- Navigation entre les sections de la page
- Filtrage des véhicules par catégorie
- Tri des véhicules par prix
- Formulaire de réservation
- Ajout des demandes dans le tableau d'administration
- Sauvegarde locale des réservations dans IndexedDB
- Migration automatique des anciennes réservations de `localStorage`
- Affichage responsive sur ordinateur, tablette et téléphone

## Fichiers principaux

- `index.html` : structure HTML commentée
- `style.css` : mise en forme CSS commentée
- `script.js` : filtres, IndexedDB et gestion du formulaire

## Base locale des réservations

Les nouvelles réservations sont enregistrées dans la base IndexedDB `AutoRentDB`,
dans le magasin objet `reservations`. Chaque réservation contient notamment :

- nom du client ;
- adresse e-mail ;
- téléphone ;
- véhicule ;
- date de départ ;
- date de retour ;
- statut ;
- date de création.

Les réservations enregistrées précédemment dans `localStorage` sous la clé
`reservations` sont migrées automatiquement lors du premier chargement de la
page, puis cette ancienne clé est supprimée.

Dans Chrome ou Edge, la base peut être inspectée depuis les outils de
développement : Application > IndexedDB > AutoRentDB > reservations.
