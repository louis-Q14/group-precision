/** Éléments d'interface partagés par les pages du back-office. */

export function PageHeader({ title, description, action }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight text-white">{title}</h1>
        {description && <p className="mt-2 text-white/55">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function EmptyState({ title, text, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-white/15 px-6 py-14 text-center">
      <p className="font-medium text-white">{title}</p>
      {text && <p className="mt-1 text-sm text-white/50">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Panel({ title, action, children, className = '' }) {
  return (
    <section className={`rounded-2xl border border-white/10 bg-white/[0.02] ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-4">
          {title && <h2 className="font-semibold text-white">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Spinner({ label = 'Chargement' }) {
  return (
    <div className="grid place-items-center py-16" role="status">
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-white" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </div>
  );
}
