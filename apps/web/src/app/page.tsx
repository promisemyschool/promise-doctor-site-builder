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

const WEDGE = [
  {
    num: '01',
    label: 'Bengali + English',
    title: 'Written for patients, not machine-translated',
    body: 'Chamber details, hours, and appointment copy stay readable in both languages.',
  },
  {
    num: '02',
    label: 'Multi-chamber',
    title: 'One presence per practice location',
    body: 'Most specialists work across more than one chamber. Hours and addresses stay first-class.',
  },
  {
    num: '03',
    label: 'Publish after a plan',
    title: 'Build first, go live when you subscribe',
    body: 'Sign in, create the website, choose a template, then purchase a plan with bKash to publish.',
  },
  {
    num: '04',
    label: 'Specialty templates',
    title: 'Layouts matched to the practice',
    body: 'Cardiology, dental, surgery, ENT, neurology and more, each with six professional layouts.',
  },
  {
    num: '05',
    label: 'Promise Lab care',
    title: 'Website plus the rest of your presence',
    body: 'Social profiles, Google Business Profile, SEO, and monthly maintenance from the same studio.',
  },
] as const;

const SERVICES = [
  {
    group: 'Setup',
    billing: 'One-time',
    title: 'Social media account setup',
    body: 'Facebook, Instagram and YouTube profiles with branded visuals, bios and contact links.',
  },
  {
    group: 'Setup',
    billing: 'One-time',
    title: 'Google Business Profile',
    body: 'An eligible listing with your map location, chamber hours and appointment link.',
  },
  {
    group: 'Setup',
    billing: 'One-time',
    title: 'Practice website and initial SEO',
    body: 'A mobile-friendly site with your specialty and booking details, plus search optimization for priority pages.',
  },
  {
    group: 'Monthly',
    billing: 'By selected service',
    title: 'Social media management',
    body: 'A content calendar, static post designs and publishing of approved posts and ready-to-post videos.',
  },
  {
    group: 'Monthly',
    billing: 'By selected service',
    title: 'Ongoing SEO and site care',
    body: 'Search performance tracking, site updates, backups and agreed content changes.',
  },
  {
    group: 'Optional package',
    billing: 'Per shoot, batch or month',
    title: 'Video production and editing',
    body: 'A planned shoot, edited footage with subtitles and exports for Reels, Shorts and YouTube.',
  },
] as const;

const STEPS = [
  { d: 'Day 01', t: 'Sign in', n: 'Create your doctor account and start a website draft.', days: 'Same day' },
  { d: 'Day 02', t: 'Choose', n: 'Pick a specialty template and tailor chambers, services, and copy.', days: '1 day' },
  { d: 'Day 03', t: 'Subscribe', n: 'Purchase a plan with bKash. Publishing stays locked until payment succeeds.', days: 'Same day' },
  { d: 'Day 04', t: 'Publish', n: 'Go live on your Doctor Pages subdomain, then add a custom domain if needed.', days: 'Same day' },
];

