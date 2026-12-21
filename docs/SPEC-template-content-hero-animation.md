# Spec: editable template content, hero banner/carousel, content animations

Status: proposed, not started (written 21 December 2026).
Scope: `packages/template-engine`, `apps/web/src/components/builder/section-editor.tsx`,
`apps/web/src/app/(doctor)/dashboard/website/builder/page.tsx`, small API checks.

## Where things stand today

- Section data is validated by zod schemas in `packages/template-engine/src/validators.ts`
  (`.passthrough()`, so extra keys survive).
- The builder's `SectionEditor` (`apps/web/src/components/builder/section-editor.tsx`) builds the
  form automatically: it shows every **string or number** key found in
  `parseSectionData(type, data)` merged with `section.data`, one list per section
  (`LIST_FIELDS`), and the string lists in `STRING_LISTS`. Only hero `imageMode` and gallery
  `animation` get dropdowns.
- Theme is a free object in the API (`UpdateThemeDto.theme: Record<string, unknown>`), so new
  theme keys need no API change. Section data is also a free object.
- Animation today: `theme.loadAnimation` (`none | fade | rise | scale`) plays once per session
  on the whole page (`SiteEffects.tsx`, `.ds-load-play` in `site.css`). The gallery has its own
  `animation`. There is no scroll-in animation.
- Hero: `imageMode: single | carousel`. The carousel (`sections/HeroCarousel.tsx`) only swaps
  **images** inside the portrait slot; the text and buttons stay the same. A full-width "banner"
  look exists only when the template's `layoutStyle` is `overlay-hero`; the doctor can't choose it.

## Part 1: make every piece of template content configurable

### 1.1 Content that renders but the editor can't reach

| Gap | Where | Fix |
|---|---|---|
| Hero `designation`, `chamberName`, `chamberHours` are read by `HeroSection.tsx` (lines ~104–116) but not in `heroSchema`, so they only show in the editor if the template happened to set them | `validators.ts` | Add them to `heroSchema` with `str('')` |
| Hero "Call" and "View clinics" buttons use fixed copy (`copy.call`, `copy.viewClinics`) and can't be hidden | `HeroSection.tsx` | Add `showCallButton`, `callLabel`, `showClinicsButton`, `clinicsLabel` |
| In Bangla mode the hero CTA labels ignore the doctor's text (`loc === 'bn' ? copy.book : d.primaryCtaLabel`) | `HeroSection.tsx:148,162` | Use the doctor's Bangla value (see 1.3), fall back to `copy.*` only when empty |
| Navigation labels are replaced by fixed words for known paths (`navLabel()` in `SiteChrome.tsx`) | `SiteChrome.tsx:9-17` | Use `item.label` when the doctor set one; add nav label editing to the page settings panel (page `title` already exists, add `navLabel`) |
| Header "Book" button text and target are fixed | `SiteChrome.tsx:85` | Site settings: `headerCtaLabel`, `headerCtaHref`, `showHeaderCta` |
| Footer: tagline, "Powered by Doctor Pages", medical disclaimer are fixed | `SiteChrome.tsx:116-153` | Site settings: `footerText`, `footerDisclaimer` (default to current copy). Keep "Powered by" platform-controlled, but decide if paid plans can hide it |
| Section headings that come from `i18n.ts` (e.g. "Book", "Directions", "Read guide", "View all", consent text, success/error messages) | `i18n.ts`, Interactive/Extra sections | Expose the visible ones as optional per-section keys (`viewAllLabel`, `directionsLabel`, ...); leave form validation errors in i18n |
| Booking form: consent text, privacy note, field labels | `InteractiveSections.tsx` | Add optional `consentLabel`, `namePlaceholder`, ... to `appointmentBookingSchema`; keep legal text with a sensible default |
| Contact form: title is editable, form labels and success text are not | `InteractiveSections.tsx` | Same pattern as booking |
| CTA section has no image or background choice | `ctaSchema` | Add `backgroundImageUrl`, `style: band | card | image` |

