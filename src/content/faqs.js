/**
 * FAQ par défaut, affichée sur la page Contact tant que la table « faqs » est vide.
 * Sert aussi au remplissage initial de la base (scripts/generate-seed.mjs).
 */
export const FALLBACK_FAQS_FR = [
  {
    question: 'Quel est le délai moyen pour un projet ?',
    answer: 'Le délai dépend de la complexité du projet. Un site vitrine prend généralement 4-6 semaines, tandis qu\'une application web complexe peut nécessiter 3-6 mois. Nous établissons un planning détaillé lors de la phase de cadrage.',
  },
  {
    question: 'Comment se déroule la collaboration ?',
    answer: 'Nous travaillons en mode agile avec des sprints de 2 semaines. Vous avez un chef de projet dédié, des points hebdomadaires et un accès à notre plateforme de suivi en temps réel.',
  },
  {
    question: 'Quel budget prévoir ?',
    answer: 'Nos projets démarrent à partir de 5 000€ pour un site vitrine et peuvent aller jusqu\'à plusieurs centaines de milliers d\'euros pour des projets complexes. Nous proposons toujours un devis détaillé gratuit.',
  },
  {
    question: 'Proposez-vous de la maintenance ?',
    answer: 'Oui, nous proposons des contrats de maintenance et support adaptés à vos besoins : mises à jour de sécurité, évolutions fonctionnelles, support technique avec SLA garantis.',
  },
  {
    question: 'Travaillez-vous avec des startups ?',
    answer: 'Absolument ! Nous accompagnons de nombreuses startups, du MVP au scale. Nous proposons des modalités adaptées et pouvons également intervenir en échange d\'equity.',
  },
];

export const FALLBACK_FAQS_EN = [
  {
    question: 'How long does a project usually take?',
    answer: 'It depends on the complexity of the project. A showcase website usually takes 4–6 weeks, while a complex web application can take 3–6 months. We draw up a detailed schedule during the scoping phase.',
  },
  {
    question: 'How does the collaboration work?',
    answer: 'We work in an agile way with two-week sprints. You have a dedicated project manager, weekly check-ins and access to our real-time tracking platform.',
  },
  {
    question: 'What budget should I plan for?',
    answer: 'Our projects start at €5,000 for a showcase website and can reach several hundred thousand euros for complex projects. We always provide a free, detailed quote.',
  },
  {
    question: 'Do you offer maintenance?',
    answer: 'Yes, we offer maintenance and support contracts tailored to your needs: security updates, new features and technical support with guaranteed SLAs.',
  },
  {
    question: 'Do you work with startups?',
    answer: 'Absolutely. We support many startups, from MVP to scale-up. We offer adapted terms and can also work in exchange for equity.',
  },
];