export default function HomePage() {
  const featured = templates.filter((template) => template.slug.endsWith('-01'));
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
        <section className="relative isolate overflow-hidden">
          <div
            aria-hidden
            className="absolute inset-0 -z-10"
            style={{
              background:
                'radial-gradient(900px 500px at 20% 0%, rgba(79, 70, 229, 0.12), transparent 60%),' +
                'radial-gradient(900px 500px at 90% 10%, rgba(249, 115, 22, 0.10), transparent 60%)',
            }}
          />
          <div className="mx-auto w-full max-w-6xl px-6 pt-10 pb-8 md:pt-12 md:pb-10">
            <span className="chip">Promise Lab · doctor websites</span>
            <h1 className="display mt-6 max-w-3xl text-[clamp(2.6rem,5.5vw,4.4rem)]">
              Doctor websites,
              <br />
              <span className="gradient-text">built around your chambers.</span>
            </h1>
            <p className="mt-6 max-w-xl text-[17px] leading-relaxed" style={{ color: 'var(--color-ink-soft)' }}>
              Sign in, create your website, and publish after you purchase a plan with bKash. Bengali + English, chamber hours, and specialty templates included.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/register" className="btn-primary">
                Create your website →
              </Link>
              <Link href="/#plans" className="btn-ghost">
                See plans
              </Link>
              <Link href="/login" className="btn-ghost">
                Sign in
              </Link>
            </div>
          </div>
        </section>

        <ReferenceBuilds builds={referenceBuilds} />

        <section className="mx-auto w-full max-w-6xl px-6 py-8 md:py-10">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <div className="eyebrow">Why doctors switch — five defaults</div>
              <h2 className="display mt-4 text-[clamp(2rem,4vw,3rem)]">
                Built for South Asian practice.
                <br />
                <span className="gradient-text">Not retrofitted from a generic builder.</span>
              </h2>
            </div>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-3 lg:grid-cols-5">
            {WEDGE.map((item) => (
              <article key={item.num} className="card-clean lift-card p-5">
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: 'var(--color-primary-ink)' }}>
                  {item.num} · {item.label}
                </div>
                <h3 className="display mt-3 text-[1.15rem]">{item.title}</h3>
                <p className="mt-2 text-[13px]" style={{ color: 'var(--color-ink-soft)' }}>
                  {item.body}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-6 py-6 md:py-8">
          <div className="band-soft p-6 md:p-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="eyebrow">{templates.length} templates on file</div>
                <h2 className="display mt-3 text-[clamp(1.6rem,3vw,2.4rem)]">Pick one. Tailor it. Launch.</h2>
              </div>
              <Link href="#catalogue" className="btn-ghost">
                Open the catalogue →
              </Link>
            </div>
            <div className="mt-6 overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-rule)] bg-white">
              <div className="anim-marquee flex w-max gap-3 px-4 py-4">
                {[...featured, ...featured].map((template, index) => (
                  <Link
                    key={`${template.slug}-${index}`}
                    href={`/site-demo/${template.slug}`}
                    className="w-56 shrink-0 overflow-hidden rounded-lg border border-[var(--color-rule)]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={template.previewImage}
                      alt=""
                      className="aspect-[16/10] w-full object-cover object-top"
                    />
                    <div className="px-3 py-2 text-sm font-medium">{template.name}</div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="services" className="mx-auto w-full max-w-6xl px-6 py-10 md:py-12">
          <div className="border-t border-[var(--color-rule)] pt-6">
            <div className="eyebrow">Services at a glance</div>
            <h2 className="display mt-4 text-[clamp(2rem,4vw,3rem)]">Digital presence for doctors.</h2>
            <p className="mt-4 max-w-2xl text-[15px]" style={{ color: 'var(--color-ink-soft)' }}>
              Help patients find your chamber, check consultation hours, and know how to book an appointment. Fees are quoted for the agreed scope.
            </p>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map((service) => (
              <article key={service.title} className="card-clean p-5">
                <div className="typed-label">
                  {service.group} · {service.billing}
                </div>
                <h3 className="display mt-3 text-xl">{service.title}</h3>
                <p className="mt-2 text-sm" style={{ color: 'var(--color-ink-soft)' }}>
                  {service.body}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section id="catalogue" className="mx-auto w-full max-w-6xl px-6 py-10 md:py-12">
          <div className="flex flex-wrap items-end justify-between gap-6 border-t border-[var(--color-rule)] pt-6">
            <div>
              <div className="eyebrow">Index — {templates.length} records</div>
              <h2 className="display mt-4 text-[clamp(2rem,4vw,3rem)]">The catalogue.</h2>
            </div>
            <p className="max-w-sm text-[14px]" style={{ color: 'var(--color-muted)' }}>
              Each card opens the live specialty demo. After sign-in you can apply the same template to your draft site.
            </p>
          </div>
          <div className="mt-6">
            <TemplateCatalogue />
          </div>
        </section>

        <MarketingPlans />

        <section id="process" className="mx-auto w-full max-w-6xl px-6 py-10 md:py-12">
          <div className="border-t border-[var(--color-rule)] pt-6">
            <div className="eyebrow">From draft to published site</div>
            <h2 className="display mt-4 text-[clamp(2rem,4vw,3rem)]">Sign in. Build. Pay. Publish.</h2>
          </div>
          <div className="mt-6 overflow-hidden rounded-[var(--radius-lg)] card-clean">
            {STEPS.map((step, index) => (
              <div
                key={step.t}
                className="grid grid-cols-[110px_1fr_auto] items-baseline gap-6 px-6 py-5 md:px-8"
                style={{ borderTop: index === 0 ? 'none' : '1px solid var(--color-rule)' }}
              >
                <div className="typed-label">{step.d}</div>
                <div>
                  <div className="display text-[1.4rem]" style={{ color: 'var(--color-primary-ink)' }}>
                    {step.t}
                  </div>
                  <div className="mt-1 text-sm" style={{ color: 'var(--color-ink-soft)' }}>
                    {step.n}
                  </div>
                </div>
                <div className="typed-label">{step.days}</div>
              </div>
            ))}
          </div>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
