import Link from 'next/link';
import { templates } from '@doctorsite/template-engine';
import { MarketingHeader } from '@/components/marketing/site-header';
import { MarketingFooter } from '@/components/marketing/site-footer';
import { TemplateCatalogue } from '@/components/marketing/catalogue';
import { MarketingPlans } from '@/components/marketing/plans';
import { ReferenceBuilds, type ReferenceBuild } from '@/components/marketing/reference-builds';
import './marketing.css';

const SPECIALTY_LABELS: Record<string, string> = {
  cardiology: 'Cardiology',
  dermatology: 'Dermatology',
  pediatrics: 'Pediatrics',
  gynecology: 'Gynecology',
  orthopedic: 'Orthopedics',
  medicine: 'Internal medicine',
  general: 'General practice',
  dental: 'Dentistry',
  surgery: 'Surgery',
  ophthalmology: 'Ophthalmology',
  psychiatry: 'Psychiatry',
  ent: 'ENT',
  neurology: 'Neurology',
};

function doctorName(template: (typeof templates)[number]) {
  const profile = template.defaultSections.find((section) => section.type === 'doctor-profile');
  const name = profile?.data.name;
  return typeof name === 'string' && name.trim() ? name : template.name;
}

const FEATURES = [
  {
    icon: 'অ',
    title: 'Bengali and English, side by side',
    body: 'Every section has both languages. Patients switch with one tap, and chamber hours read naturally in either.',
    wide: true,
  },
  {
    icon: '⌖',
    title: 'Every chamber, on the map',
    body: 'Addresses, hours, and Google Maps links for each practice location.',
  },
  {
    icon: '✦',
    title: 'Templates by specialty',
    body: 'Six layouts for each of 13 specialties, written for that practice.',
  },
  {
    icon: '৳',
    title: 'Pay with bKash, publish instantly',
    body: 'Build for free. Your site goes live as soon as your maintenance payment succeeds.',
  },
  {
    icon: '◎',
    title: 'Your own domain',
    body: 'Start on a Doctor Pages subdomain, then connect a custom domain whenever you are ready.',
  },
] as const;

const SERVICES = [
  { group: 'Setup', title: 'Social media account setup', body: 'Facebook, Instagram and YouTube profiles with branded visuals, bios and contact links.' },
  { group: 'Setup', title: 'Google Business Profile', body: 'An eligible listing with your map location, chamber hours and appointment link.' },
  { group: 'Setup', title: 'Practice website and initial SEO', body: 'Search optimization for your priority pages, specialty and booking details.' },
  { group: 'Monthly', title: 'Social media management', body: 'A content calendar, post designs and publishing of approved posts and videos.' },
  { group: 'Monthly', title: 'Ongoing SEO and site care', body: 'Search tracking, site updates, backups and agreed content changes.' },
  { group: 'Optional', title: 'Video production and editing', body: 'A planned shoot, subtitled edits and exports for Reels, Shorts and YouTube.' },
] as const;

const STEPS = [
  { t: 'Sign in', n: 'Create your doctor account. A draft website is ready in seconds.' },
  { t: 'Choose a template', n: 'Pick your specialty and layout, then add chambers, services and your story.' },
  { t: 'Pay with bKash', n: 'Buy website maintenance, plus any extra services. Publishing unlocks as soon as payment succeeds.' },
  { t: 'Go live', n: 'Your site is live on its Doctor Pages address. Add a custom domain any time.' },
];

const FAQ = [
  {
    q: 'Can I try it before paying?',
    a: 'Yes. Sign in, create a website and edit everything for free. Payment is only needed when you publish.',
  },
  {
    q: 'Which features are included?',
    a: 'Website maintenance includes every website feature: all templates, bilingual content, multiple chambers, and custom domains.',
  },
  {
    q: 'Do I need technical skills?',
    a: 'No. You fill in your details and the template handles the layout, mobile view and both languages.',
  },
  {
    q: 'Can Promise Lab set it up for me?',
    a: 'Yes. The team can set up your site, Google Business Profile and social accounts, and look after them monthly.',
  },
];

