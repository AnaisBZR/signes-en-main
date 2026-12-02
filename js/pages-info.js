// Pages d'information : « Données et confidentialité » (#/confidentialite) et
// « Accessibilité » (#/accessibilite, déclaration volontaire).
// À tenir à jour quand le site change : ce sont des engagements, pas de la décoration.

const DEPOT = () => `https://github.com/${CONFIG_SITE.depotGithub || "AnaisBZR/signes-en-main"}`;
const lienExterne = (url, texte) => `<a href="${url}" target="_blank" rel="noopener">${texte}</a>`;

function pageConfidentialite() {
  const enLigne = EnLigne.disponible(), captcha = EnLigne.captcha();
  app.innerHTML = `
    <article class="page-texte">
      <h1>Données et confidentialité</h1>
      <p class="hero-sous">En bref : sans compte, rien ne quitte votre appareil. Pas de publicité, pas de cookie,
        pas de mesure d'audience, pas de revente de quoi que ce soit.</p>

      <h2>Sans compte en ligne</h2>
      <p>Votre progression, vos profils, vos personnages et vos réglages sont enregistrés <strong>dans ce navigateur</strong>
        (stockage local), et nulle part ailleurs. Le site n'a pas de serveur qui les recevrait.
        Vous pouvez les télécharger dans un fichier, ou tout effacer en supprimant les profils ou les données du site
        dans votre navigateur.</p>

      <h2>Ce que voient les services utilisés par le site</h2>
      <p>Comme pour toute page web, votre navigateur communique votre adresse IP aux services qui lui envoient des fichiers :</p>
      <ul>
        <li><strong>GitHub Pages</strong> (GitHub, Inc.), qui héberge le site :
          ${lienExterne("https://docs.github.com/fr/site-policy/privacy-policies/github-general-privacy-statement", "sa politique de confidentialité")} ;</li>
        <li><strong>Wikimedia Commons</strong> (Fondation Wikimedia), d'où viennent les vidéos et les photos sous licence libre :
          ${lienExterne("https://foundation.wikimedia.org/wiki/Policy:Privacy_policy/fr", "sa politique de confidentialité")}.</li>
      </ul>
      <p>Les polices de caractères sont hébergées sur le site lui-même : aucune connexion à Google Fonts.
        Les liens vers Elix ou Spread The Sign ne s'ouvrent que si vous cliquez dessus.</p>
      <p>« Signaler une erreur » sur un signe prépare un message sur GitHub : il n'est envoyé que si vous le publiez
        vous-même, avec votre compte GitHub.</p>

      ${enLigne ? `
      <h2>Avec un compte en ligne (facultatif)</h2>
      <p>Le compte sert à retrouver votre progression sur plusieurs appareils et à avoir des amis. Il est enregistré
        chez <strong>Supabase</strong> (Supabase, Inc.), le service qui fait fonctionner les comptes du site.</p>
      <ul>
        <li><strong>Ce qui est enregistré</strong> : votre pseudo ; votre mot de passe, sous une forme protégée (hachée)
          qui ne permet pas de le relire ; votre personnage ; votre progression complète ; quelques chiffres
          (série de jours, meilleure série, signes appris, jours de travail, date de la dernière activité) ;
          vos demandes d'amis et amitiés. Aucune adresse e-mail, aucun nom réel n'est demandé.</li>
        <li><strong>Qui le voit</strong> : vous seul voyez votre progression complète. Vos amis voient votre pseudo,
          votre personnage, ces quelques chiffres et votre dernière activité. Une personne qui n'est pas votre amie
          ne voit que votre pseudo et votre personnage, et seulement si vous lui avez envoyé une demande ou qu'elle vous en a envoyé une.
          Il n'y a ni classement public, ni messagerie.</li>
        <li><strong>Pourquoi</strong> : uniquement pour faire fonctionner le compte et les amis (exécution du service
          que vous demandez en créant le compte).</li>
        <li><strong>Combien de temps</strong> : jusqu'à ce que vous supprimiez le compte. La suppression
          (« Mon profil » &gt; « Mot de passe et compte ») efface tout de suite le compte, la progression en ligne et les amitiés ;
          la progression reste sur votre appareil.</li>
        ${captcha ? `<li><strong>Vérification anti-robot</strong> : à l'inscription et à la connexion, le service
          Cloudflare Turnstile vérifie que vous n'êtes pas un programme automatique ; il reçoit pour cela votre adresse IP
          et des informations techniques sur votre navigateur
          (${lienExterne("https://www.cloudflare.com/fr-fr/turnstile-privacy-policy/", "sa politique de confidentialité")}).</li>` : ""}
      </ul>

      <h2>Moins de 15 ans</h2>
      <p>En France, avant 15 ans, il faut l'accord d'un parent pour créer un compte en ligne. Le site s'utilise
        entièrement sans compte : c'est le plus simple pour les plus jeunes, et la progression reste sur l'appareil.</p>` : ""}

      <h2>Vos droits</h2>
      <p>Vous pouvez à tout moment obtenir une copie de vos données (« Télécharger une sauvegarde » sur la page
        <a href="#/progression/sauvegarde">Progression</a>), les corriger ou les effacer${enLigne ? " (suppression du compte en ligne)" : ""}.
        Pour toute question, écrivez à l'autrice du site en ouvrant un ticket sur ${lienExterne(`${DEPOT()}/issues`, "la page GitHub du projet")}
        (sans y mettre d'information personnelle : les tickets sont publics).
        Vous pouvez aussi adresser une réclamation à la ${lienExterne("https://www.cnil.fr/fr/plaintes", "CNIL")}.</p>
      <p class="petit">Page mise à jour le 1er décembre 2026.</p>
    </article>`;
}

