/**
 * Modules de contenu du back-office, décrits une fois et affichés par ResourcePage.
 *
 * - entity    : entité de src/api/db.js
 * - fields    : champs du formulaire (types : voir fields.jsx) ; `bilingual` ajoute la colonne *_en
 * - columns   : colonnes de la liste ; `toggles` : interrupteurs modifiables directement dans la liste
 * - orderable : tri manuel (display_order) avec flèches
 */

const BLOG_CATEGORIES = [
  { value: 'news', label: 'Actualités' },
  { value: 'insights', label: 'Insights' },
  { value: 'tutorials', label: 'Tutoriels' },
  { value: 'case-study', label: 'Études de cas' },
];

const FAQ_CATEGORIES = [
  { value: 'general', label: 'Général' },
  { value: 'services', label: 'Services' },
  { value: 'pricing', label: 'Tarifs' },
  { value: 'process', label: 'Méthode' },
  { value: 'technical', label: 'Technique' },
];

const PROJECT_CATEGORIES = [
  { value: 'web', label: 'Web' },
  { value: 'mobile', label: 'Mobile' },
  { value: 'branding', label: 'Image de marque' },
  { value: 'marketing', label: 'Marketing' },
];

const PROJECT_INDUSTRIES = [
  { value: 'tech', label: 'Tech' },
  { value: 'finance', label: 'Finance' },
  { value: 'retail', label: 'Commerce' },
  { value: 'healthcare', label: 'Santé' },
  { value: 'other', label: 'Autre' },
];

export const SERVICE_CATEGORY_OPTIONS = [
  { value: 'communication', label: 'Communication digitale' },
  { value: 'economique', label: 'Développement économique' },
  { value: 'plateformes', label: 'Plateformes digitales' },
];

const RATINGS = [5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: '★'.repeat(n) }));

