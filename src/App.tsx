import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { CheckCircle2, X } from 'lucide-react';
import { AboutPage } from './components/AboutPage';
import { BookingView } from './components/BookingView';
import { ClientPortalPage } from './components/ClientPortalPage';
import { DashboardView } from './components/DashboardView';
import { GalleryPage } from './components/GalleryPage';
import { HomePage } from './components/HomePage';
import { type ActiveRoute, Navbar } from './components/Navbar';
import type {
  BookingRecord,
  BookingServiceKey,
  HeroSlideConfig,
  Language,
  MediaItem,
  PackageCatalogOverrides,
  ThemePreset,
} from './types/studio';
import {
  DEFAULT_HERO_SLIDES,
  DEFAULT_SEED_MEDIA,
  ORIGINAL_THEME_PRESET,
  getHashForRoute,
  loadStoredFavoriteIds,
  loadStoredHeroSlides,
  parseDeliveryBookingIdFromLocation,
  parseRouteFromLocation,
  saveStoredFavoriteIds,
  saveStoredHeroSlides,
  toggleFavoriteId,
} from './utils/studioLogic';

function getCurrentRoute(): ActiveRoute {
  return parseRouteFromLocation(window.location.pathname, window.location.hash);
}

export default function App() {
  const [route, setRoute] = useState<ActiveRoute>(() => getCurrentRoute());
  const [deliveryBookingId, setDeliveryBookingId] = useState<string | null>(() =>
    parseDeliveryBookingIdFromLocation(window.location.pathname, window.location.hash)
  );
  const [lang, setLang] = useState<Language>('en');
  const [media, setMedia] = useState<MediaItem[]>(DEFAULT_SEED_MEDIA);
  const [busyDates, setBusyDates] = useState<string[]>([]);
  const [themePreset, setThemePreset] = useState<ThemePreset>(ORIGINAL_THEME_PRESET);
  const [heroSlides, setHeroSlides] = useState<HeroSlideConfig[]>(() => loadStoredHeroSlides());
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => loadStoredFavoriteIds());
  const [pendingBookingsCount, setPendingBookingsCount] = useState(0);
  const [packageOverrides, setPackageOverrides] = useState<PackageCatalogOverrides>({});
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [bookingPreset, setBookingPreset] = useState<BookingServiceKey | undefined>(undefined);
  const [trackedBookingId, setTrackedBookingId] = useState<string | null>(() => {
    try {
      const id = sessionStorage.getItem('jt_last_booking_id');
      return id && id.startsWith('bk-') ? id : null;
    } catch {
      return null;
    }
  });
  const [liveConfirmedToast, setLiveConfirmedToast] = useState<BookingRecord | null>(null);
  const prevTrackedStatusRef = useRef<string | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', themePreset);
  }, [themePreset]);

  useEffect(() => {
    const hash = getHashForRoute(route, deliveryBookingId);
    const fullUrl = hash
      ? `${window.location.origin}/${hash}`
      : `${window.location.origin}/`;

    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', fullUrl);

    const ogUrl = document.querySelector('meta[property="og:url"]');
    if (ogUrl) {
      ogUrl.setAttribute('content', fullUrl);
    }
  }, [route, deliveryBookingId]);

  const loadPublicStudio = useCallback(async () => {
    try {
      const res = await fetch('/api/public/studio');
      if (!res.ok) return;
      const json = (await res.json()) as {
        media?: MediaItem[];
        busyDates?: string[];
        themePreset?: ThemePreset;
        pendingBookingsCount?: number;
        packageOverrides?: PackageCatalogOverrides;
      };
      if (Array.isArray(json.media) && json.media.length > 0) {
        setMedia(json.media);
      }
      if (Array.isArray(json.busyDates)) {
        setBusyDates(json.busyDates);
      }
      if (json.themePreset) {
        setThemePreset(json.themePreset);
      }
      if (typeof json.pendingBookingsCount === 'number') {
        setPendingBookingsCount(json.pendingBookingsCount);
      }
      if (json.packageOverrides && typeof json.packageOverrides === 'object') {
        setPackageOverrides(json.packageOverrides);
      }
    } catch {
      // Keep built-in studio showcase media if backend is unavailable
    } finally {
      setLoading(false);
    }
  }, []);

  const handleResetOriginalTheme = useCallback(async () => {
    setThemePreset(ORIGINAL_THEME_PRESET);
    if (adminToken) {
      try {
        await fetch('/api/admin/theme', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({ themePreset: ORIGINAL_THEME_PRESET }),
        });
      } catch {
        // Keep local reset active even if network fails
      }
    }
  }, [adminToken]);

  useEffect(() => {
    loadPublicStudio();
    const timer = window.setInterval(loadPublicStudio, 60000);

    const publicEvents = new EventSource('/api/public/events');
    const onBookingsChanged = (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data) as { pendingBookingsCount?: number };
        if (typeof data.pendingBookingsCount === 'number') {
          setPendingBookingsCount(data.pendingBookingsCount);
        }
      } catch {
        // Ignore malformed event
      }
    };
    const onPackagesChanged = (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data) as { packageOverrides?: PackageCatalogOverrides };
        if (data.packageOverrides && typeof data.packageOverrides === 'object') {
          setPackageOverrides(data.packageOverrides);
        }
      } catch {
        // Ignore malformed event
      }
    };
    publicEvents.addEventListener('bookings:changed', onBookingsChanged as EventListener);
    publicEvents.addEventListener('packages:changed', onPackagesChanged as EventListener);

    return () => {
      window.clearInterval(timer);
      publicEvents.removeEventListener('bookings:changed', onBookingsChanged as EventListener);
      publicEvents.removeEventListener('packages:changed', onPackagesChanged as EventListener);
      publicEvents.close();
    };
  }, [loadPublicStudio]);

  useEffect(() => {
    prevTrackedStatusRef.current = null;
    if (!trackedBookingId || !trackedBookingId.startsWith('bk-')) {
      return;
    }
    const bookingEvents = new EventSource(
      `/api/bookings/${encodeURIComponent(trackedBookingId)}/events`
    );
    const onUpdated = (event: MessageEvent) => {
      try {
        const payload = JSON.parse(event.data) as { booking?: BookingRecord };
        const next = payload.booking;
        if (!next) return;
        const prevStatus = prevTrackedStatusRef.current;
        prevTrackedStatusRef.current = next.status;
        if (prevStatus === 'pending' && next.status !== 'pending') {
          setLiveConfirmedToast(next);
        }
      } catch {
        // Ignore malformed event
      }
    };
    const onExpired = () => {
      try {
        sessionStorage.removeItem('jt_last_booking_id');
      } catch {
        // ignore
      }
      prevTrackedStatusRef.current = null;
      setTrackedBookingId(null);
      setLiveConfirmedToast(null);
    };

    bookingEvents.addEventListener('booking:updated', onUpdated as EventListener);
    bookingEvents.addEventListener('booking:expired', onExpired);
    return () => {
      bookingEvents.removeEventListener('booking:updated', onUpdated as EventListener);
      bookingEvents.removeEventListener('booking:expired', onExpired);
      bookingEvents.close();
    };
  }, [trackedBookingId]);

  useEffect(() => {
    const syncFromUrl = () => {
      setRoute(getCurrentRoute());
      setDeliveryBookingId(
        parseDeliveryBookingIdFromLocation(window.location.pathname, window.location.hash)
      );
    };
    window.addEventListener('popstate', syncFromUrl);
    window.addEventListener('hashchange', syncFromUrl);
    return () => {
      window.removeEventListener('popstate', syncFromUrl);
      window.removeEventListener('hashchange', syncFromUrl);
    };
  }, []);

  const handleNavigate = (
    targetRoute: ActiveRoute,
    servicePreset?: BookingServiceKey,
    targetBookingId?: string | null
  ) => {
    const nextBookingId = targetRoute === 'delivery' ? targetBookingId ?? deliveryBookingId : null;
    const nextHash = getHashForRoute(targetRoute, nextBookingId);
    const targetUrl = nextHash ? `/${nextHash}` : '/';
    if (`${window.location.pathname}${window.location.hash}` !== targetUrl) {
      window.history.pushState(null, '', targetUrl);
    }
    if (targetRoute === 'booking') {
      setBookingPreset(servicePreset);
    }
    if (targetRoute === 'delivery' && nextBookingId) {
      setDeliveryBookingId(nextBookingId);
    }
    setRoute(targetRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleHeroSlidesChanged = useCallback((nextSlides: HeroSlideConfig[]) => {
    setHeroSlides(nextSlides);
    return saveStoredHeroSlides(nextSlides);
  }, []);

  const handleResetHeroSlides = useCallback(() => {
    const defaults = DEFAULT_HERO_SLIDES.map((s) => ({ ...s }));
    setHeroSlides(defaults);
    saveStoredHeroSlides(defaults);
  }, []);

  const handleToggleFavorite = useCallback((id: string) => {
    setFavoriteIds((prev) => {
      const next = toggleFavoriteId(prev, id);
      saveStoredFavoriteIds(next);
      return next;
    });
  }, []);

  const handleClearFavorites = useCallback(() => {
    setFavoriteIds([]);
    saveStoredFavoriteIds([]);
  }, []);

  const favoriteItems = media.filter((item) => item.published && favoriteIds.includes(item.id));

  const isSidebarLayout = themePreset === 'midnight-silver';

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)] ${
          isSidebarLayout ? 'flex flex-col md:flex-row' : 'flex flex-col'
        }`}
      >
        <Navbar
          route={route}
          lang={lang}
          isSidebarLayout={isSidebarLayout}
          pendingBookingsCount={pendingBookingsCount}
          onNavigate={(r) => handleNavigate(r)}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <main className="flex-1">
            <AnimatePresence mode="wait">
              <motion.div
                key={route}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              >
                {route === 'home' && (
                  <HomePage
                    lang={lang}
                    themePreset={themePreset}
                    heroSlides={heroSlides}
                    packageOverrides={packageOverrides}
                    onResetOriginalTheme={handleResetOriginalTheme}
                    onGoToBooking={(svc) => handleNavigate('booking', svc)}
                    onGoToAbout={() => handleNavigate('about')}
                  />
                )}

                {route === 'about' && (
                  <AboutPage
                    lang={lang}
                    packageOverrides={packageOverrides}
                    onBackHome={() => handleNavigate('home')}
                    onGoToBooking={(svc) => handleNavigate('booking', svc)}
                    onGoToGallery={() => handleNavigate('gallery')}
                  />
                )}

                {route === 'gallery' && (
                  <GalleryPage
                    media={media}
                    loading={loading}
                    lang={lang}
                    favoriteIds={favoriteIds}
                    onToggleFavorite={handleToggleFavorite}
                    onClearFavorites={handleClearFavorites}
                    onBookWithFavorites={() => handleNavigate('booking')}
                    onBackHome={() => handleNavigate('home')}
                    onGoToBooking={() => handleNavigate('booking')}
                  />
                )}

                {route === 'booking' && (
                  <BookingView
                    busyDates={busyDates}
                    lang={lang}
                    initialServiceKey={bookingPreset}
                    packageOverrides={packageOverrides}
                    favoriteItems={favoriteItems}
                    onRemoveFavorite={handleToggleFavorite}
                    onClearFavorites={handleClearFavorites}
                    onBookingSubmitted={(createdId?: string) => {
                      if (createdId && createdId.startsWith('bk-')) {
                        setTrackedBookingId(createdId);
                      }
                      setLiveConfirmedToast(null);
                      return loadPublicStudio();
                    }}
                    onBookingCleared={() => {
                      setTrackedBookingId(null);
                      setLiveConfirmedToast(null);
                    }}
                    onOpenDeliveryPortal={(id) => handleNavigate('delivery', undefined, id)}
                    onBackHome={() => handleNavigate('home')}
                  />
                )}

                {route === 'delivery' && (
                  <ClientPortalPage
                    bookingId={deliveryBookingId}
                    lang={lang}
                    onSelectBookingId={(nextId) => handleNavigate('delivery', undefined, nextId)}
                    onBackHome={() => handleNavigate('home')}
                    onGoToBooking={() => handleNavigate('booking')}
                  />
                )}

                {route === 'admin' && (
                  <DashboardView
                    token={adminToken}
                    onTokenChange={setAdminToken}
                    themePreset={themePreset}
                    onThemeChanged={(nextTheme) => setThemePreset(nextTheme)}
                    heroSlides={heroSlides}
                    onHeroSlidesChanged={handleHeroSlidesChanged}
                    onResetHeroSlides={handleResetHeroSlides}
                    packageOverrides={packageOverrides}
                    onPackagesUpdated={async (next) => {
                      setPackageOverrides(next);
                      await loadPublicStudio();
                    }}
                    onMediaUpdated={loadPublicStudio}
                    onGoToGallery={() => handleNavigate('gallery')}
                    onGoToPackages={() => handleNavigate('booking', 'design')}
                    onGoHome={() => handleNavigate('home')}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>

          <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-page)] py-10">
            <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-4 sm:flex-row sm:px-6">
              <div className="flex items-center gap-3">
                <img
                  src="/assets/aistudio/IMG_0613_f56d3dfc.JPG"
                  alt="JT Studios logo"
                  referrerPolicy="no-referrer"
                  className="h-10 w-10 shrink-0 rounded-full border border-[var(--accent)]/60 bg-black object-cover object-center"
                />
                <div>
                  <p className="font-display text-sm font-bold tracking-[0.12em] text-[var(--text-primary)]">
                    JT<span className="text-[var(--accent)]">.</span>STUDIOS
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                    {lang === 'fr'
                      ? 'Photo · Vidéo · Bannières · Sites Web · Yaoundé'
                      : 'Photo · Video · Banners · Websites · Yaoundé'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-5 text-xs text-[var(--text-secondary)]">
                <a
                  href="https://www.instagram.com/jt_studio639?gwpx=Ym5iejNkYjdhZ2V1&utm_source=qr"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-[var(--accent)]"
                >
                  Instagram
                </a>
                <a
                  href="https://www.facebook.com/share/1CfedQ93aM/?mibextid=wwXIfr"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-[var(--accent)]"
                >
                  Facebook
                </a>
                <a
                  href="https://www.tiktok.com/@jt_studio639?_r=1&_t=ZS-9Bs7igQqqav"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-[var(--accent)]"
                >
                  TikTok
                </a>
                <button
                  type="button"
                  onClick={() => handleNavigate('admin')}
                  className="transition-colors hover:text-[var(--accent)]"
                >
                  {lang === 'fr' ? 'Espace Studio' : 'Studio Admin'}
                </button>
                {themePreset !== ORIGINAL_THEME_PRESET && (
                  <button
                    type="button"
                    data-testid="footer-reset-theme-btn"
                    onClick={handleResetOriginalTheme}
                    className="rounded-[var(--radius-btn)] border border-[var(--accent)] px-2.5 py-1 text-xs font-semibold text-[var(--accent)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--accent-contrast)]"
                  >
                    {lang === 'fr' ? 'Réinitialiser le thème' : 'Reset UI Theme'}
                  </button>
                )}

                <div className="inline-flex items-center rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5">
                  <button
                    type="button"
                    onClick={() => setLang('en')}
                    className={`reactive-btn rounded-[var(--radius-btn)] px-2.5 py-1 text-xs font-semibold ${
                      lang === 'en'
                        ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => setLang('fr')}
                    className={`reactive-btn rounded-[var(--radius-btn)] px-2.5 py-1 text-xs font-semibold ${
                      lang === 'fr'
                        ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    FR
                  </button>
                </div>
              </div>
            </div>
          </footer>
        </div>

        <AnimatePresence>
          {liveConfirmedToast && route !== 'booking' && route !== 'admin' && route !== 'delivery' && (
            <motion.div
              data-testid="live-booking-confirmed-toast"
              role="status"
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.96 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="fixed bottom-4 right-4 z-50 w-[min(92vw,360px)] rounded-[var(--radius-card)] border border-[var(--status-ok)] bg-[var(--bg-elevated)] p-4 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-ok)]" />
                  <div>
                    <p className="font-display text-sm font-bold text-[var(--text-primary)]">
                      {lang === 'fr'
                        ? 'Séance confirmée par JT Studios !'
                        : 'Session Confirmed by JT Studios!'}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      {liveConfirmedToast.serviceLabel}
                      {liveConfirmedToast.packageName ? ` — ${liveConfirmedToast.packageName}` : ''}
                      {' · '}
                      <span className="font-mono tabular-nums">{liveConfirmedToast.date}</span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Dismiss confirmation notification"
                  onClick={() => setLiveConfirmedToast(null)}
                  className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setLiveConfirmedToast(null);
                    handleNavigate('booking');
                  }}
                  className="reactive-btn rounded-[var(--radius-btn)] bg-[var(--status-ok)] px-3 py-1.5 text-xs font-bold text-black hover:opacity-90"
                >
                  {lang === 'fr' ? 'Voir les détails' : 'View Confirmation'}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
