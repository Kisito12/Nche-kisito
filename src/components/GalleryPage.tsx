import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Calendar,
  ExternalLink,
  Globe,
  Heart,
  Image as ImageIcon,
  MessageSquare,
  Play,
  Search,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import type { Language, MediaCategory, MediaItem } from '../types/studio';
import {
  WHATSAPP_NUMBER,
  buildGalleryItemWhatsAppShareUrl,
  extractDomainLabel,
  filterMediaItems,
  formatFavoritesForInquiry,
  getMediaCategoryLabel,
  sanitizeHttpUrl,
} from '../utils/studioLogic';
import { t } from '../utils/i18n';
import { MediaLightbox } from './MediaLightbox';
import { SpotlightCard } from './ReactivePrimitives';

interface GalleryPageProps {
  media: MediaItem[];
  loading: boolean;
  lang: Language;
  favoriteIds: string[];
  onToggleFavorite: (id: string) => void;
  onClearFavorites: () => void;
  onBookWithFavorites: () => void;
  onBackHome: () => void;
  onGoToBooking: () => void;
}

interface GallerySectionMeta {
  id: MediaCategory;
  kickerEn: string;
  kickerFr: string;
  titleEn: string;
  titleFr: string;
  descEn: string;
  descFr: string;
}

const GALLERY_SECTIONS: GallerySectionMeta[] = [
  {
    id: 'photoshop',
    kickerEn: 'RETOUCHING & COMPOSITES',
    kickerFr: 'RETOUCHE & COMPOSITES',
    titleEn: 'Photoshop',
    titleFr: 'Photoshop',
    descEn: 'Studio beauty retouching, color grading, and creative composites edited by JT Studios.',
    descFr: 'Retouche photo avancée, étalonnage couleur et photomontages réalisés par JT Studios.',
  },
  {
    id: 'banner',
    kickerEn: 'POSTERS & PROMOTIONS',
    kickerFr: 'AFFICHES & VISUELS',
    titleEn: 'Flyers',
    titleFr: 'Flyers',
    descEn: 'Event posters, course flyers, and promotional graphics designed for impact.',
    descFr: 'Affiches événementielles, flyers de formation et visuels promotionnels.',
  },
  {
    id: 'website',
    kickerEn: 'UI/UX & WEB DESIGN',
    kickerFr: 'UI/UX & SITES WEB',
    titleEn: 'Website',
    titleFr: 'Sites Web',
    descEn: 'Custom websites, online stores, and responsive digital interfaces.',
    descFr: 'Sites web sur mesure, boutiques en ligne et interfaces numériques.',
  },
  {
    id: 'photo',
    kickerEn: 'STUDIO & OUTDOOR',
    kickerFr: 'STUDIO & EXTÉRIEUR',
    titleEn: 'Photos',
    titleFr: 'Photos',
    descEn: 'Portrait sessions and event photography coverage.',
    descFr: 'Séances portrait et couverture photographique d’événements.',
  },
  {
    id: 'video',
    kickerEn: 'FILMS & HIGHLIGHTS',
    kickerFr: 'FILMS & RÉSUMÉS',
    titleEn: 'Videos',
    titleFr: 'Vidéos',
    descEn: 'Cinematic event highlights and edited studio reels.',
    descFr: 'Films cinématiques et montages vidéo.',
  },
  {
    id: 'design',
    kickerEn: 'BRANDING & LOGOS',
    kickerFr: 'IDENTITÉ & LOGOS',
    titleEn: 'Designs',
    titleFr: 'Designs',
    descEn: 'Logos and cohesive visual brand identities.',
    descFr: 'Logos et identités visuelles.',
  },
  {
    id: 'portfolio',
    kickerEn: 'CLIENT SHOWCASES',
    kickerFr: 'PORTFOLIOS CLIENTS',
    titleEn: 'Portfolios',
    titleFr: 'Portfolios',
    descEn: 'Tailored personal and creator portfolio websites.',
    descFr: 'Sites portfolios sur mesure pour créateurs et professionnels.',
  },
  {
    id: 'other',
    kickerEn: 'ADDITIONAL WORK',
    kickerFr: 'AUTRES RÉALISATIONS',
    titleEn: 'Other Work',
    titleFr: 'Autres',
    descEn: 'Specialty deliverables and custom studio commissions.',
    descFr: 'Prestations spéciales et commandes sur mesure.',
  },
];

