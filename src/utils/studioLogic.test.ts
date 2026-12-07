import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_HERO_SLIDES,
  DEFAULT_SEED_MEDIA,
  ORIGINAL_THEME_PRESET,
  PENDING_BOOKING_TTL_MS,
  STUDIO_DIRECTIONS,
  STUDIO_TESTIMONIALS,
  applyCategoryPromotion,
  buildAdminConfirmationWhatsAppMessage,
  buildCalendarMonthGrid,
  buildClientWhatsAppUrl,
  buildDeliveryPortalHash,
  buildDepositWhatsAppUrl,
  buildGalleryItemWhatsAppShareUrl,
  buildQuickContactWhatsAppUrl,
  buildWhatsAppBookingMessage,
  calculateBookingQuote,
  clearCategoryPromotion,
  computeBarometerMetrics,
  computeBookingAnalytics,
  extractDomainLabel,
  filterBookings,
  filterMediaItems,
  formatCalendarMonthTitle,
  formatCountdownMmSs,
  formatFCFA,
  formatFavoritesForInquiry,
  getActiveHeroSlides,
  getActivePromotionsSummary,
  getAvailableSettings,
  getBookingRevisionSummary,
  getBookingStatusLabel,
  getCustomServiceStartingPrice,
  getEffectivePlanPrice,
  getHashForRoute,
  getLocalizedOptionLabel,
  getLocalizedPackageCategory,
  getMediaCategoryLabel,
  getRemainingPendingMs,
  getStudioMoMoInstructions,
  moveHeroSlide,
  normalizeHeroSlides,
  parseDeliveryBookingIdFromLocation,
  parseIsoDateParts,
  parseRouteFromLocation,
  pruneExpiredPendingBookings,
  requiresStudioOrOutdoorSetting,
  sanitizeHttpUrl,
  shiftCalendarMonth,
  toggleFavoriteId,
  validateBookingInput,
} from './studioLogic';
import type { BookingRecord, MediaItem, PackageCatalogOverrides } from '../types/studio';

test('calculateBookingQuote computes birthday package + extras + 50% deposit', () => {
  const quote = calculateBookingQuote('birthday', 1, ['pre-shoot', 'photo-album']);
  assert.equal(quote.basePrice, 75000);
  assert.equal(quote.extrasTotal, 50000);
  assert.equal(quote.estimatedTotal, 125000);
  assert.equal(quote.depositAmount, 62500);
  assert.equal(quote.isFromPrice, true);
  assert.equal(quote.hasQuotedExtras, false);
});

test('calculateBookingQuote computes marriage package + extras + quoted drone + 50% deposit', () => {
  const quote = calculateBookingQuote('marriage', 1, [
    'pre-wedding-shoot',
    'wedding-photo-album',
    'drone-coverage',
  ]);
  assert.equal(quote.basePrice, 300000);
  assert.equal(quote.extrasTotal, 95000);
  assert.equal(quote.estimatedTotal, 395000);
  assert.equal(quote.depositAmount, 197500);
  assert.equal(quote.isFromPrice, true);
  assert.equal(quote.hasQuotedExtras, true);

  const msg = buildWhatsAppBookingMessage(
    {
      name: 'Nadine & Paul',
      serviceLabel: 'Marriage coverage',
      packageName: 'Elegance',
      venue: 'Bastos, Yaoundé',
      date: '2026-12-20',
    },
    quote,
    'en'
  );
  assert.match(msg, /Marriage coverage/);
  assert.match(msg, /Drone coverage \(Quoted separately\)/);
  assert.match(msg, /395,000 FCFA/);
});

