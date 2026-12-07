import { ArrowRight, Camera, Check, Code2, Film, Globe, Layers, PenTool } from 'lucide-react';
import type { BookingServiceKey, Language, PackageCatalogOverrides } from '../types/studio';
import { t } from '../utils/i18n';
import { formatFCFA, getCustomServiceStartingPrice } from '../utils/studioLogic';
import { SpotlightCard } from './ReactivePrimitives';

interface AboutPageProps {
  lang: Language;
  packageOverrides?: PackageCatalogOverrides;
  onBackHome: () => void;
  onGoToBooking: (serviceKey?: BookingServiceKey) => void;
  onGoToGallery: () => void;
}

export function AboutPage({
  lang,
  packageOverrides = {},
  onBackHome,
  onGoToBooking,
  onGoToGallery,
}: AboutPageProps) {
  const jackTasks =
    lang === 'fr'
      ? [
          'Séances photo en studio et en extérieur',
          'Retouche photo et traitement des couleurs',
          'Tournage vidéo d’événements et promos',
          'Montage vidéo, synchronisation audio et films',
        ]
      : [
          'Studio & outdoor photo shoots',
          'Photo editing & color retouching',
          'Video shooting for events & promos',
          'Video editing, sound sync & highlight films',
        ];

  const ghostTasks =
    lang === 'fr'
      ? [
          'Développement et mise en ligne de sites web',
          'Création de portfolios sur mesure pour clients',
          'Création de bannières, flyers et affiches',
          'Création de logos et identité visuelle',
        ]
      : [
          'Website development & deployment',
          'Building custom portfolios for clients',
          'Creating banners, event flyers & posters',
          'Logo design & visual brand identity',
        ];

  const services: Array<{
    icon: typeof Camera;
    title: string;
    desc: string;
    priceLabel: string;
    owner: 'Jacquino' | 'Kisito';
    bookingKey: BookingServiceKey;
  }> = [
    {
      icon: Camera,
      title: t(lang, 'svcPhotoTitle'),
      desc: t(lang, 'svcPhotoDesc'),
      priceLabel: lang === 'fr' ? 'Dès 25 000 FCFA' : 'From 25,000 FCFA',
      owner: 'Jacquino',
      bookingKey: 'photo',
    },
    {
      icon: Film,
      title: t(lang, 'svcVideoTitle'),
      desc: t(lang, 'svcVideoDesc'),
      priceLabel: lang === 'fr' ? 'Dès 35 000 FCFA' : 'From 35,000 FCFA',
      owner: 'Jacquino',
      bookingKey: 'video',
    },
    {
      icon: PenTool,
      title: t(lang, 'svcLogoTitle'),
      desc: t(lang, 'svcLogoDesc'),
      priceLabel: `${lang === 'fr' ? 'Dès ' : 'From '}${formatFCFA(
        getCustomServiceStartingPrice('Logo design', packageOverrides),
        lang
      )}`,
      owner: 'Kisito',
      bookingKey: 'design',
    },
    {
      icon: Layers,
      title: t(lang, 'svcFlyerTitle'),
      desc: t(lang, 'svcFlyerDesc'),
      priceLabel: `${lang === 'fr' ? 'Dès ' : 'From '}${formatFCFA(
        getCustomServiceStartingPrice('Banner & flyer design', packageOverrides),
        lang
      )}`,
      owner: 'Kisito',
      bookingKey: 'design',
    },
    {
      icon: Globe,
      title: t(lang, 'svcWebTitle'),
      desc: t(lang, 'svcWebDesc'),
      priceLabel:
        lang === 'fr'
          ? `Portfolios ${formatFCFA(
              getCustomServiceStartingPrice('Website & client portfolio', packageOverrides),
              lang
            ).replace(' FCFA', '')} · Sites ${formatFCFA(
              getCustomServiceStartingPrice('The full brand package', packageOverrides),
              lang
            )}`
          : `Portfolios ${formatFCFA(
              getCustomServiceStartingPrice('Website & client portfolio', packageOverrides),
              lang
            ).replace(' FCFA', '')} · Sites ${formatFCFA(
              getCustomServiceStartingPrice('The full brand package', packageOverrides),
              lang
            )}`,
      owner: 'Kisito',
      bookingKey: 'design',
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-14">
      <button
        type="button"
        onClick={onBackHome}
        className="reactive-btn text-sm font-medium text-[var(--text-muted)] hover:text-[var(--accent)]"
      >
        {t(lang, 'bookingBack')}
      </button>

      {/* Header */}
      <div className="mt-5 max-w-3xl">
        <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
          {t(lang, 'aboutKicker')}
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold text-[var(--text-primary)] sm:text-5xl">
          {t(lang, 'aboutTitle')}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
          {t(lang, 'aboutIntro')}
        </p>
      </div>

      {/* Role Split: Jack vs Ghost */}
      <section className="mt-12">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            {t(lang, 'aboutWhoTitle')}
          </h2>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">{t(lang, 'aboutWhoSub')}</p>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {/* Jack Card */}
          <SpotlightCard className="flex flex-col justify-between rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8">
            <div>
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-[var(--accent)] bg-[var(--bg-elevated)] font-display text-xl font-bold text-[var(--accent)]">
                  J
                </div>
                <div>
                  <h3 className="font-display text-2xl font-bold text-[var(--text-primary)]">
                    {t(lang, 'jackName')}
                  </h3>
                  <p className="text-sm font-medium text-[var(--accent)]">{t(lang, 'jackRole')}</p>
                </div>
              </div>

              <p className="mt-5 text-sm leading-relaxed text-[var(--text-secondary)]">
                {t(lang, 'jackBio')}
              </p>

              <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  <Camera className="h-4 w-4 text-[var(--accent)]" />
                  <span>{t(lang, 'aboutResponsibilities')}</span>
                </p>
                <ul className="mt-3 space-y-2.5 text-sm text-[var(--text-primary)]">
                  {jackTasks.map((task) => (
                    <li key={task} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                      <span>{task}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </SpotlightCard>

          {/* Kisito Card */}
          <SpotlightCard className="flex flex-col justify-between rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8">
            <div>
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--accent-blue-soft)] font-display text-xl font-bold text-[var(--accent-blue)]">
                  K
                </div>
                <div>
                  <h3 className="font-display text-2xl font-bold text-[var(--text-primary)]">
                    {t(lang, 'ghostName')}
                  </h3>
                  <p className="text-sm font-medium text-[var(--accent-blue)]">
                    {t(lang, 'ghostRole')}
                  </p>
                </div>
              </div>

              <p className="mt-5 text-sm leading-relaxed text-[var(--text-secondary)]">
                {t(lang, 'ghostBio')}
              </p>

              <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  <Code2 className="h-4 w-4 text-[var(--accent-blue)]" />
                  <span>{t(lang, 'aboutResponsibilities')}</span>
                </p>
                <ul className="mt-3 space-y-2.5 text-sm text-[var(--text-primary)]">
                  {ghostTasks.map((task) => (
                    <li key={task} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                      <span>{task}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </SpotlightCard>
        </div>
      </section>

      {/* What We Do */}
      <section id="services" className="mt-14">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            {t(lang, 'servicesTitle')}
          </h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)] sm:text-base">
            {t(lang, 'servicesIntro')}
          </p>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {services.map((svc) => {
            const Icon = svc.icon;
            return (
              <SpotlightCard
                key={svc.title}
                className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent)]"
              >
                <button
                  type="button"
                  onClick={() => onGoToBooking(svc.bookingKey)}
                  className="group flex h-full w-full flex-col justify-between p-5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                >
                  <div>
                    <Icon className="h-5 w-5 text-[var(--accent)] transition-transform duration-200 group-hover:scale-110" />
                    <h3 className="mt-4 font-display text-base font-bold text-[var(--text-primary)]">
                      {svc.title}
                    </h3>
                    <p className="mt-1 font-mono text-xs font-bold text-[var(--accent)] tabular-nums">
                      {svc.priceLabel}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {svc.desc}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 font-mono text-xs text-[var(--text-muted)]">
                    <span>
                      {lang === 'fr' ? 'Responsable' : 'Lead'} · {svc.owner}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-[var(--accent)] opacity-0 transition-all duration-150 group-hover:translate-x-0.5 group-hover:opacity-100" />
                  </div>
                </button>
              </SpotlightCard>
            );
          })}
        </div>
      </section>

      {/* Why One Studio Team */}
      <SpotlightCard className="mt-10 rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
              {t(lang, 'aboutWhyTitle')}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              {t(lang, 'aboutWhyText')}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onGoToBooking()}
              className="reactive-btn inline-flex h-11 shrink-0 items-center justify-center rounded-[var(--radius-btn)] bg-[var(--accent)] px-5 text-sm font-bold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
            >
              {t(lang, 'navBookCta')}
            </button>
            <button
              type="button"
              onClick={onGoToGallery}
              className="reactive-btn inline-flex h-11 shrink-0 items-center justify-center rounded-[var(--radius-btn)] border border-[var(--border-strong)] bg-transparent px-5 text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              {t(lang, 'navGallery')}
            </button>
          </div>
        </div>
      </SpotlightCard>
    </div>
  );
}
