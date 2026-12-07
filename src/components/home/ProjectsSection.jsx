import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { ArrowRight } from 'lucide-react';
import { useLanguage } from '@/components/LanguageContext';
import { Reveal } from '@/components/brand/Reveal';
import usePublicEntity from '@/hooks/usePublicEntity';
import { loc } from '@/lib/localize';
import { FALLBACK_PROJECTS } from '@/content/projects';

/** Réalisations « mises en avant » dans le back-office (deux au maximum sur l'accueil). */
export default function ProjectsSection() {
  const { language } = useLanguage();
  const portfolio = createPageUrl('Portfolio');
  const { items } = usePublicEntity('Project', {
    filter: { is_published: true, is_featured: true },
    sortByOrder: true,
    fallback: FALLBACK_PROJECTS,
  });
  const projects = items.slice(0, 2);

  if (projects.length === 0) return null;

  return (
    <section className="bg-black text-white py-24 lg:py-32 border-t border-white/10">
      <div className="max-w-[1600px] mx-auto px-5 lg:px-10 2xl:px-12">
        <Reveal className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <h2 className="text-display font-semibold text-gradient">{language === 'FR' ? 'Réalisations' : 'Projects'}</h2>
          <Link to={portfolio} className="group inline-flex items-center gap-2 text-white/80 hover:text-white">
            {language === 'FR' ? 'Toutes nos réalisations' : 'All projects'}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        </Reveal>

        <div className="mt-14 grid md:grid-cols-2 gap-4">
          {projects.map((project, i) => {
            const tag = loc(project, 'tag', language);
            const cover = Array.isArray(project.images) ? project.images[0] : null;
            return (
              <Reveal key={project.slug || project.id} delay={i * 0.1}>
                <Link to={portfolio} className="group relative block aspect-[4/3] overflow-hidden rounded-2xl border border-white/10">
                  {cover && (
                    <img src={cover} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-6 lg:p-8">
                    {tag && <span className="inline-block rounded-full glass px-3 py-1 text-xs text-white/80">{tag}</span>}
                    <h3 className="mt-4 text-2xl lg:text-3xl font-semibold tracking-tight">{project.title}</h3>
                    <p className="mt-2 text-white/70 max-w-md line-clamp-3">{loc(project, 'description', language)}</p>
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
