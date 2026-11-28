# Conformité à la Loi 25 (Québec)

La plateforme est exploitée par un **centre de services scolaire (CSS)**, en formation générale des adultes.
Loi applicable : *Loi sur l'accès aux documents des organismes publics et sur la protection des renseignements
personnels* (RLRQ, c. A-2.1), telle que modifiée par la Loi 25.

Ce document fait le point sur ce que l'application fait déjà, et sur ce que le CSS doit encore faire.

> Ce document n'est pas un avis juridique. Faites valider la politique et les processus par la personne
> responsable de l'accès et de la protection des renseignements personnels du CSS (ou par le secrétariat
> général / les services juridiques) avant la mise en production.

## Ce que l'application fait déjà

| Obligation | Mise en œuvre | Où |
|---|---|---|
| Avis de collecte et prise de connaissance | La politique tient lieu d'avis de collecte (organisme, fins, caractère nécessaire, accès, conservation, droits, recours) ; case non cochée par défaut à l'inscription ; date et version enregistrées | `src/app/actions/auth.ts`, `User.privacyConsentAt`, `User.privacyPolicyVersion` |
| Public adulte | Un élève atteste avoir 14 ans ou plus (garde-fou ; la formation des adultes n'accueille pas d'élèves plus jeunes) | `src/app/actions/auth.ts`, `User.ageConfirmedAt` |
| Politique de confidentialité en termes simples | Page publique, liée dans le pied de page et le formulaire d'inscription | `src/app/confidentialite/page.tsx` |
| Responsable de l'accès et de la protection des renseignements personnels | Nom, titre et courriel affichés dans la politique ; en attendant la désignation, mention de la plus haute autorité du CSS | `src/lib/privacy.ts`, variables `PRIVACY_OFFICER_*` |
| Droit d'accès et portabilité | Export JSON de toutes les données du compte | `src/app/compte/export/route.ts` |
| Droit de rectification | Modification du nom et du courriel | `src/app/compte/` |
| Retrait du consentement / suppression | Suppression définitive du compte (cascade sur sessions, classes, inscriptions) | `src/app/actions/account.ts` |
| Minimisation | Seulement nom, courriel, mot de passe haché, rôle. Ni IP, ni géolocalisation, ni témoins de mesure d'audience | `prisma/schema.prisma` |
| Confidentialité par défaut | L'enseignant voit le nom des élèves, pas leur courriel | `src/app/enseignant/classes/[id]/page.tsx` |
| Pas de collecte superflue pendant l'entraînement | Les réponses de l'entraînement libre (étape 2) restent dans le navigateur ; rien n'est envoyé ni enregistré | `src/components/questions/practice-player.tsx` |
| Cloisonnement | Un élève n'accède à un parcours que s'il est inscrit à une classe à laquelle il est attribué ; un enseignant ne voit que ses propres parcours et classes | `src/app/eleve/parcours/[id]/page.tsx`, `src/app/actions/decks.ts` |
| Révision adaptative (FSRS) | Seuls juste/faux et la date sont conservés, jamais le texte saisi ; correction côté serveur ; les élèves sont informés sur la page de révision et dans la politique ; aucune décision automatisée (ni note ni sanction) | `src/app/actions/review.ts`, `ReviewLog` |
| Destruction quand la finalité est atteinte | Quand un élève quitte une classe ou en est retiré, ou quand la classe est supprimée, ses données de révision des parcours qui ne lui sont plus accessibles sont supprimées | `purgeInaccessibleReviews` dans `src/lib/review-service.ts` |
| Nouvelle prise de connaissance si la politique change | Un compte qui a accepté une version antérieure est redirigé vers `/consentement` : il accepte la nouvelle version ou supprime son compte | `requireUser` dans `src/lib/auth.ts`, `src/app/consentement/` |
| Tableau de bord enseignant proportionné | L'enseignant voit des indicateurs agrégés (vues, ancrées, réussite, dernière activité) pour les élèves de ses propres classes, jamais le détail réponse par réponse ni le courriel ; rappel affiché : pas de note ni de sanction fondée uniquement sur ces indicateurs | `src/app/enseignant/parcours/[id]/suivi/page.tsx`, `src/lib/stats.ts` |
| Mode examen sans collecte | Correction côté serveur, rien n'est enregistré, le planning FSRS n'est pas modifié | `src/app/actions/exam.ts` |
| Génération par IA : aucune donnée d'élève transmise | Seul le texte de cours collé par l'enseignant et ses réglages sont envoyés à Anthropic ; le texte n'est pas conservé (seul le nombre de questions et la date sont journalisés, pour la limite quotidienne) ; avertissement affiché avant l'envoi ; l'enseignant relit et choisit chaque question | `src/lib/ai.ts`, `src/components/questions/ai-generator.tsx`, `AiGeneration` |
| Export Excel proportionné | Mêmes indicateurs agrégés que le tableau de bord, sans courriel ni historique détaillé ; feuille « À propos » qui rappelle les obligations (sécurité, partage limité, suppression) ; réservé à l'enseignant propriétaire | `src/app/enseignant/parcours/[id]/suivi/export/route.ts` |
| Durée de conservation limitée | Sessions de 30 jours, purgées à expiration | `src/lib/auth.ts` |
| Sécurité | Mots de passe hachés (bcrypt) ; jeton de session aléatoire stocké haché ; témoin `httpOnly`, `SameSite=Lax`, `Secure` en production | `src/lib/auth.ts` |

## À faire par le CSS (hors code)

- [ ] **Personne responsable** : désignation à venir. D'ici là, la fonction est exercée par la personne ayant la
      plus haute autorité (direction générale). Renseigner `PRIVACY_OFFICER_EMAIL` (adresse surveillée) dès
      maintenant, puis `PRIVACY_OFFICER_NAME` et `PRIVACY_OFFICER_TITLE` ; `ORGANIZATION_NAME` = nom du CSS.
- [ ] **Comité sur l'accès à l'information et la protection des renseignements personnels** du CSS : le consulter
      dès le début du projet.
- [ ] **EFVP** : obligatoire pour ce projet (acquisition ou développement d'un système d'information qui traite
      des renseignements personnels), avec un volet sur l'hébergement s'il est hors Québec, et un volet sur la
      génération par IA (fournisseur aux États-Unis, même si aucune donnée d'élève n'est envoyée).
- [ ] **Hébergement** : passer par le service des technologies de l'information du CSS (fournisseurs approuvés,
      exigences de sécurité de l'information applicables aux organismes publics) ; renseigner `HOSTING_LOCATION`.
      Voir [`DEPLOIEMENT.md`](DEPLOIEMENT.md).
- [ ] **Calendrier de conservation** : vérifier avec la gestion documentaire / les archives du CSS que les données
      de révision (résultats juste/faux) peuvent être détruites comme le fait l'application (départ d'une classe,
      suppression du compte), et fixer une durée pour les comptes inactifs (fin de formation).
- [ ] **Inventaire des fichiers de renseignements personnels** du CSS : y ajouter la plateforme.
- [ ] **Règles de gouvernance** du CSS en matière de renseignements personnels : vérifier qu'elles couvrent la
      plateforme ; publier la politique de confidentialité sur le site du CSS.
- [ ] **Registre des incidents de confidentialité** : intégrer la plateforme à la procédure existante.
- [ ] Faire valider la politique par la personne responsable ou les services juridiques du CSS.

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