test('calculateBookingQuote computes unbundled Design & Web packages, delivery timelines, and standalone rates', () => {
  // Unpriced post-production inquiries still return 0
  const unpricedOther = calculateBookingQuote('other', 0, [], undefined, 'Video editing');
  assert.equal(unpricedOther.estimatedTotal, 0);
  assert.equal(unpricedOther.depositAmount, 0);

  // Individual custom design/web starting prices
  assert.equal(getCustomServiceStartingPrice('Banner & flyer design'), 10000);
  assert.equal(getCustomServiceStartingPrice('Logo design'), 15000);
  assert.equal(getCustomServiceStartingPrice('Website & client portfolio'), 75000);
  assert.equal(getCustomServiceStartingPrice('The full brand package'), 150000);

  const logoQuote = calculateBookingQuote('other', 0, [], undefined, 'Logo design');
  assert.equal(logoQuote.basePrice, 15000);
  assert.equal(logoQuote.estimatedTotal, 15000);
  assert.equal(logoQuote.depositAmount, 7500);
  assert.equal(logoQuote.isFromPrice, true);

  // Plan 0: Flyers & Banners (10,000 FCFA, starting from 1 week+)
  const flyersDesign = calculateBookingQuote('design', 0, ['extra-flyer-single']);
  assert.equal(flyersDesign.basePrice, 10000);
  assert.equal(flyersDesign.extrasTotal, 10000);
  assert.equal(flyersDesign.estimatedTotal, 20000);
  assert.equal(flyersDesign.depositAmount, 10000);

  // Plan 1: Brand Logo (15,000 FCFA)
  const logoDesign = calculateBookingQuote('design', 1, []);
  assert.equal(logoDesign.basePrice, 15000);
  assert.equal(logoDesign.estimatedTotal, 15000);
  assert.equal(logoDesign.depositAmount, 7500);

  // Plan 2: Elegance Client Portfolio Website (75,000 FCFA) + optional logo add-on (15,000 FCFA)
  const elegancePortfolio = calculateBookingQuote('design', 2, ['addon-logo']);
  assert.equal(elegancePortfolio.basePrice, 75000);
  assert.equal(elegancePortfolio.extrasTotal, 15000);
  assert.equal(elegancePortfolio.estimatedTotal, 90000);
  assert.equal(elegancePortfolio.depositAmount, 45000);

  // Plan 3: Signature Business Website (150,000 FCFA)
  const signatureWebsite = calculateBookingQuote('design', 3, []);
  assert.equal(signatureWebsite.basePrice, 150000);
  assert.equal(signatureWebsite.estimatedTotal, 150000);
  assert.equal(signatureWebsite.depositAmount, 75000);

  const enDesign = getLocalizedPackageCategory('design', 'en');
  assert.equal(enDesign.plans.length, 4);
  assert.match(enDesign.plans[0].deliveryTime ?? '', /1 week/i);
  assert.match(enDesign.plans[1].deliveryTime ?? '', /1 week/i);
  assert.match(enDesign.plans[3].deliveryTime ?? '', /2 weeks/i);
  const elegancePlan = enDesign.plans[2];
  assert.equal(elegancePlan.name, 'Elegance');
  assert.ok(elegancePlan.items.includes('Customized client portfolio website (mobile and desktop)'));
  assert.ok(elegancePlan.items.includes('Direct WhatsApp and contact integrated'));
  assert.ok(elegancePlan.items.includes('Matching header banners and social link providers'));
  assert.ok(elegancePlan.items.includes('Two revision rounds including the delivery fee'));

  const frDesign = getLocalizedPackageCategory('design', 'fr');
  assert.equal(frDesign.label, 'Design & Web');
  assert.equal(frDesign.formats?.length, 4);
  assert.equal(frDesign.plans.length, 4);
});

test('validateBookingInput rejects past dates and busy dates', () => {
  const busy = ['2026-12-25'];
  const past = validateBookingInput({ name: 'Marie', date: '2026-12-01' }, busy, '2026-12-02');
  assert.equal(past.valid, false);

  const taken = validateBookingInput({ name: 'Marie', date: '2026-12-25' }, busy, '2026-12-02');
  assert.equal(taken.valid, false);
  assert.match(taken.error ?? '', /already booked/i);

  const ok = validateBookingInput({ name: 'Marie', date: '2026-12-28' }, busy, '2026-12-02');
  assert.equal(ok.valid, true);
});

test('requiresStudioOrOutdoorSetting returns true only for photo, video, and broadcast', () => {
  assert.equal(requiresStudioOrOutdoorSetting('photo'), true);
  assert.equal(requiresStudioOrOutdoorSetting('video'), true);
  assert.equal(requiresStudioOrOutdoorSetting('broadcast'), true);
  assert.equal(requiresStudioOrOutdoorSetting('event'), false);
  assert.equal(requiresStudioOrOutdoorSetting('birthday'), false);
  assert.equal(requiresStudioOrOutdoorSetting('marriage'), false);
  assert.equal(requiresStudioOrOutdoorSetting('design'), false);
  assert.equal(requiresStudioOrOutdoorSetting('other'), false);

  assert.deepEqual(getAvailableSettings('photo', 0), [
    'In the studio',
    'Outdoor, at your preferred location',
  ]);
  assert.ok(getAvailableSettings('video', 0).includes('In the studio'));
  assert.ok(getAvailableSettings('broadcast', 0).some((s) => s.startsWith('Outdoor')));

  const outdoorStarterQuote = calculateBookingQuote(
    'photo',
    0,
    [],
    'Outdoor, at your preferred location'
  );
  assert.equal(outdoorStarterQuote.basePrice, 35000);
  assert.equal(outdoorStarterQuote.isFromPrice, true);
});

test('validateBookingInput validates required phone and time when requested', () => {
  const missingPhone = validateBookingInput(
    { name: 'Marie', phone: '123', requirePhone: true, date: '2026-12-28', preferredTime: '10:00', requireTime: true },
    [],
    '2026-12-02'
  );
  assert.equal(missingPhone.valid, false);
  assert.match(missingPhone.error ?? '', /phone/i);

  const missingTime = validateBookingInput(
    { name: 'Marie', phone: '+237 650 241 568', requirePhone: true, date: '2026-12-28', preferredTime: '', requireTime: true },
    [],
    '2026-12-02'
  );
  assert.equal(missingTime.valid, false);
  assert.match(missingTime.error ?? '', /time/i);

  const validFull = validateBookingInput(
    { name: 'Marie', phone: '+237 650 241 568', requirePhone: true, date: '2026-12-28', preferredTime: '14:00', requireTime: true },
    [],
    '2026-12-02'
  );
  assert.equal(validFull.valid, true);
});

