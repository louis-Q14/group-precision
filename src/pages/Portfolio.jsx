import PageHero from '@/components/brand/PageHero';
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { useLanguage } from '@/components/LanguageContext';
import usePublicEntity from '@/hooks/usePublicEntity';
import { loc } from '@/lib/localize';
import { FALLBACK_PROJECTS } from '@/content/projects';

// Composant pour le carrousel d'images animé
function ImageCarousel({ images, title }) {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (!images || images.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % images.length);
    }, 3000);
    return () => clearInterval(timer);
  }, [images]);

  if (!images || images.length === 0) return null;
  if (images.length === 1) {
    return <img src={images[0]} alt={title} className="w-full h-full object-cover" />;
  }

  return (
    <div className="relative w-full h-full overflow-hidden">
      <AnimatePresence initial={false}>
        <motion.img
          key={currentIndex}
          src={images[currentIndex]}
          alt={`${title} - ${currentIndex + 1}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full h-full object-cover absolute inset-0"
        />
      </AnimatePresence>
      {/* Indicateurs */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
        {images.map((_, idx) => (
          <button
            key={idx}
            type="button"
            aria-label={`${idx + 1} / ${images.length}`}
            onClick={(e) => { e.stopPropagation(); setCurrentIndex(idx); }}
            className={`w-2 h-2 rounded-full transition-all ${idx === currentIndex ? 'bg-white w-4' : 'bg-white/50'}`}
          />
        ))}
      </div>
    </div>
  );
}

// Ligne de la base (ou contenu par défaut) => forme attendue par la grille et la fiche projet
function toProject(row, language) {
  const en = language === 'EN';
  const images = Array.isArray(row.images) ? row.images.filter(Boolean) : [];
  return {
    id: row.slug || row.id,
    title: row.title,
    client: row.client || row.title,
    category: row.category,
    industry: row.industry,
    description: loc(row, 'description', language) ?? '',
    challenge: loc(row, 'challenge', language) ?? '',
    solution: loc(row, 'solution', language) ?? '',
    testimonial: loc(row, 'testimonial', language) ?? '',
    testimonialAuthor: loc(row, 'testimonial_author', language) ?? '',
    results: (Array.isArray(row.metrics) ? row.metrics : []).map((m) => ({
      label: (en && m.label_en) || m.label || '',
      value: (en && m.value_en) || m.value || '',
    })),
    technologies: Array.isArray(row.technologies) ? row.technologies : [],
    websiteUrl: row.website_url || null,
    image: images[0] ?? '',
    images: images.length > 1 ? images : null,
  };
}

const TEXT = {
  FR: {
    title: 'Réalisations',
    lede: 'Des projets menés pour nos clients et pour le groupe, de la communication aux plateformes.',
    categories: { all: 'Tous les projets', web: 'Web', mobile: 'Mobile', branding: 'Image de marque', marketing: 'Marketing' },
    industries: { all: 'Tous les secteurs', tech: 'Tech', finance: 'Finance', retail: 'Commerce', healthcare: 'Santé' },
    challenge: 'Le défi',
    solution: 'Notre solution',
    visit: 'Visiter le site',
    ctaTitle: 'Votre projet pourrait être le prochain',
    ctaText: 'Discutons de vos ambitions et voyons comment nous pouvons créer ensemble quelque chose d’exceptionnel.',
    ctaButton: 'Démarrer votre projet',
  },
  EN: {
    title: 'Our work',
    lede: 'Projects delivered for our clients and for the group, from communication to platforms.',
    categories: { all: 'All projects', web: 'Web', mobile: 'Mobile', branding: 'Branding', marketing: 'Marketing' },
    industries: { all: 'All sectors', tech: 'Tech', finance: 'Finance', retail: 'Retail', healthcare: 'Healthcare' },
    challenge: 'The challenge',
    solution: 'Our solution',
    visit: 'Visit the website',
    ctaTitle: 'Your project could be next',
    ctaText: 'Let’s talk about your ambitions and see how we can build something exceptional together.',
    ctaButton: 'Start your project',
  },
};

export default function Portfolio() {
  const { language } = useLanguage();
  const tx = TEXT[language] || TEXT.FR;
  // Réalisations publiées du back-office, ou contenu par défaut tant que la table est vide
  const { items: projectRows } = usePublicEntity('Project', {
    filter: { is_published: true },
    sortByOrder: true,
    fallback: FALLBACK_PROJECTS,
  });
  const projects = projectRows.map((row) => toProject(row, language));
  const categories = Object.entries(tx.categories).map(([id, name]) => ({ id, name }));
  const industries = Object.entries(tx.industries).map(([id, name]) => ({ id, name }));
  const [activeCategory, setActiveCategory] = useState('all');
  const [activeIndustry, setActiveIndustry] = useState('all');
  const [selectedProject, setSelectedProject] = useState(null);

  const filteredProjects = projects.filter(p => {
    const categoryMatch = activeCategory === 'all' || p.category === activeCategory;
    const industryMatch = activeIndustry === 'all' || p.industry === activeIndustry;
    return categoryMatch && industryMatch;
  });

  return (
    <main>
      {/* Hero */}
      <PageHero
        title={tx.title}
        lede={tx.lede}
      />

      {/* Filters & Projects */}
      <section className="py-16">
        <div className="max-w-[1600px] mx-auto px-6 lg:px-10 2xl:px-12">
          {/* Filters */}
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 mb-12">
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`px-5 py-2.5 rounded-full text-sm font-medium transition-all duration-300 ${
                    activeCategory === cat.id
                      ? 'bg-white/[0.04] border border-white/10 text-white'
                      : 'bg-white/[0.07] text-white/60 hover:bg-white/10'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
            
            <div className="flex flex-wrap gap-2">
              {industries.map((ind) => (
                <button
                  key={ind.id}
                  onClick={() => setActiveIndustry(ind.id)}
                  className={`px-4 py-2 rounded-full text-sm transition-all duration-300 ${
                    activeIndustry === ind.id
                      ? 'bg-white/10 text-white'
                      : 'bg-white/[0.04] text-white/60 hover:bg-white/10'
                  }`}
                >
                  {ind.name}
                </button>
              ))}
            </div>
          </div>

          {/* Projects Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <AnimatePresence mode="popLayout">
              {filteredProjects.map((project, index) => (
                <motion.div
                  key={project.id}
                  layout
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.3, delay: index * 0.05 }}
                  onClick={() => setSelectedProject(project)}
                  className="cursor-pointer group"
                >
                  <div className="relative h-[350px] rounded-2xl overflow-hidden">
                      {project.images ? (
                        <div className="w-full h-full transition-transform duration-700 group-hover:scale-110">
                          <ImageCarousel images={project.images} title={project.title} />
                        </div>
                      ) : (
                        <img
                          src={project.image}
                          alt={project.title}
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                        />
                      )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
                    
                    <div className="on-dark absolute inset-0 p-6 flex flex-col justify-end">
                      <Badge className="w-fit mb-3 bg-white/20 text-white border-0 backdrop-blur-sm">
                        {project.client}
                      </Badge>
                      <h3 className="text-2xl font-semibold tracking-tight text-white mb-2">
                        {project.title}
                      </h3>
                      <p className="text-white/70 text-sm line-clamp-2">
                        {project.description}
                      </p>
                      
                      <div className="flex gap-4 mt-4">
                        {project.results.slice(0, 2).map((metric) => (
                          <div key={metric.label}>
                            <div className="text-lg font-semibold tracking-tight text-gold">{metric.value}</div>
                            <div className="text-xs text-white/60">{metric.label}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    <div className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300">
                      <ExternalLink className="w-5 h-5 text-white" />
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* Project Detail Modal */}
      <Dialog open={!!selectedProject} onOpenChange={() => setSelectedProject(null)}>
        <DialogContent className="w-[94vw] max-w-[1280px] sm:max-w-[1280px] max-h-[92vh] overflow-y-auto p-0">
          {selectedProject && (
            <div>
              <div className="relative h-[260px] sm:h-[380px] lg:h-[480px]">
                {selectedProject.images ? (
                  <ImageCarousel images={selectedProject.images} title={selectedProject.title} />
                ) : (
                  <img
                    src={selectedProject.image}
                    alt={selectedProject.title}
                    className="w-full h-full object-cover"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                <div className="absolute bottom-6 left-6 right-6 sm:bottom-8 sm:left-10 sm:right-10">
                  <Badge className="mb-3 bg-white/20 text-white border-0">
                    {selectedProject.client}
                  </Badge>
                  <h2 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-white">{selectedProject.title}</h2>
                </div>
              </div>
              
              <div className="p-6 sm:p-10 lg:p-12">
                <p className="text-lg lg:text-xl text-white/60 mb-10">{selectedProject.description}</p>
                
                <div className="grid md:grid-cols-2 gap-8 lg:gap-12 mb-10">
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-3">{tx.challenge}</h3>
                    <p className="text-white/60 lg:text-lg leading-relaxed">{selectedProject.challenge}</p>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-3">{tx.solution}</h3>
                    <p className="text-white/60 lg:text-lg leading-relaxed">{selectedProject.solution}</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                  {selectedProject.results.map((metric) => (
                    <div key={metric.label} className="bg-white/[0.04] rounded-xl p-4 text-center">
                      <div className="text-2xl lg:text-3xl font-semibold tracking-tight text-gold">{metric.value}</div>
                      <div className="text-sm text-white/60">{metric.label}</div>
                    </div>
                  ))}
                </div>
                
                {selectedProject.testimonial && (
                  <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-6 mb-8">
                    <p className="text-white italic mb-4">"{selectedProject.testimonial}"</p>
                    {selectedProject.testimonialAuthor && (
                      <p className="text-white/40 text-sm">— {selectedProject.testimonialAuthor}</p>
                    )}
                  </div>
                )}
                
                <div className="flex flex-wrap gap-2 mb-6">
                  {selectedProject.technologies.map((tech) => (
                    <Badge key={tech} variant="outline" className="bg-white/[0.04]">
                      {tech}
                    </Badge>
                  ))}
                </div>

                {selectedProject.websiteUrl && (
                  <a 
                    href={selectedProject.websiteUrl} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-3 bg-white/[0.04] border border-white/10 text-white rounded-full hover:bg-white/85 transition-colors"
                  >
                    <ExternalLink className="w-4 h-4" />
                    {tx.visit}
                  </a>
                )}
                </div>
                </div>
                )}
                </DialogContent>
                </Dialog>

      {/* CTA */}
      <section className="py-24">
        <div className="max-w-4xl mx-auto px-6 lg:px-8 text-center">
          <motion.h2
            className="text-3xl lg:text-4xl font-semibold tracking-tight text-white mb-6"
          >
            {tx.ctaTitle}
          </motion.h2>
          <motion.p
            className="text-lg text-white/60 mb-8"
          >
            {tx.ctaText}
          </motion.p>
          <Link to={createPageUrl('Contact')}>
            <Button className="rounded-full px-8 py-6 bg-white text-black hover:bg-white/85 text-lg">
              {tx.ctaButton}
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          </Link>
        </div>
      </section>
    </main>
  );
}
