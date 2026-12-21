'use client';

import { useState } from 'react';
import {
  ANIMATION_OPTIONS,
  LEGACY_HERO_KEYS,
  SECTION_FIELDS,
  STYLE_FIELDS,
  parseSectionStyle,
  fieldLabel,
  isLocalizedText,
  isTranslatableField,
  setLocalized,
  parseSectionData,
  sectionFieldKeys,
  type FieldDef,
  type SectionConfig,
} from '@doctorsite/template-engine';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { HeroEditor, SelectField } from './hero-editor';

type Obj = Record<string, unknown>;

type Ctx = {
  onUpload: (file: File) => Promise<string>;
  uploading: boolean;
  /** Suggestions for link fields: pages and #section anchors. */
  hrefOptions: string[];
};

const SECTION_ANCHORS = [
  '#home',
  '#profile',
  '#chambers',
  '#appointment',
  '#contact',
  '#faq',
  '#cta',
];

function ImageUploadField({
  value,
  uploading,
  onUpload,
  onClear,
}: {
  value: string;
  uploading: boolean;
  onUpload: (file: File | undefined) => void;
  onClear: () => void;
}) {
  return (
    <div className="space-y-2">
      {value ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="" className="h-24 w-full rounded-lg object-cover" />
      ) : (
        <p className="text-xs text-slate-500">Empty uses the selected template image.</p>
      )}
      <Input
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        disabled={uploading}
        onChange={(e) => {
          onUpload(e.target.files?.[0]);
          e.currentTarget.value = '';
        }}
      />
      {value ? (
        <Button type="button" variant="outline" size="sm" onClick={onClear}>
          Remove image
        </Button>
      ) : null}
    </div>
  );
}

let hrefListId = 0;

/** Text / textarea with an EN / বাংলা switch. Plain strings stay English-only until Bangla is typed. */
function TranslatableInput({
  field,
  value,
  onChange,
  labelEl,
  help,
}: {
  field: FieldDef;
  value: unknown;
  onChange: (value: unknown) => void;
  labelEl: React.ReactNode;
  help: React.ReactNode;
}) {
  const [lang, setLang] = useState<'en' | 'bn'>('en');
  const en = isLocalizedText(value) ? value.en : typeof value === 'string' ? value : '';
  const bn = isLocalizedText(value) ? value.bn ?? '' : '';
  const shown = lang === 'en' ? en : bn;
  const common = {
    value: shown,
    lang: lang === 'bn' ? 'bn' : undefined,
    placeholder: lang === 'bn' && en ? en : undefined,
    onChange: (e: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) =>
      onChange(setLocalized(value, lang, e.target.value)),
  };
  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        {labelEl}
        <span className="inline-flex overflow-hidden rounded-md border border-slate-200 text-[11px]">
          {(['en', 'bn'] as const).map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={lang === l}
              onClick={() => setLang(l)}
              className={`px-2 py-0.5 ${lang === l ? 'bg-teal-700 text-white' : 'bg-white text-slate-600'}`}
            >
              {l === 'en' ? 'EN' : 'বাংলা'}
              {l === 'bn' && bn ? ' ✓' : ''}
            </button>
          ))}
        </span>
      </div>
      {field.kind === 'textarea' ? <Textarea rows={4} {...common} /> : <Input {...common} />}
      {lang === 'bn' && !bn ? (
        <p className="mt-1 text-[11px] text-slate-500">
          Empty uses the English text (common phrases are translated automatically).
        </p>
      ) : null}
      {help}
    </div>
  );
}