To find the rest of the list mechanically: for each `sections/*.tsx` component, list every
`d.<key>` / destructured key and every `copy.<key>` it renders, and diff against the schema keys.
Every key a component reads must be in its schema, so the editor shows it.

### 1.2 Field types the editor can't handle

`SectionEditor` drops booleans, objects and enums. Replace the "guess from the value" approach
with a **field descriptor per schema**, kept next to the schemas:

```ts
// packages/template-engine/src/section-fields.ts
export type FieldDef =
  | { key: string; kind: 'text' | 'textarea' | 'url' | 'image' | 'color' | 'number' }
  | { key: string; kind: 'boolean' }
  | { key: string; kind: 'select'; options: Array<[value: string, label: string]> }
  | { key: string; kind: 'list'; itemFields: FieldDef[]; addLabel?: string }
  | { key: string; kind: 'stringList' };

export const SECTION_FIELDS: Record<SectionType, { group?: string; fields: FieldDef[] }[]>;
```

- The editor renders from `SECTION_FIELDS` (grouped: Content / Media / Buttons / Style / Animation).
  This replaces `IMAGE_KEYS`, `LIST_FIELDS`, `STRING_LISTS`, `GALLERY_ANIMATIONS`.
- Labels and help text live in the descriptor, not `labelFor(key)` (today it shows "Primary Cta Href").
- `href` fields get a picker: page list + `#section` anchors + external URL.
- Lists get reorder (up/down or drag), duplicate, and remove-with-confirm.
- Keep a fallback: unknown string keys still render as text, so old templates don't lose fields.
- Add a test that every key read by a section component exists in `SECTION_FIELDS` for that type.

### 1.3 Bangla content

Today Bangla comes from a fixed phrase dictionary (`localize.ts` `PHRASES`), so anything the
doctor writes has no Bangla version. Change:

- Store translatable fields as either a string or `{ en: string; bn?: string }`. The `str()` helper
  in validators accepts both; a `pick(value, locale)` helper returns the right one with fallback
  to `en`, then to the `PHRASES` dictionary.
- In the editor, each text/textarea field gets an EN / বাংলা toggle (only when the site has Bangla
  turned on).
- Migration: none needed; plain strings keep working as English.

### 1.4 Per-section style options (common to all sections)

Add a shared `style` object to every section's data (validated once, in a shared schema):

```ts
style: {
  background: 'default' | 'surface' | 'primary' | 'accent' | 'image';
  backgroundImageUrl?: string;
  align: 'left' | 'center';
  spacing: 'compact' | 'normal' | 'roomy';
  showTitle: boolean;
  anchorId?: string;       // for #links from hero/CTA buttons
  animation?: SectionAnimation; // see Part 3; empty = use site default
}
```

Render via a wrapper in `SiteRenderer.tsx` that sets `data-*` attributes / classes on the section,
so each section component doesn't need changing.

### 1.5 Site-wide content (builder "Site" panel)

Already editable: name, logo, favicon, WhatsApp, colors, fonts, load animation, page SEO.
Add: header CTA (1.1), footer text and disclaimer (1.1), social links in footer
(reuse `social-platforms` data), `borderRadius` (in theme but no control), `layoutStyle` (theme
key exists, only set by template; expose as "Layout" dropdown with a warning that it changes the
hero layout).

### 1.6 Template defaults stay as defaults

`registry.ts` / `reference-mazhar.ts` supply default `data`. Rule: any text a template renders
must come from section data or site settings, never from JSX. Audit `registry.ts` for keys that
only exist in one template (`variant`, `sub`, `heading`, `body`) and either add them to the schema
or remove them.

## Part 2: hero banner and carousel

### 2.1 Data model (`heroSchema`)