test('buildWhatsAppBookingMessage formats French and English outputs with phone and selectedItems', () => {
  const quote = calculateBookingQuote('photo', 1, []);
  const enMsg = buildWhatsAppBookingMessage(
    {
      name: 'Samuel E.',
      phone: '+237 650 241 568',
      serviceLabel: 'Photo shoot',
      packageName: 'Elegance',
      selectedItems: ['Family portraits', 'Fashion & modelling'],
      locationPlace: 'In the studio',
      date: '2026-12-18',
      preferredTime: '11:00',
      details: '2 outfits, gold backdrop',
    },
    quote,
    'en'
  );
  assert.match(enMsg, /Samuel E\./);
  assert.match(enMsg, /\+237 650 241 568/);
  assert.match(enMsg, /Family portraits, Fashion & modelling/);
  assert.match(enMsg, /11:00/);
  assert.match(enMsg, /70,000 FCFA/);

  const frMsg = buildWhatsAppBookingMessage(
    {
      name: 'Samuel E.',
      phone: '650241568',
      serviceLabel: 'Séance photo',
      packageName: 'Élégance',
      selectedItems: ['Portraits de famille'],
      date: '2026-12-18',
      preferredTime: '14:00',
    },
    quote,
    'fr'
  );
  assert.match(frMsg, /Bonjour JT Studios/);
  assert.match(frMsg, /Portraits de famille/);
  assert.match(frMsg, /70 000 FCFA/);
});

test('filterMediaItems filters published state, category, and English/French search query', () => {
  const sample: MediaItem[] = [
    {
      id: '1',
      title: 'Amina Editorial',
      titleFr: 'Éditorial Amina',
      caption: 'Golden hour studio portrait',
      captionFr: 'Portrait studio lumière dorée',
      clientName: 'Amina',
      sessionDate: '2026-11-20',
      category: 'photo',
      kind: 'image',
      url: '/a.jpg',
      featured: true,
      published: true,
      createdAt: '2026-11-20T10:00:00Z',
    },
    {
      id: '2',
      title: 'Draft Gala Film',
      caption: 'Color grade v2',
      clientName: 'Bastos Gala',
      sessionDate: '2026-11-22',
      category: 'video',
      kind: 'video',
      url: '/b.mp4',
      featured: false,
      published: false,
      createdAt: '2026-11-22T10:00:00Z',
    },
    {
      id: '3',
      title: 'Kamer Bakery Site',
      caption: 'Custom ordering website',
      clientName: 'Kamer Bakery',
      sessionDate: '2026-12-01',
      category: 'website',
      kind: 'link',
      url: '',
      projectUrl: 'https://kamerbakery.cm',
      featured: false,
      published: true,
      createdAt: '2026-12-01T10:00:00Z',
    },
    {
      id: '4',
      title: 'Crimson Petals Composite',
      caption: 'Photoshop retouch',
      clientName: 'JT Studios',
      sessionDate: '2026-12-01',
      category: 'photoshop',
      kind: 'image',
      url: '/c.jpg',
      featured: true,
      published: true,
      createdAt: '2026-12-01T10:01:00Z',
    },
  ];

  assert.equal(filterMediaItems(sample, 'all', '', true).length, 3);
  assert.equal(filterMediaItems(sample, 'all', '', false).length, 4);
  assert.equal(filterMediaItems(sample, 'website', '', true).length, 1);
  assert.equal(filterMediaItems(sample, 'photoshop', '', true).length, 1);
  assert.equal(filterMediaItems(sample, 'all', 'kamerbakery.cm', true).length, 1);
  assert.equal(filterMediaItems(sample, 'all', 'lumière dorée', true).length, 1);
  assert.equal(formatFCFA(25000, 'en'), '25,000 FCFA');
});

test('sanitizeHttpUrl accepts http/https and blocks javascript/data schemes', () => {
  assert.equal(sanitizeHttpUrl('https://www.jtstudios.cm/work'), 'https://www.jtstudios.cm/work');
  assert.equal(sanitizeHttpUrl('http://example.com'), 'http://example.com/');
  assert.equal(sanitizeHttpUrl('javascript:alert(1)'), undefined);
  assert.equal(sanitizeHttpUrl('data:text/html,<h1>x</h1>'), undefined);
  assert.equal(sanitizeHttpUrl('not a url'), undefined);
  assert.equal(extractDomainLabel('https://www.kamerbakery.cm/menu'), 'kamerbakery.cm');
});