function pageAccessibilite() {
  app.innerHTML = `
    <article class="page-texte">
      <h1>Accessibilité</h1>
      <p class="hero-sous">Signes en main est un site personnel, gratuit, qui n'est pas soumis aux obligations légales
        d'accessibilité. Cette déclaration est volontaire : elle dit ce qui est fait, et ce qui ne l'est pas encore.</p>

      <h2>Objectif</h2>
      <p>Le site vise les <strong>règles internationales WCAG 2.2, niveau AA</strong>, sur lesquelles s'appuie le référentiel français (RGAA).</p>

      <h2>État actuel</h2>
      <p>Aucun audit complet n'a encore été réalisé : le site ne peut donc pas se dire conforme.
        Voici ce qui a été vérifié et mis en place :</p>
      <ul>
        <li>navigation complète au clavier, lien « Aller au contenu », focus placé sur le titre à chaque page, contour de focus visible ;</li>
        <li>contrastes des textes d'au moins 4,5:1 dans les thèmes clair et sombre ;</li>
        <li>réponses des quiz annoncées aux lecteurs d'écran ;</li>
        <li>aucun exercice imposé en temps limité : le sprint propose 30 s, 60 s, 2 min ou « sans limite », avec une pause,
          et la lecture de l'alphabet épelé peut se faire lettre par lettre ;</li>
        <li>série de jours sans pression : jours de repos gagnés automatiquement, reprise gratuite, affichage en semaines ou série masquée ;</li>
        <li>respect du réglage « réduire les animations » de l'appareil, qui coupe aussi la lecture automatique des vidéos des fiches ;</li>
        <li>lecteur vidéo d'étude, le même partout : commandes sous la vidéo (jamais par-dessus le visage ou les mains),
          ralenti (0,5× et 0,75×), image par image, boucle, « Geste seul », boucle d'un passage choisi, et utilisable au clavier ;</li>
        <li>vue miroir pour les gauchers, thème sombre doux ;</li>
        <li>après une erreur, le retour est donné par la couleur, un symbole et le texte, et les deux signes sont montrés côte à côte ;</li>
        <li>réponses écrites tolérantes : accents, majuscules, articles et petites fautes de frappe ne comptent pas ;</li>
        <li>calendrier d'activité utilisable au clavier et lisible sous forme de liste ;</li>
        <li>formulaires de connexion compatibles avec les gestionnaires de mots de passe, avec un bouton pour afficher le mot de passe ;</li>
        <li>tests automatiques avant chaque mise en ligne, et vérification de chaque page du site dans le navigateur.</li>
      </ul>

      <h2>Limites connues</h2>
      <ul>
        <li><strong>Les consignes ne sont pas encore traduites en LSF</strong> : elles ne sont qu'écrites, alors que le français
          écrit est souvent une seconde langue pour les personnes sourdes.</li>
        <li>Les vidéos de signes n'ont pas toutes une description écrite vérifiée (celles qui le sont portent la mention « ✓ Vérifiée »).</li>
        <li>Dans les quiz, les petites vidéos à choisir se lisent en boucle sans bouton pause : les regarder fait partie de l'exercice.</li>
        <li>Le jeu des paires demande de mémoriser l'emplacement des cartes ; il n'a pas encore de variante sans mémorisation.</li>
        <li>Les vidéos viennent de Wikimedia Commons : le site ne peut pas les modifier (cadrage, vitesse d'origine).</li>
        <li>Le site n'a été testé qu'avec quelques navigateurs ; les retours sur d'autres outils (lecteurs d'écran,
          contacteurs, logiciels de grossissement) sont les bienvenus.</li>
      </ul>

      <h2>Signaler un problème</h2>
      <p>Si un contenu ou une fonction vous est inaccessible, signalez-le en ouvrant un ticket sur
        ${lienExterne(`${DEPOT()}/issues`, "la page GitHub du projet")} (les tickets sont publics : n'y mettez pas d'information personnelle).
        Une solution vous sera proposée.</p>

      <p class="petit">Déclaration établie le 1er décembre 2026, à partir de vérifications manuelles et des tests automatiques du site
        (HTML, CSS et JavaScript, sans bibliothèque).</p>
    </article>`;
}
