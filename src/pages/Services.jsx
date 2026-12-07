import PageHero from '@/components/brand/PageHero';
import ServiceStack from '@/components/services/ServiceStack';
import ServiceDeck from '@/components/services/ServiceDeck';
import { useState, useEffect } from 'react';
import { useLanguage } from '@/components/LanguageContext';
import { Link, useLocation } from 'react-router-dom';
import { createPageUrl } from '@/utils';
// Prestations : base de données si remplie, sinon contenu par défaut (src/content/services.js)
import useServiceCategories from '@/hooks/useServiceCategories';

const processSteps = {
  FR: [
    { number: '01', title: 'Écoute', description: 'Compréhension approfondie de vos enjeux et objectifs' },
    { number: '02', title: 'Stratégie', description: 'Élaboration de solutions tactiques pertinentes' },
    { number: '03', title: 'Création', description: 'Conception et production des dispositifs' },
    { number: '04', title: 'Déploiement', description: 'Mise en œuvre et optimisation continue' },
  ],
  EN: [
    { number: '01', title: 'Listening', description: 'An in-depth understanding of your challenges and goals' },
    { number: '02', title: 'Strategy', description: 'Designing relevant, tactical solutions' },
    { number: '03', title: 'Creation', description: 'Designing and producing the campaigns and tools' },
    { number: '04', title: 'Roll-out', description: 'Implementation and continuous optimization' },
  ],
};

const UI = {
  FR: {
    title: 'Nos métiers',
    lede: 'Communication, financement, digital, formation et conseil : le détail de ce que nous prenons en charge, service par service.',
    tabs: 'Catégories de services',
    hintStack: 'Cliquez sur une carte pour l’amener au premier plan.',
    hintDeck: 'Cliquez sur une carte pour l’ouvrir.',
    visit: 'Visiter',
    newTab: '(nouvel onglet)',
    soon: 'Site en construction',
    discuss: 'Discuter de votre projet',
    method: 'Notre méthode',
    step: 'Étape',
  },
  EN: {
    title: 'What we do',
    lede: 'Communication, financing, digital, training and consulting: what we take on, service by service.',
    tabs: 'Service categories',
    hintStack: 'Click a card to bring it to the front.',
    hintDeck: 'Click a card to open it.',
    visit: 'Visit',
    newTab: '(opens in a new tab)',
    soon: 'Website coming soon',
    discuss: 'Discuss your project',
    method: 'Our method',
    step: 'Step',
  },
};

// Les liens « #métier » de l'accueil et du pied de page ouvrent la bonne catégorie et le bon service
const HASH_TARGETS = {
  communication: ['communication', 'strategie'],
  financement: ['economique', 'financement'],
  digital: ['communication', 'web'],
  formation: ['economique', 'changement'],
  conseil: ['economique', 'strategique'],
  plateformes: ['plateformes', 'sombateka'],
};

export default function Services() {
  const { hash } = useLocation();
  const { language } = useLanguage();
  const ui = UI[language] || UI.FR;
  const { categories, logos } = useServiceCategories(language);
  const [activeCategory, setActiveCategory] = useState('communication');
  const [activeService, setActiveService] = useState('strategie');

  useEffect(() => {
    const id = hash.replace('#', '');
    const target = HASH_TARGETS[id];
    if (target) {
      setActiveCategory(target[0]);
      setActiveService(target[1]);
      return;
    }
    // Lien direct vers un service ou une plateforme : /services#parckbox
    const category = categories.find((c) => c.services.some((sv) => sv.id === id));
    if (category) {
      setActiveCategory(category.id);
      setActiveService(id);
    }
  }, [hash, categories]);

  const visibleCategories = categories.filter((c) => c.services.length > 0);
  const currentCategory = visibleCategories.find((c) => c.id === activeCategory) ?? visibleCategories[0];
  // Un service retiré dans le back-office ne doit pas laisser la page sans carte ouverte
  const currentServiceId = currentCategory?.services.some((sv) => sv.id === activeService)
    ? activeService
    : currentCategory?.services[0]?.id;
  const CardsLayout = currentCategory?.id === 'plateformes' ? ServiceStack : ServiceDeck;

  return (
    <main className="bg-black text-white">
      <PageHero
        title={ui.title}
        lede={ui.lede}
      />

      {/* Services et plateformes : cartes beige empilées sur le fond noir du site */}
      <section className="py-16 lg:py-24">
        <div className="max-w-[1600px] mx-auto px-5 lg:px-10 2xl:px-12">
          <div className="flex flex-wrap justify-center gap-2" role="tablist" aria-label={ui.tabs}>
            {visibleCategories.map((category) => (
              <button
                key={category.id}
                type="button"
                role="tab"
                aria-selected={currentCategory?.id === category.id}
                onClick={() => {
                  setActiveCategory(category.id);
                  setActiveService(category.services[0].id);
                }}
                className={`inline-flex items-center h-11 px-5 rounded-full border transition-colors ${
                  currentCategory?.id === category.id
                    ? 'bg-white text-black border-white'
                    : 'border-white/15 bg-white/5 text-white/70 hover:text-white hover:border-white/30'
                }`}
              >
                {category.title}
                <span className="ml-2 text-sm opacity-55">{category.services.length}</span>
              </button>
            ))}
          </div>

          <div className="mt-14 mb-12 text-center">
            <h2 className="text-display font-semibold text-gradient">{currentCategory?.title}</h2>
            <p className="mt-3 text-white/60 max-w-xl mx-auto">{currentCategory?.description}</p>
            <p className="mt-2 text-sm text-white/40 hidden lg:block">
              {currentCategory?.id === 'plateformes' ? ui.hintStack : ui.hintDeck}
            </p>
          </div>

          {currentCategory && (
            /* Plateformes : pile de cartes ; services : éventail horizontal */
            <CardsLayout
              key={currentCategory.id}
              services={currentCategory.services}
              activeId={currentServiceId}
              onSelect={setActiveService}
              logos={logos}
              renderAction={(service) => {
                const url = service.websiteUrl;
                const btn = 'inline-flex items-center h-12 px-6 rounded-xl bg-[rgb(var(--k-panel))] text-[rgb(var(--k-panel-ink))] font-medium shadow-sm ring-1 ring-black/5 hover:opacity-80 transition-opacity';
                if (url) {
                  return (
                    <a href={url} target="_blank" rel="noopener noreferrer" className={btn}>
                      {ui.visit} {service.title.split(' — ')[0]}
                      <span className="sr-only"> {ui.newTab}</span>
                    </a>
                  );
                }
                // Plateforme sans site publié : annoncée comme en construction
                if (currentCategory.id === 'plateformes') {
                  return <span className="text-[rgb(var(--k-ink)/0.5)]">{ui.soon}</span>;
                }
                return <Link to={createPageUrl('Contact')} className={btn}>{ui.discuss}</Link>;
              }}
            />
          )}
        </div>
      </section>

      {/* Méthode : une vraie séquence, d'où la numérotation */}
      <section className="border-t border-white/10 py-24">
        <div className="max-w-[1600px] mx-auto px-5 lg:px-10 2xl:px-12">
          <h2 className="text-display font-semibold text-gradient">{ui.method}</h2>
          <ol className="mt-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {(processSteps[language] || processSteps.FR).map((step) => (
              <li key={step.number} className="rounded-2xl glass p-6">
                <span className="text-sm text-white/45 tabular">{ui.step} {Number(step.number)}</span>
                <h3 className="mt-6 text-xl font-semibold tracking-tight">{step.title}</h3>
                <p className="mt-2 text-white/60">{step.description}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </main>
  );
}
