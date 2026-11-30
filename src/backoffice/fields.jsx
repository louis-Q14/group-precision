import { useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Plus, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ICON_NAMES, iconFor } from '@/content/icons';
import { uploadImage, IMAGE_TYPES } from './upload';

/**
 * Champs du formulaire générique du back-office.
 * Chaque champ reçoit { id, value, onChange, field } ; `field` vient de la configuration (resources.js).
 */

const NONE = '__none__'; // Radix Select n'accepte pas la valeur vide

export const inputClass = 'bg-white/[0.03]';

function TextField({ id, value, onChange, field }) {
  return (
    <Input
      id={id}
      type={field.type === 'url' ? 'url' : field.type === 'email' ? 'email' : 'text'}
      value={value ?? ''}
      placeholder={field.placeholder}
      maxLength={field.maxLength}
      onChange={(e) => onChange(e.target.value)}
      className={inputClass}
    />
  );
}

function TextareaField({ id, value, onChange, field }) {
  return (
    <Textarea
      id={id}
      value={value ?? ''}
      rows={field.rows ?? (field.type === 'markdown' ? 14 : 4)}
      placeholder={field.placeholder}
      onChange={(e) => onChange(e.target.value)}
      className={`${inputClass} ${field.type === 'markdown' ? 'font-mono text-sm' : ''}`}
    />
  );
}

function NumberField({ id, value, onChange, field }) {
  return (
    <Input
      id={id}
      type="number"
      inputMode="numeric"
      min={field.min}
      max={field.max}
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
      className={`${inputClass} max-w-[10rem]`}
    />
  );
}

function SwitchField({ id, value, onChange, field }) {
  return (
    <div className="flex items-center gap-3">
      <Switch id={id} checked={Boolean(value)} onCheckedChange={onChange} />
      <span className="text-sm text-white/60">{value ? field.on ?? 'Oui' : field.off ?? 'Non'}</span>
    </div>
  );
}

