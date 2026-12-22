import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MarketingFooter } from '@/components/marketing/site-footer';
import { MarketingHeader } from '@/components/marketing/site-header';
import { ServicePrices } from '@/components/marketing/service-prices';
import { MARKETING_METADATA } from '@/lib/marketing-metadata';
import { MARKETING_SERVICES } from '@/lib/marketing-services';
import '../../marketing.css';

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return MARKETING_SERVICES.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const service = MARKETING_SERVICES.find((s) => s.slug === slug);
  return service ? { ...MARKETING_METADATA, title: service.title, description: service.summary } : {};
}

function BackLink() {
  return (
    <Link href="/#services" className="btn-ghost">
      <span aria-hidden>←</span> Back to services
    </Link>
  );
}

export default async function ServiceDetailsPage({ params }: Props) {
  const { slug } = await params;
  const service = MARKETING_SERVICES.find((s) => s.slug === slug);
  if (!service) notFound();
  const media = `/marketing/services/${service.slug}`;

  return (
    <div className="ds-marketing">
      <MarketingHeader />
      <main className="mx-auto w-full max-w-7xl px-6 pt-8">
        <BackLink />

        <section className="mt-10 grid items-center gap-10 lg:grid-cols-[1fr_1.15fr] lg:gap-14">
          <div>
            <div className="eyebrow">{service.group} service</div>
            <h1 className="display mt-5 text-[clamp(2.2rem,4.6vw,3.6rem)]">{service.title}</h1>
            <p className="mt-6 max-w-lg text-[17px] leading-relaxed" style={{ color: 'var(--color-ink-soft)' }}>
              {service.intro}
            </p>
          </div>
          <figure>
            <video
              className="service-media"
              controls
              muted
              playsInline
              preload="none"
              poster={`${media}-poster.webp`}
              width={1280}
              height={720}
              aria-label={`Overview video: ${service.title}`}
            >
              <source src={`${media}.mp4`} type="video/mp4" />
            </video>
            <figcaption className="mt-3 text-[13px]" style={{ color: 'var(--color-muted)' }}>
              12-second overview, no sound. Images and video use a sample doctor.
            </figcaption>
          </figure>
        </section>

        <section className="mt-20 md:mt-28">
          <h2 className="display text-[clamp(1.9rem,3.6vw,2.8rem)]">What we do</h2>
          <div className="mt-10 grid gap-10 md:grid-cols-3 md:gap-6">
            {service.steps.map((step, i) => (
              <article key={step.title}>
                <Image
                  src={`${media}-${i + 1}.webp`}
                  alt={step.alt}
                  width={1200}
                  height={900}
                  sizes="(min-width: 768px) 400px, 100vw"
                  className="service-media"
                />
                <h3 className="display mt-5 text-[1.35rem]">{step.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed" style={{ color: 'var(--color-ink-soft)' }}>
                  {step.body}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section className="band-soft mt-20 grid gap-10 px-6 py-12 md:mt-28 md:grid-cols-3 md:px-12">
          {[
            { title: 'What’s included', items: service.included, mark: '✓' },
            { title: 'What we need from you', items: service.needed, mark: '•' },
          ].map((list) => (
            <div key={list.title}>
              <h2 className="display text-[1.5rem]">{list.title}</h2>
              <ul className="mt-5 grid gap-3 text-[15px]">
                {list.items.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span aria-hidden style={{ color: 'var(--color-primary)' }}>{list.mark}</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <h2 className="display mb-5 text-[1.5rem]">Fee</h2>
            <ServicePrices codes={service.offeringCodes} />
          </div>
        </section>

        <section className="mt-16 flex flex-wrap items-center justify-between gap-6">
          <BackLink />
          <div className="flex flex-wrap gap-3">
            <a href="mailto:mahmudul@promiselab.net" className="btn-ghost">
              Email the team
            </a>
            <a href="tel:+8801977276758" className="btn-primary">
              Call 01977276758
            </a>
          </div>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
