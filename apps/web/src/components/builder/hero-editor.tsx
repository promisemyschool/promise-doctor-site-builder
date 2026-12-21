'use client';

import { useState } from 'react';
import { heroSchema, resolveHeroDisplay, resolveHeroSlides } from '@doctorsite/template-engine';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type Obj = Record<string, unknown>;

const selectClass =
  'h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm';

export function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Array<[string, string]>;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <Label className="mb-1 block text-xs">{label}</Label>
      <select className={selectClass} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([id, text]) => (
          <option key={id} value={id}>
            {text}
          </option>
        ))}
      </select>
    </div>
  );
}

function Check({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-2 text-sm text-slate-700">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

function TextField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <div>
      <Label className="mb-1 block text-xs">{label}</Label>
      <Input value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function ImageField({
  label,
  value,
  uploading,
  onUpload,
  onChange,
}: {
  label: string;
  value: string;
  uploading: boolean;
  onUpload: (file: File) => Promise<string>;
  onChange: (url: string) => void;
}) {
  const [warn, setWarn] = useState('');
  return (
    <div className="space-y-2">
      <Label className="block text-xs">{label}</Label>
      {value ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="" className="h-20 w-full rounded-lg object-cover" />
      ) : null}
      <Input
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        disabled={uploading}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.currentTarget.value = '';
          if (!file) return;
          setWarn(file.size > 500 * 1024 ? 'This image is over 500 KB and may slow the page. Consider a smaller file.' : '');
          onChange(await onUpload(file));
        }}
      />
      {warn ? <p className="text-xs text-amber-600">{warn}</p> : null}
      {value ? (
        <Button type="button" variant="outline" size="sm" onClick={() => onChange('')}>
          Remove image
        </Button>
      ) : null}
    </div>
  );
}

const HEIGHTS: Array<[string, string]> = [
  ['medium', 'Medium (60%)'],
  ['large', 'Large (80%)'],
  ['full', 'Full screen'],
];
const OVERLAYS: Array<[string, string]> = [
  ['none', 'None'],
  ['light', 'Light'],
  ['dark', 'Dark'],
  ['brand', 'Brand colour'],
];
const POSITIONS: Array<[string, string]> = [
  ['left', 'Left'],
  ['center', 'Center'],
  ['right', 'Right'],
];

function Look({
  value,
  onChange,
}: {
  value: Obj;
  onChange: (patch: Obj) => void;
}) {
  return (
    <>
      <SelectField label="Height" value={String(value.height ?? 'large')} options={HEIGHTS} onChange={(v) => onChange({ height: v })} />
      <SelectField label="Overlay" value={String(value.overlay ?? 'brand')} options={OVERLAYS} onChange={(v) => onChange({ overlay: v })} />
      <div>
        <Label className="mb-1 block text-xs">Overlay strength: {String(value.overlayOpacity ?? 55)}%</Label>
        <input
          type="range"
          min={0}
          max={80}
          className="w-full"
          value={Number(value.overlayOpacity ?? 55)}
          onChange={(e) => onChange({ overlayOpacity: Number(e.target.value) })}
        />
      </div>
    </>
  );
}

