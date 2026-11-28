/**
 * Loi 25 (Québec) — paramètres de la politique de confidentialité.
 * Incrémenter POLICY_VERSION à chaque changement important de la politique :
 * les consentements enregistrés indiquent quelle version a été acceptée.
 */
export const POLICY_VERSION = "2026-11-28.3";

/** Changes shown to users who accepted an earlier version (newest first). Keep it short and concrete. */
export const POLICY_CHANGES = [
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
  title: process.env.PRIVACY_OFFICER_TITLE || "Responsable de la protection des renseignements personnels",
  email: process.env.PRIVACY_OFFICER_EMAIL || "[adresse courriel — à compléter]",
};

export const organizationName = process.env.ORGANIZATION_NAME || "[Nom de l'organisation — à compléter]";
export const hostingLocation = process.env.HOSTING_LOCATION || "[Lieu d'hébergement des données — à compléter]";

export const MIN_SELF_SIGNUP_AGE = 14;
