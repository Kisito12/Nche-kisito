import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Eye,
  Film,
  Mail,
  MapPin,
  MessageSquare,
  Plus,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  BookingServiceKey,
  HeroSlideConfig,
  Language,
  PackageCatalogOverrides,
  ThemePreset,
} from '../types/studio';
import {
  CUSTOM_SERVICES,
  DEFAULT_HERO_SLIDES,
  ORIGINAL_THEME_PRESET,
  STUDIO_DIRECTIONS,
  STUDIO_TESTIMONIALS,
  WHATSAPP_NUMBER,
  buildQuickContactWhatsAppUrl,
  formatFCFA,
  getActiveHeroSlides,
  getActivePromotionsSummary,
  getCustomServiceStartingPrice,
  getLocalizedAllStudioServices,
  getLocalizedOptionLabel,
  getLocalizedStudioFlyers,
} from '../utils/studioLogic';
import { t } from '../utils/i18n';
import { SpotlightCard } from './ReactivePrimitives';

interface HomePageProps {
  lang: Language;
  themePreset: ThemePreset;
  heroSlides?: HeroSlideConfig[];
  packageOverrides?: PackageCatalogOverrides;
  onResetOriginalTheme: () => void | Promise<void>;
  onGoToBooking: (serviceKey?: BookingServiceKey) => void;
  onGoToAbout: () => void;
}