```ts
display: 'portrait' | 'banner' | 'carousel';   // replaces imageMode (keep reading it for old data)
// portrait: current split layout, image beside text (today's 'single')
// banner:   one full-width image, text over it
// carousel: several full-width slides, each with its own text and buttons

banner: {
  imageUrl, mobileImageUrl?, alt,
  height: 'medium' | 'large' | 'full',          // 60vh / 80vh / 100vh, min-height on mobile
  overlay: 'none' | 'light' | 'dark' | 'brand',
  overlayOpacity: number,                       // 0–80
  textPosition: 'left' | 'center' | 'right',
  focalPoint?: { x: number; y: number },        // object-position
}

slides: Array<{
  imageUrl, mobileImageUrl?, alt,
  eyebrow?, headline?, subheadline?,            // empty = use the hero's main text
  primaryCtaLabel?, primaryCtaHref?,
  secondaryCtaLabel?, secondaryCtaHref?,
  textPosition?: 'left' | 'center' | 'right',
}>

carousel: {
  autoplay: boolean,
  interval: number,                             // seconds, 3–10, default 5
  transition: 'fade' | 'slide' | 'zoom' | 'kenburns',
  showArrows: boolean,
  showDots: boolean,
  pauseOnHover: boolean,
  loop: boolean,
  height / overlay / overlayOpacity               // same as banner
}
```

Migration in `parseSectionData` / `normalize.ts`:
- `imageMode: 'single'` → `display: 'portrait'` (or `'banner'` when `layoutStyle === 'overlay-hero'`).
- `imageMode: 'carousel'` + `images[]` → `display: 'carousel'`, `slides = images.map(i => ({ imageUrl: i.url, alt: i.alt }))`.
- Keep reading `imageUrl`, `images`, `imageMode` for one release; editor writes only the new keys.

### 2.2 Rendering (`HeroSection.tsx`, `HeroCarousel.tsx`, `site.css`)

- `portrait`: existing markup, unchanged.
- `banner`: new `HeroBanner` component: `<section class="ds-hero ds-hero-banner">` with `<picture>`
  (mobile source + desktop image), overlay div, text block. Image `fetchPriority="high"`, explicit
  width/height to avoid layout shift.
- `carousel`: rewrite `HeroCarousel` to render **whole slides** (image + text + buttons), not just images:
  - All slides in the DOM, inactive ones `aria-hidden` and `inert`; only the first image eager-loaded,
    the rest `loading="lazy"`.
  - Transitions via CSS classes (`ds-slide-fade`, `-slide`, `-zoom`, `-kenburns`).
  - Arrows (prev/next buttons), dots (existing), keyboard left/right, swipe on touch (pointer events).
  - Accessibility: `role="region" aria-roledescription="carousel"`, slide labels "2 of 4",
    a visible pause/play button when autoplay is on (required by WCAG 2.2.2), pause on hover/focus,
    no autoplay when `prefers-reduced-motion`.
  - Pause when the tab is hidden (`visibilitychange`).
  - In the builder preview: don't autoplay; show the slide being edited.
- The fixed `variant={layout === 'overlay-hero' ? 'banner' : 'portrait'}` (HeroSection.tsx:178)
  goes away; `display` decides. Templates set the default `display` in their hero data.
- SEO: only slide 1's headline is the page `<h1>`; other slides use `<p class="ds-hero-title">`.

### 2.3 Editor

- Top of hero editor: three-option picker "Portrait / Banner / Carousel" with small thumbnails.
- Portrait: current fields.
- Banner: image upload (+ optional mobile image), height, overlay + opacity slider, text position,
  focal point (click on the thumbnail to set).
- Carousel: slide list (thumbnail, drag to reorder, duplicate, delete); clicking a slide opens its
  fields and jumps the preview to it; carousel settings group (autoplay, interval, transition,
  arrows, dots). Limit to 6 slides; warn about image size over 500 KB.

## Part 3: content appear animations

### 3.1 Model

Site default in theme, optional override per section (`style.animation`, Part 1.4):

