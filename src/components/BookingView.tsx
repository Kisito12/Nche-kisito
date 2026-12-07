import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  Heart,
  MapPin,
  Phone,
  X,
} from 'lucide-react';
import type {
  BookingRecord,
  BookingServiceKey,
  Language,
  MediaItem,
  PackageCatalogOverrides,
} from '../types/studio';
import {
  BIRTHDAY_FOCUS_OPTIONS,
  BROADCAST_EVENT_TYPES,
  CUSTOM_SERVICES,
  CUSTOM_SERVICE_SCOPES,
  DESIGN_WEB_FOCUS_OPTIONS,
  MARRIAGE_CEREMONY_OPTIONS,
  PACKAGE_CATEGORIES,
  PENDING_BOOKING_TTL_MS,
  PHOTO_SHOOT_STYLES,
  type PackageTabKey,
  STUDIO_DIRECTIONS,
  TIME_PRESETS,
  VIDEO_PRODUCTION_TYPES,
  calculateBookingQuote,
  buildDeliveryPortalHash,
  formatCountdownMmSs,
  formatFCFA,
  formatFavoritesForInquiry,
  getAvailableSettings,
  getBookingStatusLabel,
  getCustomServiceStartingPrice,
  getEffectivePlanPrice,
  getLocalizedOptionLabel,
  getLocalizedPackageCategory,
  getLocalizedStudioFlyers,
  getLocalizedWhyChooseJT,
  getMediaCategoryLabel,
  getRemainingPendingMs,
  getTodayIsoDate,
  requiresStudioOrOutdoorSetting,
  validateBookingInput,
} from '../utils/studioLogic';
import { t } from '../utils/i18n';
import { AvailabilityCalendar } from './AvailabilityCalendar';
import { MoMoDepositCard } from './MoMoDepositCard';
import { SpotlightCard } from './ReactivePrimitives';

interface BookingViewProps {
  busyDates: string[];
  lang: Language;
  initialServiceKey?: BookingServiceKey;
  packageOverrides?: PackageCatalogOverrides;
  favoriteItems?: MediaItem[];
  onRemoveFavorite?: (id: string) => void;
  onClearFavorites?: () => void;
  onBookingSubmitted?: (bookingId?: string) => Promise<void> | void;
  onBookingCleared?: () => void;
  onOpenDeliveryPortal?: (bookingId: string) => void;
  onBackHome: () => void;
}