export const RESOURCES = {
  actualites: {
    entity: 'BlogPost',
    title: 'Actualités',
    singular: 'un article',
    description: 'Articles de la page Actualités et de l’accueil. Seuls les articles publiés sont visibles.',
    sort: '-created_at',
    searchKeys: ['title', 'excerpt', 'author'],
    slugFrom: 'title',
    columns: [
      { key: 'title', label: 'Titre', primary: true },
      { key: 'category', label: 'Catégorie', options: BLOG_CATEGORIES },
      { key: 'created_at', label: 'Créé le', date: true },
    ],
    toggles: [{ key: 'is_published', label: 'Publié' }, { key: 'is_featured', label: 'À la une' }],
    defaults: { is_published: false, is_featured: false, category: 'news' },
    fields: [
      { name: 'title', label: 'Titre', type: 'text', required: true, bilingual: true, maxLength: 200 },
      { name: 'slug', label: 'Identifiant d’URL', type: 'slug', help: 'Généré depuis le titre si vide. Sert dans le lien de l’article.' },
      { name: 'excerpt', label: 'Résumé', type: 'textarea', bilingual: true, rows: 3, help: 'Affiché sur les cartes et l’accueil.' },
      { name: 'content', label: 'Contenu', type: 'markdown', required: true, bilingual: true, help: 'Mise en forme Markdown : ## titre, **gras**, - liste, [lien](https://…)' },
      { name: 'cover_image', label: 'Image de couverture', type: 'image', folder: 'blog' },
      { name: 'category', label: 'Catégorie', type: 'select', options: BLOG_CATEGORIES },
      { name: 'author', label: 'Auteur', type: 'text' },
      { name: 'tags', label: 'Mots-clés', type: 'tags' },
      { name: 'reading_time', label: 'Temps de lecture (minutes)', type: 'number', min: 1, max: 120 },
      { name: 'is_published', label: 'Publication', type: 'switch', on: 'Publié sur le site', off: 'Brouillon' },
      { name: 'is_featured', label: 'À la une', type: 'switch' },
    ],
  },

  temoignages: {
    entity: 'Testimonial',
    title: 'Témoignages',
    singular: 'un témoignage',
    description: 'Les visiteurs peuvent proposer un témoignage : il n’apparaît sur le site qu’après approbation.',
    sort: '-created_at',
    searchKeys: ['author_name', 'company', 'content'],
    columns: [
      { key: 'author_name', label: 'Auteur', primary: true },
      { key: 'company', label: 'Entreprise' },
      { key: 'rating', label: 'Note', format: (v) => '★'.repeat(v || 0) },
      { key: 'created_at', label: 'Reçu le', date: true },
    ],
    toggles: [{ key: 'is_approved', label: 'Approuvé' }],
    pendingFilter: { key: 'is_approved', value: false, label: 'En attente' },
    defaults: { is_approved: true, rating: 5 },
    fields: [
      { name: 'content', label: 'Témoignage', type: 'textarea', required: true, bilingual: true, rows: 5 },
      { name: 'author_name', label: 'Nom', type: 'text', required: true },
      { name: 'position', label: 'Poste', type: 'text', bilingual: true },
      { name: 'company', label: 'Entreprise', type: 'text' },
      { name: 'rating', label: 'Note', type: 'select', options: RATINGS, required: true, numeric: true },
      { name: 'is_approved', label: 'Affichage', type: 'switch', on: 'Approuvé, visible sur le site', off: 'En attente' },
    ],
  },

  equipe: {
    entity: 'TeamMember',
    title: 'Équipe',
    singular: 'un membre',
    description: 'Direction affichée sur l’accueil (5 premiers) et la page À propos, dans l’ordre choisi ici.',
    sort: 'display_order',
    orderable: true,
    searchKeys: ['name', 'position'],
    columns: [
      { key: 'photo_url', label: '', image: true },
      { key: 'name', label: 'Nom', primary: true },
      { key: 'position', label: 'Poste' },
    ],
    defaults: { is_leadership: true },
    fields: [
      { name: 'name', label: 'Nom', type: 'text', required: true },
      { name: 'position', label: 'Poste', type: 'text', required: true, bilingual: true },
      { name: 'photo_url', label: 'Photo', type: 'image', folder: 'team', help: 'Format portrait conseillé. Affichée en noir et blanc sur le site.' },
      { name: 'bio', label: 'Biographie', type: 'textarea', bilingual: true },
      { name: 'linkedin', label: 'LinkedIn', type: 'url' },
      { name: 'email', label: 'Email', type: 'email' },
      { name: 'is_leadership', label: 'Direction', type: 'switch' },
    ],
  },

  faq: {
    entity: 'FAQ',
    title: 'FAQ',
    singular: 'une question',
    description: 'Questions fréquentes de la page Contact, dans l’ordre choisi ici.',
    sort: 'display_order',
    orderable: true,
    searchKeys: ['question', 'answer'],
    columns: [
      { key: 'question', label: 'Question', primary: true },
      { key: 'category', label: 'Catégorie', options: FAQ_CATEGORIES },
    ],
    defaults: { category: 'general' },
    fields: [
      { name: 'question', label: 'Question', type: 'text', required: true, bilingual: true },
      { name: 'answer', label: 'Réponse', type: 'textarea', required: true, bilingual: true, rows: 5 },
      { name: 'category', label: 'Catégorie', type: 'select', options: FAQ_CATEGORIES },
    ],
  },

  realisations: {
    entity: 'Project',
    title: 'Réalisations',
    singular: 'une réalisation',
    description: 'Projets de la page Réalisations. « À l’accueil » : les deux premiers s’affichent sur la page d’accueil.',
    sort: 'display_order',
    orderable: true,
    searchKeys: ['title', 'client'],
    slugFrom: 'title',
    columns: [
      { key: 'images', label: '', image: true },
      { key: 'title', label: 'Titre', primary: true },
      { key: 'client', label: 'Client' },
    ],
    toggles: [{ key: 'is_published', label: 'Publié' }, { key: 'is_featured', label: 'À l’accueil' }],
    defaults: { is_published: true, is_featured: false, category: 'web', industry: 'other' },
    fields: [
      { name: 'title', label: 'Titre', type: 'text', required: true, maxLength: 200 },
      { name: 'slug', label: 'Identifiant', type: 'slug', help: 'Généré depuis le titre si vide.' },
      { name: 'client', label: 'Client', type: 'text' },
      { name: 'tag', label: 'Étiquette (accueil)', type: 'text', bilingual: true, placeholder: 'Ex. Agriculture, financement' },
      { name: 'description', label: 'Description', type: 'textarea', required: true, bilingual: true, rows: 3 },
      { name: 'challenge', label: 'Le défi', type: 'textarea', bilingual: true, rows: 3 },
      { name: 'solution', label: 'Notre solution', type: 'textarea', bilingual: true, rows: 3 },
      { name: 'images', label: 'Images', type: 'images', folder: 'projects', help: 'La première image sert de couverture ; plusieurs images défilent automatiquement.' },
      {
        name: 'metrics',
        label: 'Chiffres clés',
        type: 'rows',
        addLabel: 'Ajouter un chiffre',
        columns: [
          { key: 'value', label: 'Valeur (FR)' },
          { key: 'label', label: 'Libellé (FR)' },
          { key: 'value_en', label: 'Value (EN)' },
          { key: 'label_en', label: 'Label (EN)' },
        ],
      },
      { name: 'testimonial', label: 'Citation du client', type: 'textarea', bilingual: true, rows: 2 },
      { name: 'testimonial_author', label: 'Auteur de la citation', type: 'text', bilingual: true },
      { name: 'category', label: 'Catégorie', type: 'select', options: PROJECT_CATEGORIES },
      { name: 'industry', label: 'Secteur', type: 'select', options: PROJECT_INDUSTRIES },
      { name: 'technologies', label: 'Technologies', type: 'tags' },
      { name: 'website_url', label: 'Site du projet', type: 'url', placeholder: 'https://…' },
      { name: 'is_published', label: 'Publication', type: 'switch', on: 'Visible sur le site', off: 'Masquée' },
      { name: 'is_featured', label: 'Sur l’accueil', type: 'switch' },
    ],
  },

  prestations: {
    entity: 'Service',
    title: 'Prestations',
    singular: 'une prestation',
    description: 'Cartes de la page Nos métiers, rangées par catégorie. Une plateforme sans site affiché est annoncée « en construction ».',
    sort: 'display_order',
    orderable: true,
    searchKeys: ['title', 'subtitle'],
    slugFrom: 'title',
    groupBy: { key: 'category', options: SERVICE_CATEGORY_OPTIONS },
    columns: [
      { key: 'title', label: 'Prestation', primary: true },
      { key: 'category', label: 'Catégorie', options: SERVICE_CATEGORY_OPTIONS },
    ],
    toggles: [{ key: 'is_published', label: 'Publiée' }],
    defaults: { is_published: true, category: 'communication' },
    fields: [
      { name: 'category', label: 'Catégorie', type: 'select', options: SERVICE_CATEGORY_OPTIONS, required: true },
      { name: 'title', label: 'Titre', type: 'text', required: true, bilingual: true, maxLength: 200 },
      { name: 'slug', label: 'Identifiant', type: 'slug', help: 'Ancre de la carte : /services#identifiant. Généré depuis le titre si vide.' },
      { name: 'icon', label: 'Icône', type: 'icon' },
      { name: 'subtitle', label: 'Accroche', type: 'text', bilingual: true },
      { name: 'description', label: 'Description', type: 'textarea', bilingual: true, rows: 4 },
      { name: 'features', label: 'Ce que nous faisons', type: 'lines', bilingual: true, help: 'Un point par ligne.' },
      {
        name: 'benefits',
        label: 'Avantages',
        type: 'rows',
        addLabel: 'Ajouter un avantage',
        columns: [
          { key: 'icon', label: 'Icône', type: 'icon' },
          { key: 'text', label: 'Texte (FR)' },
          { key: 'text_en', label: 'Text (EN)' },
        ],
      },
      { name: 'logo_url', label: 'Logo (plateformes)', type: 'image', folder: 'logos' },
      { name: 'website_url', label: 'Site de la plateforme', type: 'url', placeholder: 'https://…' },
      { name: 'is_published', label: 'Publication', type: 'switch', on: 'Visible sur le site', off: 'Masquée' },
    ],
  },

  metiers: {
    entity: 'Metier',
    title: 'Métiers',
    singular: 'un métier',
    description: 'Les cinq métiers du groupe (accueil et pied de page). Couleurs et pictogrammes sont fixes.',
    sort: 'id',
    fixedRows: true,
    idOrder: ['communication', 'financement', 'digital', 'formation', 'conseil'],
    searchKeys: ['name'],
    columns: [
      { key: 'name', label: 'Métier', primary: true },
      { key: 'pitch', label: 'Accroche' },
    ],
    fields: [
      { name: 'name', label: 'Nom', type: 'text', required: true, bilingual: true },
      { name: 'pitch', label: 'Accroche', type: 'text', bilingual: true },
      { name: 'text', label: 'Présentation', type: 'textarea', bilingual: true, rows: 3 },
      { name: 'services', label: 'Prestations listées', type: 'lines', bilingual: true, help: 'Une prestation par ligne.' },
    ],
  },
};
