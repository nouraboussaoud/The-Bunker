# The Banker Frontend

Interface utilisateur moderne pour la plateforme de tournois The Banker.

## Installation

```bash
npm install
```

## Configuration

Créez un fichier `.env.local` avec:

```
VITE_API_URL=http://localhost:5000/api
```

## Démarrage

### Mode développement
```bash
npm run dev
```

### Build production
```bash
npm run build
```

## Fonctionnalités

### Pour tous les visiteurs
- Voir la liste des tournois
- Voir les détails d'un tournoi
- Voir les matchs et résultats
- Voir le classement global
- Dark mode / Light mode

### Pour les utilisateurs connectés
- S'inscrire aux tournois
- Dashboard personnel
- Voir ses matchs à venir
- Recevoir des notifications

### Pour les administrateurs
- Créer et gérer les tournois
- Tirer les groupes automatiquement
- Saisir les scores des matchs
- Gérer les utilisateurs

## Technologies

- React 19 + TypeScript
- Vite
- React Router
- Axios
- Socket.io Client
- React Hot Toast
- Lucide React

## Design

Thème sombre avec accents néon (cyan, magenta, vert) et animations gaming.