function MediaCard({
  item,
  lang,
  isFavorite,
  onToggleFavorite,
  onOpen,
}: {
  item: MediaItem;
  lang: Language;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onOpen: () => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const safeUrl = sanitizeHttpUrl(item.projectUrl);
  const domain = extractDomainLabel(safeUrl);
  const categoryLabel = getMediaCategoryLabel(item.category, lang);
  const displayTitle = lang === 'fr' && item.titleFr ? item.titleFr : item.title;
  const displayCaption = lang === 'fr' && item.captionFr ? item.captionFr : item.caption;
  const isFullArtwork = item.category === 'banner' || item.category === 'website';
  const isCrestEmblem = item.id === 'seed-design-jt-gold';
  const isGearComposite = item.id === 'seed-ps-bg-4' || item.id === 'seed-photo-bts';

  return (
    <SpotlightCard className="group relative flex flex-col overflow-hidden rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent)]">
      <button
        type="button"
        onClick={onToggleFavorite}
        aria-pressed={isFavorite}
        data-testid={`fav-toggle-${item.id}`}
        aria-label={
          isFavorite
            ? lang === 'fr'
              ? `Retirer ${displayTitle} des favoris`
              : `Remove ${displayTitle} from favorites`
            : lang === 'fr'
              ? `Ajouter ${displayTitle} aux favoris`
              : `Save ${displayTitle} to favorites`
        }
        className={`reactive-btn absolute right-3 top-3 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
          isFavorite
            ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)] shadow-md'
            : 'border-white/25 bg-black/70 text-white hover:border-[var(--accent)] hover:text-[var(--accent)]'
        }`}
      >
        <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
      </button>

      <button
        type="button"
        onClick={onOpen}
        aria-label={`${lang === 'fr' ? 'Ouvrir' : 'Open'} ${displayTitle}`}
        className="flex flex-1 flex-col text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
      >
        <div
          className={`relative aspect-[4/5] w-full overflow-hidden ${
            isFullArtwork ? 'bg-[#090D16]' : isCrestEmblem ? 'bg-black' : 'bg-[var(--bg-elevated)]'
          }`}
        >
          {item.kind === 'video' ? (
            <>
              <video
                src={item.posterUrl ? item.url : `${item.url}#t=0.1`}
                poster={item.posterUrl}
                muted
                playsInline
                preload="metadata"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                onMouseEnter={(e) => {
                  e.currentTarget.play().catch(() => {});
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.pause();
                  e.currentTarget.currentTime = 0;
                }}
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              <span className="pointer-events-none absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-[var(--radius-btn)] bg-black/80 px-2.5 py-1 font-mono text-xs text-white">
                <Play className="h-3.5 w-3.5 fill-current text-[var(--accent)]" />
                {lang === 'fr' ? 'VIDÉO' : 'VIDEO'}
              </span>
            </>
          ) : item.kind === 'link' ? (
            <div className="flex h-full w-full flex-col justify-between bg-[var(--bg-surface)] p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 font-mono text-[11px] uppercase text-[var(--accent)]">
                  <Globe className="h-3.5 w-3.5" />
                  {categoryLabel}
                </span>
                {domain && (
                  <span className="truncate font-mono text-xs text-[var(--text-muted)]">
                    {domain}
                  </span>
                )}
              </div>
              <div className="pb-1">
                <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                  {displayTitle}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {displayCaption}
                </p>
              </div>
            </div>
          ) : !imgFailed ? (
            <>
              <img
                src={item.url}
                alt={displayTitle}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className={`h-full w-full transition-transform duration-300 group-hover:scale-[1.03] ${
                  isFullArtwork
                    ? 'object-contain object-center p-2'
                    : isCrestEmblem
                      ? 'object-contain object-center p-4'
                      : isGearComposite
                        ? 'object-cover object-center'
                        : 'object-cover object-[50%_18%]'
                }`}
              />
              {!isFullArtwork && (
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
              )}
              <span className="pointer-events-none absolute left-4 top-4 rounded-[var(--radius-btn)] bg-black/80 px-2.5 py-1 font-mono text-[11px] uppercase text-white">
                {categoryLabel}
              </span>
            </>
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[var(--bg-surface)] p-6 text-center">
              <ImageIcon className="h-8 w-8 text-[var(--accent)]" />
              <span className="text-sm font-medium text-[var(--text-secondary)]">{displayTitle}</span>
            </div>
          )}

          {item.kind !== 'link' && !isFullArtwork && (
            <div className="absolute inset-x-0 bottom-0 p-4">
              <h3 className="font-display text-base font-semibold text-white">{displayTitle}</h3>
              <p className="mt-1 line-clamp-1 text-xs text-white/80">{displayCaption}</p>
            </div>
          )}
        </div>

        {isFullArtwork && (
          <div className="border-t border-[var(--border-subtle)] px-4 pt-3.5 pb-2">
            <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
              {displayTitle}
            </h3>
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
              {displayCaption}
            </p>
          </div>
        )}
      </button>

      <div
        className={`flex items-center justify-between gap-2 px-4 py-3 text-xs text-[var(--text-secondary)] ${
          isFullArtwork ? '' : 'border-t border-[var(--border-subtle)]'
        }`}
      >
        <span className="truncate">
          {item.clientName} · {categoryLabel}
        </span>
        <div className="flex shrink-0 items-center gap-2.5">
          {safeUrl ? (
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1 font-semibold text-[var(--accent)] hover:underline"
            >
              <span>{lang === 'fr' ? 'Visiter' : 'Visit'}</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          ) : (
            <span className="shrink-0 font-mono text-[var(--text-muted)] tabular-nums">
              {item.sessionDate}
            </span>
          )}
          <a
            href={buildGalleryItemWhatsAppShareUrl(
              item,
              typeof window !== 'undefined' ? window.location.origin : 'https://jtstudios.cm',
              lang
            )}
            target="_blank"
            rel="noopener noreferrer"
            data-testid={`share-wa-${item.id}`}
            title={lang === 'fr' ? 'Partager sur WhatsApp' : 'Share on WhatsApp'}
            aria-label={
              lang === 'fr'
                ? `Partager ${displayTitle} sur WhatsApp`
                : `Share ${displayTitle} on WhatsApp`
            }
            className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[#15803D] hover:text-[#15803D]"
          >
            <Share2 className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </SpotlightCard>
  );
}

export function GalleryPage({
  media,
  loading,
  lang,
  favoriteIds,
  onToggleFavorite,
  onClearFavorites,
  onBookWithFavorites,
  onBackHome,
  onGoToBooking,
}: GalleryPageProps) {
  const [filter, setFilter] = useState<MediaCategory | 'all'>('all');
  const [search, setSearch] = useState('');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [favoritesDrawerOpen, setFavoritesDrawerOpen] = useState(false);

  const isFr = lang === 'fr';
  const favoriteItems = useMemo(
    () => media.filter((item) => item.published && favoriteIds.includes(item.id)),
    [media, favoriteIds]
  );

  useEffect(() => {
    if (!favoritesDrawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFavoritesDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [favoritesDrawerOpen]);

  const filteredMedia = useMemo(
    () => filterMediaItems(media, filter, search, true),
    [media, filter, search]
  );

  const groupedSections = useMemo(() => {
    const sectionsToShow =
      filter === 'all'
        ? GALLERY_SECTIONS
        : GALLERY_SECTIONS.filter((sec) => sec.id === filter);

    return sectionsToShow
      .map((sec) => ({
        meta: sec,
        items: filteredMedia.filter((item) => item.category === sec.id),
      }))
      .filter((group) => group.items.length > 0);
  }, [filteredMedia, filter]);

  const orderedMedia = useMemo(
    () => groupedSections.flatMap((group) => group.items),
    [groupedSections]
  );

  const publishedCounts = useMemo(() => {
    const counts = new Map<MediaCategory, number>();
    for (const item of media) {
      if (item.published) {
        counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
      }
    }
    return counts;
  }, [media]);

  const allCategories: Array<{ id: MediaCategory | 'all'; label: string }> = [
    { id: 'all', label: t(lang, 'filterAll') },
    { id: 'photoshop', label: t(lang, 'filterPhotoshop') },
    { id: 'banner', label: t(lang, 'filterBanner') },
    { id: 'website', label: t(lang, 'filterWebsite') },
    { id: 'photo', label: t(lang, 'filterPhoto') },
    { id: 'video', label: t(lang, 'filterVideo') },
    { id: 'design', label: t(lang, 'filterDesign') },
    { id: 'portfolio', label: t(lang, 'filterPortfolio') },
    { id: 'other', label: t(lang, 'filterOther') },
  ];

  const categories = allCategories.filter(
    (cat) =>
      cat.id === 'all' ||
      cat.id === 'video' ||
      (publishedCounts.get(cat.id) ?? 0) > 0 ||
      filter === cat.id
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-14">
      <button
        type="button"
        onClick={onBackHome}
        className="reactive-btn text-sm font-medium text-[var(--text-muted)] hover:text-[var(--accent)]"
      >
        {t(lang, 'bookingBack')}
      </button>

      <div className="mt-4 flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)] sm:text-4xl">
            {t(lang, 'galleryTitle')}
          </h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)] sm:text-base">
            {t(lang, 'galleryIntro')}
          </p>
        </div>

        <div className="flex w-full flex-col gap-2.5 sm:flex-row sm:items-center md:w-auto">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(lang, 'searchPlaceholder')}
              aria-label={t(lang, 'searchPlaceholder')}
              className="h-10 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] transition-colors focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <button
            type="button"
            data-testid="open-favorites-btn"
            onClick={() => setFavoritesDrawerOpen(true)}
            className={`reactive-btn inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[var(--radius-btn)] border px-4 text-xs font-bold transition-colors ${
              favoriteItems.length > 0
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-contrast)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]'
            }`}
          >
            <Heart className={`h-4 w-4 ${favoriteItems.length > 0 ? 'fill-current' : ''}`} />
            <span>
              {isFr ? 'Favoris' : 'Favorites'} ({favoriteItems.length})
            </span>
          </button>
        </div>
      </div>

      {/* Category Filter Bar */}
      <div
        role="tablist"
        aria-label="Gallery categories"
        className="mt-6 flex flex-wrap items-center gap-1.5 rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 sm:inline-flex"
      >
        {categories.map((cat) => {
          const active = filter === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(cat.id)}
              className={`relative shrink-0 whitespace-nowrap rounded-[var(--radius-btn)] px-3.5 py-2 text-xs font-semibold transition-colors ${
                active
                  ? 'text-[var(--accent-contrast)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="gallery-filter-pill"
                  transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                  className="absolute inset-0 rounded-[var(--radius-btn)] bg-[var(--accent)]"
                />
              )}
              <span className="relative z-10">{cat.label}</span>
            </button>
          );
        })}
      </div>

      {favoriteItems.length > 0 && (
        <div
          data-testid="gallery-favorites-banner"
          className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-[var(--accent)] bg-[var(--accent-soft)] px-4 py-3"
        >
          <div className="flex items-center gap-2.5 text-xs sm:text-sm">
            <Heart className="h-4 w-4 shrink-0 fill-current text-[var(--accent)]" />
            <p className="font-semibold text-[var(--text-primary)]">
              {isFr
                ? `${favoriteItems.length} style${favoriteItems.length > 1 ? 's' : ''} enregistré${favoriteItems.length > 1 ? 's' : ''} dans vos favoris`
                : `${favoriteItems.length} style${favoriteItems.length > 1 ? 's' : ''} saved in your Favorites`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFavoritesDrawerOpen(true)}
              className="reactive-btn inline-flex h-9 items-center rounded-[var(--radius-btn)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              {isFr ? 'Voir la liste' : 'Review List'}
            </button>
            <button
              type="button"
              onClick={onBookWithFavorites}
              data-testid="banner-book-favorites-btn"
              className="reactive-btn inline-flex h-9 items-center rounded-[var(--radius-btn)] bg-[var(--accent)] px-3.5 text-xs font-bold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
            >
              {isFr ? 'Réserver avec ces styles →' : 'Book With Favorites →'}
            </button>
          </div>
        </div>
      )}

      <div className="mt-10" data-testid="studio-gallery">
        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((n) => (
              <div
                key={n}
                className="aspect-[4/5] animate-pulse rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
              />
            ))}
          </div>
        ) : orderedMedia.length === 0 ? (
          <SpotlightCard className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-12 text-center">
            {filter === 'video' ? (
              <Play className="mx-auto h-9 w-9 text-[var(--accent)]" />
            ) : (
              <Calendar className="mx-auto h-9 w-9 text-[var(--accent)]" />
            )}
            <h2 className="mt-4 font-display text-lg font-semibold text-[var(--text-primary)]">
              {filter === 'video'
                ? lang === 'fr'
                  ? 'Aucune vidéo publiée pour le moment'
                  : 'No studio videos published yet'
                : t(lang, 'emptyGalleryTitle')}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-[var(--text-secondary)]">
              {filter === 'video'
                ? lang === 'fr'
                  ? 'Les films d’événements, clips et montages vidéo apparaîtront ici dès leur mise en ligne.'
                  : 'Highlight films, event coverage, and studio reels will appear here as soon as video clips are uploaded.'
                : t(lang, 'emptyGallerySub')}
            </p>
            <button
              type="button"
              onClick={onGoToBooking}
              className="reactive-btn mt-6 inline-flex h-11 items-center justify-center rounded-[var(--radius-btn)] bg-[var(--accent)] px-5 text-sm font-bold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
            >
              {t(lang, 'emptyGalleryBtn')}
            </button>
          </SpotlightCard>
        ) : (
          <div className="space-y-14">
            {groupedSections.map(({ meta, items }) => (
              <section key={meta.id} aria-labelledby={`gallery-sec-${meta.id}`}>
                <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
                  <div>
                    <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
                      {lang === 'fr' ? meta.kickerFr : meta.kickerEn}
                    </p>
                    <h2
                      id={`gallery-sec-${meta.id}`}
                      className="mt-1 font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl"
                    >
                      {lang === 'fr' ? meta.titleFr : meta.titleEn}
                    </h2>
                    <p className="mt-1 text-sm text-[var(--text-secondary)]">
                      {lang === 'fr' ? meta.descFr : meta.descEn}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                      {items.length}{' '}
                      {lang === 'fr'
                        ? items.length === 1
                          ? 'élément'
                          : 'éléments'
                        : items.length === 1
                          ? 'item'
                          : 'items'}
                    </span>
                    {filter === 'all' && (
                      <button
                        type="button"
                        onClick={() => setFilter(meta.id)}
                        className="reactive-btn rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                      >
                        {lang === 'fr' ? 'Filtrer' : 'Focus section'}
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((item) => {
                    const globalIdx = orderedMedia.findIndex((m) => m.id === item.id);
                    return (
                      <MediaCard
                        key={item.id}
                        item={item}
                        lang={lang}
                        isFavorite={favoriteIds.includes(item.id)}
                        onToggleFavorite={() => onToggleFavorite(item.id)}
                        onOpen={() => setLightboxIdx(globalIdx >= 0 ? globalIdx : 0)}
                      />
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>

      <MediaLightbox
        items={orderedMedia}
        activeIndex={lightboxIdx}
        lang={lang}
        favoriteIds={favoriteIds}
        onToggleFavorite={onToggleFavorite}
        onClose={() => setLightboxIdx(null)}
        onSelect={setLightboxIdx}
      />

      {/* Saved Style Favorites Drawer */}
      <AnimatePresence>
        {favoritesDrawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            role="dialog"
            aria-modal="true"
            aria-label={isFr ? 'Vos styles favoris' : 'Your Saved Favorites'}
            data-testid="favorites-drawer"
            className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
            onClick={(e) => {
              if (e.target === e.currentTarget) setFavoritesDrawerOpen(false);
            }}
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="flex h-full w-full max-w-md flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-page)]"
            >
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
                <div className="flex items-center gap-2">
                  <Heart className="h-5 w-5 fill-current text-[var(--accent)]" />
                  <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                    {isFr ? 'Styles Favoris' : 'Saved Style Favorites'} ({favoriteItems.length})
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setFavoritesDrawerOpen(false)}
                  aria-label={isFr ? 'Fermer les favoris' : 'Close favorites drawer'}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-btn)] text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5">
                {favoriteItems.length === 0 ? (
                  <div className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center">
                    <Heart className="mx-auto h-8 w-8 text-[var(--text-muted)]" />
                    <p className="mt-3 font-display text-base font-bold text-[var(--text-primary)]">
                      {isFr ? 'Aucun favori pour le moment' : 'No favorites saved yet'}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {isFr
                        ? 'Appuyez sur le cœur sur vos photos, retouches Photoshop, flyers ou sites web préférés pour les joindre à votre réservation.'
                        : 'Tap the heart button on photos, Photoshop edits, videos, flyers, or websites you like to attach them directly to your booking.'}
                    </p>
                  </div>
                ) : (
                  <ul className="space-y-3">
                    {favoriteItems.map((fav) => {
                      const favTitle = isFr && fav.titleFr ? fav.titleFr : fav.title;
                      const favCat = getMediaCategoryLabel(fav.category, lang);
                      return (
                        <li
                          key={fav.id}
                          className="flex items-center justify-between gap-3 rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-[var(--radius-btn)] bg-[var(--bg-elevated)]">
                              {fav.kind === 'video' ? (
                                <div className="flex h-full w-full items-center justify-center text-[var(--accent)]">
                                  <Play className="h-5 w-5" />
                                </div>
                              ) : fav.kind === 'link' ? (
                                <div className="flex h-full w-full items-center justify-center text-[var(--accent)]">
                                  <Globe className="h-5 w-5" />
                                </div>
                              ) : (
                                <img
                                  src={fav.url}
                                  alt={favTitle}
                                  className="h-full w-full object-cover"
                                />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                                {favTitle}
                              </p>
                              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                                {favCat} · {fav.clientName}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onToggleFavorite(fav.id)}
                            aria-label={`${isFr ? 'Retirer' : 'Remove'} ${favTitle}`}
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-btn)] text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--status-err)]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {favoriteItems.length > 0 && (
                <div className="space-y-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
                  <button
                    type="button"
                    data-testid="drawer-book-favorites-btn"
                    onClick={() => {
                      setFavoritesDrawerOpen(false);
                      onBookWithFavorites();
                    }}
                    className="reactive-btn inline-flex h-11 w-full items-center justify-center rounded-[var(--radius-btn)] bg-[var(--accent)] px-4 text-sm font-bold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
                  >
                    {isFr ? 'Réserver avec ces styles' : 'Book Session With These Styles'}
                  </button>
                  <div className="flex items-center gap-2">
                    <a
                      href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
                        formatFavoritesForInquiry(favoriteItems, lang)
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="reactive-btn inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-[var(--radius-btn)] bg-[#15803D] px-3 text-xs font-bold text-white"
                    >
                      <MessageSquare className="h-4 w-4" />
                      {isFr ? 'Envoyer sur WhatsApp' : 'Send on WhatsApp'}
                    </a>
                    <button
                      type="button"
                      onClick={onClearFavorites}
                      className="inline-flex h-10 shrink-0 items-center justify-center rounded-[var(--radius-btn)] border border-[var(--border-subtle)] px-3 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--status-err)] hover:text-[var(--status-err)]"
                    >
                      {isFr ? 'Tout effacer' : 'Clear All'}
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
