# Conformité à la Loi 25 (Québec)

Ce document fait le point sur ce que l'application fait déjà pour respecter la Loi 25 (*Loi modernisant des
dispositions législatives en matière de protection des renseignements personnels*), et sur ce que
l'organisation qui exploite la plateforme doit encore faire.

> Ce document n'est pas un avis juridique. Faites valider la politique et les processus par une personne
> qualifiée avant la mise en production, en particulier si la plateforme accueille des élèves mineurs.

## Ce que l'application fait déjà

| Obligation | Mise en œuvre | Où |
|---|---|---|
| Consentement manifeste, libre et éclairé | Case non cochée par défaut à l'inscription ; date et version de la politique enregistrées | `src/app/actions/auth.ts`, `User.privacyConsentAt`, `User.privacyPolicyVersion` |
| Mineurs de moins de 14 ans | Un élève doit attester avoir 14 ans ou plus ; sinon, l'inscription autonome est refusée | `src/app/actions/auth.ts`, `User.ageConfirmedAt` |
| Politique de confidentialité en termes simples | Page publique, liée dans le pied de page et le formulaire d'inscription | `src/app/confidentialite/page.tsx` |
| Responsable de la protection des renseignements personnels | Nom, titre et courriel affichés dans la politique (à configurer) | `src/lib/privacy.ts`, variables `PRIVACY_OFFICER_*` |
| Droit d'accès et portabilité | Export JSON de toutes les données du compte | `src/app/compte/export/route.ts` |
| Droit de rectification | Modification du nom et du courriel | `src/app/compte/` |
| Retrait du consentement / suppression | Suppression définitive du compte (cascade sur sessions, classes, inscriptions) | `src/app/actions/account.ts` |
| Minimisation | Seulement nom, courriel, mot de passe haché, rôle. Ni IP, ni géolocalisation, ni témoins de mesure d'audience | `prisma/schema.prisma` |
| Confidentialité par défaut | L'enseignant voit le nom des élèves, pas leur courriel | `src/app/enseignant/classes/[id]/page.tsx` |
| Pas de collecte superflue pendant l'entraînement | Les réponses de l'entraînement libre (étape 2) restent dans le navigateur ; rien n'est envoyé ni enregistré | `src/components/questions/practice-player.tsx` |
| Cloisonnement | Un élève n'accède à un parcours que s'il est inscrit à une classe à laquelle il est attribué ; un enseignant ne voit que ses propres parcours et classes | `src/app/eleve/parcours/[id]/page.tsx`, `src/app/actions/decks.ts` |
| Révision adaptative (FSRS) | Seuls juste/faux et la date sont conservés, jamais le texte saisi ; correction côté serveur ; les élèves sont informés sur la page de révision et dans la politique ; aucune décision automatisée (ni note ni sanction) | `src/app/actions/review.ts`, `ReviewLog` |
| Destruction quand la finalité est atteinte | Quand un élève quitte une classe ou en est retiré, ou quand la classe est supprimée, ses données de révision des parcours qui ne lui sont plus accessibles sont supprimées | `purgeInaccessibleReviews` dans `src/lib/review-service.ts` |
| Nouveau consentement si la politique change | Un compte qui a accepté une version antérieure est redirigé vers `/consentement` : il accepte la nouvelle version ou supprime son compte | `requireUser` dans `src/lib/auth.ts`, `src/app/consentement/` |
| Tableau de bord enseignant proportionné | L'enseignant voit des indicateurs agrégés (vues, ancrées, réussite, dernière activité) pour les élèves de ses propres classes, jamais le détail réponse par réponse ni le courriel ; rappel affiché : pas de note ni de sanction fondée uniquement sur ces indicateurs | `src/app/enseignant/parcours/[id]/suivi/page.tsx`, `src/lib/stats.ts` |
| Mode examen sans collecte | Correction côté serveur, rien n'est enregistré, le planning FSRS n'est pas modifié | `src/app/actions/exam.ts` |
| Génération par IA : aucune donnée d'élève transmise | Seul le texte de cours collé par l'enseignant et ses réglages sont envoyés à Anthropic ; le texte n'est pas conservé (seul le nombre de questions et la date sont journalisés, pour la limite quotidienne) ; avertissement affiché avant l'envoi ; l'enseignant relit et choisit chaque question | `src/lib/ai.ts`, `src/components/questions/ai-generator.tsx`, `AiGeneration` |
| Export Excel proportionné | Mêmes indicateurs agrégés que le tableau de bord, sans courriel ni historique détaillé ; feuille « À propos » qui rappelle les obligations (sécurité, partage limité, suppression) ; réservé à l'enseignant propriétaire | `src/app/enseignant/parcours/[id]/suivi/export/route.ts` |
| Durée de conservation limitée | Sessions de 30 jours, purgées à expiration | `src/lib/auth.ts` |
| Sécurité | Mots de passe hachés (bcrypt) ; jeton de session aléatoire stocké haché ; témoin `httpOnly`, `SameSite=Lax`, `Secure` en production | `src/lib/auth.ts` |

