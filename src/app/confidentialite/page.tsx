import { APPLICABLE_LAW, hostingLocation, organizationName, POLICY_VERSION, privacyOfficer } from "@/lib/privacy";

export const metadata = { title: "Politique de confidentialité · Ancrage" };

export default function PrivacyPolicyPage() {
  return (
    <article className="card space-y-5 leading-relaxed [&_h2]:mt-2 [&_h2]:text-lg [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc">
      <header>
        <h1 className="text-2xl font-bold">Politique de confidentialité</h1>
        <p className="text-sm text-slate-500">Version du {POLICY_VERSION}</p>
      </header>

      <p>
        Ancrage est une plateforme de révision mise à la disposition de ses élèves et de son personnel enseignant par{" "}
        <strong>{organizationName}</strong>, un organisme public. Cette politique tient lieu d&apos;avis de collecte :
        elle explique, en termes simples, quels renseignements personnels sont recueillis, pourquoi, qui peut les
        consulter, combien de temps ils sont conservés et comment exercer vos droits. Elle s&apos;appuie sur la{" "}
        <em>{APPLICABLE_LAW}</em>, modifiée par la Loi 25.
      </p>

      <h2>Qui est responsable de vos renseignements ?</h2>
      {privacyOfficer.name ? (
        <p>
          La personne responsable de l&apos;accès aux documents et de la protection des renseignements personnels de{" "}
          {organizationName} est <strong>{privacyOfficer.name}</strong> ({privacyOfficer.title}), joignable à{" "}
          <strong>{privacyOfficer.email}</strong>. Vous pouvez lui adresser toute question, demande ou plainte.
        </p>
      ) : (
        <p>
          La personne responsable de l&apos;accès aux documents et de la protection des renseignements personnels de{" "}
          {organizationName} sera désignée sous peu et son nom sera publié ici. D&apos;ici là, comme le prévoit la loi,
          cette fonction est exercée par la personne ayant la plus haute autorité au sein du centre de services
          scolaire. Pour toute question, demande ou plainte, écrivez à <strong>{privacyOfficer.email}</strong>.
        </p>
      )}

      <h2>Quels renseignements sont recueillis ?</h2>
      <p>Seulement ce qui est nécessaire au fonctionnement de la plateforme :</p>
      <ul>
        <li>votre nom et votre adresse courriel ;</li>
        <li>votre mot de passe, conservé uniquement sous forme chiffrée (hachée) : personne ne peut le lire ;</li>
        <li>votre rôle (enseignant ou élève) et les classes que vous créez ou rejoignez ;</li>
        <li>la date à laquelle vous avez pris connaissance de cette politique et, pour les élèves, l&apos;attestation d&apos;avoir 14 ans ou plus ;</li>
        <li>
          pour les élèves : le résultat de chaque réponse de révision (juste ou faux, et la date) ainsi que
          l&apos;état de mémorisation calculé pour chaque question. Le texte que vous tapez n&apos;est pas conservé.
        </li>
      </ul>
      <p>
        Aucune adresse IP, aucune donnée de localisation, aucun témoin (cookie) publicitaire ou de mesure
        d&apos;audience. Le seul témoin utilisé est le témoin de session, indispensable pour rester connecté.
      </p>
      <p>
        Ces renseignements sont nécessaires pour créer un compte et utiliser la plateforme : sans eux, il n&apos;est
        pas possible de l&apos;utiliser. Ils sont recueillis directement auprès de vous, par la plateforme.
      </p>

      <h2>À quelles fins ?</h2>
      <ul>
        <li>créer et sécuriser votre compte ;</li>
        <li>permettre à un enseignant de gérer sa classe et à un élève de la rejoindre ;</li>
        <li>proposer des révisions adaptées et un suivi de progression, dans le cadre de la mission éducative du centre de services scolaire.</li>
      </ul>
      <p>Vos renseignements ne sont jamais vendus ni utilisés à des fins publicitaires ou commerciales.</p>

      <h2>Révision adaptative</h2>
      <p>
        Pour planifier vos révisions, Ancrage utilise un algorithme de répétition espacée (FSRS) : à partir de vos
        résultats, il estime quand vous risquez d&apos;oublier chaque question et vous la repropose à ce moment-là.
        Ce calcul sert uniquement à organiser vos révisions et à afficher votre progression. Il ne produit ni note ni
        décision à votre sujet, et n&apos;est pas utilisé à d&apos;autres fins.
      </p>

      <h2>Qui peut les consulter ?</h2>
      <ul>
        <li>vous-même ;</li>
        <li>
          les enseignants des classes que vous avez rejointes, qui voient votre nom (pas votre adresse courriel) et
          des indicateurs de progression dans leurs parcours : questions vues, questions ancrées, taux de réussite et
          date de dernière activité. Ils ne voient pas le détail de chacune de vos réponses ;
        </li>
        <li>
          les membres du personnel du centre de services scolaire qui en ont besoin pour assurer le fonctionnement
          de la plateforme, dans la limite de leurs fonctions.
        </li>
      </ul>

      <h2>Où sont-ils conservés et combien de temps ?</h2>
      <p>
        Les données sont hébergées : {hostingLocation}. Elles sont conservées tant que votre compte est actif, puis
        détruites, sous réserve du calendrier de conservation du centre de services scolaire. Lorsque vous supprimez
        votre compte, vos renseignements et vos inscriptions sont effacés. Lorsqu&apos;un élève quitte une classe (ou
        en est retiré), ses résultats de révision pour les parcours de cette classe sont supprimés. Les sessions de
        connexion expirent après 30 jours et sont alors supprimées.
      </p>

      <h2>Vos droits</h2>
      <ul>
        <li>
          <strong>Accès et copie</strong> : téléchargez vos données depuis « Mon compte », dans un format
          informatique structuré et couramment utilisé (JSON).
        </li>
        <li><strong>Rectification</strong> : modifiez votre nom et votre courriel depuis « Mon compte ».</li>
        <li><strong>Suppression</strong> : supprimez votre compte depuis « Mon compte ».</li>
        <li>
          Vous pouvez aussi adresser une <strong>demande écrite</strong> d&apos;accès ou de rectification à la
          personne responsable ci-dessus. Elle doit vous répondre au plus tard dans les 20 jours suivant sa réception
          (délai qui peut être prolongé de 10 jours, en vous en avisant).
        </li>
        <li>
          <strong>Recours</strong> : si vous êtes en désaccord avec la décision rendue sur votre demande, vous pouvez
          demander à la Commission d&apos;accès à l&apos;information du Québec de la réviser, dans les 30 jours suivant
          cette décision. Vous pouvez aussi porter plainte auprès de la Commission au sujet du traitement de vos
          renseignements.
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
        réponses. Il doit conserver ce fichier de façon sécuritaire et le détruire lorsqu&apos;il n&apos;est plus utile.
      </p>

      <h2>Mode examen</h2>
      <p>Les réponses données en mode examen sont corrigées puis oubliées : elles ne sont pas enregistrées.</p>

      <h2>Incident de confidentialité</h2>
      <p>
        Le centre de services scolaire tient un registre des incidents de confidentialité. En cas d&apos;incident
        présentant un risque de préjudice sérieux, il avise la Commission d&apos;accès à l&apos;information et les personnes
        concernées avec diligence.
      </p>
    </article>
  );
}
