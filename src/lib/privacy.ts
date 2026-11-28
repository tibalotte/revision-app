/**
 * Politique de confidentialité — plateforme exploitée par un centre de services scolaire (organisme public).
 * Loi applicable : Loi sur l'accès aux documents des organismes publics et sur la protection des
 * renseignements personnels (RLRQ, c. A-2.1), modifiée par la Loi 25.
 * Incrémenter POLICY_VERSION à chaque changement important : chaque compte doit prendre connaissance de la
 * nouvelle version (date et version enregistrées).
 */
export const POLICY_VERSION = "2026-11-28.4";

export const APPLICABLE_LAW =
  "Loi sur l'accès aux documents des organismes publics et sur la protection des renseignements personnels";

/** Changes shown to users who accepted an earlier version (newest first). Keep it short and concrete. */
export const POLICY_CHANGES = [
  "La politique précise maintenant la loi qui s'applique au centre de services scolaire (organisme public), vos droits d'accès et de rectification, les délais de réponse et le recours auprès de la Commission d'accès à l'information.",
  "Génération de questions par IA (enseignants) : le texte de cours collé par l'enseignant est envoyé à Anthropic, aux États-Unis. Aucune donnée d'élève n'est envoyée.",
  "Export Excel du suivi d'une classe pour l'enseignant (noms et indicateurs de progression, sans courriel).",
  "Révision adaptative : vos résultats (juste ou faux, et la date) sont enregistrés pour planifier vos révisions. Le texte de vos réponses n'est pas conservé.",
];

/**
 * Personne responsable de la protection des renseignements personnels.
 * `name` reste null tant qu'elle n'est pas désignée : la politique indique alors que la fonction est exercée
 * par la personne ayant la plus haute autorité de l'organisation, comme le prévoit la loi.
 */
export const privacyOfficer = {
  name: process.env.PRIVACY_OFFICER_NAME || null,
  title:
    process.env.PRIVACY_OFFICER_TITLE ||
    "Responsable de l'accès aux documents et de la protection des renseignements personnels",
  email: process.env.PRIVACY_OFFICER_EMAIL || "[adresse courriel — à compléter]",
};

export const organizationName = process.env.ORGANIZATION_NAME || "[Nom du centre de services scolaire — à compléter]";
export const hostingLocation = process.env.HOSTING_LOCATION || "[Lieu d'hébergement des données — à compléter]";

export const MIN_SELF_SIGNUP_AGE = 14;