export function HomePage({
  lang,
  themePreset,
  heroSlides = DEFAULT_HERO_SLIDES,
  packageOverrides = {},
  onResetOriginalTheme,
  onGoToBooking,
  onGoToAbout,
}: HomePageProps) {
  const [contactName, setContactName] = useState('');
  const [contactService, setContactService] = useState('Photo Shoots & Editing');
  const [contactMsg, setContactMsg] = useState('');
  const [contactHint, setContactHint] = useState<string | null>(null);
  const [servicesFlyerOpen, setServicesFlyerOpen] = useState(false);
  const [hoveredLead, setHoveredLead] = useState<'Jacquino' | 'Kisito' | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [heroSlideIdx, setHeroSlideIdx] = useState(0);

  const activeSlides = getActiveHeroSlides(heroSlides);
  const safeSlideIdx = heroSlideIdx % activeSlides.length;

  useEffect(() => {
    if (heroSlideIdx >= activeSlides.length) {
      setHeroSlideIdx(0);
    }
  }, [activeSlides.length, heroSlideIdx]);

  useEffect(() => {
    if (activeSlides.length <= 1) return;
    const timer = window.setInterval(() => {
      setHeroSlideIdx((prev) => (prev + 1) % activeSlides.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [safeSlideIdx, activeSlides.length]);

  useEffect(() => {
    if (!servicesFlyerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setServicesFlyerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [servicesFlyerOpen]);

  const canSendContact = Boolean(contactName.trim() && contactMsg.trim());
  const contactWhatsappUrl = canSendContact
    ? buildQuickContactWhatsAppUrl(contactName, contactService, contactMsg, lang)
    : undefined;

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactMsg.trim()) {
      setContactHint(
        lang === 'fr'
          ? 'Veuillez saisir votre nom et les détails de votre projet avant d’envoyer sur WhatsApp.'
          : 'Please enter your name and project details before sending on WhatsApp.'
      );
      return;
    }
    setContactHint(null);
  };

  const faqs = [
    { q: t(lang, 'faq1Q'), a: t(lang, 'faq1A') },
    { q: t(lang, 'faq2Q'), a: t(lang, 'faq2A') },
    { q: t(lang, 'faq3Q'), a: t(lang, 'faq3A') },
    { q: t(lang, 'faq4Q'), a: t(lang, 'faq4A') },
    { q: t(lang, 'faq5Q'), a: t(lang, 'faq5A') },
  ];

  const heroKickerAccent =
    themePreset === 'midnight-silver'
      ? 'text-sky-300'
      : themePreset === 'minimal-white'
        ? 'text-blue-300'
        : 'text-[#E5BA52]';

  const activeHeroSlide = activeSlides[safeSlideIdx];
  const localizedServices = getLocalizedAllStudioServices(lang);
  const localizedFlyers = getLocalizedStudioFlyers(lang);
  const activePromo = getActivePromotionsSummary(packageOverrides, lang);

  const stripItems: Array<{ label: string; value: string; lead: 'Jacquino' | 'Kisito' }> = [
    { label: t(lang, 'stripPhotoLabel'), value: t(lang, 'stripPhotoValue'), lead: 'Jacquino' },
    { label: t(lang, 'stripVideoLabel'), value: t(lang, 'stripVideoValue'), lead: 'Jacquino' },
    { label: t(lang, 'stripDesignLabel'), value: t(lang, 'stripDesignValue'), lead: 'Kisito' },
    { label: t(lang, 'stripWebLabel'), value: t(lang, 'stripWebValue'), lead: 'Kisito' },
  ];

  return (
    <div id="top">
      {activePromo.hasActivePromo && (
        <div
          data-testid="home-active-promo-banner"
          className="border-b border-[var(--accent)]/40 bg-[var(--bg-elevated)] px-4 py-2.5 sm:px-6"
        >
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--accent)]">
                <Sparkles className="h-3.5 w-3.5" />
                {activePromo.primaryLabel}
              </span>
              {activePromo.maxDiscountPercent > 0 && (
                <span className="font-mono font-bold text-[var(--text-primary)] tabular-nums">
                  -{activePromo.maxDiscountPercent}%
                </span>
              )}
              <span className="text-[var(--text-secondary)]">
                {activePromo.items.map((item) => item.categoryLabel).join(' · ')}
              </span>
            </div>
            <button
              type="button"
              data-testid="home-promo-cta-btn"
              onClick={() => onGoToBooking(activePromo.primaryCategory ?? undefined)}
              className="reactive-btn inline-flex h-8 shrink-0 items-center rounded-[var(--radius-btn)] bg-[var(--accent)] px-3.5 text-xs font-bold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
            >
              {lang === 'fr' ? 'Voir les forfaits en promo' : 'View Promo Packages'}
            </button>
          </div>
        </div>
      )}

      {/* Full-Bleed Hero with Auto-Playing Studio Backdrop Slideshow */}
      <section className="w-full pb-10 lg:pb-14">
        <div
          data-testid="hero-slideshow"
          className="relative flex min-h-[calc(100svh-4rem)] w-full flex-col items-center justify-between overflow-hidden bg-[#090D16] px-4 pb-8 pt-14 text-center sm:px-8 sm:pb-10 sm:pt-16"
        >
          {/* Full-Bleed Studio Backdrop Layers */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            {activeSlides.map((slide, idx) => {
              const isActive = idx === safeSlideIdx;
              return (
                <motion.img
                  key={slide.id}
                  src={slide.src}
                  alt={slide.alt}
                  loading="eager"
                  referrerPolicy="no-referrer"
                  initial={false}
                  animate={{
                    opacity: isActive ? 1 : 0,
                    scale: isActive ? 1.06 : 1.01,
                  }}
                  transition={{
                    opacity: { duration: 1.0, ease: [0.16, 1, 0.3, 1] },
                    scale: { duration: 5.5, ease: 'linear' },
                  }}
                  className="absolute inset-0 h-full w-full object-cover will-change-transform"
                  style={{
                    zIndex: isActive ? 1 : 0,
                    objectPosition: slide.objectPosition ?? '50% 50%',
                  }}
                />
              );
            })}
            {/* Balanced contrast scrim preserving full-bleed photo clarity */}
            <div className="absolute inset-0 z-10 bg-gradient-to-b from-[#090D16]/48 via-[#090D16]/24 to-[#090D16]/76" />
          </div>

          {/* Left / Right Slide Step Controls */}
          <button
            type="button"
            aria-label={lang === 'fr' ? 'Image précédente' : 'Previous slide'}
            onClick={() =>
              setHeroSlideIdx((prev) => (prev - 1 + activeSlides.length) % activeSlides.length)
            }
            className="reactive-btn absolute left-4 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-[#090D16]/45 text-white/90 backdrop-blur-sm hover:border-[#E5BA52] hover:text-[#E5BA52] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5BA52] md:inline-flex"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label={lang === 'fr' ? 'Image suivante' : 'Next slide'}
            onClick={() => setHeroSlideIdx((prev) => (prev + 1) % activeSlides.length)}
            className="reactive-btn absolute right-4 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-[#090D16]/45 text-white/90 backdrop-blur-sm hover:border-[#E5BA52] hover:text-[#E5BA52] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5BA52] md:inline-flex"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          {/* Centered Hero Copy & CTAs */}
          <div className="relative z-20 mx-auto my-auto max-w-3xl py-6">
            <p
              className={`font-mono text-xs font-semibold uppercase tracking-[0.18em] ${heroKickerAccent}`}
            >
              {t(lang, 'heroKicker')}
            </p>
            <h1
              className="mt-4 font-display text-4xl font-bold leading-[1.08] tracking-tight text-white drop-shadow-[0_2px_18px_rgba(0,0,0,0.55)] sm:text-5xl lg:text-[60px]"
              style={{ textWrap: 'balance' }}
            >
              {t(lang, 'heroTitle')}
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-100/90 sm:text-lg">
              {t(lang, 'heroLead')}
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => onGoToBooking()}
                className="reactive-btn inline-flex h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-[var(--radius-btn)] bg-[var(--accent)] px-6 text-sm font-bold text-[var(--accent-contrast)] shadow-lg hover:bg-[var(--accent-hover)]"
              >
                {t(lang, 'heroPrimaryCta')}
              </button>
              <button
                type="button"
                onClick={onGoToAbout}
                className="reactive-btn inline-flex h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-[var(--radius-btn)] border border-white/35 bg-white/10 px-6 text-sm font-semibold text-white backdrop-blur-sm hover:border-[#E5BA52] hover:bg-white/15"
              >
                {t(lang, 'heroSecondaryCta')}
              </button>
            </div>
          </div>

          {/* Subtle Scene Selector Controls Anchored Near Bottom */}
          <div className="relative z-20 mt-6 flex flex-col items-center gap-2">
            <div
              className="flex flex-wrap items-center justify-center gap-1.5"
              role="group"
              aria-label="Hero backdrop scenes"
            >
              {activeSlides.map((slide, idx) => {
                const isActive = idx === safeSlideIdx;
                const sceneTitle = lang === 'fr' ? slide.labelFr : slide.labelEn;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    aria-label={`Show scene ${idx + 1}: ${sceneTitle}`}
                    aria-pressed={isActive}
                    onClick={() => setHeroSlideIdx(idx)}
                    className="group px-0.5 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5BA52]"
                  >
                    <span
                      className={`block h-1.5 rounded-sm transition-all duration-300 ${
                        isActive
                          ? 'w-8 bg-[#E5BA52]'
                          : 'w-4 bg-white/35 group-hover:bg-white/65'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-slate-200/90 tabular-nums">
              {String(safeSlideIdx + 1).padStart(2, '0')} /{' '}
              {String(activeSlides.length).padStart(2, '0')} ·{' '}
              {lang === 'fr' ? activeHeroSlide.labelFr : activeHeroSlide.labelEn}
            </p>
          </div>
        </div>

        {/* Hairline-divided 4-column studio strip */}
        <div className="mx-auto mt-10 max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-2 border-y border-[var(--border-subtle)] py-6 md:grid-cols-4 md:divide-x md:divide-[var(--border-subtle)]">
            {stripItems.map((item, idx) => {
              const dimmed = hoveredLead !== null && hoveredLead !== item.lead;
              const highlighted = hoveredLead === item.lead;
              return (
                <div
                  key={item.label}
                  className={`transition-opacity duration-200 ${
                    idx === 0
                      ? 'pr-4 md:px-6 md:first:pl-0'
                      : idx === 1
                        ? 'pl-4 md:px-6'
                        : idx === 2
                          ? 'mt-4 pr-4 md:mt-0 md:px-6'
                          : 'mt-4 pl-4 md:mt-0 md:px-6 md:last:pr-0'
                  } ${dimmed ? 'opacity-45' : 'opacity-100'}`}
                >
                  <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
                    {item.label}
                  </p>
                  <p
                    className={`mt-1.5 font-display text-base font-bold transition-colors duration-150 ${
                      highlighted ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {item.value}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">Lead · {item.lead}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Complete Studio Services Directory + Services Flyer */}
      <motion.section
        id="all-services"
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12 sm:px-6"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
              {lang === 'fr' ? 'Capturer · Créer · Monter · Inspirer' : 'Capture · Create · Edit · Inspire'}
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
              {t(lang, 'allServicesTitle')}
            </h2>
            <p className="mt-2 text-sm text-[var(--text-secondary)] sm:text-base">
              {t(lang, 'allServicesIntro')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setServicesFlyerOpen(true)}
            className="reactive-btn inline-flex h-10 shrink-0 items-center gap-2 rounded-[var(--radius-btn)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <Eye className="h-4 w-4 text-[var(--accent)]" />
            {t(lang, 'allServicesFlyerBtn')}
          </button>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          {/* Photography & Videography Columns + Editing & Specialty */}
          <div className="space-y-6 lg:col-span-8">
            <div className="grid gap-5 md:grid-cols-2">
              <SpotlightCard className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
                <div className="flex items-center gap-2.5">
                  <Camera className="h-5 w-5 text-[var(--accent)]" />
                  <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                    {t(lang, 'allServicesPhotoTitle')}
                  </h3>
                </div>
                <ul className="mt-4 space-y-2 border-t border-[var(--border-subtle)] pt-4 text-sm text-[var(--text-secondary)]">
                  {localizedServices.photography.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </SpotlightCard>

              <SpotlightCard className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
                <div className="flex items-center gap-2.5">
                  <Film className="h-5 w-5 text-[var(--accent)]" />
                  <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                    {t(lang, 'allServicesVideoTitle')}
                  </h3>
                </div>
                <ul className="mt-4 space-y-2 border-t border-[var(--border-subtle)] pt-4 text-sm text-[var(--text-secondary)]">
                  {localizedServices.videography.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </SpotlightCard>
            </div>

            <div className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
              <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                {t(lang, 'allServicesEditingTitle')}
              </h3>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                {localizedServices.editing.map((ed) => (
                  <div
                    key={ed.title}
                    className="reactive-card rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4"
                  >
                    <p className="text-sm font-semibold text-[var(--text-primary)]">{ed.title}</p>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">{ed.detail}</p>
                  </div>
                ))}
              </div>

              <h3 className="mt-6 font-display text-base font-bold text-[var(--text-primary)]">
                {t(lang, 'allServicesSpecialtyTitle')}
              </h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {localizedServices.specialty.map((sp) => (
                  <div
                    key={sp.title}
                    className="reactive-card rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5"
                  >
                    <p className="text-xs font-bold text-[var(--accent)]">{sp.title}</p>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">{sp.detail}</p>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
                <p className="font-mono text-xs text-[var(--text-secondary)] tabular-nums">
                  {(() => {
                    const flyerRate = formatFCFA(
                      getCustomServiceStartingPrice('Banner & flyer design', packageOverrides),
                      lang
                    );
                    const logoRate = formatFCFA(
                      getCustomServiceStartingPrice('Logo design', packageOverrides),
                      lang
                    );
                    const portfolioRate = formatFCFA(
                      getCustomServiceStartingPrice('Website & client portfolio', packageOverrides),
                      lang
                    );
                    const websiteRate = formatFCFA(
                      getCustomServiceStartingPrice('The full brand package', packageOverrides),
                      lang
                    );
                    return lang === 'fr'
                      ? `Tarifs Design & Web · Bannières/Flyers ${flyerRate} · Logo ${logoRate} · Portfolio ${portfolioRate} · Site Web ${websiteRate}`
                      : `Design & Web Rates · Banners/Flyers ${flyerRate} · Logo ${logoRate} · Portfolio ${portfolioRate} · Website ${websiteRate}`;
                  })()}
                </p>
                <button
                  type="button"
                  onClick={() => onGoToBooking('design')}
                  className="reactive-btn inline-flex shrink-0 items-center gap-1.5 text-xs font-bold text-[var(--accent)] hover:underline"
                >
                  <span>
                    {lang === 'fr' ? 'Voir les formules Design & Web' : 'View Design & Web Packages'}
                  </span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            </div>
          </div>

          {/* Official Services Flyer Card */}
          <div className="lg:col-span-4">
            <SpotlightCard className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <button
                type="button"
                onClick={() => setServicesFlyerOpen(true)}
                className="group relative aspect-[11/12] w-full overflow-hidden bg-[#090D16] text-left"
                aria-label={t(lang, 'flyerCardViewBtn')}
              >
                <img
                  src={localizedFlyers.services.url}
                  alt={localizedFlyers.services.title}
                  className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </button>
              <div className="space-y-3 p-5">
                <div>
                  <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                    {t(lang, 'flyerCardTitle')}
                  </h3>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    {t(lang, 'flyerCardDesc')}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setServicesFlyerOpen(true)}
                    className="reactive-btn inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-[var(--radius-btn)] bg-[var(--accent)] px-4 text-xs font-bold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    {t(lang, 'flyerCardViewBtn')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onGoToBooking()}
                    className="reactive-btn inline-flex h-10 items-center justify-center rounded-[var(--radius-btn)] border border-[var(--border-strong)] px-4 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    {t(lang, 'flyerCardBookBtn')}
                  </button>
                </div>
              </div>
            </SpotlightCard>
          </div>
        </div>
      </motion.section>

      {/* Two Specialists. One Studio. Overview (Jack & Ghost) */}
      <motion.section
        id="team-overview"
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="mx-auto max-w-6xl px-4 py-8 sm:px-6"
      >
        <div className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[0_18px_48px_-24px_rgba(37,99,235,0.35)] sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                {t(lang, 'teamKicker')}
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-[var(--text-primary)]">
                {t(lang, 'teamTitle')}
              </h2>
            </div>
            <button
              type="button"
              onClick={onGoToAbout}
              className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent)] hover:underline"
            >
              <span>{t(lang, 'teamAboutLink')}</span>
              <span
                aria-hidden="true"
                className="transition-transform duration-150 group-hover:translate-x-1"
              >
                →
              </span>
            </button>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <SpotlightCard
              onMouseEnter={() => setHoveredLead('Jacquino')}
              onMouseLeave={() => setHoveredLead(null)}
              className={`rounded-[var(--radius-btn)] border transition-colors duration-150 ${
                hoveredLead === 'Jacquino'
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
              }`}
            >
              <button
                type="button"
                onFocus={() => setHoveredLead('Jacquino')}
                onBlur={() => setHoveredLead(null)}
                onClick={onGoToAbout}
                className="w-full p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
                    {t(lang, 'jackName')}
                  </h3>
                  <span className="font-mono text-xs font-medium text-[var(--accent)]">
                    {t(lang, 'teamPhotoVideoBadge')}
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-[var(--text-secondary)]">{t(lang, 'jackRole')}</p>
              </button>
            </SpotlightCard>

            <SpotlightCard
              onMouseEnter={() => setHoveredLead('Kisito')}
              onMouseLeave={() => setHoveredLead(null)}
              className={`rounded-[var(--radius-btn)] border transition-colors duration-150 ${
                hoveredLead === 'Kisito'
                  ? 'border-[var(--accent-blue)] bg-[var(--accent-blue-soft)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
              }`}
            >
              <button
                type="button"
                onFocus={() => setHoveredLead('Kisito')}
                onBlur={() => setHoveredLead(null)}
                onClick={onGoToAbout}
                className="w-full p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
                    {t(lang, 'ghostName')}
                  </h3>
                  <span className="font-mono text-xs font-medium text-[var(--accent-blue)]">
                    {t(lang, 'teamWebDesignBadge')}
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-[var(--text-secondary)]">{t(lang, 'ghostRole')}</p>
              </button>
            </SpotlightCard>
          </div>
        </div>
      </motion.section>

      {/* Client Testimonials */}
      <motion.section
        id="testimonials"
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12 sm:px-6"
      >
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
            {t(lang, 'testimonialsKicker')}
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            {t(lang, 'testimonialsTitle')}
          </h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)] sm:text-base">
            {t(lang, 'testimonialsIntro')}
          </p>
        </div>

        <div className="mt-7 grid gap-5 md:grid-cols-3">
          {STUDIO_TESTIMONIALS.map((item) => (
            <SpotlightCard
              key={item.id}
              className="flex flex-col justify-between rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
            >
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                  {lang === 'fr' ? item.serviceFr : item.serviceEn}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-[var(--text-primary)]">
                  “{lang === 'fr' ? item.quoteFr : item.quoteEn}”
                </p>
              </div>

              <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
                <p className="font-display text-sm font-bold text-[var(--text-primary)]">
                  {item.clientName}
                </p>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  {lang === 'fr' ? item.roleFr : item.roleEn}
                </p>
                <p className="mt-1.5 font-mono text-[11px] text-[var(--text-muted)]">
                  {lang === 'fr' ? item.outcomeFr : item.outcomeEn}
                </p>
              </div>
            </SpotlightCard>
          ))}
        </div>
      </motion.section>

      {/* FAQ */}
      <motion.section
        id="faq"
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="mx-auto max-w-6xl px-4 py-12 sm:px-6"
      >
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
              {t(lang, 'faqTitle')}
            </h2>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">{t(lang, 'faqIntro')}</p>
          </div>

          <div className="space-y-3 lg:col-span-8">
            {faqs.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className={`rounded-[var(--radius-card)] border bg-[var(--bg-surface)] transition-colors duration-150 ${
                    isOpen ? 'border-[var(--accent)]' : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[var(--text-primary)] sm:text-base"
                  >
                    <span>{item.q}</span>
                    <motion.span
                      animate={{ rotate: isOpen ? 45 : 0 }}
                      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                      className="shrink-0 text-[var(--accent)]"
                    >
                      <Plus className="h-4 w-4" />
                    </motion.span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <p className="px-5 pb-4 text-sm leading-relaxed text-[var(--text-secondary)]">
                          {item.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </motion.section>

      {/* Contact */}
      <motion.section
        id="contact"
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:pb-16"
      >
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8 lg:col-span-7">
            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              {t(lang, 'contactTitle')}
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">{t(lang, 'contactIntro')}</p>

            <form onSubmit={handleContactSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="c-name"
                  className="block text-xs font-semibold text-[var(--text-secondary)]"
                >
                  {t(lang, 'contactName')}
                </label>
                <input
                  id="c-name"
                  type="text"
                  required
                  value={contactName}
                  onChange={(e) => {
                    setContactName(e.target.value);
                    if (contactHint) setContactHint(null);
                  }}
                  placeholder="Marie N."
                  className="mt-1.5 h-11 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] transition-colors focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="c-service"
                  className="block text-xs font-semibold text-[var(--text-secondary)]"
                >
                  {t(lang, 'contactNeed')}
                </label>
                <select
                  id="c-service"
                  value={contactService}
                  onChange={(e) => setContactService(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--text-primary)] transition-colors focus:border-[var(--accent)] focus:outline-none"
                >
                  <option value="Photo Shoots & Editing">
                    {lang === 'fr' ? 'Séances Photo & Retouche' : 'Photo Shoots & Editing'}
                  </option>
                  <option value="Event / Birthday Coverage">
                    {lang === 'fr' ? 'Couverture Événement / Anniversaire' : 'Event / Birthday Coverage'}
                  </option>
                  <option value="Marriage / Wedding Coverage">
                    {lang === 'fr' ? 'Couverture Mariage' : 'Marriage / Wedding Coverage'}
                  </option>
                  {CUSTOM_SERVICES.map((svc) => {
                    const startPrice = getCustomServiceStartingPrice(svc, packageOverrides);
                    const labelText = getLocalizedOptionLabel(svc, lang);
                    return (
                      <option key={svc} value={svc}>
                        {startPrice > 0
                          ? `${labelText} (${lang === 'fr' ? 'Dès ' : 'From '}${formatFCFA(startPrice, lang)})`
                          : labelText}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label
                  htmlFor="c-msg"
                  className="block text-xs font-semibold text-[var(--text-secondary)]"
                >
                  {t(lang, 'contactMessage')}
                </label>
                <textarea
                  id="c-msg"
                  rows={4}
                  required
                  value={contactMsg}
                  onChange={(e) => {
                    setContactMsg(e.target.value);
                    if (contactHint) setContactHint(null);
                  }}
                  placeholder={t(lang, 'contactMessagePlaceholder')}
                  className="mt-1.5 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] transition-colors focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              {contactHint && (
                <p role="alert" className="text-xs font-medium text-[var(--status-err)]">
                  {contactHint}
                </p>
              )}

              <div className="pt-1">
                {contactWhatsappUrl ? (
                  <a
                    data-testid="contact-whatsapp-btn"
                    href={contactWhatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="reactive-btn inline-flex h-11 items-center justify-center gap-2 rounded-[var(--radius-btn)] bg-[var(--accent)] px-5 text-sm font-bold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
                  >
                    <MessageSquare className="h-4 w-4" />
                    <span>{t(lang, 'contactSend')}</span>
                  </a>
                ) : (
                  <button
                    type="submit"
                    data-testid="contact-whatsapp-btn"
                    className="reactive-btn inline-flex h-11 items-center justify-center gap-2 rounded-[var(--radius-btn)] bg-[var(--accent)] px-5 text-sm font-bold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
                  >
                    <MessageSquare className="h-4 w-4" />
                    <span>{t(lang, 'contactSend')}</span>
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="flex flex-col justify-between gap-4 lg:col-span-5">
            <SpotlightCard className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              <div className="flex items-start gap-3.5">
                <MessageSquare className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
                <div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    {t(lang, 'contactWhatsappLabel')}
                  </p>
                  <a
                    href={`https://wa.me/${WHATSAPP_NUMBER}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 block font-mono text-sm font-medium text-[var(--accent)] hover:underline tabular-nums"
                  >
                    +237 650 241 568
                  </a>
                  <p className="mt-1 font-mono text-xs text-[var(--text-secondary)] tabular-nums">
                    {lang === 'fr' ? 'Appels / WhatsApp' : 'WhatsApp / Calls'}: 652 913 854 · 651
                    947 176 · 687 570 495
                  </p>
                </div>
              </div>
            </SpotlightCard>

            <SpotlightCard className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              <div className="flex items-start gap-3.5">
                <Mail className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
                <div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    {t(lang, 'contactEmailLabel')}
                  </p>
                  <a
                    href="mailto:gemohjacquino639@gmail.com"
                    className="mt-1 block break-all text-sm font-medium text-[var(--accent)] hover:underline"
                  >
                    gemohjacquino639@gmail.com
                  </a>
                </div>
              </div>
            </SpotlightCard>

            <SpotlightCard className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              <div className="flex items-start gap-3.5">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
                <div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    {t(lang, 'contactLocationTitle')}
                  </p>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">
                    {t(lang, 'contactLocation')}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                    {lang === 'fr' ? STUDIO_DIRECTIONS.landmarkFr : STUDIO_DIRECTIONS.landmarkEn}
                  </p>
                  <a
                    href={STUDIO_DIRECTIONS.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)] hover:underline"
                  >
                    <span>{t(lang, 'openDirectionsBtn')}</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </SpotlightCard>

            <SpotlightCard className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              <div className="flex items-start gap-3.5">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
                <div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    {t(lang, 'contactHoursTitle')}
                  </p>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">
                    {t(lang, 'contactHours')}
                  </p>
                </div>
              </div>
            </SpotlightCard>
          </div>
        </div>

        {/* Website UI Template Reset Bar on Home Page */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-4">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
              {lang === 'fr' ? 'Apparence du site' : 'Website UI Template'}
            </p>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)] sm:text-sm">
              {themePreset === ORIGINAL_THEME_PRESET
                ? lang === 'fr'
                  ? 'Le modèle original JT Studios (Bleu Royal & Or) est actif.'
                  : 'Original JT Studios website template (Royal Blue & Gold) is currently active.'
                : lang === 'fr'
                  ? 'Un autre modèle visuel est actif. Vous pouvez rétablir le thème original ici.'
                  : 'A custom UI template is active. Reset anytime to restore the original Royal Blue & Gold look.'}
            </p>
          </div>
          <button
            type="button"
            data-testid="home-reset-theme-btn"
            disabled={themePreset === ORIGINAL_THEME_PRESET}
            onClick={() => onResetOriginalTheme()}
            className={`reactive-btn inline-flex h-10 shrink-0 items-center gap-2 rounded-[var(--radius-btn)] border px-4 text-xs font-bold transition-colors ${
              themePreset === ORIGINAL_THEME_PRESET
                ? 'cursor-default border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                : 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]'
            }`}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>
              {themePreset === ORIGINAL_THEME_PRESET
                ? lang === 'fr'
                  ? 'Modèle Original Actif'
                  : 'Original UI Active'
                : lang === 'fr'
                  ? 'Rétablir le modèle original'
                  : 'Reset to Original UI'}
            </span>
          </button>
        </div>
      </motion.section>

      <AnimatePresence>
        {servicesFlyerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-label={localizedFlyers.services.title}
            onClick={() => setServicesFlyerOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="relative max-h-[90vh] max-w-2xl overflow-hidden rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-page)]"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setServicesFlyerOpen(false)}
                aria-label="Close services flyer preview"
                className="reactive-btn absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-btn)] bg-black/75 text-white hover:bg-black"
              >
                <X className="h-4 w-4" />
              </button>
              <img
                src={localizedFlyers.services.url}
                alt={localizedFlyers.services.title}
                className="max-h-[85vh] w-auto object-contain"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
