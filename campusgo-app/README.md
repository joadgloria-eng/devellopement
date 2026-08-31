# CampusGo — Module 1 : Gestion des rendez-vous

Application fonctionnelle (React + Supabase) pour la prise de rendez-vous
administratifs sur le campus, conforme au cahier des charges CampusGo.

## Ce qui est implémenté

- **Authentification réelle** (Supabase Auth) : inscription, connexion, déconnexion
- **Deux rôles** : Étudiant / Personnel administratif
- **Étudiant** : réserve un créneau (bureau + date + heure + motif), voit et
  annule ses propres rendez-vous
- **Personnel** : tableau de bord de son bureau (rendez-vous du jour, de la
  semaine, taux de respect), peut marquer un rendez-vous "reçu" ou "annulé"
- **Règles de gestion appliquées côté base de données** (donc impossibles à
  contourner depuis le frontend) :
  - un seul rendez-vous actif par étudiant et par bureau
  - quota journalier de rendez-vous par bureau
- **Sécurité** : Row Level Security (RLS) — un étudiant ne voit que ses
  propres rendez-vous, le personnel ne voit que ceux de son bureau

## Installation (10 minutes)

### 1. Créer un projet Supabase (gratuit)

1. Va sur [supabase.com](https://supabase.com) → *Start your project* → connecte-toi
2. *New project* → choisis un nom, un mot de passe de base de données, une région
3. Attends ~2 minutes que le projet soit prêt

### 2. Créer les tables

1. Dans le dashboard Supabase, ouvre **SQL Editor** → **New query**
2. Copie-colle tout le contenu de `supabase/schema.sql` dans cet éditeur
3. Clique sur **Run**

Cela crée les tables `profiles`, `bureaux`, `appointments`, les règles de
sécurité (RLS), les déclencheurs (triggers) qui appliquent les règles
métier, et insère 3 bureaux de départ (Scolarité, Finance, Bibliothèque —
à modifier librement).

### 3. Récupérer tes clés API

Dans le dashboard Supabase : **Project Settings** → **API**
- Copie **Project URL**
- Copie la clé **anon public**

### 4. Configurer le projet

```bash
cp .env.example .env
```

Édite `.env` et colle tes deux valeurs :

```
VITE_SUPABASE_URL=https://ton-projet.supabase.co
VITE_SUPABASE_ANON_KEY=ta_clé_anon
```

### 5. Installer et lancer

```bash
npm install
npm run dev
```

Ouvre [http://localhost:5173](http://localhost:5173).

### 6. (Optionnel) Désactiver la confirmation par e-mail pour les tests

Par défaut, Supabase envoie un e-mail de confirmation à l'inscription.
Pour tester plus vite pendant le développement :
**Authentication** → **Providers** → **Email** → décoche *Confirm email*.

## Créer un compte "personnel administratif"

Lors de l'inscription, choisis "Personnel administratif" et sélectionne un
bureau (Scolarité, Finance ou Bibliothèque). Ce compte verra le tableau de
bord du bureau choisi.

## Déploiement

Le projet est un site statique buildé par Vite — il se déploie gratuitement
sur **Vercel** ou **Netlify** :

```bash
npm run build
```

Sur Vercel/Netlify, importe le dépôt (ou glisse le dossier `dist/`) et
renseigne les deux variables d'environnement `VITE_SUPABASE_URL` et
`VITE_SUPABASE_ANON_KEY` dans les paramètres du projet.

## Étendre l'application

Structure du code :

```
src/
  supabaseClient.js       → connexion à Supabase
  context/AuthContext.jsx → session + profil utilisateur courant
  pages/Login.jsx         → connexion
  pages/Signup.jsx        → inscription (étudiant / personnel)
  pages/StudentDashboard.jsx → réservation + mes rendez-vous
  pages/StaffDashboard.jsx   → tableau de bord du bureau
supabase/schema.sql       → tout le schéma de base de données
```

Pistes pour la suite (Modules 2 à 4 du cahier des charges) :
- **Module 2 (guidage)** : nouvelle table `points_interet` (nom, lat, lng,
  catégorie) + une carte (ex. Leaflet/Mapbox) + un champ de recherche
- **Module 3 (banque d'épreuves)** : table `epreuves` + Supabase Storage
  pour les fichiers + vérification du matricule avant téléchargement
- **Module 4 (marketplace)** : table `taches` + `messages` (Supabase
  Realtime pour le chat) + intégration API Money Fusion dans une Edge
  Function

## Notes

- Cette application n'a pas pu être connectée à un vrai projet Supabase
  depuis l'environnement de génération : suis les étapes ci-dessus pour la
  rendre fonctionnelle avec tes propres données.
- Le rôle "administrateur" (gestion des bureaux, statistiques globales)
  n'est pas encore couvert par une interface dédiée — actuellement,
  l'ajout de bureaux se fait directement dans Supabase (table `bureaux`).