export function BookingView({
  busyDates,
  lang,
  initialServiceKey,
  packageOverrides = {},
  favoriteItems = [],
  onRemoveFavorite,
  onClearFavorites,
  onBookingSubmitted,
  onBookingCleared,
  onOpenDeliveryPortal,
  onBackHome,
}: BookingViewProps) {
  const startKey: BookingServiceKey = initialServiceKey ?? 'photo';
  const startTab: PackageTabKey =
    startKey === 'photo' ||
    startKey === 'event' ||
    startKey === 'birthday' ||
    startKey === 'marriage' ||
    startKey === 'design'
      ? startKey
      : 'photo';

  const [activeTab, setActiveTab] = useState<PackageTabKey>(startTab);
  const [serviceKey, setServiceKey] = useState<BookingServiceKey>(startKey);
  const [customServiceLabel, setCustomServiceLabel] = useState<string>(CUSTOM_SERVICES[0]);
  const [planIndex, setPlanIndex] = useState<number>(0);
  const [selectedSubOptions, setSelectedSubOptions] = useState<string[]>([]);
  const [selectedExtras, setSelectedExtras] = useState<string[]>([]);
  const [activeFlyer, setActiveFlyer] = useState<{ title: string; url: string } | null>(null);

  useEffect(() => {
    if (!activeFlyer) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveFlyer(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeFlyer]);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [locationPlace, setLocationPlace] = useState('In the studio');
  const [venue, setVenue] = useState('');
  const [date, setDate] = useState('');
  const [preferredTime, setPreferredTime] = useState('10:00');
  const [details, setDetails] = useState('');
  const [bargainRequested, setBargainRequested] = useState(false);
  const [proposedPrice, setProposedPrice] = useState('');
  const [bargainNote, setBargainNote] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedBooking, setSavedBooking] = useState<BookingRecord | null>(null);
  const [expiredNotice, setExpiredNotice] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const formRef = useRef<HTMLFormElement>(null);
  const receiptRef = useRef<HTMLDivElement>(null);
  const todayStr = getTodayIsoDate();
  const isFr = lang === 'fr';
  const activeCategory = getLocalizedPackageCategory(activeTab, lang, packageOverrides);
  const localizedFlyers = getLocalizedStudioFlyers(lang);
  const whyChoosePoints = getLocalizedWhyChooseJT(lang);

  const isPackageService =
    serviceKey === 'photo' ||
    serviceKey === 'event' ||
    serviceKey === 'birthday' ||
    serviceKey === 'marriage' ||
    serviceKey === 'design';
  const currentPkgCat = isPackageService
    ? getLocalizedPackageCategory(serviceKey, lang, packageOverrides)
    : null;
  const currentPlan = currentPkgCat
    ? currentPkgCat.plans[Math.min(planIndex, Math.max(0, currentPkgCat.plans.length - 1))]
    : null;
  const currentEffectivePrice = currentPlan ? getEffectivePlanPrice(currentPlan) : 0;

  const needsSetting = requiresStudioOrOutdoorSetting(serviceKey);
  const availableSettings = useMemo(
    () => getAvailableSettings(serviceKey, planIndex),
    [serviceKey, planIndex]
  );

  const effectiveSetting = needsSetting
    ? availableSettings.includes(locationPlace)
      ? locationPlace
      : availableSettings[0] ?? 'In the studio'
    : undefined;

  const isOutdoorChosen = Boolean(
    effectiveSetting && effectiveSetting.toLowerCase().includes('outdoor')
  );

  const rawQuote = useMemo(
    () =>
      calculateBookingQuote(
        serviceKey,
        planIndex,
        selectedExtras,
        effectiveSetting,
        customServiceLabel,
        packageOverrides
      ),
    [serviceKey, planIndex, selectedExtras, effectiveSetting, customServiceLabel, packageOverrides]
  );

  const quote = useMemo(() => {
    if (!currentPkgCat?.extras || rawQuote.selectedExtras.length === 0) return rawQuote;
    return {
      ...rawQuote,
      selectedExtras: rawQuote.selectedExtras.map(
        (ex) => currentPkgCat.extras?.find((lx) => lx.id === ex.id) ?? ex
      ),
    };
  }, [rawQuote, currentPkgCat]);

  const serviceLabel = useMemo(() => {
    if (currentPkgCat) return currentPkgCat.label;
    if (serviceKey === 'video') {
      return isFr ? 'Tournage & production vidéo' : 'Video shooting & production';
    }
    if (serviceKey === 'broadcast') {
      return isFr ? 'Diffusion en direct' : 'Live streaming / Broadcasting';
    }
    return getLocalizedOptionLabel(customServiceLabel, lang);
  }, [currentPkgCat, serviceKey, customServiceLabel, isFr, lang]);

  const localizedSelectedSubOptions = useMemo(
    () => selectedSubOptions.map((opt) => getLocalizedOptionLabel(opt, lang)),
    [selectedSubOptions, lang]
  );

  const favoritesSummaryText = useMemo(
    () => formatFavoritesForInquiry(favoriteItems, lang),
    [favoriteItems, lang]
  );

  const combinedDetails = useMemo(() => {
    const trimmedNotes = details.trim();
    if (!favoritesSummaryText) return trimmedNotes || undefined;
    if (!trimmedNotes) return favoritesSummaryText;
    return `${trimmedNotes}\n\n${favoritesSummaryText}`;
  }, [details, favoritesSummaryText]);

  const syncSettingFor = (nextKey: BookingServiceKey, nextPlanIdx: number) => {
    const nextSettings = getAvailableSettings(nextKey, nextPlanIdx);
    if (nextSettings.length > 0 && !nextSettings.includes(locationPlace)) {
      setLocationPlace(nextSettings[0]);
    }
  };

  const handleSelectServiceCategory = (val: string) => {
    setErrorMsg(null);
    setSavedBooking(null);
    if (
      val === 'photo' ||
      val === 'event' ||
      val === 'birthday' ||
      val === 'marriage' ||
      val === 'design'
    ) {
      setActiveTab(val);
      setServiceKey(val);
      setPlanIndex(0);
      setSelectedExtras([]);
      setSelectedSubOptions([]);
      syncSettingFor(val, 0);
    } else if (val === 'video' || val === 'broadcast') {
      setServiceKey(val);
      setPlanIndex(0);
      setSelectedExtras([]);
      setSelectedSubOptions([]);
      syncSettingFor(val, 0);
    } else {
      setServiceKey('other');
      setCustomServiceLabel(val);
      setPlanIndex(0);
      setSelectedExtras([]);
      setSelectedSubOptions([]);
    }
  };

  const handleSelectPlanTier = (catKey: PackageTabKey, idx: number, shouldScroll = false) => {
    setActiveTab(catKey);
    if (serviceKey !== catKey) {
      setSelectedExtras([]);
      setSelectedSubOptions([]);
    } else if (catKey === 'marriage') {
      setSelectedSubOptions([]);
    }
    setServiceKey(catKey);
    setPlanIndex(idx);
    syncSettingFor(catKey, idx);
    if (shouldScroll) {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const toggleSubOption = (option: string, singleSelect = false) => {
    if (singleSelect) {
      setSelectedSubOptions((prev) => (prev.includes(option) ? [] : [option]));
      return;
    }
    setSelectedSubOptions((prev) =>
      prev.includes(option) ? prev.filter((item) => item !== option) : [...prev, option]
    );
  };

  const toggleExtra = (id: string) => {
    setSelectedExtras((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Restore latest submitted booking silently so client automatically sees confirmation
  useEffect(() => {
    let active = true;
    try {
      const lastId = sessionStorage.getItem('jt_last_booking_id');
      if (lastId && lastId.startsWith('bk-')) {
        fetch(`/api/bookings/${encodeURIComponent(lastId)}`)
          .then(async (res) => {
            if (!res.ok) {
              if (res.status === 404) {
                try {
                  sessionStorage.removeItem('jt_last_booking_id');
                } catch {
                  // ignore
                }
                if (active) {
                  setExpiredNotice(true);
                  onBookingCleared?.();
                }
              }
              return null;
            }
            return (await res.json()) as { booking?: BookingRecord };
          })
          .then((data) => {
            if (!active || !data?.booking) return;
            setSavedBooking(data.booking);
          })
          .catch(() => {});
      }
    } catch {
      // sessionStorage unavailable
    }
    return () => {
      active = false;
    };
  }, [onBookingCleared]);

  // Real-time Server-Sent Events subscription so confirmation or 30-minute auto-delete reflects immediately
  useEffect(() => {
    if (!savedBooking || !savedBooking.id.startsWith('bk-')) {
      return;
    }
    const source = new EventSource(`/api/bookings/${encodeURIComponent(savedBooking.id)}/events`);
    const onUpdated = (event: MessageEvent) => {
      try {
        const payload = JSON.parse(event.data) as { booking?: BookingRecord };
        if (payload.booking) {
          setSavedBooking(payload.booking);
          setExpiredNotice(false);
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
      setSavedBooking(null);
      setExpiredNotice(true);
      onBookingCleared?.();
    };
    source.addEventListener('booking:updated', onUpdated as EventListener);
    source.addEventListener('booking:expired', onExpired);
    return () => {
      source.removeEventListener('booking:updated', onUpdated as EventListener);
      source.removeEventListener('booking:expired', onExpired);
      source.close();
    };
  }, [savedBooking?.id, onBookingCleared]);

  // 1-second live countdown ticker while booking is pending studio confirmation
  useEffect(() => {
    if (!savedBooking || savedBooking.status !== 'pending') return;
    setNowMs(Date.now());
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [savedBooking?.id, savedBooking?.status]);

  const handleResetBookingNotification = () => {
    try {
      sessionStorage.removeItem('jt_last_booking_id');
    } catch {
      // ignore
    }
    setSavedBooking(null);
    setExpiredNotice(false);
    setBargainRequested(false);
    setProposedPrice('');
    setBargainNote('');
    onBookingCleared?.();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const validation = validateBookingInput(
      {
        name,
        phone,
        requirePhone: true,
        date,
        preferredTime,
        requireTime: true,
      },
      busyDates,
      todayStr
    );
    if (!validation.valid) {
      setErrorMsg(validation.error ?? 'Please review your booking inputs.');
      return;
    }

    const numericProposed = Number(proposedPrice.replace(/[^\d.]/g, ''));
    if (
      bargainRequested &&
      proposedPrice.trim().length > 0 &&
      (!Number.isFinite(numericProposed) || numericProposed <= 0)
    ) {
      setErrorMsg(
        isFr
          ? 'Veuillez saisir un tarif proposé valide en FCFA (ou laissez vide).'
          : 'Please enter a valid proposed price in FCFA (or leave blank to discuss).'
      );
      return;
    }

    const finalPayload = {
      name: name.trim(),
      phone: phone.trim(),
      serviceKey,
      serviceLabel,
      packageName: currentPlan?.name,
      selectedItems: localizedSelectedSubOptions,
      eventType: serviceKey === 'event' ? localizedSelectedSubOptions.join(', ') : undefined,
      locationPlace: effectiveSetting ? getLocalizedOptionLabel(effectiveSetting, lang) : undefined,
      venue:
        isOutdoorChosen ||
        serviceKey === 'event' ||
        serviceKey === 'birthday' ||
        serviceKey === 'marriage'
          ? venue.trim() || (isFr ? 'À confirmer' : 'To be confirmed')
          : undefined,
      extras: quote.selectedExtras.map((ex) =>
        ex.quotedSeparately
          ? `${ex.name} (${isFr ? 'sur devis' : 'Quoted separately'})`
          : ex.name
      ),
      estimatedTotal: quote.estimatedTotal,
      isFromPrice: quote.isFromPrice,
      depositAmount: quote.depositAmount,
      bargainRequested: quote.estimatedTotal > 0 ? bargainRequested : false,
      proposedPrice:
        quote.estimatedTotal > 0 &&
        bargainRequested &&
        Number.isFinite(numericProposed) &&
        numericProposed > 0
          ? Math.round(numericProposed)
          : undefined,
      bargainNote:
        quote.estimatedTotal > 0 && bargainRequested && bargainNote.trim()
          ? bargainNote.trim()
          : undefined,
      date,
      preferredTime,
      details: combinedDetails,
    };

    setSubmitting(true);
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(finalPayload),
      });
      const json = (await res.json().catch(() => ({}))) as {
        booking?: BookingRecord;
        error?: string;
      };
      if (!res.ok) {
        setErrorMsg(
          json.error ??
            (isFr ? 'Impossible d’enregistrer votre réservation.' : 'Unable to send your booking.')
        );
        return;
      }
      if (json.booking) {
        try {
          sessionStorage.setItem('jt_last_booking_id', json.booking.id);
        } catch {
          // ignore
        }
        setExpiredNotice(false);
        setNowMs(Date.now());
        setSavedBooking(json.booking);
        await onBookingSubmitted?.(json.booking.id);
      }
      window.setTimeout(() => {
        receiptRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 60);
    } catch {
      setErrorMsg(
        isFr
          ? 'Problème de connexion. Veuillez réessayer.'
          : 'Connection error. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-14">
      <button
        type="button"
        onClick={onBackHome}
        className="reactive-btn text-sm font-medium text-[var(--text-muted)] hover:text-[var(--accent)]"
      >
        {t(lang, 'bookingBack')}
      </button>

      <div className="mt-4 max-w-2xl">
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)] sm:text-4xl">
          {t(lang, 'bookingTitle')}
        </h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)] sm:text-base">
          {t(lang, 'bookingIntro')}
        </p>
      </div>

      {/* Category Tabs */}
      <div
        role="tablist"
        aria-label={isFr ? 'Catégories de forfaits' : 'Package categories'}
        className="mt-8 inline-flex flex-wrap gap-1.5 rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5"
      >
        {(['photo', 'event', 'birthday', 'marriage', 'design'] as const).map((k) => {
          const active = activeTab === k;
          const localizedTab = getLocalizedPackageCategory(k, lang, packageOverrides);
          return (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleSelectPlanTier(k, 0)}
              className={`relative shrink-0 whitespace-nowrap rounded-[var(--radius-btn)] px-4 py-2 text-sm font-semibold transition-colors ${
                active
                  ? 'text-[var(--accent-contrast)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="booking-cat-pill"
                  transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                  className="absolute inset-0 rounded-[var(--radius-btn)] bg-[var(--accent)]"
                />
              )}
              <span className="relative z-10">{localizedTab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Package Cards */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-2xl text-sm text-[var(--text-secondary)]">{activeCategory.intro}</p>
            {activeCategory.categoryPromoLabel && (
              <span
                data-testid="category-promo-banner"
                className="inline-flex items-center gap-1.5 rounded-[var(--radius-btn)] border border-[var(--accent)] bg-[var(--accent-soft)] px-3 py-1 font-mono text-xs font-bold text-[var(--accent)]"
              >
                {activeCategory.categoryPromoLabel}
              </span>
            )}
          </div>

          {activeCategory.formats && activeCategory.formats.length > 0 && (
            <div
              className={`mt-5 grid gap-4 sm:grid-cols-2 ${
                activeCategory.formats.length >= 4 ? 'lg:grid-cols-4' : ''
              }`}
            >
              {activeCategory.formats.map((fmt) => {
                const matchedIdx = fmt.planId
                  ? activeCategory.plans.findIndex((p) => p.id === fmt.planId)
                  : -1;
                return (
                  <SpotlightCard
                    key={fmt.title}
                    className={`flex flex-col justify-between rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 ${
                      matchedIdx >= 0 ? 'transition-colors hover:border-[var(--accent)]' : ''
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                          {fmt.title}
                        </h2>
                        <span className="font-mono text-sm font-bold text-[var(--accent)] tabular-nums">
                          {fmt.priceLabel}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-[var(--text-secondary)]">{fmt.desc}</p>
                      {fmt.note && (
                        <p className="mt-2 font-mono text-xs font-medium text-[var(--text-muted)]">
                          {fmt.note}
                        </p>
                      )}
                    </div>
                    {matchedIdx >= 0 && (
                      <button
                        type="button"
                        onClick={() => handleSelectPlanTier(activeTab, matchedIdx, true)}
                        className="mt-3 self-start text-xs font-bold text-[var(--accent)] hover:underline"
                      >
                        {isFr ? 'Sélectionner ce forfait →' : 'Select this package →'}
                      </button>
                    )}
                  </SpotlightCard>
                );
              })}
            </div>
          )}

          <div
            className={`mt-5 grid gap-5 ${
              activeCategory.plans.length >= 4 ? 'md:grid-cols-2 lg:grid-cols-4' : 'md:grid-cols-3'
            }`}
          >
            {activeCategory.plans.map((plan, idx) => {
              const isSelectedPlan = serviceKey === activeTab && planIndex === idx;
              const effectivePrice = getEffectivePlanPrice(plan);
              const hasPromo = effectivePrice < plan.price;
              const promoText =
                hasPromo ? plan.promoLabel || activeCategory.categoryPromoLabel || 'Promo' : null;
              return (
                <SpotlightCard
                  key={plan.id}
                  data-testid={`package-card-${plan.id}`}
                  className={`flex flex-col justify-between rounded-[var(--radius-card)] border bg-[var(--bg-surface)] p-6 ${
                    isSelectedPlan
                      ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]'
                      : plan.top
                        ? 'border-[var(--border-strong)]'
                        : 'border-[var(--border-subtle)]'
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-medium text-[var(--text-muted)]">{plan.tag}</p>
                      {promoText && (
                        <span className="rounded-[var(--radius-btn)] border border-[var(--accent)] bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[var(--accent)]">
                          {promoText}
                        </span>
                      )}
                    </div>
                    <h2 className="mt-2 font-display text-2xl font-bold text-[var(--text-primary)]">
                      {plan.name}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-baseline gap-2">
                      {hasPromo && (
                        <span className="font-mono text-sm text-[var(--text-muted)] line-through tabular-nums">
                          {formatFCFA(plan.price, lang)}
                        </span>
                      )}
                      <p className="font-mono text-2xl font-semibold text-[var(--accent)] tabular-nums">
                        {formatFCFA(effectivePrice, lang)}
                      </p>
                    </div>
                    {plan.deliveryTime && (
                      <p className="mt-1.5 font-mono text-[11px] font-medium text-[var(--text-muted)]">
                        {plan.deliveryTime}
                      </p>
                    )}
                    {plan.blurb && (
                      <p className="mt-2 text-xs text-[var(--text-secondary)]">{plan.blurb}</p>
                    )}

                    <ul className="mt-5 space-y-2.5 border-t border-[var(--border-subtle)] pt-4 text-sm text-[var(--text-secondary)]">
                      {plan.items.map((item) => (
                        <li key={item} className="flex items-start gap-2.5">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSelectPlanTier(activeTab, idx, true)}
                    className="reactive-btn mt-6 inline-flex h-11 w-full items-center justify-center rounded-[var(--radius-btn)] bg-[var(--accent)] px-4 text-sm font-bold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
                  >
                    {isFr ? `Choisir ${plan.name}` : `Choose ${plan.name}`}
                  </button>
                </SpotlightCard>
              );
            })}
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Comparison Matrix */}
      <div className="mt-8 overflow-x-auto rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <table className="w-full min-w-[600px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--border-subtle)]">
              <th className="px-5 py-3.5 text-xs font-semibold text-[var(--text-muted)]">
                {isFr ? 'Caractéristique' : 'Specification'}
              </th>
              {activeCategory.plans.map((pl) => (
                <th
                  key={pl.id}
                  className="px-5 py-3.5 font-display text-sm font-semibold text-[var(--accent)]"
                >
                  {pl.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {activeCategory.compare.map((row) => (
              <tr key={row[0]} className="border-t border-[var(--border-subtle)]">
                <th scope="row" className="px-5 py-3 font-medium text-[var(--text-secondary)]">
                  {row[0]}
                </th>
                {activeCategory.plans.map((pl, pIdx) => (
                  <td
                    key={pl.id}
                    className="px-5 py-3 font-mono text-xs text-[var(--text-primary)] tabular-nums"
                  >
                    {row[pIdx + 1] ?? '–'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Category Chips, Optional Additional Services, Payment Terms & Delivery Timeline */}
      {(activeCategory.chips?.length ||
        activeCategory.extras?.length ||
        activeCategory.notes.length > 0 ||
        activeCategory.flyerUrl) && (
        <div className="mt-6 grid gap-5 md:grid-cols-12">
          {activeCategory.extras && activeCategory.extras.length > 0 && (
            <div className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 md:col-span-7">
              <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                {isFr ? 'Services Additionnels (En option)' : 'Additional Services (Optional)'}
              </h3>
              <ul className="mt-4 divide-y divide-[var(--border-subtle)] text-sm">
                {activeCategory.extras.map((ex) => (
                  <li key={ex.id} className="flex items-center justify-between gap-3 py-2.5">
                    <span className="flex items-center gap-2 text-[var(--text-secondary)]">
                      <span>{ex.name}</span>
                      {ex.isNew && (
                        <span className="rounded-[var(--radius-btn)] border border-[var(--accent)] bg-[var(--accent-soft)] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[var(--accent)]">
                          {isFr ? 'NOUVEAU' : 'NEW'}
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 font-mono text-xs font-semibold text-[var(--accent)] tabular-nums">
                      {ex.quotedSeparately
                        ? isFr
                          ? 'Sur devis'
                          : 'Quoted separately'
                        : `${ex.from ? (isFr ? 'Dès ' : 'From ') : ''}${formatFCFA(ex.price, lang)}`}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div
            className={`space-y-4 ${
              activeCategory.extras?.length ? 'md:col-span-5' : 'md:col-span-12'
            }`}
          >
            {activeCategory.chips && activeCategory.chips.length > 0 && (
              <div className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
                <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                  {activeCategory.chipsTitle || (isFr ? 'Points inclus' : 'Included highlights')}
                </h3>
                {activeCategory.chipsPriceLabel ? (
                  <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                    {activeCategory.chips.map((chip) => (
                      <div
                        key={chip}
                        className="flex flex-col justify-between rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3"
                      >
                        <span className="text-xs font-semibold text-[var(--text-primary)]">
                          {chip}
                        </span>
                        <span className="mt-1.5 font-mono text-xs font-bold text-[var(--accent)] tabular-nums">
                          {activeCategory.chipsPriceLabel}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {activeCategory.chips.map((chip) => (
                      <span
                        key={chip}
                        className="rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
                      >
                        {chip}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="grid gap-4 md:grid-cols-2">
              {activeCategory.notes.length > 0 && (
                <div
                  className={`rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 ${
                    activeCategory.extras?.length || !activeCategory.flyerUrl ? 'md:col-span-2' : ''
                  }`}
                >
                  <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                    {isFr ? 'Modalités & Livraison' : 'Terms & Delivery'}
                  </h3>
                  <ul className="mt-3 space-y-2 text-sm text-[var(--text-secondary)]">
                    {activeCategory.notes.map((note) => (
                      <li key={note} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                        <span>{note}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {activeCategory.flyerUrl && (
                <div
                  className={`rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 ${
                    activeCategory.extras?.length ? 'md:col-span-2' : ''
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveFlyer({
                          title: activeCategory.flyerTitle || `${activeCategory.label} Flyer`,
                          url: activeCategory.flyerUrl!,
                        })
                      }
                      className="group relative h-24 w-16 shrink-0 overflow-hidden rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
                      aria-label={activeCategory.flyerTitle || activeCategory.label}
                    >
                      <img
                        src={activeCategory.flyerUrl}
                        alt={activeCategory.flyerTitle || `${activeCategory.label} Flyer`}
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                      />
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-sm font-bold text-[var(--text-primary)]">
                        {activeCategory.flyerTitle || `Official ${activeCategory.label} Flyer`}
                      </p>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        {isFr
                          ? 'Vérifiez chaque détail : appuyez pour ouvrir le flyer original en plein écran.'
                          : 'Want to double-check every detail? Tap to view the original flyer full size.'}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveFlyer({
                            title: activeCategory.flyerTitle || `${activeCategory.label} Flyer`,
                            url: activeCategory.flyerUrl!,
                          })
                        }
                        className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)] hover:underline"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        {isFr ? 'Voir le flyer complet' : 'View full flyer'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Booking Form & Summary */}
      <div className="mt-12 grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8 lg:col-span-7">
          <form ref={formRef} onSubmit={handleSubmit} className="space-y-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              {t(lang, 'bookingFormTitle')}
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {isFr
                ? 'Choisissez votre date et votre formule, puis envoyez votre demande directement au studio.'
                : 'Pick your date and package, then send your request straight to the studio.'}
            </p>
          </div>

          {/* 1. Name & Phone */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="bk-name"
                className="block text-xs font-semibold text-[var(--text-secondary)]"
              >
                {isFr ? 'Votre nom complet *' : 'Your name *'}
              </label>
              <input
                id="bk-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Samuel E."
                className="mt-1.5 h-11 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="bk-phone"
                className="block text-xs font-semibold text-[var(--text-secondary)]"
              >
                {isFr ? 'Numéro Téléphone / WhatsApp *' : 'Phone / WhatsApp number *'}
              </label>
              <input
                id="bk-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+237 6XX XXX XXX"
                className="mt-1.5 h-11 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          </div>

          {/* 2. Service Category */}
          <div>
            <label
              htmlFor="bk-service"
              className="block text-xs font-semibold text-[var(--text-secondary)]"
            >
              {isFr ? 'Catégorie de service' : 'Service category'}
            </label>
            <select
              id="bk-service"
              value={
                isPackageService || serviceKey === 'video' || serviceKey === 'broadcast'
                  ? serviceKey
                  : customServiceLabel
              }
              onChange={(e) => handleSelectServiceCategory(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="photo">
                {isFr ? 'Séance photo (Studio & Extérieur)' : 'Photo shoot (Studio & Outdoor)'}
              </option>
              <option value="event">
                {isFr
                  ? 'Couverture d’événement (Baptême, Diplôme, Église, Entreprise...)'
                  : 'Event coverage (Baptism, Graduation, Church, Corporate...)'}
              </option>
              <option value="birthday">{isFr ? 'Couverture anniversaire' : 'Birthday coverage'}</option>
              <option value="marriage">
                {isFr ? 'Couverture mariage' : 'Marriage coverage (Weddings)'}
              </option>
              <option value="design">
                {isFr
                  ? 'Design & Web (Logo, Bannières, Flyers, Portfolio, Site Web)'
                  : 'Design & Web (Logo, Banners, Flyers, Portfolio, Website)'}
              </option>
              <option value="video">
                {isFr ? 'Tournage & production vidéo' : 'Video shooting & production'}
              </option>
              <option value="broadcast">
                {isFr ? 'Diffusion en direct' : 'Live streaming / Broadcasting'}
              </option>
              {CUSTOM_SERVICES.map((svc) => {
                const startPrice = getCustomServiceStartingPrice(svc, packageOverrides);
                const labelText = getLocalizedOptionLabel(svc, lang);
                return (
                  <option key={svc} value={svc}>
                    {startPrice > 0
                      ? `${labelText} (${isFr ? 'Dès ' : 'From '}${formatFCFA(startPrice, lang)})`
                      : labelText}
                  </option>
                );
              })}
            </select>
          </div>

          {/* 2B. Package Tiers + Interactive Flyer Choices Underneath */}
          {currentPkgCat && currentPlan ? (
            <div className="space-y-4 rounded-[var(--radius-card)] border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-4 sm:p-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                  {isFr
                    ? `Choisissez votre formule ${currentPkgCat.label}`
                    : `Choose your ${currentPkgCat.label} package`}
                </p>
                <div
                  className={`mt-2.5 grid gap-2.5 ${
                    currentPkgCat.plans.length >= 4 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
                  }`}
                >
                  {currentPkgCat.plans.map((pl, idx) => {
                    const selected = idx === planIndex;
                    const effPrice = getEffectivePlanPrice(pl);
                    const hasPromo = effPrice < pl.price;
                    return (
                      <button
                        key={pl.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => handleSelectPlanTier(currentPkgCat.key, idx)}
                        className={`flex flex-col items-start rounded-[var(--radius-btn)] border p-3 text-left transition-colors ${
                          selected
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <span className="text-[11px] font-medium text-[var(--text-muted)]">
                          {pl.tag}
                        </span>
                        <span className="mt-0.5 font-display text-base font-bold text-[var(--text-primary)]">
                          {pl.name}
                        </span>
                        <span className="mt-1 flex flex-wrap items-baseline gap-1.5 font-mono text-xs font-bold text-[var(--accent)] tabular-nums">
                          {hasPromo && (
                            <span className="text-[10px] font-normal text-[var(--text-muted)] line-through">
                              {formatFCFA(pl.price, lang)}
                            </span>
                          )}
                          <span>{formatFCFA(effPrice, lang)}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Included in selected package */}
              <div className="border-t border-[var(--border-subtle)] pt-3.5">
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  {isFr
                    ? `Inclus dans ${currentPlan.name} (${formatFCFA(currentEffectivePrice, lang)}) :`
                    : `Included in ${currentPlan.name} (${formatFCFA(currentEffectivePrice, lang)}):`}
                </p>
                {currentPlan.deliveryTime && (
                  <p className="mt-1 font-mono text-[11px] font-medium text-[var(--accent)]">
                    {currentPlan.deliveryTime}
                  </p>
                )}
                <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                  {currentPlan.items.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 text-xs text-[var(--text-secondary)]"
                    >
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Clickable Flyer Sub-Choices Under the Chosen Package */}
              <div className="border-t border-[var(--border-subtle)] pt-3.5">
                {serviceKey === 'photo' && (
                  <>
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      {isFr
                        ? `Pour quel type de séance ${currentPlan.name} réservez-vous ?`
                        : `What are you taking this ${currentPlan.name} shoot for? (Click all that apply)`}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {PHOTO_SHOOT_STYLES.map((style) => {
                        const active = selectedSubOptions.includes(style);
                        return (
                          <button
                            key={style}
                            type="button"
                            aria-pressed={active}
                            onClick={() => toggleSubOption(style)}
                            className={`inline-flex items-center gap-1.5 rounded-[var(--radius-btn)] border px-3 py-1.5 text-xs font-medium transition-colors ${
                              active
                                ? 'border-[var(--accent)] bg-[var(--accent)] font-bold text-[var(--accent-contrast)]'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                            }`}
                          >
                            {active && <Check className="h-3.5 w-3.5" />}
                            <span>{getLocalizedOptionLabel(style, lang)}</span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}

                {serviceKey === 'event' && (
                  <>
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      {isFr
                        ? `Quel événement souhaitez-vous couvrir sous ${currentPlan.name} ? (Dès 35 000 FCFA)`
                        : `Which event is this ${currentPlan.name} package for? (From Event Flyer · Starting from 35,000 FCFA)`}
                    </p>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      {(PACKAGE_CATEGORIES.event.chips ?? []).map((ev) => {
                        const active = selectedSubOptions.includes(ev);
                        return (
                          <button
                            key={ev}
                            type="button"
                            aria-pressed={active}
                            onClick={() => toggleSubOption(ev)}
                            className={`flex items-center justify-between gap-2 rounded-[var(--radius-btn)] border px-3 py-2 text-left text-xs transition-colors ${
                              active
                                ? 'border-[var(--accent)] bg-[var(--accent-soft)] font-semibold text-[var(--text-primary)]'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <span
                                className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border ${
                                  active
                                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]'
                                    : 'border-[var(--border-strong)]'
                                }`}
                              >
                                {active && <Check className="h-3 w-3" />}
                              </span>
                              <span>{getLocalizedOptionLabel(ev, lang)}</span>
                            </span>
                            <span className="shrink-0 font-mono text-[11px] font-semibold text-[var(--accent)]">
                              35k+
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}

                {serviceKey === 'birthday' && (
                  <>
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      {isFr
                        ? `Sélectionnez vos moments anniversaire sous ${currentPlan.name} :`
                        : `Select birthday coverage options under ${currentPlan.name}:`}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {BIRTHDAY_FOCUS_OPTIONS.map((opt) => {
                        const active = selectedSubOptions.includes(opt);
                        return (
                          <button
                            key={opt}
                            type="button"
                            aria-pressed={active}
                            onClick={() => toggleSubOption(opt)}
                            className={`inline-flex items-center gap-1.5 rounded-[var(--radius-btn)] border px-3 py-1.5 text-xs font-medium transition-colors ${
                              active
                                ? 'border-[var(--accent)] bg-[var(--accent)] font-bold text-[var(--accent-contrast)]'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                            }`}
                          >
                            {active && <Check className="h-3.5 w-3.5" />}
                            <span>{getLocalizedOptionLabel(opt, lang)}</span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}

                {serviceKey === 'marriage' && (
                  <>
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      {planIndex === 0
                        ? isFr
                          ? 'Choisissez la cérémonie couverte sous Essential (même jour) :'
                          : 'Choose ceremony covered under Essential (same day):'
                        : isFr
                          ? `Sélectionnez les cérémonies couvertes sous ${currentPlan.name} :`
                          : `Select ceremonies covered under ${currentPlan.name}:`}
                    </p>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      {(planIndex === 0
                        ? MARRIAGE_CEREMONY_OPTIONS.essential
                        : MARRIAGE_CEREMONY_OPTIONS.full
                      ).map((ceremony) => {
                        const active = selectedSubOptions.includes(ceremony);
                        return (
                          <button
                            key={ceremony}
                            type="button"
                            aria-pressed={active}
                            onClick={() => toggleSubOption(ceremony, planIndex === 0)}
                            className={`flex items-center gap-2 rounded-[var(--radius-btn)] border px-3 py-2 text-left text-xs transition-colors ${
                              active
                                ? 'border-[var(--accent)] bg-[var(--accent-soft)] font-semibold text-[var(--text-primary)]'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                            }`}
                          >
                            <span
                              className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border ${
                                active
                                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]'
                                  : 'border-[var(--border-strong)]'
                              }`}
                            >
                              {active && <Check className="h-3 w-3" />}
                            </span>
                            <span>{getLocalizedOptionLabel(ceremony, lang)}</span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
                {serviceKey === 'design' && (
                  <>
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      {isFr
                        ? `Que souhaitez-vous inclure dans votre formule ${currentPlan.name} ?`
                        : `Select what you need under ${currentPlan.name}:`}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {DESIGN_WEB_FOCUS_OPTIONS.map((opt) => {
                        const active = selectedSubOptions.includes(opt);
                        return (
                          <button
                            key={opt}
                            type="button"
                            aria-pressed={active}
                            onClick={() => toggleSubOption(opt)}
                            className={`inline-flex items-center gap-1.5 rounded-[var(--radius-btn)] border px-3 py-1.5 text-xs font-medium transition-colors ${
                              active
                                ? 'border-[var(--accent)] bg-[var(--accent)] font-bold text-[var(--accent-contrast)]'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                            }`}
                          >
                            {active && <Check className="h-3.5 w-3.5" />}
                            <span>{getLocalizedOptionLabel(opt, lang)}</span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>

              {/* Optional Add-ons for Birthday, Marriage & Design/Web */}
              {(serviceKey === 'birthday' || serviceKey === 'marriage' || serviceKey === 'design') &&
                currentPkgCat.extras &&
                currentPkgCat.extras.length > 0 && (
                  <div className="border-t border-[var(--border-subtle)] pt-3.5">
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      {isFr
                        ? 'Options supplémentaires (cochez pour ajouter)'
                        : 'Optional additional services (click to include)'}
                    </p>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      {currentPkgCat.extras.map((ex) => {
                        const checked = selectedExtras.includes(ex.id);
                        return (
                          <label
                            key={ex.id}
                            className={`flex cursor-pointer items-center justify-between gap-2 rounded-[var(--radius-btn)] border px-3 py-2 text-xs ${
                              checked
                                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleExtra(ex.id)}
                                className="accent-[var(--accent)]"
                              />
                              <span>{ex.name}</span>
                            </span>
                            <span className="shrink-0 font-mono font-medium text-[var(--accent)] tabular-nums">
                              {ex.quotedSeparately
                                ? isFr
                                  ? 'Sur devis'
                                  : 'Quoted'
                                : `${ex.from ? (isFr ? 'dès ' : 'from ') : ''}${formatFCFA(ex.price, lang)}`}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}
            </div>
          ) : (
            <div className="rounded-[var(--radius-card)] border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-4 sm:p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                {isFr
                  ? `Précisez votre besoin sous ${serviceLabel}`
                  : `Select what you need under ${serviceLabel}`}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {(serviceKey === 'video'
                  ? VIDEO_PRODUCTION_TYPES
                  : serviceKey === 'broadcast'
                    ? BROADCAST_EVENT_TYPES
                    : CUSTOM_SERVICE_SCOPES[customServiceLabel] ?? []
                ).map((item) => {
                  const active = selectedSubOptions.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleSubOption(item)}
                      className={`inline-flex items-center gap-1.5 rounded-[var(--radius-btn)] border px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent)] font-bold text-[var(--accent-contrast)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      {active && <Check className="h-3.5 w-3.5" />}
                      <span>{getLocalizedOptionLabel(item, lang)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. Setting (Studio vs Outdoor — ONLY for Photo shoot, Video shooting, or Broadcasting) */}
          {needsSetting && (
            <div className="space-y-3 rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  {isFr
                    ? 'Cadre — Venez-vous au studio ou en extérieur ?'
                    : 'Setting — Are you coming to the studio or shooting outdoor?'}
                </p>
                {serviceKey === 'photo' && planIndex === 0 && isOutdoorChosen && (
                  <button
                    type="button"
                    onClick={() => {
                      handleSelectPlanTier('photo', 1);
                      setLocationPlace('Outdoor, at your preferred location');
                    }}
                    className="text-xs font-semibold text-[var(--accent)] hover:underline"
                  >
                    {isFr
                      ? 'Extérieur dès 35 000 FCFA · Passer à Élégance (70 000 FCFA)'
                      : 'Outdoor starts from 35,000 FCFA · Upgrade to Elegance (70,000 FCFA)'}
                  </button>
                )}
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {availableSettings.map((settingOption) => {
                  const active = effectiveSetting === settingOption;
                  return (
                    <button
                      key={settingOption}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setLocationPlace(settingOption)}
                      className={`flex items-center gap-2.5 rounded-[var(--radius-btn)] border px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <MapPin className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                      <span>{getLocalizedOptionLabel(settingOption, lang)}</span>
                    </button>
                  );
                })}
              </div>

              {isOutdoorChosen && (
                <div>
                  <label
                    htmlFor="bk-outdoor-loc"
                    className="block text-xs font-semibold text-[var(--text-secondary)]"
                  >
                    {isFr ? 'Lieu / quartier en extérieur' : 'Outdoor location / neighborhood'}
                  </label>
                  <input
                    id="bk-outdoor-loc"
                    type="text"
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                    placeholder={
                      isFr ? 'ex. Bastos, Golf, Damas, Yaoundé...' : 'e.g. Bastos, Golf, Damas, Yaoundé...'
                    }
                    className="mt-1.5 h-10 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              )}
            </div>
          )}

          {/* Venue / Town for Event, Birthday & Marriage */}
          {(serviceKey === 'event' || serviceKey === 'birthday' || serviceKey === 'marriage') && (
            <div>
              <label
                htmlFor="bk-venue"
                className="block text-xs font-semibold text-[var(--text-secondary)]"
              >
                {serviceKey === 'marriage'
                  ? isFr
                    ? 'Lieu & ville des cérémonies / réception'
                    : 'Ceremony & reception venue / town'
                  : isFr
                    ? 'Lieu ou ville de l’événement'
                    : 'Event venue or town'}
              </label>
              <input
                id="bk-venue"
                type="text"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder={
                  serviceKey === 'marriage'
                    ? isFr
                      ? 'ex. Bastos, Yaoundé (Coutumier / Civil / Religieux)'
                      : 'e.g. Bastos, Yaoundé (Traditional / Civil / Church)'
                    : isFr
                      ? 'ex. Damas, Bastos, Yaoundé'
                      : 'e.g. Damas, Bastos, Yaoundé'
                }
                className="mt-1.5 h-11 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          )}

          {/* 4. Visual Availability Calendar, Date, Time & Detailed Notes */}
          <div className="space-y-4">
            <AvailabilityCalendar
              selectedDate={date}
              todayIso={todayStr}
              busyDates={busyDates}
              lang={lang}
              onSelectDate={(iso) => {
                setDate(iso);
                setErrorMsg(null);
              }}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="bk-date"
                  className="block text-xs font-semibold text-[var(--text-secondary)]"
                >
                  {isFr ? 'Date sélectionnée *' : 'Selected date *'}
                </label>
                <input
                  id="bk-date"
                  type="date"
                  required
                  min={todayStr}
                  value={date}
                  onChange={(e) => {
                    const val = e.target.value;
                    setDate(val);
                    if (busyDates.includes(val)) {
                      setErrorMsg(
                        isFr
                          ? `Nous sommes déjà réservés le ${val}. Veuillez choisir une autre date disponible.`
                          : `We are already booked on ${val}. Please choose another available date.`
                      );
                    } else {
                      setErrorMsg(null);
                    }
                  }}
                  className="mt-1.5 h-11 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
                {busyDates.length > 0 && (
                  <p className="mt-1.5 font-mono text-xs text-[var(--text-muted)] tabular-nums">
                    {isFr ? 'Dates réservées' : 'Booked dates'}: {busyDates.slice(0, 5).join(', ')}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="bk-time"
                  className="block text-xs font-semibold text-[var(--text-secondary)]"
                >
                  {isFr ? 'Heure souhaitée *' : 'Preferred time *'}
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="bk-time"
                    type="time"
                    required
                    value={preferredTime}
                    onChange={(e) => setPreferredTime(e.target.value)}
                    className="h-11 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  {TIME_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setPreferredTime(preset)}
                      className={`rounded-[var(--radius-btn)] border px-2 py-0.5 font-mono text-[11px] transition-colors ${
                        preferredTime === preset
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] font-bold text-[var(--accent)]'
                          : 'border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {favoriteItems.length > 0 && (
            <div
              data-testid="booking-attached-favorites"
              className="rounded-[var(--radius-card)] border border-[var(--accent)] bg-[var(--accent-soft)] p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Heart className="h-4 w-4 fill-current text-[var(--accent)]" />
                  <p className="text-xs font-bold text-[var(--text-primary)]">
                    {isFr
                      ? `Styles de la galerie attachés (${favoriteItems.length})`
                      : `Attached Gallery Style References (${favoriteItems.length})`}
                  </p>
                </div>
                {onClearFavorites && (
                  <button
                    type="button"
                    onClick={onClearFavorites}
                    className="text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--status-err)]"
                  >
                    {isFr ? 'Tout retirer' : 'Clear all'}
                  </button>
                )}
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {favoriteItems.map((fav) => {
                  const favTitle = isFr && fav.titleFr ? fav.titleFr : fav.title;
                  return (
                    <div
                      key={fav.id}
                      className="inline-flex items-center gap-2 rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
                    >
                      <span className="font-medium text-[var(--text-primary)]">
                        {favTitle}{' '}
                        <span className="text-[var(--text-muted)]">
                          ({getMediaCategoryLabel(fav.category, lang)})
                        </span>
                      </span>
                      {onRemoveFavorite && (
                        <button
                          type="button"
                          onClick={() => onRemoveFavorite(fav.id)}
                          aria-label={`${isFr ? 'Retirer' : 'Remove'} ${favTitle}`}
                          className="text-[var(--text-muted)] hover:text-[var(--status-err)]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="bk-details"
              className="block text-xs font-semibold text-[var(--text-secondary)]"
            >
              {isFr ? 'Notes détaillées (précisez vos attentes)' : 'Detailed notes (tell us everything you want)'}
            </label>
            <textarea
              id="bk-details"
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder={
                isFr
                  ? 'Précisez vos souhaits : tenues, nombre de personnes, ambiance, liens de diffusion ou instructions...'
                  : 'Write everything you want: outfit colors, number of people, style ideas, broadcast links, or special instructions...'
              }
              className="mt-1.5 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          {/* 5. Clean Session Price Estimate + Accept or Bargain Option */}
          <div
            aria-live="polite"
            className="rounded-[var(--radius-card)] border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-4"
          >
            {quote.estimatedTotal > 0 ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-[var(--text-muted)]">
                      {currentPkgCat && currentPlan
                        ? `${currentPkgCat.label} · ${currentPlan.name}`
                        : serviceLabel}
                      {quote.selectedExtras.length > 0
                        ? ` + ${quote.selectedExtras.length} ${
                            isFr
                              ? quote.selectedExtras.length === 1
                                ? 'option'
                                : 'options'
                              : quote.selectedExtras.length === 1
                                ? 'extra'
                                : 'extras'
                          }`
                        : ''}
                    </p>
                    <motion.p
                      key={`${quote.estimatedTotal}-${quote.hasQuotedExtras}`}
                      initial={{ opacity: 0.55, y: -3 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                      className="mt-0.5 font-mono text-xl font-bold text-[var(--text-primary)] tabular-nums"
                    >
                      {quote.isFromPrice ? (isFr ? 'Dès ' : 'From ') : ''}
                      {formatFCFA(quote.estimatedTotal, lang)}
                    </motion.p>
                  </div>
                  {quote.depositAmount > 0 && (
                    <div className="text-right">
                      <p className="text-xs text-[var(--text-muted)]">
                        {isFr ? 'Acompte de réservation (50 %)' : '50% Booking Deposit'}
                      </p>
                      <motion.p
                        key={quote.depositAmount}
                        initial={{ opacity: 0.55, y: -2 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                        className="font-mono text-sm font-semibold text-[var(--accent)] tabular-nums"
                      >
                        {quote.isFromPrice ? (isFr ? 'Dès ' : 'From ') : ''}
                        {formatFCFA(quote.depositAmount, lang)}
                      </motion.p>
                    </div>
                  )}
                </div>

                {/* Accept listed price OR Bargain / Propose your price */}
                <div className="border-t border-[var(--border-subtle)] pt-3.5">
                  <p className="text-xs font-semibold text-[var(--text-secondary)]">
                    {isFr
                      ? 'Souhaitez-vous confirmer à ce tarif ou négocier le prix ?'
                      : 'Accept the listed package price or propose your own budget:'}
                  </p>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      data-testid="accept-price-btn"
                      aria-pressed={!bargainRequested}
                      onClick={() => setBargainRequested(false)}
                      className={`rounded-[var(--radius-btn)] border px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
                        !bargainRequested
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      {isFr
                        ? `Accepter le tarif (${formatFCFA(quote.estimatedTotal, lang)})`
                        : `Accept listed price (${formatFCFA(quote.estimatedTotal, lang)})`}
                    </button>
                    <button
                      type="button"
                      data-testid="toggle-bargain-btn"
                      aria-pressed={bargainRequested}
                      onClick={() => setBargainRequested(true)}
                      className={`rounded-[var(--radius-btn)] border px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
                        bargainRequested
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
                      }`}
                    >
                      {isFr
                        ? 'Négocier / Proposer votre prix'
                        : 'Bargain / Propose your price'}
                    </button>
                  </div>

                  {bargainRequested && (
                    <div
                      data-testid="bargain-panel"
                      className="mt-3 space-y-3 rounded-[var(--radius-btn)] border border-[var(--accent)]/40 bg-[var(--bg-surface)] p-3.5"
                    >
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="bk-bargain-price"
                            className="block text-[11px] font-semibold text-[var(--text-secondary)]"
                          >
                            {isFr ? 'Votre offre proposée (FCFA)' : 'Your proposed price (FCFA)'}
                          </label>
                          <input
                            id="bk-bargain-price"
                            data-testid="bargain-price-input"
                            type="number"
                            min={1000}
                            step={500}
                            value={proposedPrice}
                            onChange={(e) => setProposedPrice(e.target.value)}
                            placeholder={String(Math.max(5000, Math.round(quote.estimatedTotal * 0.8)))}
                            className="mt-1 h-10 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 font-mono text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none tabular-nums"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="bk-bargain-note"
                            className="block text-[11px] font-semibold text-[var(--text-secondary)]"
                          >
                            {isFr ? 'Précision budget (optionnel)' : 'Budget note (optional)'}
                          </label>
                          <input
                            id="bk-bargain-note"
                            data-testid="bargain-note-input"
                            type="text"
                            value={bargainNote}
                            onChange={(e) => setBargainNote(e.target.value)}
                            placeholder={
                              isFr
                                ? 'ex. Petit projet de démarrage'
                                : 'e.g. Starting out / student project'
                            }
                            className="mt-1 h-10 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                          />
                        </div>
                      </div>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {isFr
                          ? 'Le studio verra votre proposition et pourra convenir d’un tarif final directement lors de la confirmation.'
                          : 'JT Studios will review your proposed amount and confirm the agreed final price with you.'}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-xs text-[var(--text-secondary)]">
                {isFr
                  ? `Le tarif pour ${serviceLabel} vous sera confirmé par le studio après réception de votre demande.`
                  : `JT Studios will confirm the price for ${serviceLabel} directly with you on WhatsApp.`}
              </p>
            )}
          </div>

          {errorMsg && (
            <p role="alert" className="text-sm font-medium text-[var(--status-err)]">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            data-testid="submit-booking-btn"
            className="reactive-btn inline-flex h-12 w-full items-center justify-center gap-2 rounded-[var(--radius-btn)] bg-[var(--accent)] px-6 text-sm font-bold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" />
            {submitting
              ? isFr
                ? 'Envoi en cours...'
                : 'Sending booking...'
              : t(lang, 'bookingSubmit')}
          </button>
          </form>

          {expiredNotice && !savedBooking && (
            <div
              data-testid="booking-expired-notice"
              role="status"
              className="flex items-start justify-between gap-3 rounded-[var(--radius-card)] border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-4 text-xs"
            >
              <div className="min-w-0 flex-1">
                <p className="font-display text-sm font-bold text-[var(--text-primary)]">
                  {isFr ? 'Demande expirée et supprimée' : 'Session Request Auto-Deleted'}
                </p>
                <p className="mt-1 text-[var(--text-secondary)]">
                  {isFr
                    ? 'Les demandes non confirmées sous 30 minutes sont supprimées automatiquement. Vous pouvez soumettre une nouvelle demande quand vous êtes prêt.'
                    : 'Unconfirmed booking requests are automatically deleted after 30 minutes. Please submit a new request when ready.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExpiredNotice(false)}
                aria-label="Dismiss expired notice"
                className="shrink-0 rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {savedBooking && (
            <motion.div
              ref={receiptRef}
              data-testid="booking-confirmation-receipt"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
              role="status"
              className={`space-y-4 rounded-[var(--radius-card)] border p-5 ${
                savedBooking.status === 'pending'
                  ? 'border-[var(--accent)] bg-[var(--bg-elevated)]'
                  : 'border-[var(--status-ok)] bg-[var(--bg-elevated)]'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-3.5">
                <div className="flex items-start gap-3">
                  {savedBooking.status === 'pending' ? (
                    <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
                  ) : (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-ok)]" />
                  )}
                  <div>
                    <p className="font-display text-base font-bold text-[var(--text-primary)]">
                      {savedBooking.status === 'pending'
                        ? t(lang, 'bookingSavedTitle')
                        : isFr
                          ? 'Séance confirmée par JT Studios !'
                          : 'Session Confirmed by JT Studios!'}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      {savedBooking.status === 'pending'
                        ? t(lang, 'bookingSavedSub')
                        : isFr
                          ? 'Votre réservation est confirmée. Rendez-vous à la date et l’heure choisies !'
                          : 'Your booking is confirmed. We have sent or prepared your WhatsApp confirmation.'}
                    </p>
                  </div>
                </div>

                <span
                  data-testid="booking-receipt-status"
                  className={`rounded-[var(--radius-btn)] border px-2.5 py-1 text-[11px] font-bold ${
                    savedBooking.status === 'pending'
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--status-ok)] bg-[var(--bg-surface)] text-[var(--status-ok)]'
                  }`}
                >
                  {getBookingStatusLabel(savedBooking.status, lang)}
                </span>
              </div>

              {savedBooking.status === 'pending' && (
                <div
                  data-testid="booking-pending-countdown"
                  className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
                >
                  <span className="text-[var(--text-secondary)]">
                    {isFr
                      ? 'Suppression automatique si non confirmée sous 30 min'
                      : 'Auto-deletes if unconfirmed within 30 min'}
                  </span>
                  <span className="font-mono font-bold text-[var(--accent)] tabular-nums">
                    {formatCountdownMmSs(
                      getRemainingPendingMs(savedBooking.createdAt, nowMs, PENDING_BOOKING_TTL_MS)
                    )}
                  </span>
                </div>
              )}

              {savedBooking.adminNote && (
                <div className="rounded-[var(--radius-btn)] border border-[var(--status-ok)] bg-[var(--bg-surface)] p-3 text-xs">
                  <p className="font-semibold text-[var(--status-ok)]">
                    {isFr ? 'Message du studio :' : 'Message from JT Studios:'}
                  </p>
                  <p className="mt-0.5 text-[var(--text-primary)]">{savedBooking.adminNote}</p>
                </div>
              )}

              <div className="grid gap-2.5 text-xs sm:grid-cols-2">
                <div className="rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
                  <p className="text-[var(--text-muted)]">{isFr ? 'Client' : 'Client'}</p>
                  <p className="mt-0.5 font-semibold text-[var(--text-primary)]">
                    {savedBooking.name}
                  </p>
                  {savedBooking.phone && (
                    <p className="font-mono text-[var(--text-secondary)] tabular-nums">
                      {savedBooking.phone}
                    </p>
                  )}
                </div>
                <div className="rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
                  <p className="text-[var(--text-muted)]">
                    {isFr ? 'Date & Heure' : 'Date & Time'}
                  </p>
                  <p className="mt-0.5 font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                    {savedBooking.date}
                    {savedBooking.preferredTime ? ` · ${savedBooking.preferredTime}` : ''}
                  </p>
                  <p className="mt-0.5 text-[var(--text-secondary)]">
                    {savedBooking.serviceLabel}
                    {savedBooking.packageName ? ` — ${savedBooking.packageName}` : ''}
                  </p>
                </div>
              </div>

              {(savedBooking.estimatedTotal > 0 || savedBooking.bargainRequested) && (
                <div className="space-y-2 rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5 text-xs">
                  {typeof savedBooking.agreedPrice === 'number' && savedBooking.agreedPrice > 0 ? (
                    <div
                      data-testid="receipt-agreed-price"
                      className="flex flex-wrap items-center justify-between gap-2"
                    >
                      <span className="font-semibold text-[var(--status-ok)]">
                        {isFr ? 'Tarif final convenu' : 'Agreed Final Price'}
                      </span>
                      <span className="font-mono text-sm font-bold text-[var(--status-ok)] tabular-nums">
                        {formatFCFA(savedBooking.agreedPrice, lang)}
                      </span>
                    </div>
                  ) : (
                    savedBooking.estimatedTotal > 0 && (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium text-[var(--text-secondary)]">
                          {isFr ? 'Tarif affiché' : 'Listed Session Total'}
                        </span>
                        <span className="font-mono text-sm font-bold text-[var(--accent)] tabular-nums">
                          {savedBooking.isFromPrice ? (isFr ? 'Dès ' : 'From ') : ''}
                          {formatFCFA(savedBooking.estimatedTotal, lang)}
                        </span>
                      </div>
                    )
                  )}

                  {savedBooking.bargainRequested && (
                    <div
                      data-testid="receipt-proposed-price"
                      className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2"
                    >
                      <span className="text-[var(--text-secondary)]">
                        {isFr ? 'Offre proposée (négociation)' : 'Proposed Bargain Offer'}
                      </span>
                      <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                        {typeof savedBooking.proposedPrice === 'number' &&
                        savedBooking.proposedPrice > 0
                          ? formatFCFA(savedBooking.proposedPrice, lang)
                          : isFr
                            ? 'À discuter'
                            : 'Open to discussion'}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {(savedBooking.depositAmount > 0 ||
                savedBooking.estimatedTotal > 0 ||
                typeof savedBooking.agreedPrice === 'number') && (
                <MoMoDepositCard
                  booking={savedBooking}
                  lang={lang}
                  onBookingUpdated={(updated) => setSavedBooking(updated)}
                />
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                {onOpenDeliveryPortal ? (
                  <button
                    type="button"
                    data-testid="open-delivery-portal-btn"
                    onClick={() => onOpenDeliveryPortal(savedBooking.id)}
                    className="reactive-btn inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-btn)] border border-[var(--accent)] bg-[var(--accent-soft)] px-3.5 text-xs font-bold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-contrast)]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>
                      {isFr
                        ? 'Ouvrir mon Espace Aperçus & Livraison'
                        : 'Open Client Proofing & Delivery Link'}
                    </span>
                  </button>
                ) : (
                  <a
                    href={`/${buildDeliveryPortalHash(savedBooking.id)}`}
                    data-testid="open-delivery-portal-btn"
                    className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-btn)] border border-[var(--accent)] bg-[var(--accent-soft)] px-3.5 text-xs font-bold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-contrast)]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>
                      {isFr
                        ? 'Ouvrir mon Espace Aperçus & Livraison'
                        : 'Open Client Proofing & Delivery Link'}
                    </span>
                  </a>
                )}

                <button
                  type="button"
                  onClick={handleResetBookingNotification}
                  className="text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--accent)]"
                >
                  {isFr ? 'Faire une autre réservation' : 'Book another session'}
                </button>
              </div>
            </motion.div>
          )}
        </div>

        {/* Booking Process, Direct Phone Info & Studio Directions */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
            <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
              {isFr ? 'Comment se passe la réservation ?' : 'How Booking Works'}
            </h3>
            <ol className="mt-4 space-y-4 text-sm text-[var(--text-secondary)]">
              <li className="flex gap-3">
                <span className="font-mono text-xs font-bold text-[var(--accent)]">01</span>
                <span>
                  {isFr
                    ? 'Choisissez votre formule, votre date souhaitée et vos options.'
                    : 'Choose your package, preferred date, and optional extras.'}
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-mono text-xs font-bold text-[var(--accent)]">02</span>
                <span>
                  {isFr
                    ? 'Envoyez votre demande : l’équipe JT Studios reçoit aussitôt la notification.'
                    : 'Click Book Session and JT Studios receives an instant dashboard notification.'}
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-mono text-xs font-bold text-[var(--accent)]">03</span>
                <span>
                  {isFr
                    ? 'Dès confirmation, vous êtes notifié ici et directement sur WhatsApp.'
                    : 'Once confirmed, you are notified right here and directly on WhatsApp.'}
                </span>
              </li>
            </ol>
          </div>

          <div className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
            <div className="flex items-start gap-3">
              <Phone className="mt-0.5 h-5 w-5 text-[var(--accent)]" />
              <div>
                <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                  {isFr ? 'Appeler directement ?' : 'Prefer to call directly?'}
                </h3>
                <div className="mt-2 space-y-1 font-mono text-sm text-[var(--accent)] tabular-nums">
                  <p>{isFr ? '650 241 568 (Appels & WhatsApp)' : '650 241 568 (Calls & WhatsApp)'}</p>
                  <p className="text-[var(--text-secondary)]">
                    {isFr ? '651 947 176 (Appels)' : '651 947 176 (Calls)'}
                  </p>
                  <p className="text-[var(--text-secondary)]">
                    {isFr ? '687 570 495 (Appels)' : '687 570 495 (Calls)'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
              <div>
                <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                  {t(lang, 'contactLocationTitle')}
                </h3>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  {t(lang, 'contactLocation')}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                  {isFr ? STUDIO_DIRECTIONS.landmarkFr : STUDIO_DIRECTIONS.landmarkEn}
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
          </div>

          <div className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
            <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
              {isFr ? 'Pourquoi choisir JT Studio ?' : 'Why Choose JT Studio'}
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[var(--text-secondary)]">
              {whyChoosePoints.map((point) => (
                <li key={point} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* All Official Package & Service Flyers */}
      <section className="mt-12 border-t border-[var(--border-subtle)] pt-10">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            {isFr ? 'Flyers Officiels du Studio' : 'Official Studio Flyers'}
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {isFr
              ? 'Appuyez sur un flyer ci-dessous pour consulter les détails complets en plein écran.'
              : 'Tap any flyer below to open and inspect the full details directly.'}
          </p>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(localizedFlyers).map(([key, flyer]) => (
            <SpotlightCard
              key={key}
              className="group overflow-hidden rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent)]"
            >
              <button
                type="button"
                onClick={() => setActiveFlyer({ title: flyer.title, url: flyer.url })}
                className="flex h-full w-full flex-col text-left"
              >
                <div className="aspect-[4/5] w-full overflow-hidden bg-[#090D16]">
                  <img
                    src={flyer.url}
                    alt={flyer.title}
                    className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <p className="font-display text-sm font-bold text-[var(--text-primary)]">
                      {flyer.title}
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">{flyer.caption}</p>
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)]">
                    <Eye className="h-3.5 w-3.5" />
                    {isFr ? 'Agrandir' : 'Open full size'}
                  </span>
                </div>
              </button>
            </SpotlightCard>
          ))}
        </div>
      </section>

      <AnimatePresence>
        {activeFlyer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-label={activeFlyer.title}
            onClick={() => setActiveFlyer(null)}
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
                onClick={() => setActiveFlyer(null)}
                aria-label="Close flyer preview"
                className="reactive-btn absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-btn)] bg-black/75 text-white hover:bg-black"
              >
                <X className="h-4 w-4" />
              </button>
              <img
                src={activeFlyer.url}
                alt={activeFlyer.title}
                className="max-h-[85vh] w-auto object-contain"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
