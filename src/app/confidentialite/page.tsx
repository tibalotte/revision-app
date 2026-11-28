import { hostingLocation, organizationName, POLICY_VERSION, privacyOfficer } from "@/lib/privacy";

export const metadata = { title: "Politique de confidentialité · Ancrage" };

export default function PrivacyPolicyPage() {
  return (
    <article className="card space-y-5 leading-relaxed [&_h2]:mt-2 [&_h2]:text-lg [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc">
      <header>
        <h1 className="text-2xl font-bold">Politique de confidentialité</h1>
        <p className="text-sm text-slate-500">Version du {POLICY_VERSION}</p>
      </header>

      <p>
        Cette politique explique, en termes simples, quels renseignements personnels Ancrage recueille, pourquoi,
        qui peut les consulter et comment exercer vos droits. Elle est rédigée pour respecter la Loi sur la
        protection des renseignements personnels dans le secteur privé du Québec, modifiée par la Loi 25.
      </p>

      <h2>Qui est responsable de vos renseignements ?</h2>
      {privacyOfficer.name ? (
        <p>
          {organizationName}. La personne responsable de la protection des renseignements personnels est{" "}
          <strong>{privacyOfficer.name}</strong> ({privacyOfficer.title}), joignable à{" "}
          <strong>{privacyOfficer.email}</strong>. Vous pouvez lui adresser toute question, demande ou plainte.
        </p>
      ) : (
        <p>
          {organizationName}. La personne responsable de la protection des renseignements personnels sera désignée
          sous peu et son nom sera publié ici. D&apos;ici là, comme le prévoit la loi, cette fonction est exercée par la
          personne ayant la plus haute autorité au sein de l&apos;organisation. Pour toute question, demande ou
          plainte, écrivez à <strong>{privacyOfficer.email}</strong>.
        </p>
      )}

      <h2>Quels renseignements recueillons-nous ?</h2>
      <p>Seulement ce qui est nécessaire au fonctionnement du service :</p>
      <ul>
        <li>votre nom et votre adresse courriel ;</li>
        <li>votre mot de passe, conservé uniquement sous forme chiffrée (hachée) : personne ne peut le lire ;</li>
        <li>votre rôle (enseignant ou élève) et les classes que vous créez ou rejoignez ;</li>
        <li>la date de votre consentement à cette politique et, pour les élèves, votre attestation d&apos;avoir 14 ans ou plus ;</li>
        <li>
          pour les élèves : le résultat de chaque réponse de révision (juste ou faux, et la date) ainsi que
          l&apos;état de mémorisation calculé pour chaque question. Le texte que vous tapez n&apos;est pas conservé.
        </li>
      </ul>
      <p>
        Nous ne recueillons ni adresse IP, ni données de localisation, ni témoins (cookies) publicitaires ou de mesure
        d&apos;audience. Le seul témoin utilisé est le témoin de session, indispensable pour rester connecté.
      </p>

      <h2>Pourquoi ?</h2>
      <ul>
        <li>créer et sécuriser votre compte ;</li>
        <li>permettre à un enseignant de gérer sa classe et à un élève de la rejoindre ;</li>
        <li>proposer des révisions adaptées et un suivi de progression.</li>
      </ul>
      <h2>Révision adaptative</h2>
      <p>
        Pour planifier vos révisions, Ancrage utilise un algorithme de répétition espacée (FSRS) : à partir de vos
        résultats, il estime quand vous risquez d&apos;oublier chaque question et vous la repropose à ce moment-là.
        Ce calcul sert uniquement à organiser vos révisions et à afficher votre progression. Il ne produit ni note ni
        décision à votre sujet, et n&apos;est pas utilisé à d&apos;autres fins.
      </p>
      <p>Vos renseignements ne sont jamais vendus ni utilisés à des fins publicitaires.</p>

      <h2>Qui peut les consulter ?</h2>
      <ul>
        <li>vous-même ;</li>
        <li>
          les enseignants des classes que vous avez rejointes, qui voient votre nom (pas votre adresse courriel) et
          des indicateurs de progression dans leurs parcours : questions vues, questions ancrées, taux de réussite et
          date de dernière activité. Ils ne voient pas le détail de chacune de vos réponses ;
        </li>
        <li>les personnes de notre organisation qui en ont besoin pour assurer le service, dans la limite de leurs fonctions.</li>
      </ul>

      <h2>Où sont-elles conservées et combien de temps ?</h2>
      <p>
        Les données sont hébergées : {hostingLocation}. Elles sont conservées tant que votre compte est actif.
        Lorsque vous supprimez votre compte, vos renseignements et vos inscriptions sont effacés définitivement.
        Lorsqu&apos;un élève quitte une classe (ou en est retiré), ses résultats de révision pour les parcours de
        cette classe sont supprimés.
        Les sessions de connexion expirent après 30 jours et sont alors supprimées.
      </p>

      <h2>Vos droits</h2>
      <ul>
        <li><strong>Accès et portabilité</strong> : téléchargez une copie de vos données depuis « Mon compte ».</li>
        <li><strong>Rectification</strong> : modifiez votre nom et votre courriel depuis « Mon compte ».</li>
        <li><strong>Retrait du consentement et suppression</strong> : supprimez votre compte depuis « Mon compte ».</li>
        <li>
          <strong>Plainte</strong> : adressez-vous d&apos;abord à la personne responsable ci-dessus. Vous pouvez aussi
          porter plainte auprès de la Commission d&apos;accès à l&apos;information du Québec.
        </li>
      </ul>

      <h2>Génération de questions par IA (enseignants)</h2>
      <p>
        Un enseignant peut demander à une IA de proposer des questions à partir d&apos;un extrait de son cours. Ce texte
        est alors transmis à notre fournisseur Anthropic (États-Unis) uniquement pour produire les propositions ; il
        n&apos;est pas conservé par Ancrage. <strong>Aucune donnée d&apos;élève n&apos;est envoyée.</strong> Les
        enseignants sont invités à ne coller aucun renseignement personnel dans ce texte. Les questions proposées sont
        relues et choisies par l&apos;enseignant avant d&apos;être ajoutées.
      </p>

      <h2>Export des résultats</h2>
      <p>
        Un enseignant peut exporter dans un fichier Excel les indicateurs de progression de sa classe (nom de
        l&apos;élève, questions vues et ancrées, taux de réussite, dernière activité), sans adresse courriel ni détail des
        réponses. Il est responsable de conserver ce fichier en sécurité et de le supprimer lorsqu&apos;il n&apos;est plus
        utile.
      </p>

      <h2>Mode examen</h2>
      <p>Les réponses données en mode examen sont corrigées puis oubliées : elles ne sont pas enregistrées.</p>

      <h2>Élèves de moins de 14 ans</h2>
      <p>
        Un élève de moins de 14 ans ne peut pas créer son compte lui-même : le consentement d&apos;un parent ou d&apos;un
        tuteur est requis.
      </p>

      <h2>Incident de confidentialité</h2>
      <p>
        En cas d&apos;incident présentant un risque de préjudice sérieux, nous avisons la Commission d&apos;accès à
        l&apos;information et les personnes concernées dans les meilleurs délais.
      </p>
    </article>
  );
}
