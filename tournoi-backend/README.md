# The Banker Backend

Backend API pour la plateforme de tournois The Banker.

## Installation

```bash
npm install
```

## Configuration

Copiez `.env.example` vers `.env` et configurez les variables:

```bash
cp .env.example .env
```

Variables requises:
- `PORT`: Port du serveur (défaut: 5000)
- `MONGODB_URI`: URI de connexion MongoDB
- `JWT_SECRET`: Clé secrète pour les tokens JWT
- `JWT_EXPIRE`: Durée de validité des tokens (défaut: 7d)

## Démarrage

### Mode développement
```bash
npm run dev
```

### Mode production
```bash
npm start
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Inscription
- `POST /api/auth/login` - Connexion
- `GET /api/auth/me` - Profil utilisateur
- `PUT /api/auth/profile` - Mise à jour du profil

### Tournaments
- `GET /api/tournaments` - Liste des tournois
- `GET /api/tournaments/:id` - Détails d'un tournoi
- `POST /api/tournaments` - Créer un tournoi (Admin)
- `PUT /api/tournaments/:id` - Modifier un tournoi (Admin)
- `DELETE /api/tournaments/:id` - Supprimer un tournoi (Admin)
- `POST /api/tournaments/:id/register` - S'inscrire à un tournoi
- `DELETE /api/tournaments/:id/register` - Se désinscrire

### Matches
- `GET /api/matches` - Liste des matchs
- `GET /api/matches/:id` - Détails d'un match
- `PUT /api/matches/:id/score` - Mettre à jour le score (Admin)

### Admin
- `POST /api/admin/tournaments/:id/draw-groups` - Tirer les groupes
- `GET /api/admin/groups/:id/standings` - Classement d'un groupe

### Users
- `GET /api/users/leaderboard` - Classement global
- `GET /api/users/:id` - Profil utilisateur

### Notifications
- `GET /api/notifications` - Mes notifications
- `PUT /api/notifications/:id/read` - Marquer comme lu
- `DELETE /api/notifications/:id` - Supprimer

## Modèles de données

### User
- username, email, password
- role: USER | ADMIN
- stats: tournois joués/gagnés, matchs joués/gagnés, points

### Tournament
- name, game, description, banner
- format, maxParticipants, dates
- status: UPCOMING | REGISTRATION_OPEN | IN_PROGRESS | COMPLETED
- participants, groups, brackets, winner

### Group
- tournament, name, participants
- matches, standings

### Match
- tournament, group, round
- player1, player2 (user, score, isWinner)
- status: SCHEDULED | IN_PROGRESS | COMPLETED
- scheduledTime, completedAt

### Notification
- user, type, title, message, link
- isRead

## Technologies

- Express.js
- MongoDB + Mongoose
- JWT Authentication
- Socket.io
- Nodemailer
- bcryptjs