/** One input, rendered by field kind. Used for top-level fields and list items alike. */
function FieldInput({
  field,
  value,
  onChange,
  ctx,
  small,
}: {
  field: FieldDef;
  value: unknown;
  onChange: (value: unknown) => void;
  ctx: Ctx;
  small?: boolean;
}) {
  const [listId] = useState(() => `href-opts-${++hrefListId}`);
  const label = fieldLabel(field);
  const labelEl = (
    <Label className={`mb-1 block ${small ? 'text-[11px]' : 'text-xs'}`}>{label}</Label>
  );
  const help = field.help ? <p className="mt-1 text-[11px] text-slate-500">{field.help}</p> : null;

  switch (field.kind) {
    case 'boolean':
      return (
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={value !== false && Boolean(value ?? true)}
            onChange={(e) => onChange(e.target.checked)}
          />
          {label}
        </label>
      );
    case 'select':
      return (
        <div>
          <SelectField
            label={label}
            value={String(value ?? field.options[0][0])}
            options={field.options}
            onChange={onChange}
          />
          {help}
        </div>
      );
    case 'image':
      return (
        <div>
          {labelEl}
          <ImageUploadField
            value={String(value ?? '')}
            uploading={ctx.uploading}
            onUpload={(file) => {
              if (file) void ctx.onUpload(file).then(onChange);
            }}
            onClear={() => onChange('')}
          />
          {help}
        </div>
      );
    case 'textarea':
      if (isTranslatableField(field))
        return <TranslatableInput field={field} value={value} onChange={onChange} labelEl={labelEl} help={help} />;
      return (
        <div>
          {labelEl}
          <Textarea rows={4} value={String(value ?? '')} onChange={(e) => onChange(e.target.value)} />
          {help}
        </div>
      );
    case 'number':
      return (
        <div>
          {labelEl}
          <Input
            type="number"
            value={String(value ?? '')}
            onChange={(e) => onChange(e.target.value === '' ? 0 : Number(e.target.value))}
          />
          {help}
        </div>
      );
    case 'color':
      return (
        <div>
          {labelEl}
          <Input type="color" value={String(value || '#000000')} onChange={(e) => onChange(e.target.value)} />
          {help}
        </div>
      );
    case 'href':
      return (
        <div>
          {labelEl}
          <Input
            list={listId}
            value={String(value ?? '')}
            placeholder="Choose a page or section, or paste a link"
            onChange={(e) => onChange(e.target.value)}
          />
          <datalist id={listId}>
            {ctx.hrefOptions.map((option) => (
              <option key={option} value={option} />
            ))}
          </datalist>
          {help}
        </div>
      );
    case 'stringList': {
      const values = Array.isArray(value) ? value.map((v) => String(v ?? '')) : [];
      return (
        <div className="space-y-2">
          <Label className="block text-xs">{label}</Label>
          {values.map((item, index) => (
            <div key={index} className="flex gap-2">
              <Input
                value={item}
                onChange={(e) => {
                  const next = [...values];
                  next[index] = e.target.value;
                  onChange(next);
                }}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onChange(values.filter((_, i) => i !== index))}
              >
                Remove
              </Button>
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={() => onChange([...values, ''])}>
            {field.addLabel || 'Add'}
          </Button>
          {help}
        </div>
      );
    }
    case 'list': {
      const items = Array.isArray(value) ? (value as Obj[]) : [];
      const empty = () => Object.fromEntries(field.itemFields.map((f) => [f.key, '']));
      const move = (i: number, dir: -1 | 1) => {
        const j = i + dir;
        if (j < 0 || j >= items.length) return;
        const next = [...items];
        [next[i], next[j]] = [next[j], next[i]];
        onChange(next);
      };
      return (
        <div className="space-y-3">
          <Label className="block text-xs">{label}</Label>
          {items.map((item, index) => (
            <div key={index} className="space-y-2 rounded-lg border border-slate-200 p-2">
              {field.itemFields.map((sub) => (
                <FieldInput
                  key={sub.key}
                  field={sub}
                  small
                  ctx={ctx}
                  value={item?.[sub.key]}
                  onChange={(v) => onChange(items.map((it, i) => (i === index ? { ...it, [sub.key]: v } : it)))}
                />
              ))}
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" disabled={index === 0} onClick={() => move(index, -1)}>
                  Up
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={index === items.length - 1}
                  onClick={() => move(index, 1)}
                >
                  Down
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={field.max != null && items.length >= field.max}
                  onClick={() => onChange([...items.slice(0, index + 1), { ...item }, ...items.slice(index + 1)])}
                >
                  Duplicate
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (window.confirm('Remove this item?')) onChange(items.filter((_, i) => i !== index));
                  }}
                >
                  Remove
                </Button>
              </div>
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={field.max != null && items.length >= field.max}
            onClick={() => onChange([...items, empty()])}
          >
            {field.addLabel || 'Add item'}
          </Button>
          {help}
        </div>
      );
    }
    case 'custom':
      return null;
    default:
      if (isTranslatableField(field))
        return <TranslatableInput field={field} value={value} onChange={onChange} labelEl={labelEl} help={help} />;
      return (
        <div>
          {labelEl}
          <Input
            type={field.kind === 'url' ? 'url' : 'text'}
            value={String(value ?? '')}
            onChange={(e) => onChange(e.target.value)}
          />
          {help}
        </div>
      );
  }
}

export function SectionEditor({
  section,
  layoutStyle,
  pagePaths = [],
  onChange,
  onUpload,
  uploading,
}: {
  section: SectionConfig;
  layoutStyle?: string;
  /** Page paths for link suggestions, e.g. ['/', '/about']. */
  pagePaths?: string[];
  onChange: (data: Record<string, unknown>) => void;
  onUpload: (file: File) => Promise<string>;
  uploading: boolean;
}) {
  const data: Obj = { ...parseSectionData(section.type, section.data), ...section.data };
  const ctx: Ctx = {
    onUpload,
    uploading,
    hrefOptions: [...SECTION_ANCHORS, ...pagePaths],
  };
  const setField = (key: string, value: unknown) => onChange({ ...data, [key]: value });

  const described = sectionFieldKeys(section.type).top;
  const legacy = new Set<string>(section.type === 'hero' ? LEGACY_HERO_KEYS : []);
  // Unknown scalar keys (older templates) still get a text box so nothing is lost.
  const extras = Object.entries(data).filter(
    ([key, value]) =>
      !described.has(key) &&
      !legacy.has(key) &&
      key !== 'style' &&
      (typeof value === 'string' || typeof value === 'number'),
  );

  const groups = SECTION_FIELDS[section.type];
  // Defaults are filled in for display, but only changed keys are written back.
  const style: Obj = parseSectionStyle(data.style);
  const animation = String(style.animation || 'inherit');
  const setStyle = (patch: Obj) =>
    setField('style', { ...((data.style as Obj | undefined) || {}), ...patch });
  const heroShown = { current: false };

  return (
    <div className="space-y-4">
      {groups.map((group) => {
        const fields = group.fields.filter((field) => {
          if (field.kind !== 'custom') return true;
          if (heroShown.current) return false;
          heroShown.current = true;
          return true;
        });
        if (!fields.length) return null;
        return (
          <div key={group.group} className="space-y-3">
            {groups.length > 1 ? (
              <p className="border-b border-slate-100 pb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                {group.group}
              </p>
            ) : null}
            {fields.map((field) =>
              field.kind === 'custom' ? (
                <HeroEditor
                  key="hero-layout"
                  data={data}
                  layoutStyle={layoutStyle}
                  onChange={onChange}
                  onUpload={onUpload}
                  uploading={uploading}
                />
              ) : (
                <FieldInput
                  key={field.key}
                  field={field}
                  ctx={ctx}
                  value={data[field.key]}
                  onChange={(v) => setField(field.key, v)}
                />
              ),
            )}
          </div>
        );
      })}

      {extras.length ? (
        <div className="space-y-3">
          <p className="border-b border-slate-100 pb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Other
          </p>
          {extras.map(([key, value]) => (
            <FieldInput
              key={key}
              field={{ key, kind: 'text' }}
              ctx={ctx}
              value={value}
              onChange={(v) => setField(key, typeof value === 'number' ? Number(v) : v)}
            />
          ))}
        </div>
      ) : null}

      {section.type !== 'hero' ? (
        <div className="space-y-3 border-t border-slate-200 pt-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Section style</p>
          {STYLE_FIELDS.filter(
            (field) => field.key !== 'backgroundImageUrl' || style.background === 'image',
          ).map((field) => (
            <FieldInput
              key={field.key}
              field={field}
              ctx={ctx}
              value={style[field.key]}
              onChange={(v) => setStyle({ [field.key]: v })}
            />
          ))}
          <SelectField
            label="Scroll animation"
            value={animation}
            options={ANIMATION_OPTIONS}
            onChange={(v) => setStyle({ animation: v })}
          />
        </div>
      ) : null}
    </div>
  );
}