export function HeroEditor({
  data,
  layoutStyle,
  onChange,
  onUpload,
  uploading,
}: {
  data: Obj;
  layoutStyle?: string;
  onChange: (data: Obj) => void;
  onUpload: (file: File) => Promise<string>;
  uploading: boolean;
}) {
  const parsed = heroSchema.parse(data);
  const display = resolveHeroDisplay(parsed, layoutStyle as never);
  const banner = (data.banner as Obj | undefined) ?? (parsed.banner as Obj | undefined) ?? {};
  const carousel = (data.carousel as Obj | undefined) ?? (parsed.carousel as Obj | undefined) ?? {};
  const slides = Array.isArray(data.slides) ? (data.slides as Obj[]) : resolveHeroSlides(parsed) as unknown as Obj[];
  const [open, setOpen] = useState(0);

  // Writes new keys only; legacy imageMode/images are dropped once edited.
  function write(patch: Obj) {
    const { imageMode: _m, images: _i, ...rest } = data;
    void _m;
    void _i;
    onChange({ ...rest, display, slides, ...patch });
  }
  const setBanner = (patch: Obj) => write({ banner: { ...banner, ...patch } });
  const setCarousel = (patch: Obj) => write({ carousel: { ...carousel, ...patch } });
  const setSlides = (next: Obj[]) => write({ slides: next });
  const setSlide = (i: number, patch: Obj) =>
    setSlides(slides.map((s, idx) => (idx === i ? { ...s, ...patch } : s)));
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= slides.length) return;
    const next = [...slides];
    [next[i], next[j]] = [next[j], next[i]];
    setSlides(next);
    setOpen(j);
  };

  const focal = (banner.focalPoint as { x: number; y: number } | undefined) ?? { x: 50, y: 50 };
  const bannerImage = String(banner.imageUrl || parsed.imageUrl || '');

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 p-3">
      <p className="text-sm font-medium text-slate-800">Hero layout</p>
      <div className="grid grid-cols-3 gap-2">
        {([
          ['portrait', 'Portrait', 'Image beside text'],
          ['banner', 'Banner', 'Full-width image'],
          ['carousel', 'Carousel', 'Slides with text'],
        ] as const).map(([id, name, hint]) => (
          <button
            key={id}
            type="button"
            onClick={() => write({ display: id })}
            className={`rounded-lg border p-2 text-left text-xs ${display === id ? 'border-teal-600 bg-teal-50' : 'border-slate-200'}`}
          >
            <span className="mb-1 flex h-8 items-center justify-center rounded bg-slate-100">
              <span
                className={`block bg-slate-400 ${id === 'portrait' ? 'h-5 w-8' : id === 'banner' ? 'h-6 w-full' : 'h-6 w-full opacity-60'}`}
              />
            </span>
            <b className="block">{name}</b>
            <span className="text-slate-500">{hint}</span>
          </button>
        ))}
      </div>

      {display === 'banner' ? (
        <div className="space-y-3">
          <ImageField label="Banner image" value={String(banner.imageUrl ?? '')} uploading={uploading} onUpload={onUpload} onChange={(url) => setBanner({ imageUrl: url })} />
          <ImageField label="Mobile image (optional)" value={String(banner.mobileImageUrl ?? '')} uploading={uploading} onUpload={onUpload} onChange={(url) => setBanner({ mobileImageUrl: url })} />
          <TextField label="Image description (alt)" value={String(banner.alt ?? '')} onChange={(v) => setBanner({ alt: v })} />
          <Look value={banner} onChange={setBanner} />
          <SelectField label="Text position" value={String(banner.textPosition ?? 'left')} options={POSITIONS} onChange={(v) => setBanner({ textPosition: v })} />
          {bannerImage ? (
            <div>
              <Label className="mb-1 block text-xs">Focal point (click the image)</Label>
              <div
                className="relative cursor-crosshair overflow-hidden rounded-lg"
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  setBanner({
                    focalPoint: {
                      x: Math.round(((e.clientX - rect.left) / rect.width) * 100),
                      y: Math.round(((e.clientY - rect.top) / rect.height) * 100),
                    },
                  });
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={bannerImage} alt="" className="h-32 w-full object-cover" style={{ objectPosition: `${focal.x}% ${focal.y}%` }} />
                <span
                  className="absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-teal-600 shadow"
                  style={{ left: `${focal.x}%`, top: `${focal.y}%` }}
                />
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {display === 'carousel' ? (
        <div className="space-y-3">
          <p className="text-xs font-medium text-slate-700">Slides ({slides.length}/6)</p>
          {slides.map((slide, i) => (
            <div key={i} className="rounded-lg border border-slate-200 p-2">
              <button type="button" className="flex w-full items-center gap-2 text-left text-xs" onClick={() => setOpen(open === i ? -1 : i)}>
                {slide.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={String(slide.imageUrl)} alt="" className="h-8 w-12 rounded object-cover" />
                ) : (
                  <span className="h-8 w-12 rounded bg-slate-100" />
                )}
                <span className="flex-1 truncate">Slide {i + 1}{slide.headline ? ` · ${String(slide.headline)}` : ''}</span>
              </button>
              {open === i ? (
                <div className="mt-2 space-y-2">
                  <ImageField label="Image" value={String(slide.imageUrl ?? '')} uploading={uploading} onUpload={onUpload} onChange={(url) => setSlide(i, { imageUrl: url })} />
                  <ImageField label="Mobile image (optional)" value={String(slide.mobileImageUrl ?? '')} uploading={uploading} onUpload={onUpload} onChange={(url) => setSlide(i, { mobileImageUrl: url })} />
                  <TextField label="Image description (alt)" value={String(slide.alt ?? '')} onChange={(v) => setSlide(i, { alt: v })} />
                  <p className="text-[11px] text-slate-500">Leave text empty to use the hero&apos;s main text.</p>
                  <TextField label="Eyebrow" value={String(slide.eyebrow ?? '')} onChange={(v) => setSlide(i, { eyebrow: v })} />
                  <TextField label="Headline" value={String(slide.headline ?? '')} onChange={(v) => setSlide(i, { headline: v })} />
                  <TextField label="Subheadline" value={String(slide.subheadline ?? '')} onChange={(v) => setSlide(i, { subheadline: v })} />
                  <TextField label="Primary button label" value={String(slide.primaryCtaLabel ?? '')} onChange={(v) => setSlide(i, { primaryCtaLabel: v })} />
                  <TextField label="Primary button link" value={String(slide.primaryCtaHref ?? '')} onChange={(v) => setSlide(i, { primaryCtaHref: v })} />
                  <TextField label="Secondary button label" value={String(slide.secondaryCtaLabel ?? '')} onChange={(v) => setSlide(i, { secondaryCtaLabel: v })} />
                  <TextField label="Secondary button link" value={String(slide.secondaryCtaHref ?? '')} onChange={(v) => setSlide(i, { secondaryCtaHref: v })} />
                  <SelectField label="Text position" value={String(slide.textPosition ?? 'left')} options={POSITIONS} onChange={(v) => setSlide(i, { textPosition: v })} />
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" variant="outline" size="sm" disabled={i === 0} onClick={() => move(i, -1)}>Up</Button>
                    <Button type="button" variant="outline" size="sm" disabled={i === slides.length - 1} onClick={() => move(i, 1)}>Down</Button>
                    <Button type="button" variant="outline" size="sm" disabled={slides.length >= 6} onClick={() => setSlides([...slides.slice(0, i + 1), { ...slide }, ...slides.slice(i + 1)])}>Duplicate</Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (window.confirm('Remove this slide?')) {
                          setSlides(slides.filter((_, idx) => idx !== i));
                          setOpen(-1);
                        }
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              ) : null}
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" disabled={slides.length >= 6} onClick={() => { setSlides([...slides, { imageUrl: '', alt: '' }]); setOpen(slides.length); }}>
            Add slide
          </Button>

          <p className="pt-1 text-xs font-medium text-slate-700">Carousel settings</p>
          <Check label="Autoplay" checked={carousel.autoplay !== false} onChange={(v) => setCarousel({ autoplay: v })} />
          <div>
            <Label className="mb-1 block text-xs">Seconds per slide: {String(carousel.interval ?? 5)}</Label>
            <input type="range" min={3} max={10} className="w-full" value={Number(carousel.interval ?? 5)} onChange={(e) => setCarousel({ interval: Number(e.target.value) })} />
          </div>
          <SelectField
            label="Transition"
            value={String(carousel.transition ?? 'fade')}
            options={[['fade', 'Fade'], ['slide', 'Slide'], ['zoom', 'Zoom'], ['kenburns', 'Ken Burns']]}
            onChange={(v) => setCarousel({ transition: v })}
          />
          <Check label="Show arrows" checked={carousel.showArrows !== false} onChange={(v) => setCarousel({ showArrows: v })} />
          <Check label="Show dots" checked={carousel.showDots !== false} onChange={(v) => setCarousel({ showDots: v })} />
          <Check label="Pause on hover" checked={carousel.pauseOnHover !== false} onChange={(v) => setCarousel({ pauseOnHover: v })} />
          <Check label="Loop" checked={carousel.loop !== false} onChange={(v) => setCarousel({ loop: v })} />
          <Look value={carousel} onChange={setCarousel} />
          <p className="text-[11px] text-slate-500">Autoplay is paused in the builder preview and when visitors prefer reduced motion.</p>
        </div>
      ) : null}

    </div>
  );
}
