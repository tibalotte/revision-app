# Ancrage

Plateforme de révision pour enseignants et élèves : l'enseignant crée des parcours de questions, l'élève les
travaille à son rythme, et la répétition espacée fait revenir les notions mal maîtrisées au bon moment.

Conçue pour respecter la Loi 25 (Québec) : voir [`docs/loi-25.md`](docs/loi-25.md).

## Avancement

- [x] **Étape 1 — Base** : comptes (enseignant / élève), connexion, classes, codes d'invitation, page « Mon compte »
      (modification, export, suppression), politique de confidentialité.
- [x] **Étape 2 — Contenus** : parcours de questions (QCM, flashcards, questions ouvertes, textes à trous,
      associations), éditeur, réordonnancement, attribution aux classes, aperçu enseignant, entraînement libre
      élève (rien n'est encore enregistré).
- [x] **Étape 3 — Révision** : répétition espacée FSRS (`ts-fsrs`), correction côté serveur, seuil d'ancrage,
      échéance (les révisions sont ramenées avant la date), planning personnel sur 7 jours, entraînement en avance.
- [x] **Étape 4 — Suivi** : tableau de bord enseignant par classe (élèves actifs, complétion, ancrage, réussite ;
      détail par élève et par question ; questions à retravailler), page « Ma progression » de l'élève
      (série, activité sur 14 jours, avancement par parcours), mode examen (ordre aléatoire, limite de temps
      facultative, correction à la fin, rien d'enregistré).
- [x] **Étape 5 — IA et exports** : génération de questions à partir d'un extrait de cours (Claude, sortie JSON
      structurée, validation des propositions, choix par l'enseignant, limite quotidienne), export Excel du suivi
      d'une classe.

## Technologies

Next.js 15 (App Router, Server Actions) · TypeScript · PostgreSQL · Prisma 6 · Tailwind CSS 4.
L'authentification est faite maison : mots de passe hachés avec bcrypt, sessions stockées en base.

## Déployer

Voir [`docs/DEPLOIEMENT.md`](docs/DEPLOIEMENT.md) : image Docker + `docker-compose.yml` (application et PostgreSQL),
HTTPS, sauvegardes, et choix d'un hébergement au Québec (Loi 25).

## Démarrer en local

Prérequis : Node.js 20+ et PostgreSQL.

```bash
cp .env.example .env        # puis ajustez DATABASE_URL
npm install
npx prisma migrate dev      # crée les tables
npm run dev                 # http://localhost:3000
npm test                    # tests unitaires (questions, FSRS, planning, statistiques, IA)
```

### Variables d'environnement

| Variable | Rôle |
|---|---|
| `DATABASE_URL` | Connexion PostgreSQL |
| `ORGANIZATION_NAME` | Nom de l'organisation qui exploite la plateforme (politique de confidentialité) |
| `PRIVACY_OFFICER_NAME`, `PRIVACY_OFFICER_TITLE`, `PRIVACY_OFFICER_EMAIL` | Responsable de la protection des renseignements personnels (Loi 25) |
| `HOSTING_LOCATION` | Lieu d'hébergement des données, affiché dans la politique |
| `ANTHROPIC_API_KEY` | Clé de l'API Claude pour la génération de questions. Sans elle, la page de génération l'indique et le reste fonctionne. |
| `AI_DAILY_LIMIT` | Nombre de générations par enseignant sur 24 h (défaut : 20), pour maîtriser les coûts |

## Révision adaptative : fonctionnement

- Chaque réponse est corrigée **sur le serveur** : l'élève ne reçoit jamais les réponses attendues avant d'avoir répondu.
- Juste → note FSRS « Good », faux → « Again ». FSRS calcule la prochaine date de révision de chaque question.
- Ordre de présentation : questions en retard, puis nouvelles, puis questions ratées récemment (elles reviennent
  quelques minutes plus tard dans la même séance).
- Une question est **ancrée** après *n* bonnes réponses d'affilée (*n* = seuil d'ancrage du parcours, 3 par défaut).
  Elle continue d'être révisée à intervalles croissants ; une erreur la « désancre ».
- Si le parcours a une **échéance**, toute révision planifiée après cette date est ramenée la veille.
- Séances de 20 questions au maximum.

## Génération de questions par IA

- Modèle : Claude Opus 5.5 (`claude-opus-5-5`), effort `medium`, sortie JSON contrainte par un schéma
  (`src/lib/ai-questions.ts`). Si un filtre de sécurité refuse la demande, l'API la relance automatiquement sur
  le modèle de repli recommandé (`fallbacks: "default"`).
- Chaque proposition repasse par la même validation que l'éditeur ; les propositions invalides sont écartées.
- Rien n'est ajouté au parcours tant que l'enseignant n'a pas choisi les questions à garder.