export default function HomePage() {
  const featured = templates.filter((template) => template.slug.endsWith('-01'));
  const specialties = Array.from(new Set(templates.map((t) => t.specialty)));
  const referenceBuilds: ReferenceBuild[] = [
    {
      slug: 'mazhar-hpb',
      host: 'site-demo/mazhar-hpb',
      name: 'Dr. Kazi Mazharul Islam',
      meta: 'HPB surgeon · Dhaka · 3 chambers · Bengali + English',
    },
    ...featured.map((template) => ({
      slug: template.slug,
      host: `site-demo/${template.slug}`,
      name: doctorName(template),
      meta: `${SPECIALTY_LABELS[template.specialty] || template.specialty} · live demo · Bengali + English`,
    })),
  ];

  return (
    <div className="ds-marketing">
      <MarketingHeader />
      <main>
        {/* Hero */}
        <section className="relative isolate overflow-hidden">
          <div aria-hidden className="hero-grid absolute inset-0 -z-10" />
          <div
            aria-hidden
            className="absolute -right-40 -top-40 -z-10 h-[620px] w-[620px] rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(15,95,86,0.16), transparent 65%)' }}
          />
          <div className="mx-auto grid w-full max-w-7xl items-center gap-14 px-6 pb-16 pt-14 lg:grid-cols-[1.05fr_1fr] lg:pt-20">
            <div>
              <span className="chip">
                <b>New</b> Bengali + English doctor websites
              </span>
              <h1 className="display mt-7 text-[clamp(2.8rem,6vw,5.2rem)]">
                A website your
                <br />
                patients <em>trust</em>,
                <br />
                live in a day.
              </h1>
              <p className="mt-7 max-w-lg text-[18px] leading-relaxed" style={{ color: 'var(--color-ink-soft)' }}>
                Doctor Pages gives every specialist a professional, bilingual site with chamber hours, maps and
                appointment details. Build it free, publish with bKash.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-3">
                <Link href="/register" className="btn-accent">
                  Create your website <span aria-hidden>→</span>
                </Link>
                <Link href="#reference-builds" className="btn-ghost">
                  See live examples
                </Link>
              </div>
              <dl className="mt-12 grid max-w-lg grid-cols-3 gap-6 border-t border-[var(--color-rule)] pt-6">
                {[
                  [String(specialties.length), 'Specialties'],
                  [String(templates.length), 'Templates'],
                  ['2', 'Languages'],
                ].map(([num, label]) => (
                  <div key={label}>
                    <dt className="stat-num">{num}</dt>
                    <dd className="mt-1 text-[13px]" style={{ color: 'var(--color-muted)' }}>
                      {label}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="relative">
              <Link href="/site-demo/cardiology-01" className="hero-window block" aria-label="Open the cardiology demo site">
                <div className="ref-chrome" style={{ background: '#fbf9f4' }}>
                  <span className="ref-dot" style={{ background: '#ef4444' }} />
                  <span className="ref-dot" style={{ background: '#f59e0b' }} />
                  <span className="ref-dot" style={{ background: '#10b981' }} />
                  <span className="ref-host">ayesha-cardiology.doctorpages.site</span>
                </div>
                <div className="frame">
                  <iframe
                    src="/site-demo/cardiology-01?thumb=1&lang=en"
                    title="Cardiology demo site preview"
                    tabIndex={-1}
                    aria-hidden="true"
                  />
                </div>
              </Link>
              <div className="float-card -left-6 bottom-10 hidden md:block">
                <div className="flex items-center gap-2">
                  <span className="inline-block h-2 w-2 rounded-full" style={{ background: '#10b981' }} />
                  <span className="font-semibold">Published</span>
                </div>
                <div className="mt-1" style={{ color: 'var(--color-muted)' }}>
                  Paid via bKash · plan active
                </div>
              </div>
              <div className="float-card delay -right-4 -top-5 hidden md:block">
                <div className="flex items-center gap-2 font-semibold">
                  <span className="rounded-md px-1.5 py-0.5 text-[11px] text-white" style={{ background: 'var(--color-primary)' }}>
                    EN
                  </span>
                  <span className="rounded-md px-1.5 py-0.5 text-[11px]" style={{ background: 'var(--color-primary-soft)' }}>
                    বাংলা
                  </span>
                </div>
                <div className="mt-1" style={{ color: 'var(--color-muted)' }}>
                  One tap to switch
                </div>
              </div>
            </div>
          </div>
        </section>

        <ReferenceBuilds builds={referenceBuilds} />

        {/* Specialties marquee */}
        <section className="overflow-hidden border-y border-[var(--color-rule)] py-6" style={{ background: 'var(--color-surface)' }}>
          <div className="anim-marquee flex w-max gap-3">
            {[...specialties, ...specialties].map((s, i) => (
              <Link key={`${s}-${i}`} href={`/site-demo/${s}-01`} className="spec-pill" aria-hidden={i >= specialties.length}>
                <span style={{ color: 'var(--color-secondary)' }}>✚</span>
                {SPECIALTY_LABELS[s] || s}
              </Link>
            ))}
          </div>
        </section>

        {/* Features bento */}
        <section className="mx-auto w-full max-w-7xl px-6 py-20 md:py-28">
          <div className="grid gap-6 md:grid-cols-[1fr_1fr] md:items-end">
            <div>
              <div className="eyebrow">Why doctors choose us</div>
              <h2 className="display mt-5 text-[clamp(2.2rem,4.4vw,3.6rem)]">
                Made for how doctors
                <br />
                <em>actually</em> practise.
              </h2>
            </div>
            <p className="max-w-md text-[16px] leading-relaxed md:justify-self-end" style={{ color: 'var(--color-ink-soft)' }}>
              Most specialists in Bangladesh see patients across several chambers and in two languages. Doctor Pages is
              built around that from the start, not adapted from a generic builder.
            </p>
          </div>
          <div className="mt-14 grid gap-4 md:grid-cols-3">
            {FEATURES.map((f) => (
              <article key={f.title} className={`bento lift-card ${'wide' in f && f.wide ? 'md:col-span-2' : ''}`}>
                <span className="icon-badge">{f.icon}</span>
                <h3 className="display mt-6 text-[1.5rem]">{f.title}</h3>
                <p className="mt-2 max-w-md text-[14.5px] leading-relaxed" style={{ color: 'var(--color-ink-soft)' }}>
                  {f.body}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* Process — dark band */}
        <section id="process" className="mx-auto w-full max-w-7xl px-4 md:px-6">
          <div className="night px-6 py-16 md:px-14 md:py-20">
            <div className="eyebrow">From sign-up to live</div>
            <h2 className="display mt-5 max-w-2xl text-[clamp(2.2rem,4.4vw,3.6rem)]">
              Four steps. <em>No developer</em> needed.
            </h2>
            <ol className="relative mt-14 grid gap-10 md:grid-cols-4 md:gap-6">
              <div aria-hidden className="absolute left-5 right-5 top-5 hidden h-px md:block" style={{ background: 'rgba(159,211,196,0.3)' }} />
              {STEPS.map((step, i) => (
                <li key={step.t}>
                  <span className="step-dot" style={{ background: 'var(--color-night)', borderColor: '#9fd3c4', color: '#9fd3c4' }}>
                    {i + 1}
                  </span>
                  <div className="display mt-5 text-[1.35rem]">{step.t}</div>
                  <p className="mt-2 text-[14px] leading-relaxed" style={{ color: 'rgba(231,239,233,0.72)' }}>
                    {step.n}
                  </p>
                </li>
              ))}
            </ol>
            <div className="mt-14 flex flex-wrap gap-3">
              <Link href="/register" className="btn-accent">
                Start building free <span aria-hidden>→</span>
              </Link>
              <Link href="/login" className="btn-ghost" style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.3)' }}>
                Sign in
              </Link>
            </div>
          </div>
        </section>

        {/* Catalogue */}
        <section id="catalogue" className="mx-auto w-full max-w-7xl px-6 py-20 md:py-28">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <div className="eyebrow">{templates.length} templates</div>
              <h2 className="display mt-5 text-[clamp(2.2rem,4.4vw,3.6rem)]">
                Find your <em>look</em>.
              </h2>
            </div>
            <p className="max-w-sm text-[15px]" style={{ color: 'var(--color-ink-soft)' }}>
              Every card opens a live demo. After you sign in, apply any template to your own site.
            </p>
          </div>
          <div className="mt-10">
            <TemplateCatalogue />
          </div>
        </section>

        <MarketingPlans />

        {/* Services */}
        <section id="services" className="mx-auto w-full max-w-7xl px-6 py-20 md:py-28">
          <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <div className="eyebrow">Promise Lab services</div>
              <h2 className="display mt-5 text-[clamp(2.2rem,4.4vw,3.4rem)]">
                Want it <em>done for you</em>?
              </h2>
              <p className="mt-5 max-w-sm text-[15px] leading-relaxed" style={{ color: 'var(--color-ink-soft)' }}>
                The studio behind Doctor Pages can handle your whole online presence. Fees are quoted for the agreed
                scope.
              </p>
              <Link href="/contact" className="btn-primary mt-8">
                Talk to the team
              </Link>
            </div>
            <div className="grid gap-px overflow-hidden rounded-[20px] border border-[var(--color-rule)] sm:grid-cols-2" style={{ background: 'var(--color-rule)' }}>
              {SERVICES.map((s) => (
                <article key={s.title} className="p-7" style={{ background: 'var(--color-paper)' }}>
                  <div className="typed-label" style={{ color: 'var(--color-secondary-ink)' }}>
                    {s.group}
                  </div>
                  <h3 className="display mt-3 text-[1.3rem]">{s.title}</h3>
                  <p className="mt-2 text-[14px] leading-relaxed" style={{ color: 'var(--color-ink-soft)' }}>
                    {s.body}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="mx-auto w-full max-w-4xl px-6 pb-20 md:pb-28">
          <div className="eyebrow">Questions</div>
          <h2 className="display mt-5 text-[clamp(2rem,4vw,3rem)]">Good to know.</h2>
          <div className="mt-8 border-t border-[var(--color-rule)]">
            {FAQ.map((item) => (
              <details key={item.q} className="faq">
                <summary>{item.q}</summary>
                <p className="-mt-2 pb-6 text-[15px] leading-relaxed" style={{ color: 'var(--color-ink-soft)' }}>
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* Final CTA */}
        <section className="mx-auto w-full max-w-7xl px-4 md:px-6">
          <div
            className="relative overflow-hidden rounded-[28px] px-6 py-16 text-center md:py-24"
            style={{ background: 'var(--color-secondary)' }}
          >
            <div aria-hidden className="absolute -left-24 -top-24 h-72 w-72 rounded-full" style={{ background: 'rgba(255,255,255,0.12)' }} />
            <div aria-hidden className="absolute -bottom-32 -right-16 h-96 w-96 rounded-full" style={{ background: 'rgba(0,0,0,0.08)' }} />
            <h2 className="display relative mx-auto max-w-3xl text-[clamp(2.2rem,5vw,4rem)]" style={{ color: '#fff' }}>
              Your patients are already searching for you.
            </h2>
            <p className="relative mx-auto mt-5 max-w-md text-[17px]" style={{ color: 'rgba(255,255,255,0.88)' }}>
              Build your site today. It is free until you publish.
            </p>
            <Link href="/register" className="btn-primary relative mt-9">
              Create your website <span aria-hidden>→</span>
            </Link>
          </div>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