test('parseRouteFromLocation and getHashForRoute support direct shareable URL hashes', () => {
  assert.equal(parseRouteFromLocation('/', ''), 'home');
  assert.equal(parseRouteFromLocation('/', '#about'), 'about');
  assert.equal(parseRouteFromLocation('/', '#/gallery'), 'gallery');
  assert.equal(parseRouteFromLocation('/', '#packages'), 'booking');
  assert.equal(parseRouteFromLocation('/', '#booking'), 'booking');
  assert.equal(parseRouteFromLocation('/', '#admin'), 'admin');
  assert.equal(parseRouteFromLocation('/admin', ''), 'admin');
  assert.equal(parseRouteFromLocation('/', '#testimonials'), 'home');

  assert.equal(getHashForRoute('home'), '');
  assert.equal(getHashForRoute('about'), '#about');
  assert.equal(getHashForRoute('gallery'), '#gallery');
  assert.equal(getHashForRoute('booking'), '#packages');
  assert.equal(getHashForRoute('admin'), '#admin');
});

test('localized French package categories, option labels, testimonials, and directions resolve cleanly', () => {
  const frMarriage = getLocalizedPackageCategory('marriage', 'fr');
  assert.equal(frMarriage.label, 'Mariage');
  assert.equal(frMarriage.plans.length, 3);
  assert.equal(frMarriage.plans[1].name, 'Élégance');
  assert.equal(getMediaCategoryLabel('website', 'fr'), 'Site Web');
  assert.equal(getLocalizedOptionLabel('In the studio', 'fr'), 'Au studio');

  assert.equal(STUDIO_TESTIMONIALS.length, 3);
  for (const item of STUDIO_TESTIMONIALS) {
    assert.ok(item.clientName.length > 3);
    assert.ok(item.quoteEn.length > 30);
    assert.ok(item.quoteFr.length > 30);
  }
  assert.ok(STUDIO_DIRECTIONS.mapsUrl.startsWith('https://www.google.com/maps/'));
});