```ts
// ThemeConfig
loadAnimation?: 'none' | 'fade' | 'rise' | 'scale';     // keep: first paint of the page
revealAnimation?: {
  style: 'none' | 'fade' | 'fade-up' | 'fade-down' | 'slide-left' | 'slide-right' | 'zoom' | 'blur';
  duration: 'fast' | 'normal' | 'slow';                  // 300 / 600 / 900 ms
  stagger: boolean;                                      // cards/list items one after another
  once: boolean;                                         // default true
  easing?: 'ease-out' | 'spring';
};

type SectionAnimation = RevealAnimation['style'] | 'inherit';
```

`normalizeTheme`'s legacy branch (the `colors`/`typography` shape, normalize.ts ~line 77) drops
unknown keys today; carry `loadAnimation` and `revealAnimation` through there too.

### 3.2 Rendering

- `SiteRenderer.tsx`: section wrapper gets `data-reveal="<style>"`; repeated children (cards, list
  items, gallery tiles) get `data-reveal-item` so stagger works without editing each section. Easiest:
  a shared `ds-reveal-group` class on the grid containers in `ContentSections.tsx` and siblings.
- `SiteEffects.tsx`: one `IntersectionObserver` (threshold ~0.15, rootMargin `0px 0px -10% 0px`)
  adds `.is-revealed`; sets `--ds-reveal-delay` per item (`index * 80ms`, capped at ~400 ms);
  unobserves when `once`.
- `site.css`: initial hidden state **only** under `.ds-js .ds-site-root [data-reveal]` (add the `ds-js`
  class from an inline script / effect) so content is never invisible without JavaScript or to
  crawlers. Use `transform`/`opacity`/`filter` only.
- `prefers-reduced-motion: reduce` → no reveal, everything visible (extend the existing block at
  `site.css:792`).
- Elements already in view on first load show immediately (or play the load animation), not after scroll.
- Hero is excluded from reveal (it has the load animation and carousel transitions).
- Gallery's own `animation` becomes the gallery's section-level override; map
  `zoom → zoom`, `slide → slide-left`, keep `kenburns` as a gallery-only effect.

### 3.3 Editor

- Theme panel: "Scroll animation" group (style, speed, stagger, play once) next to the existing
  "First load animation"; a "Replay" button that re-runs animations in the preview (`SiteEffects`
  already has a `replay` prop for the load animation).
- Section editor "Animation" group: "Same as site" (default) or a specific style / none.
- Preview: the builder preview scrolls inside its own container, so pass that container as the
  observer `root` when `isPreview`.

## API and data

- No DB migration: theme and section data are JSON. The DTOs accept free objects.
- Add server-side validation by running `parseSectionData` (and theme normalisation) in the API
  before saving, so bad shapes can't be stored; today only the client validates.
- Template seeds: give each template a default `display` and `revealAnimation` that fits its style
  (for example, `overlay-hero` templates default to `banner`, `minimal` defaults to `fade` reveal).

## Suggested order of work

1. `section-fields.ts` descriptors + editor rewrite (unblocks everything else).
2. Schema gaps from 1.1 + the "every rendered key is in the schema" test.
3. Hero `display` model + migration + banner renderer.
4. Carousel rewrite (slides with text, controls, accessibility).
5. Reveal animations (theme + per-section + CSS + editor).
6. Bangla per-field values (1.3).
7. Section style options (1.4) and site-wide header/footer settings (1.5).

## How to check it

- Unit: schema test above; `normalize` migration tests for old `imageMode`/`images` data and the
  legacy theme shape.
- Builder: change every field of every section type in a template and confirm the preview and the
  published site both change (template demos at `/site-demo/<slug>` cover all 6 layout styles).
- Hero: each of portrait/banner/carousel at 375 px and desktop; carousel with keyboard only and
  with reduced motion on; Lighthouse check that LCP image is the first slide and CLS stays ~0.
- Animations: page with JavaScript disabled shows all content; reduced motion shows no movement.
