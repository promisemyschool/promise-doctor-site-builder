import Link from 'next/link';
import { Button } from '@/components/ui/button';

const SPECIALTIES = [
  { slug: 'cardiology-01', name: 'Cardiology', image: '/templates/cardiology/portrait.webp?v=20261219' },
  { slug: 'dermatology-02', name: 'Dermatology editorial', image: '/templates/dermatology/portrait.webp?v=20261219' },
  { slug: 'pediatrics-03', name: 'Pediatrics centered', image: '/templates/pediatrics/portrait.webp?v=20261219' },
  { slug: 'gynecology-04', name: 'Gynecology atelier', image: '/templates/gynecology/portrait.webp?v=20261219' },
  { slug: 'orthopedic-05', name: 'Orthopedics ledger', image: '/templates/orthopedic/portrait.webp?v=20261219' },
  { slug: 'medicine-06', name: 'Medicine clinic', image: '/templates/medicine/portrait.webp?v=20261219' },
] as const;

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#fffefa] text-[#112f42]">
      <header className="mx-auto flex min-h-[88px] w-[min(1160px,90%)] items-center justify-between">
        <div className="flex items-center gap-3 text-xl font-bold">
          <span className="grid h-11 w-11 place-items-center rounded-[14px] bg-[#00766b] text-white">
            ♥
          </span>
          DoctorSite
        </div>
        <div className="flex items-center gap-3">
          <Link href="/login" className="text-sm font-medium hover:text-[#00766b]">
            Sign in
          </Link>
          <Link href="/register">
            <Button className="rounded-xl bg-[#00766b] hover:bg-[#00665c]">
              Start free
            </Button>
          </Link>
        </div>
      </header>

      <main>
        <section className="bg-[radial-gradient(ellipse_at_84%_80%,#c0eee4,transparent_49%),linear-gradient(110deg,#f3faf9,#e0f6f2)]">
          <div className="mx-auto grid w-[min(1160px,90%)] items-center gap-10 py-16 md:grid-cols-[53%_47%]">
            <div>
              <p className="inline-flex rounded-full bg-[#d6f2ea] px-4 py-1 text-sm font-semibold text-[#00766b]">
                Bilingual doctor websites
              </p>
              <h1 className="mt-4 text-4xl font-bold leading-tight md:text-6xl">
                A clinic website patients can actually use.
              </h1>
              <p className="mt-4 max-w-xl text-lg leading-8 text-[#49616e]">
                Publish a specialist site with chambers, visiting hours, Bangla and
                English, and appointment requests — without hiring an agency.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/register">
                  <Button size="lg" className="rounded-xl bg-[#00766b] hover:bg-[#00665c]">
                    Create your website
                  </Button>
                </Link>
                <Link href="/site-demo/cardiology-01">
                  <Button size="lg" variant="outline" className="rounded-xl">
                    View cardiology demo
                  </Button>
                </Link>
              </div>
            </div>
            <div className="relative mx-auto w-[86%] max-w-md">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/templates/cardiology/portrait.webp?v=20261219"
                alt="Example cardiologist portrait"
                width={720}
                height={686}
                className="aspect-[1.05] w-full rounded-[50%_50%_24px_24px] object-cover object-top shadow-[0_20px_50px_#155d5814]"
              />
            </div>
          </div>
        </section>

        <section className="mx-auto w-[min(1160px,90%)] py-16">
          <h2 className="text-3xl font-bold">Specialty templates</h2>
          <p className="mt-2 max-w-2xl text-[#49616e]">
            Each specialty has six professional layouts, from portrait-led clinic pages to editorial, minimal, and full-bleed designs.
          </p>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {SPECIALTIES.map((item) => (
              <Link
                key={item.slug}
                href={`/site-demo/${item.slug}`}
                className="overflow-hidden rounded-[22px] border border-[#d7e6e4] bg-white shadow-[0_5px_24px_#12374206]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.image}
                  alt={`${item.name} template portrait`}
                  width={480}
                  height={320}
                  className="aspect-[4/3] w-full object-cover object-top"
                  loading="lazy"
                />
                <div className="p-4">
                  <h3 className="text-lg font-semibold">{item.name}</h3>
                  <p className="mt-1 text-sm text-[#00766b]">Open demo</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
