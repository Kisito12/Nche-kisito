import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Lock, Menu, X } from 'lucide-react';
import type { Language } from '../types/studio';
import { t } from '../utils/i18n';
import { ScrollProgressBar } from './ReactivePrimitives';

export type ActiveRoute = 'home' | 'about' | 'gallery' | 'booking' | 'admin' | 'delivery';

interface NavbarProps {
  route: ActiveRoute;
  lang: Language;
  isSidebarLayout?: boolean;
  pendingBookingsCount?: number;
  onNavigate: (route: ActiveRoute) => void;
}

export function Navbar({
  route,
  lang,
  isSidebarLayout = false,
  pendingBookingsCount = 0,
  onNavigate,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleNavClick = (targetRoute: ActiveRoute) => {
    setMobileOpen(false);
    onNavigate(targetRoute);
  };

  const navItems: Array<{ id: ActiveRoute; label: string }> = [
    { id: 'home', label: t(lang, 'navHome') },
    { id: 'about', label: t(lang, 'navAbout') },
    { id: 'gallery', label: t(lang, 'navGallery') },
    { id: 'booking', label: t(lang, 'navPackages') },
  ];
  const adminLabel = lang === 'fr' ? 'Tableau de bord' : 'Dashboard';

  if (isSidebarLayout) {
    return (
      <>
        {/* Desktop left rail */}
        <aside className="hidden w-60 shrink-0 flex-col justify-between border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 md:flex">
          <div>
            <button
              type="button"
              onClick={() => handleNavClick('home')}
              className="reactive-btn inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap font-display text-lg font-extrabold tracking-[0.14em] text-[var(--text-primary)] hover:text-[var(--accent)]"
            >
              <img
                src="/assets/aistudio/IMG_0613_f56d3dfc.JPG"
                alt="JT Studios emblem"
                referrerPolicy="no-referrer"
                className="h-9 w-9 shrink-0 rounded-full border border-[var(--accent)]/60 bg-black object-cover object-center shadow-sm"
              />
              <span>
                JT<span className="text-[var(--accent)]">.</span>STUDIOS
              </span>
            </button>

            <nav aria-label="Primary navigation" className="mt-10 flex flex-col gap-1.5">
              {navItems.map((item) => {
                const isActive = route === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => handleNavClick(item.id)}
                    className={`reactive-btn rounded-[var(--radius-btn)] border-l-2 px-3 py-2.5 text-left text-sm font-medium ${
                      isActive
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="space-y-2.5">
            {route === 'admin' ? (
              <button
                type="button"
                onClick={() => handleNavClick('home')}
                className="reactive-btn inline-flex h-10 w-full items-center justify-center rounded-[var(--radius-btn)] border border-[var(--border-strong)] px-4 text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                {t(lang, 'navBackPublic')}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleNavClick('booking')}
                  className="reactive-btn inline-flex h-10 w-full items-center justify-center rounded-[var(--radius-btn)] border border-[var(--accent)] bg-transparent px-4 text-sm font-semibold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-contrast)]"
                >
                  {t(lang, 'navBookCta')}
                </button>
                <button
                  type="button"
                  data-testid="nav-admin-btn"
                  onClick={() => handleNavClick('admin')}
                  className="reactive-btn inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>{adminLabel}</span>
                  {pendingBookingsCount > 0 && (
                    <span
                      data-testid="nav-pending-badge"
                      className="inline-flex min-w-5 items-center justify-center rounded-sm bg-[var(--accent)] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--accent-contrast)] tabular-nums"
                    >
                      {pendingBookingsCount}
                    </span>
                  )}
                </button>
              </>
            )}
          </div>
        </aside>

        {/* Mobile top header */}
        <header
          className={`sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-header)] backdrop-blur-md transition-shadow duration-200 md:hidden ${
            scrolled ? 'shadow-[0_8px_24px_-12px_rgba(0,0,0,0.45)]' : ''
          }`}
        >
          <div className="flex h-16 items-center justify-between px-4">
            <button
              type="button"
              onClick={() => handleNavClick('home')}
              className="inline-flex items-center gap-2.5 font-display text-lg font-extrabold tracking-[0.14em] text-[var(--text-primary)]"
            >
              <img
                src="/assets/aistudio/IMG_0613_f56d3dfc.JPG"
                alt="JT Studios emblem"
                referrerPolicy="no-referrer"
                className="h-8 w-8 shrink-0 rounded-full border border-[var(--accent)]/60 bg-black object-cover object-center"
              />
              <span>
                JT<span className="text-[var(--accent)]">.</span>STUDIOS
              </span>
            </button>
            <button
              type="button"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((prev) => !prev)}
              className="reactive-btn inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
          <AnimatePresence>
            {mobileOpen && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="border-t border-[var(--border-subtle)] bg-[var(--bg-page)] px-4 py-4"
              >
                <div className="flex flex-col gap-2">
                  {navItems.map((item) => {
                    const isActive = route === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-current={isActive ? 'page' : undefined}
                        onClick={() => handleNavClick(item.id)}
                        className={`flex h-11 items-center rounded-[var(--radius-btn)] px-3 text-left text-sm font-medium transition-colors ${
                          isActive
                            ? 'bg-[var(--bg-surface)] text-[var(--accent)]'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => handleNavClick('booking')}
                    className="reactive-btn mt-2 flex h-11 items-center justify-center rounded-[var(--radius-btn)] bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-contrast)]"
                  >
                    {t(lang, 'navBookCta')}
                  </button>
                  <button
                    type="button"
                    data-testid="mobile-nav-admin-btn"
                    onClick={() => handleNavClick('admin')}
                    className="reactive-btn flex h-11 items-center justify-center gap-2 rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--text-primary)]"
                  >
                    <Lock className="h-4 w-4" />
                    <span>{adminLabel}</span>
                    {pendingBookingsCount > 0 && (
                      <span
                        data-testid="mobile-nav-pending-badge"
                        className="inline-flex min-w-5 items-center justify-center rounded-sm bg-[var(--accent)] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--accent-contrast)] tabular-nums"
                      >
                        {pendingBookingsCount}
                      </span>
                    )}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <ScrollProgressBar />
        </header>
      </>
    );
  }

  return (
    <header
      className={`sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-header)] backdrop-blur-md transition-shadow duration-200 ${
        scrolled ? 'shadow-[0_10px_28px_-14px_rgba(0,0,0,0.55)]' : ''
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
        {/* Zone 1: Round Studio Logo & Wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="reactive-btn inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap font-display text-lg font-extrabold tracking-[0.12em] text-[var(--text-primary)] hover:text-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]"
        >
          <img
            src="/assets/aistudio/IMG_0613_f56d3dfc.JPG"
            alt="JT Studios emblem"
            referrerPolicy="no-referrer"
            className="h-9 w-9 shrink-0 rounded-full border border-[var(--accent)]/60 bg-black object-cover object-center shadow-sm sm:h-10 sm:w-10"
          />
          <span>
            JT<span className="text-[var(--accent)]">.</span>STUDIOS
          </span>
        </button>

        {/* Zone 2: 4 concise single-line public page links */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-7 md:flex">
          {navItems.map((item) => {
            const isActive = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => handleNavClick(item.id)}
                className={`relative shrink-0 whitespace-nowrap py-1.5 text-sm font-medium transition-colors duration-150 ${
                  isActive
                    ? 'text-[var(--accent)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.label}
                {isActive && (
                  <motion.span
                    layoutId="nav-active-underline"
                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-[var(--accent)]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Primary CTA & Dashboard */}
        <div className="flex shrink-0 items-center gap-2.5">
          {route === 'admin' ? (
            <button
              type="button"
              onClick={() => handleNavClick('home')}
              className="reactive-btn hidden shrink-0 whitespace-nowrap rounded-[var(--radius-btn)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] md:inline-flex"
            >
              {t(lang, 'navBackPublic')}
            </button>
          ) : (
            <>
              <button
                type="button"
                data-testid="nav-admin-btn"
                onClick={() => handleNavClick('admin')}
                className="reactive-btn hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] md:inline-flex"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>{adminLabel}</span>
                {pendingBookingsCount > 0 && (
                  <span
                    data-testid="nav-pending-badge"
                    className="inline-flex min-w-5 items-center justify-center rounded-sm bg-[var(--accent)] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--accent-contrast)] tabular-nums"
                  >
                    {pendingBookingsCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('booking')}
                className="reactive-btn hidden shrink-0 whitespace-nowrap rounded-[var(--radius-btn)] bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] md:inline-flex"
              >
                {t(lang, 'navBookCta')}
              </button>
            </>
          )}

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="reactive-btn inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="border-t border-[var(--border-subtle)] bg-[var(--bg-page)] px-4 py-4 md:hidden"
          >
            <div className="flex flex-col gap-2">
              {navItems.map((item) => {
                const isActive = route === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => handleNavClick(item.id)}
                    className={`flex h-11 items-center rounded-[var(--radius-btn)] px-3 text-left text-sm font-medium transition-colors hover:bg-[var(--bg-surface)] ${
                      isActive
                        ? 'bg-[var(--bg-surface)] text-[var(--accent)] hover:text-[var(--accent)]'
                        : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => handleNavClick('booking')}
                className="reactive-btn mt-2 flex h-11 items-center justify-center rounded-[var(--radius-btn)] bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-contrast)]"
              >
                {t(lang, 'navBookCta')}
              </button>
              <button
                type="button"
                data-testid="mobile-nav-admin-btn"
                onClick={() => handleNavClick('admin')}
                className="reactive-btn flex h-11 items-center justify-center gap-2 rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--text-primary)]"
              >
                <Lock className="h-4 w-4" />
                <span>{adminLabel}</span>
                {pendingBookingsCount > 0 && (
                  <span
                    data-testid="mobile-nav-pending-badge"
                    className="inline-flex min-w-5 items-center justify-center rounded-sm bg-[var(--accent)] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--accent-contrast)] tabular-nums"
                  >
                    {pendingBookingsCount}
                  </span>
                )}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <ScrollProgressBar />
    </header>
  );
}