test('getBookingStatusLabel, filterBookings, and buildAdminConfirmationWhatsAppMessage support studio confirmation flow', () => {
  assert.equal(getBookingStatusLabel('pending', 'en'), 'Pending Studio Confirmation');
  assert.equal(getBookingStatusLabel('confirmed', 'en'), 'Confirmed (Seen by Studio)');
  assert.equal(getBookingStatusLabel('confirmed', 'fr'), 'Confirmée (Vue par le studio)');

  const records: BookingRecord[] = [
    {
      id: 'bk-1001',
      name: 'Claudine N.',
      phone: '+237 677 112 233',
      serviceKey: 'marriage',
      serviceLabel: 'Marriage coverage',
      packageName: 'Elegance',
      selectedItems: ['Traditional wedding', 'Civil wedding'],
      venue: 'Bastos, Yaoundé',
      extras: ['Pre-wedding photoshoot'],
      estimatedTotal: 360000,
      isFromPrice: false,
      depositAmount: 180000,
      date: '2026-12-20',
      preferredTime: '09:00',
      status: 'pending',
      createdAt: '2026-12-01T10:00:00Z',
    },
    {
      id: 'bk-1002',
      name: 'Marc T.',
      phone: '+237 699 445 566',
      serviceKey: 'photo',
      serviceLabel: 'Photo shoot',
      packageName: 'Essential',
      locationPlace: 'In the studio',
      extras: [],
      estimatedTotal: 25000,
      isFromPrice: false,
      depositAmount: 0,
      date: '2026-12-22',
      preferredTime: '14:00',
      status: 'confirmed',
      adminNote: 'Studio backdrop lights ready at 14:00.',
      confirmedAt: '2026-12-01T11:30:00Z',
      createdAt: '2026-12-01T09:00:00Z',
    },
  ];

  assert.equal(filterBookings(records, 'all', '').length, 2);
  assert.equal(filterBookings(records, 'pending', '').length, 1);
  assert.equal(filterBookings(records, 'confirmed', '').length, 1);
  assert.equal(filterBookings(records, 'all', 'bk-1001')[0]?.name, 'Claudine N.');
  assert.equal(filterBookings(records, 'all', '699 445')[0]?.id, 'bk-1002');
  assert.equal(filterBookings(records, 'all', 'Traditional wedding')[0]?.id, 'bk-1001');

  const adminMsg = buildAdminConfirmationWhatsAppMessage(records[0], 'en');
  assert.match(adminMsg, /Claudine N\./);
  assert.doesNotMatch(adminMsg, /#bk-1001/);
  assert.match(adminMsg, /360,000 FCFA/);
  assert.match(adminMsg, /180,000 FCFA/);

  const adminMsgWithNote = buildAdminConfirmationWhatsAppMessage(records[1], 'en');
  assert.match(adminMsgWithNote, /Studio backdrop lights ready at 14:00/);

  const clientWaUrl = buildClientWhatsAppUrl(records[0], 'en');
  assert.ok(clientWaUrl.startsWith('https://wa.me/237677112233?text='));
});

test('computeBarometerMetrics scales smoothly on increments and decrements', () => {
  assert.equal(ORIGINAL_THEME_PRESET, 'royal-blue-gold');

  const empty = computeBarometerMetrics(0, 12, 16);
  assert.equal(empty.value, 0);
  assert.equal(empty.percent, 0);
  assert.equal(empty.activeSegments, 0);
  assert.equal(empty.tier, 'IDLE');

  const firstVideo = computeBarometerMetrics(1, 12, 16);
  assert.equal(firstVideo.value, 1);
  assert.ok(firstVideo.percent > 0);
  assert.ok(firstVideo.activeSegments >= 1);
  assert.equal(firstVideo.tier, 'CRUISE');

  const mid = computeBarometerMetrics(6, 12, 16);
  assert.equal(mid.percent, 50);
  assert.equal(mid.activeSegments, 8);
  assert.equal(mid.tier, 'BOOST');

  const peak = computeBarometerMetrics(11, 12, 16);
  assert.equal(peak.tier, 'PEAK');
  assert.ok(peak.activeSegments >= 14);

  const stepped = computeBarometerMetrics(15, 12, 16);
  assert.equal(stepped.scaleMax, 24);
  assert.equal(stepped.percent, 63);
});

test('hero slide helpers normalize, reorder, and fall back safely when all disabled', () => {
  assert.equal(DEFAULT_HERO_SLIDES.length, 10);

  const reordered = moveHeroSlide(DEFAULT_HERO_SLIDES, 0, 'down');
  assert.equal(reordered[0].id, DEFAULT_HERO_SLIDES[1].id);
  assert.equal(reordered[1].id, DEFAULT_HERO_SLIDES[0].id);

  // Moving first element up or last element down is a safe no-op
  assert.equal(moveHeroSlide(DEFAULT_HERO_SLIDES, 0, 'up')[0].id, DEFAULT_HERO_SLIDES[0].id);

  const allDisabled = DEFAULT_HERO_SLIDES.map((s) => ({ ...s, enabled: false }));
  assert.equal(getActiveHeroSlides(allDisabled).length, DEFAULT_HERO_SLIDES.length);

  const partial = DEFAULT_HERO_SLIDES.map((s, idx) => ({ ...s, enabled: idx < 3 }));
  assert.equal(getActiveHeroSlides(partial).length, 3);

  const normalized = normalizeHeroSlides([
    { id: 'x1', src: '  /assets/test.jpg ', alt: '', labelEn: 'Custom', labelFr: '' },
    { id: 'bad', src: '   ', alt: 'bad', labelEn: 'Bad', labelFr: 'Bad' },
  ]);
  assert.equal(normalized.length, 1);
  assert.equal(normalized[0].src, '/assets/test.jpg');
  assert.equal(normalized[0].labelFr, 'Custom');
});

test('gallery favorites toggle and inquiry formatting work in English and French', () => {
  let favs: string[] = [];
  favs = toggleFavoriteId(favs, 'seed-ps-photo-1');
  favs = toggleFavoriteId(favs, 'seed-banner-1');
  assert.deepEqual(favs, ['seed-ps-photo-1', 'seed-banner-1']);

  favs = toggleFavoriteId(favs, 'seed-ps-photo-1');
  assert.deepEqual(favs, ['seed-banner-1']);

  const picked = DEFAULT_SEED_MEDIA.slice(0, 2);
  const enMsg = formatFavoritesForInquiry(picked, 'en');
  assert.match(enMsg, /Selected style references from Gallery \(2\):/);
  assert.match(enMsg, /1\./);
  assert.match(enMsg, /2\./);

  const frMsg = formatFavoritesForInquiry(picked, 'fr');
  assert.match(frMsg, /Références sélectionnées dans la galerie \(2\) :/);
});

test('monthly availability calendar marks past, today, busy, and selected days cleanly', () => {
  assert.deepEqual(parseIsoDateParts('2026-12-18'), { year: 2026, monthIndex: 11, day: 18 });
  assert.deepEqual(shiftCalendarMonth(2026, 11, 1), { year: 2027, monthIndex: 0 });
  assert.deepEqual(shiftCalendarMonth(2026, 0, -1), { year: 2025, monthIndex: 11 });
  assert.equal(formatCalendarMonthTitle(2026, 11, 'en'), 'December 2026');
  assert.equal(formatCalendarMonthTitle(2026, 11, 'fr'), 'Décembre 2026');

  const grid = buildCalendarMonthGrid(2026, 11, {
    todayIso: '2026-12-06',
    busyDates: ['2026-12-18', '2026-12-25'],
    selectedDate: '2026-12-20',
  });
  assert.equal(grid.length, 42);

  const pastDay = grid.find((c) => c.isoDate === '2026-12-04');
  assert.ok(pastDay?.isPast && !pastDay.isSelectable);

  const todayCell = grid.find((c) => c.isoDate === '2026-12-06');
  assert.ok(todayCell?.isToday && todayCell.isSelectable);

  const busyCell = grid.find((c) => c.isoDate === '2026-12-18');
  assert.ok(busyCell?.isBusy && !busyCell.isSelectable);

  const selectedCell = grid.find((c) => c.isoDate === '2026-12-20');
  assert.ok(selectedCell?.isSelected && selectedCell.isSelectable);
});

test('30-minute pending booking auto-deletion and countdown helpers behave accurately', () => {
  assert.equal(PENDING_BOOKING_TTL_MS, 30 * 60 * 1000);

  const nowMs = Date.parse('2026-12-06T12:30:00.000Z');
  const records: BookingRecord[] = [
    {
      id: 'bk-fresh',
      name: 'Fresh Client',
      serviceKey: 'photo',
      serviceLabel: 'Photo shoot',
      extras: [],
      estimatedTotal: 25000,
      isFromPrice: false,
      depositAmount: 0,
      date: '2026-12-12',
      status: 'pending',
      createdAt: '2026-12-06T12:00:01.000Z', // 29m 59s old -> keep
    },
    {
      id: 'bk-stale',
      name: 'Expired Client',
      serviceKey: 'photo',
      serviceLabel: 'Photo shoot',
      extras: [],
      estimatedTotal: 25000,
      isFromPrice: false,
      depositAmount: 0,
      date: '2026-12-12',
      status: 'pending',
      createdAt: '2026-12-06T12:00:00.000Z', // exactly 30m old -> expire
    },
    {
      id: 'bk-confirmed-old',
      name: 'Confirmed Client',
      serviceKey: 'marriage',
      serviceLabel: 'Marriage coverage',
      extras: [],
      estimatedTotal: 300000,
      isFromPrice: false,
      depositAmount: 150000,
      date: '2026-12-20',
      status: 'confirmed',
      createdAt: '2026-12-06T08:00:00.000Z', // 4h 30m old, confirmed -> keep
    },
  ];

  const result = pruneExpiredPendingBookings(records, nowMs, PENDING_BOOKING_TTL_MS);
  assert.deepEqual(
    result.active.map((b) => b.id),
    ['bk-fresh', 'bk-confirmed-old']
  );
  assert.deepEqual(
    result.expired.map((b) => b.id),
    ['bk-stale']
  );

  const remainingFresh = getRemainingPendingMs(
    '2026-12-06T12:00:01.000Z',
    nowMs,
    PENDING_BOOKING_TTL_MS
  );
  assert.equal(remainingFresh, 1000);
  assert.equal(formatCountdownMmSs(remainingFresh), '00:01');
  assert.equal(formatCountdownMmSs(PENDING_BOOKING_TTL_MS), '30:00');
  assert.equal(formatCountdownMmSs(0), '00:00');
});

test('buildQuickContactWhatsAppUrl formats single-click WhatsApp contact links cleanly', () => {
  const enUrl = buildQuickContactWhatsAppUrl(
    'Marie N.',
    'Photo Shoots & Editing',
    'Outdoor portraits next Saturday',
    'en'
  );
  assert.ok(enUrl.startsWith('https://wa.me/237650241568?text='));
  assert.match(decodeURIComponent(enUrl), /Marie N\./);
  assert.match(decodeURIComponent(enUrl), /Photo Shoots & Editing/);
  assert.match(decodeURIComponent(enUrl), /Outdoor portraits next Saturday/);

  const frUrl = buildQuickContactWhatsAppUrl(
    'Jean K.',
    'Logo design',
    'Nouveau logo pour mon entreprise',
    'fr'
  );
  assert.match(decodeURIComponent(frUrl), /Bonjour JT Studios, je m'appelle Jean K\./);
});

test('dynamic admin pricing overrides, seasonal promos, custom packages, and client bargaining work end-to-end', () => {
  // 1. Admin raises flyer price from 10,000 to 30,000 and adds a brand-new custom package
  const customOverrides: PackageCatalogOverrides = {
    design: {
      plans: {
        'design-flyers': {
          price: 30000,
          deliveryTime: 'From 1 week and above (10 business days)',
        },
      },
      customPlans: [
        {
          id: 'custom-vip-ecommerce',
          name: 'E-Commerce Store',
          tag: 'Websites · Store',
          price: 250000,
          deliveryTime: 'From 3 weeks and above',
          items: ['Online product catalog', 'Mobile Money checkout'],
          isCustom: true,
        },
      ],
    },
    customServicePrices: {
      'Banner & flyer design': 12000,
    },
  };

  const raisedDesign = getLocalizedPackageCategory('design', 'en', customOverrides);
  assert.equal(raisedDesign.plans.length, 5);
  assert.equal(raisedDesign.plans[0].price, 30000);
  assert.equal(raisedDesign.plans[4].name, 'E-Commerce Store');
  assert.equal(raisedDesign.compare[0].length, 6); // header + 5 packages
  assert.equal(getCustomServiceStartingPrice('Banner & flyer design', customOverrides), 12000);

  // 2. Admin applies a 20% Christmas Promo discount to design
  const promoOverrides = applyCategoryPromotion(customOverrides, ['design'], 20, 'Christmas Promo');
  const promoDesign = getLocalizedPackageCategory('design', 'en', promoOverrides);
  assert.equal(promoDesign.categoryPromoLabel, 'Christmas Promo');
  assert.equal(promoDesign.plans[0].price, 30000);
  assert.equal(promoDesign.plans[0].promoPrice, 24000);
  assert.equal(getEffectivePlanPrice(promoDesign.plans[0]), 24000);
  assert.equal(promoDesign.plans[4].promoPrice, 200000);

  // Quote automatically uses promoPrice + 50% deposit
  const promoQuote = calculateBookingQuote('design', 0, [], undefined, undefined, promoOverrides);
  assert.equal(promoQuote.basePrice, 24000);
  assert.equal(promoQuote.estimatedTotal, 24000);
  assert.equal(promoQuote.depositAmount, 12000);

  // Clear promotion restores regular prices cleanly
  const clearedPromo = clearCategoryPromotion(promoOverrides, ['design']);
  const afterClear = getLocalizedPackageCategory('design', 'en', clearedPromo);
  assert.equal(afterClear.categoryPromoLabel, undefined);
  assert.equal(getEffectivePlanPrice(afterClear.plans[0]), 30000);

  // 3. Client bargain offer + Admin agreed final price in WhatsApp messages
  const bargainWa = buildWhatsAppBookingMessage(
    {
      name: 'Kevin B.',
      phone: '+237 655 001 122',
      serviceLabel: 'Design & Web',
      packageName: 'Flyers & Banners',
      date: '2026-12-28',
      preferredTime: '11:00',
      bargainRequested: true,
      proposedPrice: 8000,
      bargainNote: 'Starting small business',
    },
    calculateBookingQuote('design', 0, []),
    'en'
  );
  assert.match(bargainWa, /8,000 FCFA/);
  assert.match(bargainWa, /Starting small business/);

  const agreedRecord: BookingRecord = {
    id: 'bk-bargain-1',
    name: 'Kevin B.',
    phone: '+237 655 001 122',
    serviceKey: 'design',
    serviceLabel: 'Design & Web',
    packageName: 'Flyers & Banners',
    extras: [],
    estimatedTotal: 10000,
    isFromPrice: false,
    depositAmount: 4500,
    bargainRequested: true,
    proposedPrice: 8000,
    agreedPrice: 9000,
    date: '2026-12-28',
    preferredTime: '11:00',
    status: 'confirmed',
    createdAt: '2026-12-07T01:00:00Z',
  };
  const adminAgreedWa = buildAdminConfirmationWhatsAppMessage(agreedRecord, 'en');
  assert.match(adminAgreedWa, /Agreed price: 9,000 FCFA/);
});

test('active promo summary, French package overrides, and MoMo deposit instructions work cleanly', () => {
  const baseSummary = getActivePromotionsSummary({}, 'en');
  assert.equal(baseSummary.hasActivePromo, false);
  assert.equal(baseSummary.primaryCategory, null);

  const promo = applyCategoryPromotion({}, ['design'], 25, 'Christmas Promo', 'Promo de Noël');
  const enSummary = getActivePromotionsSummary(promo, 'en');
  assert.equal(enSummary.hasActivePromo, true);
  assert.equal(enSummary.primaryCategory, 'design');
  assert.equal(enSummary.primaryLabel, 'Christmas Promo');
  assert.equal(enSummary.maxDiscountPercent, 25);

  const frOverrides: PackageCatalogOverrides = {
    ...promo,
    design: {
      ...promo.design,
      introFr: 'Offres spéciales fêtes de fin d’année',
      plans: {
        ...(promo.design?.plans ?? {}),
        'design-flyers': {
          ...(promo.design?.plans?.['design-flyers'] ?? {}),
          nameFr: 'Flyers & Bannières Fêtes',
          itemsFr: ['2 flyers HD', '2 tours de révision'],
        },
      },
    },
  };

  const frSummary = getActivePromotionsSummary(frOverrides, 'fr');
  assert.equal(frSummary.hasActivePromo, true);
  assert.equal(frSummary.primaryLabel, 'Promo de Noël');

  const frCat = getLocalizedPackageCategory('design', 'fr', frOverrides);
  assert.equal(frCat.intro, 'Offres spéciales fêtes de fin d’année');
  assert.equal(frCat.plans[0].name, 'Flyers & Bannières Fêtes');
  assert.deepEqual(frCat.plans[0].items, ['2 flyers HD', '2 tours de révision']);

  const momoEn = getStudioMoMoInstructions('en');
  assert.equal(momoEn.mtnNumber, '+237 650 241 568');
  assert.equal(momoEn.orangeNumber, '+237 652 913 854');
  const momoFr = getStudioMoMoInstructions('fr');
  assert.match(momoFr.note, /MTN MoMo/);

  const depWaUrl = buildDepositWhatsAppUrl(
    { id: 'bk-test1234', name: 'Nadia', serviceLabel: 'Design & Web', packageName: 'Flyers', date: '2026-12-30' },
    4000,
    'en'
  );
  assert.ok(depWaUrl.startsWith('https://wa.me/237650241568?text='));
  assert.match(decodeURIComponent(depWaUrl), /bk-test1234/);
  assert.match(decodeURIComponent(depWaUrl), /4,000 FCFA/);
});

test('delivery portal route parsing, revision round limits, booking analytics, and gallery WhatsApp share links', () => {
  assert.equal(parseRouteFromLocation('/', '#delivery/bk-abc12345'), 'delivery');
  assert.equal(parseDeliveryBookingIdFromLocation('/', '#delivery/bk-abc12345'), 'bk-abc12345');
  assert.equal(buildDeliveryPortalHash('bk-abc12345'), '#delivery/bk-abc12345');
  assert.equal(getHashForRoute('delivery', 'bk-abc12345'), '#delivery/bk-abc12345');

  const sigSummary = getBookingRevisionSummary({ packageName: 'Signature', revisions: [] });
  assert.equal(sigSummary.max, 3);
  assert.equal(sigSummary.remaining, 3);
  assert.equal(sigSummary.canRequest, true);

  const usedSummary = getBookingRevisionSummary({
    packageName: 'Flyers',
    maxRevisions: 2,
    revisions: [
      { id: 'r1', round: 1, note: 'Bigger title', createdAt: '2026-12-07T00:00:00Z' },
      { id: 'r2', round: 2, note: 'Warmer gold', createdAt: '2026-12-07T01:00:00Z' },
    ],
  });
  assert.equal(usedSummary.used, 2);
  assert.equal(usedSummary.remaining, 0);
  assert.equal(usedSummary.canRequest, false);

  const sampleBookings: BookingRecord[] = [
    {
      id: 'bk-1',
      name: 'Alice',
      serviceKey: 'design',
      serviceLabel: 'Design & Web',
      packageName: 'Flyers & Banners',
      extras: [],
      estimatedTotal: 10000,
      isFromPrice: false,
      depositAmount: 5000,
      depositPayment: { status: 'verified', provider: 'mtn', reference: 'TXN1' },
      date: '2026-12-20',
      status: 'confirmed',
      createdAt: '2026-12-07T01:00:00Z',
    },
    {
      id: 'bk-2',
      name: 'Paul',
      serviceKey: 'marriage',
      serviceLabel: 'Marriage coverage',
      packageName: 'Elegance',
      extras: [],
      estimatedTotal: 400000,
      isFromPrice: false,
      depositAmount: 200000,
      depositPayment: { status: 'submitted', provider: 'orange', reference: 'OM99' },
      bargainRequested: true,
      proposedPrice: 360000,
      agreedPrice: 380000,
      date: '2026-12-22',
      status: 'confirmed',
      createdAt: '2026-12-07T02:00:00Z',
    },
    {
      id: 'bk-3',
      name: 'Eric',
      serviceKey: 'photo',
      serviceLabel: 'Photo shoot',
      packageName: 'Essential',
      extras: [],
      estimatedTotal: 25000,
      isFromPrice: true,
      depositAmount: 0,
      bargainRequested: true,
      proposedPrice: 20000,
      date: '2026-12-24',
      status: 'pending',
      createdAt: '2026-12-07T03:00:00Z',
    },
  ];

  const analytics = computeBookingAnalytics(sampleBookings);
  assert.equal(analytics.totalBookings, 3);
  assert.equal(analytics.confirmedCount, 2);
  assert.equal(analytics.pendingCount, 1);
  assert.equal(analytics.confirmedRevenue, 390000);
  assert.equal(analytics.pendingPipelineRevenue, 25000);
  assert.equal(analytics.verifiedDeposits, 5000);
  assert.equal(analytics.expectedDeposits, 205000);
  assert.equal(analytics.submittedDepositCount, 1);
  assert.equal(analytics.verifiedDepositCount, 1);
  assert.equal(analytics.bargainCount, 2);
  assert.equal(analytics.agreedBargainCount, 1);
  assert.equal(analytics.bargainConversionRate, 50);

  const shareUrl = buildGalleryItemWhatsAppShareUrl(DEFAULT_SEED_MEDIA[0], 'https://jtstudios.cm', 'fr');
  assert.ok(shareUrl.startsWith('https://wa.me/?text='));
  assert.match(decodeURIComponent(shareUrl), /JT Studios/);
  assert.match(decodeURIComponent(shareUrl), /#gallery/);
});