## À faire par l'organisation (hors code)

- [ ] **Désigner** la personne responsable de la protection des renseignements personnels (désignation à venir)
      et **publier** son titre et ses coordonnées : renseigner `PRIVACY_OFFICER_NAME`, `PRIVACY_OFFICER_TITLE`,
      `PRIVACY_OFFICER_EMAIL`, `ORGANIZATION_NAME`. Tant que `PRIVACY_OFFICER_NAME` est vide, la politique indique
      que la fonction est exercée par la personne ayant la plus haute autorité ; `PRIVACY_OFFICER_EMAIL` doit
      quand même pointer vers une adresse surveillée.
- [ ] **Confirmer la loi applicable** : la politique cite la loi du secteur privé. Si la plateforme est exploitée
      par un organisme public (par exemple un centre de services scolaire), c'est la *Loi sur l'accès aux documents
      des organismes publics et sur la protection des renseignements personnels* qui s'applique ; les obligations
      sont proches, mais le texte de la politique doit être adapté.
- [ ] **Choisir l'hébergement** et renseigner `HOSTING_LOCATION`. Si les données sont hébergées hors Québec,
      réaliser d'abord une **évaluation des facteurs relatifs à la vie privée (EFVP)** et conclure une entente écrite
      avec l'hébergeur.
- [ ] Réaliser une **EFVP** pour le projet lui-même (système d'information traitant des renseignements personnels).
- [ ] Adopter des **politiques et pratiques de gouvernance** (rôles, conservation et destruction, traitement des
      plaintes) et les publier sur le site.
- [ ] Tenir un **registre des incidents de confidentialité** et une procédure de déclaration à la Commission
      d'accès à l'information et aux personnes concernées en cas de risque de préjudice sérieux.
- [ ] Fixer une **durée de conservation des comptes inactifs** et l'appliquer (tâche planifiée à ajouter).
- [ ] Faire valider la politique de confidentialité par un juriste.

## À prévoir dans les prochaines étapes

- **Moins de 14 ans** : sans objet pour la formation des adultes (aucun élève de 14 ans ou moins). L'attestation
  « 14 ans ou plus » à l'inscription est conservée comme simple garde-fou ; aucun parcours de consentement
  parental n'est prévu.
- **Révision adaptative** (faite, étape 3) : l'analyse des résultats peut s'apparenter à du *profilage* au sens de
  la loi. L'élève en est informé, l'usage est limité à la planification des révisions et à l'affichage de la
  progression. À faire valider dans l'EFVP. Ne jamais en tirer de note ou de décision automatisée.

- **Génération par IA** (faite, étape 5) : Anthropic est hors Québec. Même si aucune donnée d'élève n'est envoyée,
  un enseignant pourrait coller un renseignement personnel par erreur : inclure ce transfert dans l'EFVP et
  vérifier les conditions de conservation des données du fournisseur pour votre compte API.
- **Journal d'accès** : tracer les consultations de données d'élèves par le personnel de la plateforme.
