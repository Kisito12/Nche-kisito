import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Download, ExternalLink, Globe, Heart, Share2, X } from 'lucide-react';
import type { Language, MediaItem } from '../types/studio';
import {
  buildGalleryItemWhatsAppShareUrl,
  extractDomainLabel,
  getMediaCategoryLabel,
  sanitizeHttpUrl,
} from '../utils/studioLogic';

interface MediaLightboxProps {
  items: MediaItem[];
  activeIndex: number | null;
  lang?: Language;
  favoriteIds?: string[];
  onToggleFavorite?: (id: string) => void;
  onClose: () => void;
  onSelect: (index: number) => void;
}

export function MediaLightbox({
  items,
  activeIndex,
  lang = 'en',
  favoriteIds = [],
  onToggleFavorite,
  onClose,
  onSelect,
}: MediaLightboxProps) {
  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') onSelect((activeIndex - 1 + items.length) % items.length);
      if (e.key === 'ArrowRight') onSelect((activeIndex + 1) % items.length);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, items.length, onClose, onSelect]);

  const item = activeIndex !== null ? items[activeIndex] : undefined;
  const safeUrl = item ? sanitizeHttpUrl(item.projectUrl) : undefined;
  const domain = extractDomainLabel(safeUrl);
  const categoryLabel = item ? getMediaCategoryLabel(item.category, lang) : '';
  const displayTitle = item ? (lang === 'fr' && item.titleFr ? item.titleFr : item.title) : '';
  const displayCaption = item
    ? lang === 'fr' && item.captionFr
      ? item.captionFr
      : item.caption
    : '';

  return (
    <AnimatePresence>
      {item && activeIndex !== null && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          role="dialog"
          aria-modal="true"
          aria-label={displayTitle}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'fr' ? 'Fermer l’aperçu' : 'Close media viewer'}
            className="reactive-btn absolute right-4 top-4 inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <X className="h-5 w-5" />
          </button>

          {items.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => onSelect((activeIndex - 1 + items.length) % items.length)}
                aria-label={lang === 'fr' ? 'Élément précédent' : 'Previous media item'}
                className="reactive-btn absolute left-3 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => onSelect((activeIndex + 1) % items.length)}
                aria-label={lang === 'fr' ? 'Élément suivant' : 'Next media item'}
                className="reactive-btn absolute right-3 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}

          <motion.div
            key={item.id}
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="flex max-h-[90vh] w-full max-w-5xl flex-col items-center gap-4 px-10"
          >
            {item.kind === 'video' ? (
              <video
                key={item.url}
                src={item.url}
                poster={item.posterUrl}
                controls
                autoPlay
                playsInline
                className="max-h-[72vh] w-auto rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-black"
              />
            ) : item.kind === 'link' ? (
              <div className="flex w-full max-w-2xl flex-col items-center justify-center rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Globe className="h-7 w-7" />
                </div>
                <p className="mt-4 font-mono text-xs uppercase tracking-wider text-[var(--accent)]">
                  {categoryLabel}
                </p>
                {domain && <p className="mt-1 font-mono text-sm text-[var(--text-muted)]">{domain}</p>}
                {safeUrl && (
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="reactive-btn mt-6 inline-flex h-11 items-center gap-2 rounded-[var(--radius-btn)] bg-[var(--accent)] px-5 text-sm font-bold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
                  >
                    <span>{lang === 'fr' ? 'Ouvrir le projet' : 'Open Live Project'}</span>
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
              </div>
            ) : (
              <img
                src={item.url}
                alt={displayTitle}
                referrerPolicy="no-referrer"
                className="max-h-[72vh] w-auto rounded-[var(--radius-card)] border border-[var(--border-subtle)] object-contain"
              />
            )}

            <div className="w-full max-w-2xl text-center">
              <h3 className="font-display text-lg font-semibold text-white">{displayTitle}</h3>
              <p className="mt-1 text-sm text-white/75">{displayCaption}</p>
              <div className="mt-2 flex flex-wrap items-center justify-center gap-3 font-mono text-xs text-white/60 tabular-nums">
                <span>
                  {item.clientName} · {categoryLabel.toUpperCase()} · {item.sessionDate}
                </span>
                {safeUrl && item.kind !== 'link' && (
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-sans font-semibold text-amber-400 hover:underline"
                  >
                    <span>{lang === 'fr' ? 'Ouvrir le lien' : 'Open Live Link'}</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                {item.kind !== 'link' && item.url && (
                  <a
                    href={item.url}
                    download
                    className="inline-flex items-center gap-1 font-sans font-semibold text-white/90 hover:text-[var(--accent)] hover:underline"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{lang === 'fr' ? 'Télécharger' : 'Download'}</span>
                  </a>
                )}
                <a
                  href={buildGalleryItemWhatsAppShareUrl(
                    item,
                    typeof window !== 'undefined' ? window.location.origin : 'https://jtstudios.cm',
                    lang
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-[var(--radius-btn)] border border-[#15803D] bg-[#15803D]/90 px-2.5 py-1 font-sans font-semibold text-white hover:bg-[#15803D]"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>{lang === 'fr' ? 'Partager sur WhatsApp' : 'Share on WhatsApp'}</span>
                </a>
                {onToggleFavorite && (
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(item.id)}
                    aria-pressed={favoriteIds.includes(item.id)}
                    className={`inline-flex items-center gap-1 rounded-[var(--radius-btn)] border px-2.5 py-1 font-sans font-semibold transition-colors ${
                      favoriteIds.includes(item.id)
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]'
                        : 'border-white/25 bg-white/10 text-white hover:border-[var(--accent)] hover:text-[var(--accent)]'
                    }`}
                  >
                    <Heart
                      className={`h-3.5 w-3.5 ${favoriteIds.includes(item.id) ? 'fill-current' : ''}`}
                    />
                    <span>
                      {favoriteIds.includes(item.id)
                        ? lang === 'fr'
                          ? 'Dans les favoris'
                          : 'Saved Favorite'
                        : lang === 'fr'
                          ? 'Ajouter aux favoris'
                          : 'Save to Favorites'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
