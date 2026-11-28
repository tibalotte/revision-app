# Déployer Ancrage

L'application est une image Docker (Next.js + Prisma) accompagnée d'une base PostgreSQL. Au démarrage, le conteneur
applique les migrations de la base, puis lance le serveur sur le port 3000.

## 1. Choisir où héberger (Loi 25)

Les données des élèves sont des renseignements personnels. **Si elles sont hébergées à l'extérieur du Québec
(y compris ailleurs au Canada), une évaluation des facteurs relatifs à la vie privée (EFVP) est obligatoire avant
le transfert.** Le plus simple est donc d'héberger au Québec :

| Fournisseur | Région au Québec |
|---|---|
| Amazon Web Services | `ca-central-1` (Montréal) |
| Google Cloud | `northamerica-northeast1` (Montréal) |
| Microsoft Azure | Canada Est (ville de Québec) |
| OVHcloud | Beauharnois |

Vérifiez auprès de chaque fournisseur que **la base de données et ses sauvegardes** restent dans la région choisie.

Si la plateforme est exploitée par un organisme public (centre de services scolaire), consultez d'abord le service
informatique : il a souvent déjà un fournisseur infonuagique approuvé, et des exigences de sécurité à respecter.

## 2. Option simple : un serveur virtuel avec Docker

Convient pour un établissement ou un projet pilote (quelques centaines d'utilisateurs).

1. Créez un serveur Linux (2 vCPU, 4 Go de RAM suffisent pour commencer) dans une région au Québec, avec un nom
   de domaine qui pointe vers lui (par ex. `ancrage.mon-centre.qc.ca`).
2. Installez Docker et le plugin Compose.
3. Récupérez le code et préparez la configuration :

   ```bash
   git clone https://github.com/tibalotte/revision-app.git && cd revision-app
   cp .env.example .env
   ```

   Dans `.env`, renseignez au minimum :
   - `POSTGRES_PASSWORD` : long et aléatoire (par ex. `openssl rand -hex 24`) ;
   - `ORGANIZATION_NAME`, `PRIVACY_OFFICER_EMAIL` (adresse surveillée), `HOSTING_LOCATION` (ex. « Montréal, Québec ») ;
   - `PRIVACY_OFFICER_NAME` et `PRIVACY_OFFICER_TITLE` dès que la personne est désignée ;
   - `ANTHROPIC_API_KEY` si vous activez la génération par IA.

   Supprimez la ligne `DATABASE_URL` : avec Compose, elle est construite automatiquement.

4. Lancez :

   ```bash
   docker compose up -d --build
   ```

   L'application écoute sur `127.0.0.1:3000`, accessible depuis le serveur seulement.

5. Ajoutez le HTTPS (obligatoire : les cookies de session ne fonctionnent qu'en HTTPS en production). Exemple
   avec Caddy, qui obtient et renouvelle le certificat tout seul — fichier `/etc/caddy/Caddyfile` :

   ```
   ancrage.mon-centre.qc.ca {
       reverse_proxy 127.0.0.1:3000
   }
   ```

### Mettre à jour

```bash
git pull && docker compose up -d --build
```

Les nouvelles migrations sont appliquées au redémarrage du conteneur.

### Sauvegardes

Sauvegarde quotidienne de la base (à planifier avec `cron`), à conserver chiffrée et au Québec :

```bash
docker compose exec -T db pg_dump -U ancrage ancrage | gzip > /sauvegardes/ancrage-$(date +%F).sql.gz
```

Testez régulièrement une restauration. Fixez une durée de conservation des sauvegardes et supprimez les plus
anciennes (Loi 25 : pas de conservation au-delà du nécessaire).

## 3. Option gérée : base et conteneur hébergés

Pour moins d'administration : une base PostgreSQL gérée (RDS, Cloud SQL, Azure Database for PostgreSQL…) et un
service de conteneurs (App Runner / ECS, Cloud Run, Azure Container Apps…) **dans la même région au Québec**.
Construisez l'image avec le `Dockerfile` du dépôt, fournissez `DATABASE_URL` et les autres variables au service,
et placez-le derrière HTTPS (fourni par ces services).

## 4. Avant d'ouvrir aux élèves

- [ ] Hébergement au Québec, ou EFVP réalisée.
- [ ] HTTPS actif ; accès SSH au serveur restreint ; mises à jour de sécurité automatiques.
- [ ] Sauvegardes planifiées et restauration testée.
- [ ] Coordonnées de la personne responsable (ou du moins l'adresse de contact) publiées dans la politique.
- [ ] Liste « À faire par l'organisation » de [`loi-25.md`](loi-25.md) passée en revue.