function SelectField({ id, value, onChange, field }) {
  return (
    <Select value={value ?? NONE} onValueChange={(v) => onChange(v === NONE ? null : v)}>
      <SelectTrigger id={id} className={`${inputClass} max-w-sm`}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {!field.required && <SelectItem value={NONE}>—</SelectItem>}
        {field.options.map((o) => (
          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

// Liste : un élément par ligne
function LinesField({ id, value, onChange, field }) {
  const [text, setText] = useState(() => (Array.isArray(value) ? value.join('\n') : ''));
  return (
    <Textarea
      id={id}
      value={text}
      rows={field.rows ?? 5}
      placeholder={field.placeholder ?? 'Un élément par ligne'}
      onChange={(e) => {
        setText(e.target.value);
        onChange(e.target.value.split('\n').map((s) => s.trim()).filter(Boolean));
      }}
      className={inputClass}
    />
  );
}

// Mots-clés séparés par des virgules
function TagsField({ id, value, onChange, field }) {
  const [text, setText] = useState(() => (Array.isArray(value) ? value.join(', ') : ''));
  return (
    <Input
      id={id}
      value={text}
      placeholder={field.placeholder ?? 'Séparés par des virgules'}
      onChange={(e) => {
        setText(e.target.value);
        onChange(e.target.value.split(',').map((s) => s.trim()).filter(Boolean));
      }}
      className={inputClass}
    />
  );
}

function IconField({ id, value, onChange }) {
  const Current = iconFor(value);
  return (
    <div className="flex items-center gap-3">
      <span className="grid h-10 w-10 place-items-center rounded-lg border border-white/10 bg-white/[0.04]">
        <Current className="h-5 w-5" aria-hidden="true" />
      </span>
      <Select value={value ?? NONE} onValueChange={(v) => onChange(v === NONE ? null : v)}>
        <SelectTrigger id={id} className={`${inputClass} max-w-xs`}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="max-h-72">
          <SelectItem value={NONE}>— Icône par défaut</SelectItem>
          {ICON_NAMES.map((name) => {
            const Icon = iconFor(name);
            return (
              <SelectItem key={name} value={name}>
                <span className="inline-flex items-center gap-2"><Icon className="h-4 w-4" aria-hidden="true" />{name}</span>
              </SelectItem>
            );
          })}
        </SelectContent>
      </Select>
    </div>
  );
}

function useUploader(folder) {
  const [busy, setBusy] = useState(false);
  const upload = async (files) => {
    setBusy(true);
    const urls = [];
    try {
      for (const file of files) urls.push(await uploadImage(file, folder));
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
    return urls;
  };
  return { busy, upload };
}

function Preview({ src }) {
  return (
    <img
      src={src}
      alt=""
      className="h-full w-full object-cover"
      onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
    />
  );
}

function ImageField({ id, value, onChange, field }) {
  const inputRef = useRef(null);
  const { busy, upload } = useUploader(field.folder);
  return (
    <div className="space-y-3">
      <div className="flex items-start gap-4">
        <div className="relative h-24 w-32 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-white/[0.04]">
          {value ? <Preview src={value} /> : <span className="absolute inset-0 grid place-items-center text-xs text-white/40">Aucune image</span>}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-white/15 hover:bg-white/[0.06] disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <ImagePlus className="h-4 w-4" aria-hidden="true" />}
            {value ? 'Remplacer' : 'Envoyer une image'}
          </button>
          {value && (
            <button type="button" onClick={() => onChange(null)} className="inline-flex items-center gap-2 h-10 px-4 rounded-lg text-white/60 hover:text-white">
              <X className="h-4 w-4" aria-hidden="true" /> Retirer
            </button>
          )}
        </div>
      </div>
      <Input
        id={id}
        value={value ?? ''}
        placeholder="… ou collez l’adresse d’une image"
        onChange={(e) => onChange(e.target.value)}
        className={`${inputClass} text-sm`}
      />
      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_TYPES.join(',')}
        className="hidden"
        onChange={async (e) => {
          const [url] = await upload(Array.from(e.target.files ?? []).slice(0, 1));
          if (url) onChange(url);
          e.target.value = '';
        }}
      />
    </div>
  );
}

function ImagesField({ value, onChange, field }) {
  const inputRef = useRef(null);
  const { busy, upload } = useUploader(field.folder);
  const images = Array.isArray(value) ? value : [];
  const move = (from, to) => {
    const next = [...images];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onChange(next);
  };
  return (
    <div className="space-y-3">
      {images.length > 0 && (
        <ul className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {images.map((src, i) => (
            <li key={`${src}-${i}`} className="group relative aspect-[4/3] overflow-hidden rounded-lg border border-white/10 bg-white/[0.04]">
              <Preview src={src} />
              {i === 0 && <span className="absolute left-2 top-2 rounded bg-black/70 px-2 py-0.5 text-xs text-white">Couverture</span>}
              <div className="absolute inset-x-0 bottom-0 flex justify-end gap-1 bg-black/60 p-1">
                <button type="button" aria-label="Avancer" disabled={i === 0} onClick={() => move(i, i - 1)} className="p-1.5 rounded text-white disabled:opacity-30 hover:bg-white/20"><ArrowUp className="h-4 w-4" /></button>
                <button type="button" aria-label="Reculer" disabled={i === images.length - 1} onClick={() => move(i, i + 1)} className="p-1.5 rounded text-white disabled:opacity-30 hover:bg-white/20"><ArrowDown className="h-4 w-4" /></button>
                <button type="button" aria-label="Retirer l’image" onClick={() => onChange(images.filter((_, j) => j !== i))} className="p-1.5 rounded text-white hover:bg-white/20"><Trash2 className="h-4 w-4" /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-white/15 hover:bg-white/[0.06] disabled:opacity-50"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <ImagePlus className="h-4 w-4" aria-hidden="true" />}
        Ajouter des images
      </button>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={IMAGE_TYPES.join(',')}
        className="hidden"
        onChange={async (e) => {
          const urls = await upload(Array.from(e.target.files ?? []));
          if (urls.length) onChange([...images, ...urls]);
          e.target.value = '';
        }}
      />
    </div>
  );
}

// Liste de lignes structurées (indicateurs, avantages…) : colonnes décrites par field.columns
function RowsField({ value, onChange, field }) {
  const rows = Array.isArray(value) ? value : [];
  const update = (i, key, v) => onChange(rows.map((row, j) => (j === i ? { ...row, [key]: v } : row)));
  const empty = Object.fromEntries(field.columns.map((c) => [c.key, '']));
  return (
    <div className="space-y-2">
      {rows.map((row, i) => (
        <div key={i} className="flex flex-wrap items-center gap-2 rounded-lg border border-white/10 p-2">
          {field.columns.map((col) => (
            <div key={col.key} className={col.type === 'icon' ? '' : 'flex-1 min-w-[8rem]'}>
              {col.type === 'icon' ? (
                <IconField value={row[col.key] || null} onChange={(v) => update(i, col.key, v)} />
              ) : (
                <Input
                  aria-label={col.label}
                  placeholder={col.label}
                  value={row[col.key] ?? ''}
                  onChange={(e) => update(i, col.key, e.target.value)}
                  className={`${inputClass} h-9 text-sm`}
                />
              )}
            </div>
          ))}
          <button type="button" aria-label="Supprimer la ligne" onClick={() => onChange(rows.filter((_, j) => j !== i))} className="p-2 rounded text-white/60 hover:text-white hover:bg-white/10">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...rows, empty])} className="inline-flex items-center gap-2 h-9 px-3 rounded-lg border border-white/15 text-sm hover:bg-white/[0.06]">
        <Plus className="h-4 w-4" aria-hidden="true" /> {field.addLabel ?? 'Ajouter une ligne'}
      </button>
    </div>
  );
}

const COMPONENTS = {
  text: TextField,
  url: TextField,
  email: TextField,
  slug: TextField,
  textarea: TextareaField,
  markdown: TextareaField,
  number: NumberField,
  switch: SwitchField,
  select: SelectField,
  lines: LinesField,
  tags: TagsField,
  icon: IconField,
  image: ImageField,
  images: ImagesField,
  rows: RowsField,
};

export function FieldInput(props) {
  const Component = COMPONENTS[props.field.type] ?? TextField;
  return <Component {...props} />;
}
