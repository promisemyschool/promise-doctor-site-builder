'use client';

import { parseSectionData, type SectionConfig, type SectionType } from '@doctorsite/template-engine';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

const IMAGE_KEYS = new Set([
  'imageUrl',
  'photoUrl',
  'url',
  'coverUrl',
  'featuredImageUrl',
  'ogImage',
]);

const LIST_FIELDS: Partial<Record<SectionType, string[]>> = {
  qualifications: ['degree', 'institution', 'year'],
  experience: ['role', 'organization', 'period', 'description'],
  specialties: ['name', 'description'],
  services: ['name', 'description', 'duration', 'fee'],
  'hospital-affiliations': ['name', 'role', 'location'],
  chambers: ['name', 'address', 'mapsUrl', 'phone', 'schedule'],
  testimonials: ['quote', 'author', 'role'],
  'blog-posts': ['title', 'excerpt', 'slug', 'publishedAt', 'coverUrl'],
  faq: ['question', 'answer'],
  gallery: ['url', 'alt', 'caption'],
};

const STRING_LISTS: Partial<Record<SectionType, string[]>> = {
  'doctor-profile': ['languages', 'highlights'],
};

const GALLERY_ANIMATIONS = [
  ['none', 'None'],
  ['fade', 'Fade in'],
  ['zoom', 'Zoom in'],
  ['slide', 'Slide in'],
  ['kenburns', 'Ken Burns'],
] as const;

function labelFor(key: string) {
  if (IMAGE_KEYS.has(key)) return 'Image';
  return key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
}

function emptyItem(fields: string[]) {
  return Object.fromEntries(fields.map((field) => [field, '']));
}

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
        <p className="text-xs text-slate-500">
          Empty uses the selected template image.
        </p>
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

export function SectionEditor({
  section,
  onChange,
  onUpload,
  uploading,
}: {
  section: SectionConfig;
  onChange: (data: Record<string, unknown>) => void;
  onUpload: (file: File) => Promise<string>;
  uploading: boolean;
}) {
  const data = {
    ...parseSectionData(section.type, section.data),
    ...section.data,
  };
  const listFields = LIST_FIELDS[section.type];
  const stringLists = STRING_LISTS[section.type] || [];

  function setField(key: string, value: unknown) {
    onChange({ ...data, [key]: value });
  }

  async function uploadInto(key: string, file: File | undefined, index?: number) {
    if (!file) return;
    const url = await onUpload(file);
    if (index === undefined) {
      setField(key, url);
      return;
    }
    const items = Array.isArray(data.items) ? [...(data.items as Record<string, unknown>[])] : [];
    items[index] = { ...(items[index] || {}), [key]: url };
    setField('items', items);
  }

  const scalarEntries = Object.entries(data).filter(([key, value]) => {
    if (key === 'items' || stringLists.includes(key)) return false;
    return (
      typeof value === 'string' ||
      typeof value === 'number' ||
      value == null
    );
  });

  return (
    <div className="space-y-3">
      {scalarEntries.map(([key, value]) => (
        <div key={key}>
          <Label className="mb-1 block text-xs">{labelFor(key)}</Label>
          {IMAGE_KEYS.has(key) ? (
            <ImageUploadField
              value={String(value ?? '')}
              uploading={uploading}
              onUpload={(file) => {
                void uploadInto(key, file);
              }}
              onClear={() => setField(key, '')}
            />
          ) : section.type === 'gallery' && key === 'animation' ? (
            <select
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
              value={String(value || 'fade')}
              onChange={(e) => setField(key, e.target.value)}
            >
              {GALLERY_ANIMATIONS.map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          ) : String(value ?? '').length > 80 ||
            ['bio', 'subheadline', 'description', 'hours', 'successMessage'].includes(
              key,
            ) ? (
            <Textarea
              rows={4}
              value={String(value ?? '')}
              onChange={(e) => setField(key, e.target.value)}
            />
          ) : (
            <Input
              value={String(value ?? '')}
              onChange={(e) =>
                setField(
                  key,
                  typeof value === 'number' ? Number(e.target.value) : e.target.value,
                )
              }
            />
          )}
        </div>
      ))}

      {stringLists.map((key) => {
        const values = Array.isArray(data[key])
          ? (data[key] as unknown[]).map((item) => String(item ?? ''))
          : [];
        return (
          <div key={key} className="space-y-2">
            <Label className="block text-xs">{labelFor(key)}</Label>
            {values.map((item, index) => (
              <div key={`${key}-${index}`} className="flex gap-2">
                <Input
                  value={item}
                  onChange={(e) => {
                    const next = [...values];
                    next[index] = e.target.value;
                    setField(key, next);
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setField(
                      key,
                      values.filter((_, i) => i !== index),
                    )
                  }
                >
                  Remove
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setField(key, [...values, ''])}
            >
              Add {labelFor(key).toLowerCase()}
            </Button>
          </div>
        );
      })}

      {listFields ? (
        <div className="space-y-3">
          <Label className="block text-xs">Items</Label>
          {(Array.isArray(data.items) ? (data.items as Record<string, unknown>[]) : []).map(
            (item, index) => (
              <div
                key={`${section.id}-item-${index}`}
                className="space-y-2 rounded-lg border border-slate-200 p-2"
              >
                {listFields.map((field) => (
                  <div key={field}>
                    <Label className="mb-1 block text-[11px]">{labelFor(field)}</Label>
                    {IMAGE_KEYS.has(field) ? (
                      <ImageUploadField
                        value={String(item[field] ?? '')}
                        uploading={uploading}
                        onUpload={(file) => {
                          void uploadInto(field, file, index);
                        }}
                        onClear={() => {
                          const items = [
                            ...(data.items as Record<string, unknown>[]),
                          ];
                          items[index] = { ...item, [field]: '' };
                          setField('items', items);
                        }}
                      />
                    ) : (
                      <Input
                        value={String(item[field] ?? '')}
                        onChange={(e) => {
                          const items = [
                            ...(data.items as Record<string, unknown>[]),
                          ];
                          items[index] = { ...item, [field]: e.target.value };
                          setField('items', items);
                        }}
                      />
                    )}
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setField(
                      'items',
                      (data.items as Record<string, unknown>[]).filter(
                        (_, i) => i !== index,
                      ),
                    )
                  }
                >
                  Remove item
                </Button>
              </div>
            ),
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setField('items', [
                ...((data.items as Record<string, unknown>[]) || []),
                emptyItem(listFields),
              ])
            }
          >
            Add item
          </Button>
        </div>
      ) : null}
    </div>
  );
}
