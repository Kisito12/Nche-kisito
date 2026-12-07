import type {
  BookingRecord,
  BookingServiceKey,
  BookingStatus,
  HeroSlideConfig,
  Language,
  MediaCategory,
  MediaItem,
  PackageCatalogOverrides,
  PackageCategoryKey,
  PackagePlanConfig,
} from '../types/studio.ts';

export const WHATSAPP_NUMBER = '237650241568';

export interface PackagePlan {
  id: string;
  name: string;
  tag: string;
  price: number;
  promoPrice?: number;
  promoLabel?: string;
  deliveryTime?: string;
  blurb?: string;
  places?: string[];
  items: string[];
  top?: boolean;
  isCustom?: boolean;
  hidden?: boolean;
}

export interface PackageExtra {
  id: string;
  name: string;
  price: number;
  from?: boolean;
  quotedSeparately?: boolean;
  isNew?: boolean;
}

export type PackageTabKey = 'photo' | 'event' | 'birthday' | 'marriage' | 'design';

export interface PackageFormatOption {
  title: string;
  priceLabel: string;
  note?: string;
  desc: string;
  planId?: string;
}

export interface PackageCategory {
  key: PackageTabKey;
  label: string;
  intro: string;
  formats?: PackageFormatOption[];
  plans: PackagePlan[];
  compare: string[][];
  chipsTitle?: string;
  chips?: string[];
  chipsPriceLabel?: string;
  extras?: PackageExtra[];
  notes: string[];
  flyerUrl?: string;
  flyerTitle?: string;
  categoryPromoLabel?: string;
}

export const DELIVERY_NOTE =
  'Edited photos and videos are delivered within 7–14 calendar days, depending on the package.';

export const MARRIAGE_DELIVERY_NOTE =
  'Delivery timeline: Final edited photos and videos delivered within 30 calendar days after the last event.';

export const WHY_CHOOSE_JT = [
  'Professional and experienced team',
  'High-quality photos and cinematic videos',
  'Creative and personalized coverage',
  'Fast and reliable delivery',
  'Affordable & premium options',
];

export const STUDIO_FLYERS = {
  photo: {
    title: 'Photo Shoot Packages Flyer',
    url: '/assets/aistudio/e6914d77-45a2-49cb-a6ab-82a8c8fbf006_63bb109c.jpeg',
    caption: 'Studio shoot (from 25,000 FCFA) & Outdoor shoot (from 35,000 FCFA)',
  },
  event: {
    title: 'Event Coverage Packages Flyer',
    url: '/assets/aistudio/aee7927c-6a42-4eba-9666-4b58b3af3047_4553063f.jpeg',
    caption: 'Other event coverage packages starting from 35,000 FCFA',
  },
  marriage: {
    title: 'Marriage Packages Flyer',
    url: '/assets/aistudio/d039e1f7-7f36-4548-872e-7a4a9c103cf6_ba893431.jpeg',
    caption: 'Wedding coverage packages, additional services & payment terms',
  },
  services: {
    title: 'All Studio Services Flyer',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-06_at_21.19.11_37fc1b3e.jpeg',
    caption: 'Complete JT Studio Photography, Videography, Editing & Creative Services',
  },
} as const;

export const ALL_STUDIO_SERVICES = {
  photography: [
    'Wedding Photography',
    'Birthday Photoshoot',
    'Graduation Photography',
    'Engagement / Pre-Wedding Shoots',
    'Family & Portrait Photography',
    'Maternity & Newborn Photography',
    'Corporate & Business Photography',
    'Product & Brand Photography',
    'Event Photography (Church, Conferences, Parties, etc.)',
    'Real Estate & Interior Photography',
    'Fashion & Lifestyle Photography',
  ],
  videography: [
    'Wedding Videography & Wedding Films',
    'Birthday Event Coverage',
    'Graduation Ceremony Coverage',
    'Church Events & Conferences',
    'Corporate & Business Videos (Company Profile, Promos, Testimonials)',
    'Music Video Production',
    'Short Films & Documentaries',
    'Product / Brand Advertisement Videos',
    'Real Estate Video Tours',
    'Event Livestreaming (Weddings, Church, etc.)',
  ],
  editing: [
    {
      title: 'Professional Photo Editing',
      detail: 'Retouching, Color Grading, Enhancement',
    },
    {
      title: 'Professional Video Editing',
      detail: 'Cutting, Color Grading, Sound, Effects & Motion Graphics',
    },
  ],
  specialty: [
    { title: 'Drone', detail: 'Aerial Photo & Video' },
    { title: 'Photo Albums & Prints', detail: 'Printed keepsakes & albums' },
    { title: 'Live Streaming', detail: 'Weddings, Church & Events' },
    {
      title: 'Logos, Flyers & Banners',
      detail: 'Banners & Flyers from 10,000 FCFA · Logos from 15,000 FCFA',
    },
    {
      title: 'Websites & Portfolios',
      detail: 'Client Portfolios from 75,000 FCFA · Business Websites from 150,000 FCFA',
    },
    { title: 'Content Creation', detail: 'Reels, TikTok, YouTube, Social Media' },
  ],
};

export const PACKAGE_CATEGORIES: Record<PackageTabKey, PackageCategory> = {
  photo: {
    key: 'photo',
    label: 'Photo shoot',
    intro:
      'Professional, creative & high-quality photography in our studio or at a location you choose. Studio shoots start from 25,000 FCFA and outdoor shoots from 35,000 FCFA.',
    formats: [
      {
        title: 'Studio Shoot',
        priceLabel: 'From 25,000 FCFA',
        note: '7 Professionally Edited Pictures',
        desc: 'Clean, elegant and professional portraits in our studio.',
      },
      {
        title: 'Outdoor Shoot',
        priceLabel: 'From 35,000 FCFA',
        desc: 'Natural, vibrant and creative portraits at your preferred location.',
      },
    ],
    plans: [
      {
        id: 'photo-essential',
        name: 'Essential',
        tag: 'Studio only',
        price: 25000,
        places: ['In the studio'],
        items: [
          '7 professionally edited pictures',
          'Studio session (indoor)',
          'Up to 1 hour',
          'Digital delivery',
        ],
      },
      {
        id: 'photo-elegance',
        name: 'Elegance',
        tag: 'Studio or outdoor',
        price: 70000,
        places: ['In the studio', 'Outdoor, at my preferred location'],
        items: [
          '20 professionally edited pictures',
          'Up to 2 hours',
          '2 outfit changes',
          'Digital delivery',
        ],
      },
      {
        id: 'photo-signature',
        name: 'Signature',
        tag: 'Premium',
        price: 120000,
        top: true,
        places: ['Studio and outdoor'],
        items: [
          '30 professionally edited pictures',
          'Full session (studio and outdoor)',
          'Up to 3 hours',
          'Multiple outfit changes',
          'Creative concept & direction',
          'Digital delivery',
        ],
      },
    ],
    chipsTitle: 'Ideal for',
    chips: [
      'Personal portraits',
      'Family portraits',
      'Professional profiles (CV, LinkedIn, etc.)',
      'Fashion & modelling',
      'Special occasions & more',
    ],
    compare: [
      ['Price', '25,000 FCFA', '70,000 FCFA', '120,000 FCFA'],
      ['Edited pictures', '7', '20', '30'],
      ['Time', 'Up to 1 hour', 'Up to 2 hours', 'Up to 3 hours'],
      ['Setting', 'Studio only', 'Studio or outdoor', 'Studio and outdoor'],
      ['Outfit changes', '–', '2', 'Multiple'],
      ['Creative concept & direction', '–', '–', 'Included'],
      ['Delivery', 'Digital', 'Digital', 'Digital'],
    ],
    notes: [DELIVERY_NOTE],
    flyerUrl: STUDIO_FLYERS.photo.url,
    flyerTitle: STUDIO_FLYERS.photo.title,
  },
  event: {
    key: 'event',
    label: 'Event coverage',
    intro:
      "Capturing life's special moments, beyond weddings and birthdays. Packages start from 35,000 FCFA.",
    plans: [
      {
        id: 'event-essential',
        name: 'Essential',
        tag: 'Affordable',
        price: 35000,
        items: [
          '1 photographer',
          'Up to 2 hours of coverage',
          'Key event moments',
          '20–30 edited photos',
          'Digital delivery',
        ],
      },
      {
        id: 'event-elegance',
        name: 'Elegance',
        tag: 'Standard',
        price: 75000,
        items: [
          '1 photographer and 1 videographer',
          'Up to 4 hours of coverage',
          'Full event coverage',
          '60–80 edited photos',
          '2–3 minute highlight video',
          'Digital delivery',
        ],
      },
      {
        id: 'event-signature',
        name: 'Signature',
        tag: 'Premium',
        price: 150000,
        top: true,
        items: [
          '2 photographers and 1 videographer',
          'Up to 6 hours of coverage',
          'Extended event coverage',
          '120+ edited photos',
          '5–10 minute cinematic video',
          'Social media teaser (30–60 seconds)',
          'Digital and USB delivery',
        ],
      },
    ],
    chipsTitle: 'Events we cover (packages starting from 35,000 FCFA)',
    chipsPriceLabel: 'From 35,000 FCFA',
    chips: [
      'Baptism & child dedication',
      'Graduation & school events',
      'Church programs & conferences',
      'Corporate events & seminars',
      'Engagement & traditional ceremonies',
      'Baby showers & gender reveals',
      'Concerts & live performances',
      'Funerals & memorial services',
    ],
    compare: [
      ['Price', '35,000 FCFA', '75,000 FCFA', '150,000 FCFA'],
      ['Team', '1 photographer', '1 photo + 1 video', '2 photo + 1 video'],
      ['Coverage', 'Up to 2 hours', 'Up to 4 hours', 'Up to 6 hours'],
      ['Edited photos', '20–30', '60–80', '120+'],
      ['Video', '–', '2–3 min highlight', '5–10 min cinematic'],
      ['Social teaser', '–', '–', '30–60 seconds'],
      ['Delivery', 'Digital', 'Digital', 'Digital & USB'],
    ],
    notes: [DELIVERY_NOTE],
    flyerUrl: STUDIO_FLYERS.event.url,
    flyerTitle: STUDIO_FLYERS.event.title,
  },
  birthday: {
    key: 'birthday',
    label: 'Birthday coverage',
    intro:
      'Capture your birthday celebration and create lasting memories with photography, cinema highlight film, or both.',
    plans: [
      {
        id: 'bday-essential',
        name: 'Essential',
        tag: 'Affordable',
        price: 35000,
        blurb: 'Simple and memorable birthday coverage.',
        items: [
          '1 photographer',
          'Up to 2 hours of birthday coverage',
          'Cake cutting and birthday portraits',
          'Family and friends group pictures',
          '30 professionally edited photos',
          'Digital delivery',
        ],
      },
      {
        id: 'bday-elegance',
        name: 'Elegance',
        tag: 'Standard',
        price: 75000,
        blurb: 'Complete photo and highlight video coverage.',
        items: [
          '1 photographer and 1 videographer',
          'Up to 4 hours of coverage',
          'Preparation and decoration shots',
          'Cake cutting, speeches and celebration',
          '70 professionally edited photos',
          '2–3 minute birthday highlight video',
          'Digital delivery',
        ],
      },
      {
        id: 'bday-signature',
        name: 'Signature',
        tag: 'Premium',
        price: 150000,
        top: true,
        blurb: 'The complete, cinematic birthday experience.',
        items: [
          '1 photographer and 1 videographer',
          'Up to 6 hours of coverage',
          'Pre-birthday portrait session',
          'Full party coverage (arrival, cake, speeches, dancing)',
          '120 professionally edited photos',
          '3–5 minute cinematic birthday highlight',
          '15–25 minute birthday film',
          '30-second social media teaser',
          'Digital and USB delivery',
        ],
      },
    ],
    extras: [
      { id: 'pre-shoot', name: 'Pre-birthday photoshoot', price: 25000 },
      { id: 'extra-photo', name: 'Extra photographer', price: 25000 },
      { id: 'extra-video', name: 'Extra videographer', price: 35000 },
      { id: 'photo-album', name: 'Birthday photo album', price: 25000, from: true },
      { id: 'extra-hour', name: 'Additional coverage hour', price: 10000 },
    ],
    compare: [
      ['Price', '35,000 FCFA', '75,000 FCFA', '150,000 FCFA'],
      ['Team', '1 photographer', '1 photo + 1 video', '1 photo + 1 video'],
      ['Coverage', 'Up to 2 hours', 'Up to 4 hours', 'Up to 6 hours'],
      ['Edited photos', '30', '70', '120'],
      ['Video', '–', '2–3 min highlight', '3–5 min highlight + 15–25 min film'],
      ['Pre-birthday portraits', '–', '–', 'Included'],
      ['Social teaser', '–', '–', '30 seconds'],
      ['Delivery', 'Digital', 'Digital', 'Digital & USB'],
    ],
    notes: [
      'Payment: 50% booking deposit to confirm your date, and 50% balance before or on the event day.',
      DELIVERY_NOTE,
    ],
  },
  marriage: {
    key: 'marriage',
    label: 'Marriage coverage',
    intro:
      'Capturing your love story, creating timeless memories. Full photo, cinema video, and drone options for Traditional, Civil, Church, and Reception celebrations.',
    plans: [
      {
        id: 'marriage-essential',
        name: 'Essential',
        tag: 'Affordable',
        price: 150000,
        blurb: 'Professional coverage at an accessible price. Perfect for intimate weddings and smart couples.',
        items: [
          '1 Photographer & 1 Videographer',
          'Civil or Church wedding and Reception (same day)',
          'Up to 6 hours of coverage',
          '100 professionally edited photos',
          '3-minute wedding highlight video',
          'Digital delivery',
        ],
      },
      {
        id: 'marriage-elegance',
        name: 'Elegance',
        tag: 'Standard',
        price: 300000,
        blurb: 'A more complete coverage of your special day. More coverage, more moments, more memories.',
        items: [
          '1 Photographer & 1 Videographer',
          'Traditional, Civil, Church and Reception coverage',
          'Up to 16 total coverage hours (across agreed event dates)',
          '200 professionally edited photos',
          '5-minute cinematic highlight video',
          '30-minute wedding film',
          'Digital delivery',
        ],
      },
      {
        id: 'marriage-signature',
        name: 'Signature',
        tag: 'Premium',
        price: 550000,
        top: true,
        blurb: 'The complete, cinematic wedding experience. Luxury details for a lifetime of memories.',
        items: [
          '2 Photographers & 2 Videographers',
          'Traditional, Civil, Church and Reception coverage',
          'Up to 24 total coverage hours (across agreed event dates)',
          '400 professionally edited photos',
          '7-minute cinematic highlight video',
          '60-minute full wedding film',
          'Pre-wedding photoshoot (60,000 FCFA)',
          'Social media teaser (30–60 seconds)',
          'Wedding photo album',
          'Digital and USB delivery',
        ],
      },
    ],
    chipsTitle: 'Disciplines included & available',
    chips: [
      'Photography',
      'Videography',
      'Drone coverage (optional)',
      'Professional editing',
    ],
    extras: [
      { id: 'pre-wedding-shoot', name: 'Pre-wedding photoshoot', price: 60000, isNew: true },
      { id: 'marriage-extra-photo', name: 'Extra photographer', price: 35000 },
      { id: 'marriage-extra-video', name: 'Extra videographer', price: 45000 },
      { id: 'wedding-photo-album', name: 'Wedding photo album', price: 35000, from: true },
      { id: 'marriage-extra-hour', name: 'Additional coverage hour', price: 15000 },
      { id: 'drone-coverage', name: 'Drone coverage', price: 0, quotedSeparately: true },
    ],
    compare: [
      ['Price', '150,000 FCFA', '300,000 FCFA', '550,000 FCFA'],
      ['Team', '1 photo + 1 video', '1 photo + 1 video', '2 photo + 2 video'],
      [
        'Ceremonies',
        'Civil or Church + Reception',
        'Traditional, Civil, Church + Reception',
        'Traditional, Civil, Church + Reception',
      ],
      [
        'Coverage',
        'Up to 6 hours (same day)',
        'Up to 16 hours (agreed dates)',
        'Up to 24 hours (agreed dates)',
      ],
      ['Edited photos', '100', '200', '400'],
      ['Highlight video', '3-minute highlight', '5-minute cinematic', '7-minute cinematic'],
      ['Full wedding film', '–', '30-minute wedding film', '60-minute full film'],
      ['Pre-wedding photoshoot', 'Optional (+60,000 FCFA)', 'Optional (+60,000 FCFA)', 'Included'],
      ['Social media teaser', '–', '–', '30–60 seconds'],
      ['Wedding photo album', 'Optional (from 35,000 FCFA)', 'Optional (from 35,000 FCFA)', 'Included'],
      ['Delivery', 'Digital', 'Digital', 'Digital & USB'],
    ],
    notes: [
      'Payment terms: 50% booking deposit to secure your date, and 50% balance before or on the wedding day.',
      MARRIAGE_DELIVERY_NOTE,
    ],
    flyerUrl: STUDIO_FLYERS.marriage.url,
    flyerTitle: STUDIO_FLYERS.marriage.title,
  },
  design: {
    key: 'design',
    label: 'Design & Web',
    intro:
      'Focused standalone packages for Flyers & Banners (from 10,000 FCFA), Brand Logos (from 15,000 FCFA), Elegance Client Portfolio Websites (75,000 FCFA), and Signature Websites with built-in Portfolios (150,000 FCFA).',
    formats: [
      {
        title: 'Flyers & Banners',
        priceLabel: 'From 10,000 FCFA',
        note: 'Delivery: From 1 week and above',
        desc: 'Dedicated package for event flyers, promotional posters, and social banners.',
        planId: 'design-flyers',
      },
      {
        title: 'Logo Design',
        priceLabel: 'From 15,000 FCFA',
        note: 'Delivery: From 1 week and above',
        desc: 'Standalone custom logo identity, transparent PNG/vector exports, and color palette.',
        planId: 'design-logo',
      },
      {
        title: 'Elegance Portfolio (Website)',
        priceLabel: 'From 75,000 FCFA',
        note: 'Website + Portfolio · From 1 week+',
        desc: 'Customized client portfolio website integrated with direct WhatsApp & header banners.',
        planId: 'design-elegance',
      },
      {
        title: 'Signature Business Website',
        priceLabel: 'From 150,000 FCFA',
        note: 'Websites & Portfolio · From 2 weeks+',
        desc: 'Full multi-section company website with client portfolio section, booking flow & launch.',
        planId: 'design-signature',
      },
    ],
    plans: [
      {
        id: 'design-flyers',
        name: 'Flyers & Banners',
        tag: 'Flyers & Banners',
        price: 10000,
        deliveryTime: 'From 1 week and above (7+ business days)',
        blurb: 'Starter package focused strictly on flyers and banners at an accessible starting rate.',
        items: [
          'Custom promotional flyer or event banner design',
          'High-resolution PNG, print-ready PDF & WhatsApp social sizes',
          'Tailored typography & color hierarchy for your event or promo',
          '2 revision rounds included',
          'Delivery: From 1 week and above (7+ business days)',
        ],
      },
      {
        id: 'design-logo',
        name: 'Brand Logo',
        tag: 'Logo Design',
        price: 15000,
        deliveryTime: 'From 1 week and above (7+ business days)',
        blurb: 'Standalone logo identity crafted for startups, creators, and growing businesses.',
        items: [
          'Custom Brand Logo (2 original creative concepts)',
          'High-resolution PNG, scalable vector & light/dark versions',
          'Brand color palette & typography guide',
          '2 revision rounds included',
          'Delivery: From 1 week and above (7+ business days)',
        ],
      },
      {
        id: 'design-elegance',
        name: 'Elegance',
        tag: 'Websites · Client Portfolio',
        price: 75000,
        deliveryTime: 'From 1–2 weeks (7–14 business days)',
        blurb: 'Customized client portfolio website built to showcase your work and convert visitors.',
        items: [
          'Customized client portfolio website (mobile and desktop)',
          'Direct WhatsApp and contact integrated',
          'Matching header banners and social link providers',
          'Two revision rounds including the delivery fee',
          'Delivery: From 1–2 weeks (7–14 business days)',
        ],
      },
      {
        id: 'design-signature',
        name: 'Signature',
        tag: 'Websites · Business & Portfolio',
        price: 150000,
        top: true,
        deliveryTime: 'From 2 weeks and above (14+ business days)',
        blurb: 'Complete multi-section website with an integrated portfolio showcase built under Websites.',
        items: [
          'Custom Multi-Section Business Website + Client Portfolio section',
          'Responsive mobile and desktop engineering',
          'Direct WhatsApp & online inquiry / booking integration',
          'Hosting, domain & launch deployment support',
          'Three revision rounds including the delivery fee',
          'Delivery: From 2 weeks and above (14+ business days)',
        ],
      },
    ],
    chipsTitle: 'Disciplines & Starting Rates',
    chips: [
      'Flyers & Banners · From 10,000 FCFA',
      'Brand Logo · From 15,000 FCFA',
      'Elegance Portfolio Website · 75,000 FCFA',
      'Signature Business Website · 150,000 FCFA',
    ],
    extras: [
      { id: 'extra-flyer-single', name: 'Additional banner or flyer', price: 10000 },
      { id: 'extra-flyer-pack', name: '3 promotional flyers / banners pack', price: 25000 },
      { id: 'addon-logo', name: 'Custom brand logo & color guide', price: 15000 },
      { id: 'addon-business-cards', name: 'Business card design (print-ready)', price: 15000 },
      { id: 'addon-domain-hosting', name: 'Domain & hosting setup support', price: 25000, from: true },
      { id: 'addon-brand-shoot', name: 'Studio brand photoshoot (Jacquino)', price: 25000, from: true },
    ],
    compare: [
      ['Price', '10,000 FCFA', '15,000 FCFA', '75,000 FCFA', '150,000 FCFA'],
      ['Primary Focus', 'Flyers & Banners', 'Brand Logo', 'Client Portfolio Website', 'Business Website & Portfolio'],
      ['Web & Portfolio', '–', '–', 'Customized Client Portfolio', 'Full Website + Portfolio'],
      ['WhatsApp Integration', '–', '–', 'Direct WhatsApp & Contact', 'Full Inquiry / Booking Flow'],
      ['Header & Social Links', 'Ready for WhatsApp/Print', 'Social Profile Avatars', 'Matching Header + Social Links', 'Full Brand Web Headers'],
      ['Revisions', '2 rounds', '2 rounds', '2 rounds (incl. delivery)', '3 rounds (incl. delivery)'],
      ['Delivery Timeline', 'From 1 week and above', 'From 1 week and above', 'From 1–2 weeks', 'From 2 weeks and above'],
    ],
    notes: [
      'Standalone starting rates: Flyers & Banners from 10,000 FCFA (1+ week), Logos from 15,000 FCFA (1+ week), Elegance Portfolio Website 75,000 FCFA (1–2 weeks), Signature Business Website 150,000 FCFA (2+ weeks).',
      'Need custom pricing or a seasonal discount? Use the "Bargain / Propose your price" option right inside the booking form below.',
      'Payment terms: 50% deposit to start design/development, and 50% balance on final approval and delivery.',
    ],
  },
};

export const DESIGN_WEB_FOCUS_OPTIONS = [
  'Banner & flyer design (from 10,000 FCFA)',
  'Logo design (from 15,000 FCFA)',
  'Client portfolio website (from 75,000 FCFA)',
  'Business website & portfolio (from 150,000 FCFA)',
  'Business cards & stationery (from 15,000 FCFA)',
];

export const CUSTOM_SERVICE_BASE_PRICES: Record<string, number> = {
  'Banner & flyer design': 10000,
  'Logo design': 15000,
  'Website & client portfolio': 75000,
  'The full brand package': 150000,
};

export function getCustomServiceStartingPrice(
  label?: string,
  overrides?: PackageCatalogOverrides
): number {
  if (!label) return 0;
  const overridePrice = overrides?.customServicePrices?.[label];
  if (typeof overridePrice === 'number' && Number.isFinite(overridePrice) && overridePrice >= 0) {
    return Math.round(overridePrice);
  }
  return CUSTOM_SERVICE_BASE_PRICES[label] ?? 0;
}

export function getEffectivePlanPrice(plan: Pick<PackagePlan, 'price' | 'promoPrice'>): number {
  if (
    typeof plan.promoPrice === 'number' &&
    Number.isFinite(plan.promoPrice) &&
    plan.promoPrice >= 0 &&
    plan.promoPrice < plan.price
  ) {
    return Math.round(plan.promoPrice);
  }
  return Math.round(plan.price);
}

export function applyCategoryPromotion(
  currentOverrides: PackageCatalogOverrides | undefined,
  categoryKeys: PackageCategoryKey[],
  discountPercent: number,
  promoLabel: string,
  promoLabelFr?: string
): PackageCatalogOverrides {
  const safePercent = Math.max(1, Math.min(90, Math.round(discountPercent)));
  const cleanLabel = promoLabel.trim() || 'Promo';
  const cleanLabelFr = promoLabelFr?.trim() || undefined;
  const next: PackageCatalogOverrides = structuredClone(currentOverrides ?? {});

  for (const catKey of categoryKeys) {
    const baseCategory = PACKAGE_CATEGORIES[catKey];
    if (!baseCategory) continue;
    const catOverride = { ...(next[catKey] ?? {}) };
    const planOverrides = { ...(catOverride.plans ?? {}) };

    for (const plan of baseCategory.plans) {
      const existing = planOverrides[plan.id] ?? {};
      const basePrice =
        typeof existing.price === 'number' && existing.price > 0 ? existing.price : plan.price;
      const rawDiscounted = Math.round((basePrice * (100 - safePercent)) / 100);
      const roundedDiscounted = Math.max(500, Math.round(rawDiscounted / 500) * 500);
      planOverrides[plan.id] = {
        ...existing,
        promoPrice: roundedDiscounted < basePrice ? roundedDiscounted : Math.max(500, basePrice - 500),
        promoLabel: cleanLabel,
        ...(cleanLabelFr ? { promoLabelFr: cleanLabelFr } : {}),
      };
    }

    if (Array.isArray(catOverride.customPlans)) {
      catOverride.customPlans = catOverride.customPlans.map((cp) => {
        const rawDiscounted = Math.round((cp.price * (100 - safePercent)) / 100);
        const roundedDiscounted = Math.max(500, Math.round(rawDiscounted / 500) * 500);
        return {
          ...cp,
          promoPrice:
            roundedDiscounted < cp.price ? roundedDiscounted : Math.max(500, cp.price - 500),
          promoLabel: cleanLabel,
          ...(cleanLabelFr ? { promoLabelFr: cleanLabelFr } : {}),
        };
      });
    }

    catOverride.plans = planOverrides;
    catOverride.categoryPromoLabel = cleanLabel;
    if (cleanLabelFr) {
      catOverride.categoryPromoLabelFr = cleanLabelFr;
    }
    next[catKey] = catOverride;
  }

  return next;
}

export function clearCategoryPromotion(
  currentOverrides: PackageCatalogOverrides | undefined,
  categoryKeys: PackageCategoryKey[]
): PackageCatalogOverrides {
  const next: PackageCatalogOverrides = structuredClone(currentOverrides ?? {});
  for (const catKey of categoryKeys) {
    const catOverride = next[catKey];
    if (!catOverride) continue;
    if (catOverride.plans) {
      for (const planId of Object.keys(catOverride.plans)) {
        const entry = { ...catOverride.plans[planId] };
        delete entry.promoPrice;
        delete entry.promoLabel;
        delete entry.promoLabelFr;
        catOverride.plans[planId] = entry;
      }
    }
    if (Array.isArray(catOverride.customPlans)) {
      catOverride.customPlans = catOverride.customPlans.map((cp) => {
        const copy = { ...cp };
        delete copy.promoPrice;
        delete copy.promoLabel;
        delete copy.promoLabelFr;
        return copy;
      });
    }
    delete catOverride.categoryPromoLabel;
    delete catOverride.categoryPromoLabelFr;
    next[catKey] = catOverride;
  }
  return next;
}

export const CUSTOM_SERVICES = [
  'Video editing',
  'Photo editing & retouching',
  'Logo design',
  'Banner & flyer design',
  'Website & client portfolio',
  'The full brand package',
];

export const PHOTO_SHOOT_STYLES = [
  'Personal portraits',
  'Family portraits',
  'Professional profiles (CV, LinkedIn)',
  'Fashion & modelling',
  'Special occasions',
  'Maternity & newborn',
  'Product & brand photography',
];

export const BIRTHDAY_FOCUS_OPTIONS = [
  'Birthday party & cake cutting',
  'Pre-birthday portrait session',
  'Preparation & decoration shots',
  'Family & friends group portraits',
  'Speeches & dancing',
];

export const MARRIAGE_CEREMONY_OPTIONS = {
  essential: ['Civil wedding & Reception (same day)', 'Church wedding & Reception (same day)'],
  full: ['Traditional wedding', 'Civil wedding', 'Church wedding', 'Reception'],
} as const;

export const VIDEO_PRODUCTION_TYPES = [
  'Corporate & business videos',
  'Music video production',
  'Short films & documentaries',
  'Product / brand advertisement videos',
  'Real estate video tours',
  'Content creation (Reels, TikTok, YouTube)',
  'Drone (Aerial photo & video)',
];

export const BROADCAST_EVENT_TYPES = [
  'Wedding livestreaming',
  'Church & conference livestreaming',
  'Corporate / seminar livestreaming',
  'Concert & live show broadcast',
  'Special event broadcast',
];

export const CUSTOM_SERVICE_SCOPES: Record<string, string[]> = {
  'Video editing': [
    'Cutting & pacing',
    'Color grading',
    'Sound & effects',
    'Motion graphics & titles',
    'Social media reels',
  ],
  'Photo editing & retouching': [
    'Portrait retouching',
    'Color grading',
    'Background & lighting enhancement',
    'Product photo cleanup',
  ],
  'Logo design': [
    'New brand logo',
    'Logo refresh / redesign',
    'Brand color & typography guide',
  ],
  'Banner & flyer design': [
    'Event flyer / poster',
    'Promotional banner',
    'Business cards',
    'Social media graphics',
  ],
  'Website & client portfolio': [
    'Business website',
    'Client portfolio site',
    'Booking / landing page',
    'Website redesign',
  ],
  'The full brand package': [
    'Logo & brand identity',
    'Flyers & banners',
    'Website & portfolio',
    'Photo & promo video launch',
  ],
};

export const TIME_PRESETS = ['09:00', '11:00', '14:00', '16:00'] as const;

export function requiresStudioOrOutdoorSetting(serviceKey: BookingServiceKey): boolean {
  return serviceKey === 'photo' || serviceKey === 'video' || serviceKey === 'broadcast';
}

export function getAvailableSettings(serviceKey: BookingServiceKey, planIndex: number): string[] {
  if (serviceKey === 'photo') {
    if (planIndex === 2) {
      return ['Studio and outdoor', 'In the studio', 'Outdoor, at your preferred location'];
    }
    return ['In the studio', 'Outdoor, at your preferred location'];
  }
  if (serviceKey === 'video') {
    return ['In the studio', 'Outdoor, at your preferred location', 'Studio and outdoor'];
  }
  if (serviceKey === 'broadcast') {
    return ['In the studio', 'Outdoor, at your event location'];
  }
  return [];
}

export function formatFCFA(amount: number, lang: Language = 'en'): string {
  const formatted =
    lang === 'fr'
      ? Math.round(amount).toLocaleString('fr-FR').replace(/\u202f/g, ' ')
      : Math.round(amount).toLocaleString('en-US');
  return `${formatted} FCFA`;
}

export function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export interface QuoteResult {
  basePrice: number;
  extrasTotal: number;
  estimatedTotal: number;
  depositAmount: number;
  isFromPrice: boolean;
  hasQuotedExtras: boolean;
  selectedExtras: PackageExtra[];
}

export function calculateBookingQuote(
  serviceKey: BookingServiceKey,
  planIndex: number,
  selectedExtraIds: string[],
  settingLabel?: string,
  customServiceLabel?: string,
  overrides?: PackageCatalogOverrides
): QuoteResult {
  if (serviceKey === 'other') {
    const customBase = getCustomServiceStartingPrice(customServiceLabel, overrides);
    if (customBase > 0) {
      return {
        basePrice: customBase,
        extrasTotal: 0,
        estimatedTotal: customBase,
        depositAmount: Math.round(customBase / 2),
        isFromPrice: true,
        hasQuotedExtras: false,
        selectedExtras: [],
      };
    }
    return {
      basePrice: 0,
      extrasTotal: 0,
      estimatedTotal: 0,
      depositAmount: 0,
      isFromPrice: false,
      hasQuotedExtras: false,
      selectedExtras: [],
    };
  }

  if (
    serviceKey !== 'photo' &&
    serviceKey !== 'event' &&
    serviceKey !== 'birthday' &&
    serviceKey !== 'marriage' &&
    serviceKey !== 'design'
  ) {
    return {
      basePrice: 0,
      extrasTotal: 0,
      estimatedTotal: 0,
      depositAmount: 0,
      isFromPrice: false,
      hasQuotedExtras: false,
      selectedExtras: [],
    };
  }

  const category = getLocalizedPackageCategory(serviceKey, 'en', overrides, false);
  const safeIndex = Math.max(0, Math.min(planIndex, category.plans.length - 1));
  const plan = category.plans[safeIndex];
  const effectivePlanPrice = plan ? getEffectivePlanPrice(plan) : 0;
  const isOutdoorStarterPhoto =
    serviceKey === 'photo' &&
    safeIndex === 0 &&
    Boolean(settingLabel && settingLabel.toLowerCase().includes('outdoor'));
  const basePrice = isOutdoorStarterPhoto ? Math.max(35000, effectivePlanPrice) : effectivePlanPrice;

  const availableExtras = category.extras ?? [];
  const selectedExtras = availableExtras.filter((ex) => selectedExtraIds.includes(ex.id));

  let extrasTotal = 0;
  let isFromPrice = isOutdoorStarterPhoto;
  let hasQuotedExtras = false;
  for (const ex of selectedExtras) {
    if (ex.quotedSeparately) {
      hasQuotedExtras = true;
    } else {
      extrasTotal += ex.price;
      if (ex.from) isFromPrice = true;
    }
  }

  const estimatedTotal = basePrice + extrasTotal;
  const depositAmount =
    serviceKey === 'birthday' || serviceKey === 'marriage' || serviceKey === 'design'
      ? Math.round(estimatedTotal / 2)
      : 0;

  return {
    basePrice,
    extrasTotal,
    estimatedTotal,
    depositAmount,
    isFromPrice,
    hasQuotedExtras,
    selectedExtras,
  };
}

export interface BookingValidationInput {
  name: string;
  phone?: string;
  requirePhone?: boolean;
  date: string;
  preferredTime?: string;
  requireTime?: boolean;
}

export function validateBookingInput(
  input: BookingValidationInput,
  busyDates: string[],
  todayStr: string
): { valid: boolean; error?: string } {
  if (!input.name || input.name.trim().length < 2) {
    return { valid: false, error: 'Please enter your full name.' };
  }
  if (input.requirePhone) {
    const digits = (input.phone ?? '').replace(/\D/g, '');
    if (digits.length < 8) {
      return { valid: false, error: 'Please enter a valid phone or WhatsApp number.' };
    }
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
    return { valid: false, error: 'Please select a valid date.' };
  }
  if (input.date < todayStr) {
    return { valid: false, error: 'Please choose a date from today onwards.' };
  }
  if (busyDates.includes(input.date)) {
    return {
      valid: false,
      error: 'We are already booked on that date. Please choose another date.',
    };
  }
  if (input.requireTime && (!input.preferredTime || !input.preferredTime.trim())) {
    return { valid: false, error: 'Please choose your preferred time.' };
  }
  return { valid: true };
}

export interface WhatsAppPayload {
  name: string;
  phone?: string;
  serviceLabel: string;
  packageName?: string;
  selectedItems?: string[];
  eventType?: string;
  locationPlace?: string;
  venue?: string;
  date: string;
  preferredTime?: string;
  details?: string;
  bargainRequested?: boolean;
  proposedPrice?: number;
  bargainNote?: string;
}

export function buildWhatsAppBookingMessage(
  payload: WhatsAppPayload,
  quote: QuoteResult,
  lang: Language = 'en'
): string {
  const isFr = lang === 'fr';
  const lines: string[] = [
    isFr
      ? 'Bonjour JT Studios, je souhaite réserver une séance.'
      : 'Hello JT Studios, I would like to book a session.',
    '',
    `${isFr ? 'Nom' : 'Name'}: ${payload.name.trim()}`,
  ];

  if (payload.phone && payload.phone.trim()) {
    lines.push(`${isFr ? 'Téléphone / WhatsApp' : 'Phone / WhatsApp'}: ${payload.phone.trim()}`);
  }

  lines.push(`${isFr ? 'Service' : 'Service category'}: ${payload.serviceLabel}`);

  if (payload.packageName && quote.basePrice > 0) {
    lines.push(
      `${isFr ? 'Formule' : 'Package'}: ${payload.packageName} (${formatFCFA(quote.basePrice, lang)})`
    );
  }
  if (payload.selectedItems && payload.selectedItems.length > 0) {
    lines.push(
      `${isFr ? 'Choix sélectionnés' : 'Selected options'}: ${payload.selectedItems.join(', ')}`
    );
  }
  if (payload.eventType && !payload.selectedItems?.includes(payload.eventType)) {
    lines.push(`${isFr ? 'Événement' : 'Event'}: ${payload.eventType}`);
  }
  if (payload.locationPlace) {
    lines.push(`${isFr ? 'Cadre' : 'Setting'}: ${payload.locationPlace}`);
  }
  if (payload.venue && payload.venue !== 'To be confirmed') {
    lines.push(`${isFr ? 'Lieu / Ville' : 'Location / Venue'}: ${payload.venue}`);
  }
  if (quote.selectedExtras.length > 0) {
    const extrasText = quote.selectedExtras
      .map((ex) => {
        if (ex.quotedSeparately) {
          return `${ex.name} (${isFr ? 'sur devis' : 'Quoted separately'})`;
        }
        return `${ex.name} (${ex.from ? (isFr ? 'à partir de ' : 'from ') : ''}${formatFCFA(ex.price, lang)})`;
      })
      .join(', ');
    lines.push(`${isFr ? 'Options supplémentaires' : 'Additional services'}: ${extrasText}`);
  }
  if (quote.estimatedTotal > 0) {
    const quotedNote = quote.hasQuotedExtras
      ? isFr
        ? ' (+ options sur devis)'
        : ' (+ quoted add-ons)'
      : '';
    lines.push(
      `${isFr ? 'Total affiché' : 'Listed total'}: ${quote.isFromPrice ? (isFr ? 'à partir de ' : 'from ') : ''}${formatFCFA(quote.estimatedTotal, lang)}${quotedNote}`
    );
    if (quote.depositAmount > 0 && !payload.bargainRequested) {
      lines.push(
        `${isFr ? 'Acompte (50%)' : '50% Booking deposit'}: ${quote.isFromPrice ? (isFr ? 'à partir de ' : 'from ') : ''}${formatFCFA(quote.depositAmount, lang)}`
      );
    }
  }
  if (payload.bargainRequested) {
    if (typeof payload.proposedPrice === 'number' && payload.proposedPrice > 0) {
      lines.push(
        `${isFr ? 'Offre proposée (négociation)' : 'Client proposed price (bargain)'}: ${formatFCFA(payload.proposedPrice, lang)}`
      );
    } else {
      lines.push(
        isFr
          ? 'Négociation tarifaire : Le client souhaite discuter du prix'
          : 'Price negotiation: Client would like to bargain the price'
      );
    }
    if (payload.bargainNote && payload.bargainNote.trim()) {
      lines.push(`${isFr ? 'Note budget' : 'Budget note'}: ${payload.bargainNote.trim()}`);
    }
  }
  lines.push(`${isFr ? 'Date souhaitée' : 'Preferred date'}: ${payload.date}`);
  if (payload.preferredTime) {
    lines.push(`${isFr ? 'Heure souhaitée' : 'Preferred time'}: ${payload.preferredTime}`);
  }
  if (payload.details && payload.details.trim()) {
    lines.push('', `${isFr ? 'Notes détaillées' : 'Detailed notes'}: ${payload.details.trim()}`);
  }

  return lines.join('\n');
}

const BOOKING_STATUS_LABELS: Record<BookingStatus, { en: string; fr: string }> = {
  pending: { en: 'Pending Studio Confirmation', fr: 'En attente de confirmation' },
  confirmed: { en: 'Confirmed (Seen by Studio)', fr: 'Confirmée (Vue par le studio)' },
  shooting: { en: 'Shooting in Progress', fr: 'Tournage / Séance en cours' },
  editing: { en: 'Editing & Post-Production', fr: 'Montage & Retouche' },
  delivered: { en: 'Delivered', fr: 'Livrée' },
};

export function getBookingStatusLabel(status: BookingStatus, lang: Language = 'en'): string {
  return BOOKING_STATUS_LABELS[status]?.[lang] ?? status;
}

export function filterBookings(
  bookings: BookingRecord[],
  statusFilter: BookingStatus | 'all',
  searchQuery: string
): BookingRecord[] {
  const q = searchQuery.trim().toLowerCase();
  return bookings.filter((bk) => {
    if (statusFilter !== 'all' && bk.status !== statusFilter) return false;
    if (q) {
      const hay = [
        bk.id,
        bk.name,
        bk.phone ?? '',
        bk.serviceLabel,
        bk.packageName ?? '',
        bk.venue ?? '',
        bk.locationPlace ?? '',
        bk.date,
        bk.details ?? '',
        ...(bk.selectedItems ?? []),
        ...(bk.extras ?? []),
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function buildAdminConfirmationWhatsAppMessage(
  booking: BookingRecord,
  lang: Language = 'en'
): string {
  const isFr = lang === 'fr';
  const lines: string[] = [
    isFr
      ? `Bonjour ${booking.name}, votre séance avec JT Studios est confirmée !`
      : `Hello ${booking.name}, your session with JT Studios is confirmed!`,
    '',
    `${isFr ? 'Service' : 'Service'}: ${booking.serviceLabel}${booking.packageName ? ` — ${booking.packageName}` : ''}`,
    `${isFr ? 'Date & Heure' : 'Date & Time'}: ${booking.date}${booking.preferredTime ? ` at ${booking.preferredTime}` : ''}`,
  ];
  if (booking.venue || booking.locationPlace) {
    lines.push(`${isFr ? 'Lieu' : 'Location'}: ${booking.venue || booking.locationPlace}`);
  }
  const finalTotal =
    typeof booking.agreedPrice === 'number' && booking.agreedPrice > 0
      ? booking.agreedPrice
      : booking.estimatedTotal;
  if (finalTotal > 0) {
    const label =
      typeof booking.agreedPrice === 'number' && booking.agreedPrice > 0
        ? isFr
          ? 'Tarif convenu'
          : 'Agreed price'
        : isFr
          ? 'Total'
          : 'Total';
    lines.push(
      `${label}: ${booking.isFromPrice && !booking.agreedPrice ? (isFr ? 'À partir de ' : 'From ') : ''}${formatFCFA(finalTotal, lang)}`
    );
    if (booking.depositAmount > 0) {
      lines.push(
        `${isFr ? 'Acompte (50%)' : '50% Deposit'}: ${booking.isFromPrice && !booking.agreedPrice ? (isFr ? 'À partir de ' : 'From ') : ''}${formatFCFA(booking.depositAmount, lang)}`
      );
    }
  }
  if (booking.adminNote && booking.adminNote.trim()) {
    lines.push('', `${isFr ? 'Message du studio' : 'Studio message'}: ${booking.adminNote.trim()}`);
  }
  lines.push('', 'JT Studios · Petit Génie Damas, Yaoundé');
  return lines.join('\n');
}

export function buildClientWhatsAppUrl(
  booking: BookingRecord,
  lang: Language = 'en'
): string {
  const digits = (booking.phone ?? '').replace(/\D/g, '');
  const targetPhone =
    digits.length >= 8 ? (digits.length === 9 ? `237${digits}` : digits) : WHATSAPP_NUMBER;
  return `https://wa.me/${targetPhone}?text=${encodeURIComponent(
    buildAdminConfirmationWhatsAppMessage(booking, lang)
  )}`;
}

export function buildQuickContactWhatsAppUrl(
  name: string,
  service: string,
  message: string,
  lang: Language = 'en'
): string {
  const cleanName = name.trim();
  const cleanService = service.trim();
  const cleanMessage = message.trim();
  const prefix =
    lang === 'fr'
      ? `Bonjour JT Studios, je m'appelle ${cleanName}.\nJe suis intéressé(e) par : ${cleanService}.\n\n`
      : `Hello JT Studios, my name is ${cleanName}.\nI am interested in: ${cleanService}.\n\n`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(prefix + cleanMessage)}`;
}

export const PENDING_BOOKING_TTL_MS = 30 * 60 * 1000;

export function pruneExpiredPendingBookings(
  bookings: BookingRecord[],
  nowMs: number = Date.now(),
  ttlMs: number = PENDING_BOOKING_TTL_MS
): { active: BookingRecord[]; expired: BookingRecord[] } {
  const active: BookingRecord[] = [];
  const expired: BookingRecord[] = [];
  for (const booking of bookings) {
    if (booking.status !== 'pending') {
      active.push(booking);
      continue;
    }
    const createdMs = Date.parse(booking.createdAt);
    if (Number.isFinite(createdMs) && nowMs - createdMs >= ttlMs) {
      expired.push(booking);
    } else {
      active.push(booking);
    }
  }
  return { active, expired };
}

export function getRemainingPendingMs(
  createdAtIso: string,
  nowMs: number = Date.now(),
  ttlMs: number = PENDING_BOOKING_TTL_MS
): number {
  const createdMs = Date.parse(createdAtIso);
  if (!Number.isFinite(createdMs)) return 0;
  return Math.max(0, createdMs + ttlMs - nowMs);
}

export function formatCountdownMmSs(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const MEDIA_CATEGORY_LABELS: Record<MediaCategory, string> = {
  photoshop: 'Photoshop',
  photo: 'Photo',
  video: 'Video',
  website: 'Website',
  design: 'Design',
  portfolio: 'Portfolio',
  banner: 'Flyers',
  other: 'Other',
};

export function sanitizeHttpUrl(rawUrl?: string): string | undefined {
  if (!rawUrl || typeof rawUrl !== 'string') return undefined;
  const trimmed = rawUrl.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

export function extractDomainLabel(rawUrl?: string): string {
  const safe = sanitizeHttpUrl(rawUrl);
  if (!safe) return '';
  try {
    return new URL(safe).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function filterMediaItems(
  items: MediaItem[],
  category: MediaCategory | 'all',
  searchQuery: string,
  onlyPublished: boolean
): MediaItem[] {
  const q = searchQuery.trim().toLowerCase();
  return items.filter((item) => {
    if (onlyPublished && !item.published) return false;
    if (category !== 'all' && item.category !== category) return false;
    if (q) {
      const hay = `${item.title} ${item.titleFr ?? ''} ${item.caption} ${item.captionFr ?? ''} ${item.clientName} ${item.category} ${item.projectUrl ?? ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function getTodayIsoDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export type StudioRoute = 'home' | 'about' | 'gallery' | 'booking' | 'admin' | 'delivery';

export function parseRouteFromLocation(pathname: string, hash: string): StudioRoute {
  const cleanPath = pathname.replace(/\/+$/, '').toLowerCase();
  if (cleanPath === '/admin') return 'admin';
  if (cleanPath.startsWith('/delivery/')) return 'delivery';
  const cleanHash = hash.replace(/^#\/?/, '').trim().toLowerCase();
  if (cleanHash === 'admin') return 'admin';
  if (cleanHash === 'about') return 'about';
  if (cleanHash === 'gallery') return 'gallery';
  if (cleanHash === 'packages' || cleanHash === 'booking') return 'booking';
  if (cleanHash.startsWith('delivery/')) return 'delivery';
  return 'home';
}

export function parseDeliveryBookingIdFromLocation(pathname: string, hash: string): string | null {
  const cleanPath = pathname.replace(/\/+$/, '');
  const pathMatch = /^\/delivery\/(bk-[a-z0-9-]+)$/i.exec(cleanPath);
  if (pathMatch) return pathMatch[1].toLowerCase();
  const cleanHash = hash.replace(/^#\/?/, '').trim();
  const hashMatch = /^delivery\/(bk-[a-z0-9-]+)$/i.exec(cleanHash);
  if (hashMatch) return hashMatch[1].toLowerCase();
  return null;
}

export function buildDeliveryPortalHash(bookingId: string): string {
  return `#delivery/${encodeURIComponent(bookingId.trim())}`;
}

export function getHashForRoute(route: StudioRoute, bookingId?: string | null): string {
  if (route === 'about') return '#about';
  if (route === 'gallery') return '#gallery';
  if (route === 'booking') return '#packages';
  if (route === 'admin') return '#admin';
  if (route === 'delivery' && bookingId) return buildDeliveryPortalHash(bookingId);
  return '';
}

export const STUDIO_DIRECTIONS = {
  labelEn: 'Petit Génie Damas, Yaoundé, Cameroon',
  labelFr: 'Petit Génie Damas, Yaoundé, Cameroun',
  landmarkEn:
    'Located in Petit Génie Damas — just off Carrefour Damas along the Damas main road, Yaoundé.',
  landmarkFr:
    'Situé à Petit Génie Damas — accès facile depuis le Carrefour Damas sur l’axe principal, Yaoundé.',
  mapsUrl:
    'https://www.google.com/maps/search/?api=1&query=Petit+G%C3%A9nie+Damas%2C+Yaound%C3%A9%2C+Cameroon',
} as const;

export interface StudioTestimonial {
  id: string;
  clientName: string;
  roleEn: string;
  roleFr: string;
  serviceEn: string;
  serviceFr: string;
  quoteEn: string;
  quoteFr: string;
  outcomeEn: string;
  outcomeFr: string;
}

export const STUDIO_TESTIMONIALS: StudioTestimonial[] = [
  {
    id: 'test-marriage-nadine-paul',
    clientName: 'Nadine & Paul Mbarga',
    roleEn: 'Elegance Marriage Package · Bastos & Damas',
    roleFr: 'Formule Mariage Élégance · Bastos & Damas',
    serviceEn: 'Wedding Photo & Film',
    serviceFr: 'Photo & Film de Mariage',
    quoteEn:
      'Jacquino guided every moment from our traditional ceremony in Damas to the reception without ever rushing us. Having both our highlight film and 200 retouched portraits in one consistent look meant our entire family gallery felt timeless.',
    quoteFr:
      'Jacquino nous a accompagnés avec calme du mariage traditionnel à Damas jusqu’à la réception. Recevoir notre film résumé et nos 200 portraits retouchés dans un rendu homogène a offert à toute la famille des souvenirs intemporels.',
    outcomeEn: '200 edited portraits & 30-min wedding film delivered on schedule',
    outcomeFr: '200 portraits retouchés & film de 30 min livrés dans les délais',
  },
  {
    id: 'test-portfolio-elara',
    clientName: 'Elara Kengne',
    roleEn: 'Creative Director · Kengne Studio, Yaoundé',
    roleFr: 'Directrice Artistique · Kengne Studio, Yaoundé',
    serviceEn: 'Portraits, Logo & Website',
    serviceFr: 'Portraits, Logo & Site Web',
    quoteEn:
      'Working with JT Studios saved weeks of back-and-forth. Jacquino shot my studio headshots at Petit Génie Damas on Tuesday, and Kisito launched my custom portfolio site and brand kit built around those exact portraits.',
    quoteFr:
      'Travailler avec JT Studios m’a fait gagner des semaines. Jacquino a réalisé mes portraits en studio à Petit Génie Damas et Kisito a conçu mon logo ainsi que mon site portfolio sur mesure autour de ces visuels.',
    outcomeEn: 'Studio portraits, brand identity & portfolio site shipped together',
    outcomeFr: 'Portraits studio, identité visuelle & site portfolio livrés ensemble',
  },
  {
    id: 'test-bday-samuel',
    clientName: 'Samuel Etoa',
    roleEn: 'Private Celebration & Graduation · Golf, Yaoundé',
    roleFr: 'Anniversaire & Remise de Diplôme · Golf, Yaoundé',
    serviceEn: 'Outdoor Portraits & Event',
    serviceFr: 'Portraits & Événement',
    quoteEn:
      'Everything matched the quote from day one—no hidden extras, sharp color grading in golden hour light, and quick WhatsApp previews before final delivery so we could share ceremony moments with relatives abroad.',
    quoteFr:
      'Tout était conforme au devis dès le départ : zéro frais caché, un étalonnage soigné en lumière dorée et des aperçus rapides sur WhatsApp pour partager avec la famille à l’étranger.',
    outcomeEn: 'Outdoor portrait set & 70 edited celebration photos',
    outcomeFr: 'Séance en extérieur & 70 photos d’événement retouchées',
  },
];

const MEDIA_CATEGORY_LABELS_FR: Record<MediaCategory, string> = {
  photoshop: 'Photoshop',
  photo: 'Photo',
  video: 'Vidéo',
  website: 'Site Web',
  design: 'Design',
  portfolio: 'Portfolio',
  banner: 'Flyers',
  other: 'Autre',
};

export function getMediaCategoryLabel(category: MediaCategory, lang: Language): string {
  if (lang === 'fr') return MEDIA_CATEGORY_LABELS_FR[category] ?? category;
  return MEDIA_CATEGORY_LABELS[category] ?? category;
}

export function getLocalizedWhyChooseJT(lang: Language): string[] {
  if (lang === 'en') return WHY_CHOOSE_JT;
  return [
    'Équipe professionnelle et expérimentée',
    'Photos haute qualité et vidéos cinématiques',
    'Couverture créative et personnalisée',
    'Livraison rapide et fiable',
    'Formules accessibles et haut de gamme',
  ];
}

export function getLocalizedStudioFlyers(lang: Language) {
  if (lang === 'en') return STUDIO_FLYERS;
  return {
    photo: {
      title: 'Flyer Forfaits Séance Photo',
      url: STUDIO_FLYERS.photo.url,
      caption: 'Séance en studio (dès 25 000 FCFA) & en extérieur (dès 35 000 FCFA)',
    },
    event: {
      title: 'Flyer Couverture d’Événements',
      url: STUDIO_FLYERS.event.url,
      caption: 'Forfaits événements à partir de 35 000 FCFA',
    },
    marriage: {
      title: 'Flyer Forfaits Mariage',
      url: STUDIO_FLYERS.marriage.url,
      caption: 'Formules mariage, services additionnels & modalités de paiement',
    },
    services: {
      title: 'Flyer Complet des Services',
      url: STUDIO_FLYERS.services.url,
      caption: 'Catalogue complet JT Studio : photo, vidéo, montage, design & web',
    },
  } as const;
}

export function getLocalizedAllStudioServices(lang: Language) {
  if (lang === 'en') return ALL_STUDIO_SERVICES;
  return {
    photography: [
      'Photographie de mariage',
      'Séance photo d’anniversaire',
      'Photographie de remise de diplôme',
      'Séances fiançailles / pré-mariage',
      'Portraits individuels et de famille',
      'Maternité & nouveau-né',
      'Photographie corporate & entreprise',
      'Photographie produit & marque',
      'Événements (église, conférences, soirées, etc.)',
      'Immobilier & architecture intérieure',
      'Mode & lifestyle',
    ],
    videography: [
      'Vidéographie & films de mariage',
      'Couverture vidéo d’anniversaire',
      'Cérémonies de remise de diplôme',
      'Programmes d’église & conférences',
      'Vidéos d’entreprise (présentation, promos, témoignages)',
      'Production de clips musicaux',
      'Courts métrages & documentaires',
      'Vidéos publicitaires produit / marque',
      'Visites vidéo immobilières',
      'Diffusion en direct (mariages, églises, conférences)',
    ],
    editing: [
      {
        title: 'Retouche photo professionnelle',
        detail: 'Retouche peau, étalonnage couleur, optimisation lumière',
      },
      {
        title: 'Montage vidéo professionnel',
        detail: 'Dérushage, étalonnage, son, effets & motion design',
      },
    ],
    specialty: [
      { title: 'Drone', detail: 'Prises de vue aériennes photo & vidéo' },
      { title: 'Albums & tirages photo', detail: 'Livres photo et souvenirs imprimés' },
      { title: 'Diffusion en direct', detail: 'Mariages, églises & événements' },
      {
        title: 'Logos, Flyers & Bannières',
        detail: 'Bannières & Flyers dès 10 000 FCFA · Logos dès 15 000 FCFA',
      },
      {
        title: 'Sites Web & Portfolios',
        detail: 'Portfolios clients dès 75 000 FCFA · Sites entreprise dès 150 000 FCFA',
      },
      { title: 'Création de contenu', detail: 'Reels, TikTok, YouTube & réseaux sociaux' },
    ],
  };
}

const FR_PACKAGE_CATEGORIES: Record<PackageTabKey, PackageCategory> = {
  photo: {
    key: 'photo',
    label: 'Séance photo',
    intro:
      'Photographie créative et soignée dans notre studio ou à l’adresse de votre choix. Séances en studio dès 25 000 FCFA et en extérieur dès 35 000 FCFA.',
    formats: [
      {
        title: 'Séance en Studio',
        priceLabel: 'Dès 25 000 FCFA',
        note: '7 photos retouchées professionnellement',
        desc: 'Portraits nets, élégants et maîtrisés sous éclairage studio.',
      },
      {
        title: 'Séance en Extérieur',
        priceLabel: 'Dès 35 000 FCFA',
        desc: 'Portraits naturels, lumineux et créatifs dans le lieu de votre choix.',
      },
    ],
    plans: [
      {
        id: 'photo-essential',
        name: 'Essential',
        tag: 'Studio uniquement',
        price: 25000,
        places: ['Au studio'],
        items: [
          '7 photos retouchées professionnellement',
          'Séance en studio (intérieur)',
          'Jusqu’à 1 heure',
          'Livraison numérique',
        ],
      },
      {
        id: 'photo-elegance',
        name: 'Élégance',
        tag: 'Studio ou extérieur',
        price: 70000,
        places: ['Au studio', 'En extérieur, au lieu de votre choix'],
        items: [
          '20 photos retouchées professionnellement',
          'Jusqu’à 2 heures',
          '2 changements de tenue',
          'Livraison numérique',
        ],
      },
      {
        id: 'photo-signature',
        name: 'Signature',
        tag: 'Premium',
        price: 120000,
        top: true,
        places: ['Studio et extérieur'],
        items: [
          '30 photos retouchées professionnellement',
          'Séance complète (studio et extérieur)',
          'Jusqu’à 3 heures',
          'Plusieurs changements de tenue',
          'Direction artistique et concept créatif',
          'Livraison numérique',
        ],
      },
    ],
    chipsTitle: 'Idéal pour',
    chips: [
      'Portraits personnels',
      'Portraits de famille',
      'Profils professionnels (CV, LinkedIn, etc.)',
      'Mode & mannequinat',
      'Occasions spéciales & plus',
    ],
    compare: [
      ['Tarif', '25 000 FCFA', '70 000 FCFA', '120 000 FCFA'],
      ['Photos retouchées', '7', '20', '30'],
      ['Durée', 'Jusqu’à 1 heure', 'Jusqu’à 2 heures', 'Jusqu’à 3 heures'],
      ['Cadre', 'Studio uniquement', 'Studio ou extérieur', 'Studio et extérieur'],
      ['Changements de tenue', '–', '2', 'Multiples'],
      ['Direction artistique', '–', '–', 'Incluse'],
      ['Livraison', 'Numérique', 'Numérique', 'Numérique'],
    ],
    notes: [
      'Les photos et vidéos montées sont livrées sous 7 à 14 jours calendaires selon la formule choisie.',
    ],
    flyerUrl: STUDIO_FLYERS.photo.url,
    flyerTitle: 'Flyer Forfaits Séance Photo',
  },
  event: {
    key: 'event',
    label: 'Événements',
    intro:
      'Immortalisez chaque moment fort, au-delà des mariages et anniversaires. Formules à partir de 35 000 FCFA.',
    plans: [
      {
        id: 'event-essential',
        name: 'Essential',
        tag: 'Accessible',
        price: 35000,
        items: [
          '1 photographe',
          'Jusqu’à 2 heures de couverture',
          'Moments clés de l’événement',
          '20–30 photos retouchées',
          'Livraison numérique',
        ],
      },
      {
        id: 'event-elegance',
        name: 'Élégance',
        tag: 'Standard',
        price: 75000,
        items: [
          '1 photographe et 1 vidéaste',
          'Jusqu’à 4 heures de couverture',
          'Couverture complète de l’événement',
          '60–80 photos retouchées',
          'Vidéo résumé de 2–3 minutes',
          'Livraison numérique',
        ],
      },
      {
        id: 'event-signature',
        name: 'Signature',
        tag: 'Premium',
        price: 150000,
        top: true,
        items: [
          '2 photographes et 1 vidéaste',
          'Jusqu’à 6 heures de couverture',
          'Couverture étendue',
          '120+ photos retouchées',
          'Film cinématique de 5–10 minutes',
          'Teaser réseaux sociaux (30–60 secondes)',
          'Livraison numérique et clé USB',
        ],
      },
    ],
    chipsTitle: 'Événements couverts (forfaits dès 35 000 FCFA)',
    chipsPriceLabel: 'Dès 35 000 FCFA',
    chips: [
      'Baptême & présentation d’enfant',
      'Remise de diplôme & événements scolaires',
      'Programmes d’église & conférences',
      'Événements d’entreprise & séminaires',
      'Fiançailles & cérémonies traditionnelles',
      'Baby shower & gender reveal',
      'Concerts & spectacles live',
      'Funérailles & cérémonies d’hommage',
    ],
    compare: [
      ['Tarif', '35 000 FCFA', '75 000 FCFA', '150 000 FCFA'],
      ['Équipe', '1 photographe', '1 photo + 1 vidéo', '2 photo + 1 vidéo'],
      ['Couverture', 'Jusqu’à 2 heures', 'Jusqu’à 4 heures', 'Jusqu’à 6 heures'],
      ['Photos retouchées', '20–30', '60–80', '120+'],
      ['Vidéo', '–', 'Résumé 2–3 min', 'Film 5–10 min'],
      ['Teaser social', '–', '–', '30–60 secondes'],
      ['Livraison', 'Numérique', 'Numérique', 'Numérique & USB'],
    ],
    notes: [
      'Les photos et vidéos montées sont livrées sous 7 à 14 jours calendaires selon la formule choisie.',
    ],
    flyerUrl: STUDIO_FLYERS.event.url,
    flyerTitle: 'Flyer Couverture d’Événements',
  },
  birthday: {
    key: 'birthday',
    label: 'Anniversaire',
    intro:
      'Célébrez votre anniversaire en images avec photographie professionnelle, film résumé cinématique, ou les deux.',
    plans: [
      {
        id: 'bday-essential',
        name: 'Essential',
        tag: 'Accessible',
        price: 35000,
        blurb: 'Couverture anniversaire simple et mémorable.',
        items: [
          '1 photographe',
          'Jusqu’à 2 heures de couverture',
          'Découpe du gâteau et portraits',
          'Photos de groupe famille et amis',
          '30 photos retouchées professionnellement',
          'Livraison numérique',
        ],
      },
      {
        id: 'bday-elegance',
        name: 'Élégance',
        tag: 'Standard',
        price: 75000,
        blurb: 'Couverture complète photo et vidéo résumé.',
        items: [
          '1 photographe et 1 vidéaste',
          'Jusqu’à 4 heures de couverture',
          'Préparatifs et détails de décoration',
          'Gâteau, discours et ambiance festive',
          '70 photos retouchées professionnellement',
          'Vidéo résumé anniversaire 2–3 min',
          'Livraison numérique',
        ],
      },
      {
        id: 'bday-signature',
        name: 'Signature',
        tag: 'Premium',
        price: 150000,
        top: true,
        blurb: 'L’expérience anniversaire cinématique complète.',
        items: [
          '1 photographe et 1 vidéaste',
          'Jusqu’à 6 heures de couverture',
          'Séance portrait pré-anniversaire',
          'Soirée complète (arrivée, gâteau, discours, danse)',
          '120 photos retouchées professionnellement',
          'Résumé cinématique 3–5 minutes',
          'Film d’anniversaire 15–25 minutes',
          'Teaser réseaux sociaux 30 secondes',
          'Livraison numérique et clé USB',
        ],
      },
    ],
    extras: [
      { id: 'pre-shoot', name: 'Séance photo pré-anniversaire', price: 25000 },
      { id: 'extra-photo', name: 'Photographe supplémentaire', price: 25000 },
      { id: 'extra-video', name: 'Vidéaste supplémentaire', price: 35000 },
      { id: 'photo-album', name: 'Album photo d’anniversaire', price: 25000, from: true },
      { id: 'extra-hour', name: 'Heure de couverture supplémentaire', price: 10000 },
    ],
    compare: [
      ['Tarif', '35 000 FCFA', '75 000 FCFA', '150 000 FCFA'],
      ['Équipe', '1 photographe', '1 photo + 1 vidéo', '1 photo + 1 vidéo'],
      ['Couverture', 'Jusqu’à 2 heures', 'Jusqu’à 4 heures', 'Jusqu’à 6 heures'],
      ['Photos retouchées', '30', '70', '120'],
      ['Vidéo', '–', 'Résumé 2–3 min', 'Résumé 3–5 min + film 15–25 min'],
      ['Portraits pré-anniversaire', '–', '–', 'Inclus'],
      ['Teaser social', '–', '–', '30 secondes'],
      ['Livraison', 'Numérique', 'Numérique', 'Numérique & USB'],
    ],
    notes: [
      'Paiement : acompte de 50 % à la réservation pour bloquer la date, et solde de 50 % avant ou le jour de l’événement.',
      'Les photos et vidéos montées sont livrées sous 7 à 14 jours calendaires selon la formule choisie.',
    ],
  },
  marriage: {
    key: 'marriage',
    label: 'Mariage',
    intro:
      'Votre histoire d’amour en images intemporelles : photo, film cinéma et option drone pour mariages coutumier, civil, religieux et réception.',
    plans: [
      {
        id: 'marriage-essential',
        name: 'Essential',
        tag: 'Accessible',
        price: 150000,
        blurb: 'Couverture professionnelle accessible pour mariages intimes.',
        items: [
          '1 Photographe & 1 Vidéaste',
          'Mariage civil ou religieux + Réception (même jour)',
          'Jusqu’à 6 heures de couverture',
          '100 photos retouchées professionnellement',
          'Vidéo résumé de mariage 3 minutes',
          'Livraison numérique',
        ],
      },
      {
        id: 'marriage-elegance',
        name: 'Élégance',
        tag: 'Standard',
        price: 300000,
        blurb: 'Une couverture complète de votre union. Plus de temps, plus d’émotions.',
        items: [
          '1 Photographe & 1 Vidéaste',
          'Coutumier, Civil, Religieux et Réception',
          'Jusqu’à 16 heures au total (selon dates convenues)',
          '200 photos retouchées professionnellement',
          'Film résumé cinématique 5 minutes',
          'Film de mariage 30 minutes',
          'Livraison numérique',
        ],
      },
      {
        id: 'marriage-signature',
        name: 'Signature',
        tag: 'Premium',
        price: 550000,
        top: true,
        blurb: 'L’expérience mariage cinématique intégrale avec album et séance pré-mariage.',
        items: [
          '2 Photographes & 2 Vidéastes',
          'Coutumier, Civil, Religieux et Réception',
          'Jusqu’à 24 heures au total (selon dates convenues)',
          '400 photos retouchées professionnellement',
          'Film résumé cinématique 7 minutes',
          'Film intégral de mariage 60 minutes',
          'Séance photo pré-mariage (60 000 FCFA)',
          'Teaser réseaux sociaux (30–60 secondes)',
          'Album photo de mariage inclus',
          'Livraison numérique et clé USB',
        ],
      },
    ],
    chipsTitle: 'Disciplines incluses & disponibles',
    chips: [
      'Photographie',
      'Vidéographie',
      'Couverture drone (en option)',
      'Post-production professionnelle',
    ],
    extras: [
      { id: 'pre-wedding-shoot', name: 'Séance photo pré-mariage', price: 60000, isNew: true },
      { id: 'marriage-extra-photo', name: 'Photographe supplémentaire', price: 35000 },
      { id: 'marriage-extra-video', name: 'Vidéaste supplémentaire', price: 45000 },
      { id: 'wedding-photo-album', name: 'Album photo de mariage', price: 35000, from: true },
      { id: 'marriage-extra-hour', name: 'Heure de couverture supplémentaire', price: 15000 },
      { id: 'drone-coverage', name: 'Couverture drone', price: 0, quotedSeparately: true },
    ],
    compare: [
      ['Tarif', '150 000 FCFA', '300 000 FCFA', '550 000 FCFA'],
      ['Équipe', '1 photo + 1 vidéo', '1 photo + 1 vidéo', '2 photo + 2 vidéo'],
      [
        'Cérémonies',
        'Civil ou Religieux + Réception',
        'Coutumier, Civil, Religieux + Réception',
        'Coutumier, Civil, Religieux + Réception',
      ],
      [
        'Couverture',
        'Jusqu’à 6h (même jour)',
        'Jusqu’à 16h (dates convenues)',
        'Jusqu’à 24h (dates convenues)',
      ],
      ['Photos retouchées', '100', '200', '400'],
      ['Film résumé', 'Résumé 3 minutes', 'Cinéma 5 minutes', 'Cinéma 7 minutes'],
      ['Film intégral', '–', 'Film 30 minutes', 'Film complet 60 minutes'],
      ['Séance pré-mariage', 'Option (+60 000 FCFA)', 'Option (+60 000 FCFA)', 'Incluse'],
      ['Teaser réseaux sociaux', '–', '–', '30–60 secondes'],
      ['Album photo mariage', 'Option (dès 35 000 FCFA)', 'Option (dès 35 000 FCFA)', 'Inclus'],
      ['Livraison', 'Numérique', 'Numérique', 'Numérique & USB'],
    ],
    notes: [
      'Modalités : acompte de 50 % pour confirmer votre date, et solde de 50 % avant ou le jour du mariage.',
      'Délai de livraison : photos retouchées et films livrés sous 30 jours calendaires après le dernier événement.',
    ],
    flyerUrl: STUDIO_FLYERS.marriage.url,
    flyerTitle: 'Flyer Forfaits Mariage',
  },
  design: {
    key: 'design',
    label: 'Design & Web',
    intro:
      'Formules dédiées et séparées par prestation : Flyers & Bannières (dès 10 000 FCFA), Logos (dès 15 000 FCFA), Sites Portfolio Élégance (75 000 FCFA) et Sites Entreprise Signature avec portfolio intégré (150 000 FCFA).',
    formats: [
      {
        title: 'Flyers & Bannières',
        priceLabel: 'Dès 10 000 FCFA',
        note: 'Délai : À partir d’une semaine',
        desc: 'Formule dédiée aux flyers, affiches événementielles et bannières promotionnelles.',
        planId: 'design-flyers',
      },
      {
        title: 'Création de Logo',
        priceLabel: 'Dès 15 000 FCFA',
        note: 'Délai : À partir d’une semaine',
        desc: 'Logo autonome sur mesure avec exports PNG/vectoriel et palette de couleurs.',
        planId: 'design-logo',
      },
      {
        title: 'Portfolio Élégance (Site Web)',
        priceLabel: 'Dès 75 000 FCFA',
        note: 'Site Web + Portfolio · Dès 1 semaine+',
        desc: 'Site portfolio client personnalisé avec WhatsApp intégré et bannières d’en-tête.',
        planId: 'design-elegance',
      },
      {
        title: 'Site Web Signature',
        priceLabel: 'Dès 150 000 FCFA',
        note: 'Site & Portfolio · Dès 2 semaines+',
        desc: 'Site web complet avec section portfolio client, réservation WhatsApp et mise en ligne.',
        planId: 'design-signature',
      },
    ],
    plans: [
      {
        id: 'design-flyers',
        name: 'Flyers & Bannières',
        tag: 'Flyers & Bannières',
        price: 10000,
        deliveryTime: 'À partir d’une semaine (7+ jours ouvrés)',
        blurb: 'Formule d’entrée dédiée uniquement aux flyers et bannières à prix accessible.',
        items: [
          'Création de flyer promotionnel ou bannière événementielle',
          'Formats haute résolution PNG, PDF impression & réseaux sociaux / WhatsApp',
          'Mise en page, couleurs et typographie adaptées à votre événement',
          '2 séries de révisions incluses',
          'Délai de livraison : À partir d’une semaine (7+ jours ouvrés)',
        ],
      },
      {
        id: 'design-logo',
        name: 'Logo de Marque',
        tag: 'Création de Logo',
        price: 15000,
        deliveryTime: 'À partir d’une semaine (7+ jours ouvrés)',
        blurb: 'Identité logotype autonome pour entrepreneurs, créateurs et marques.',
        items: [
          'Logo de marque sur mesure (2 propositions originales)',
          'PNG transparent haute résolution, vectoriel & versions clair/sombre',
          'Palette couleurs et guide typographique',
          '2 séries de révisions incluses',
          'Délai de livraison : À partir d’une semaine (7+ jours ouvrés)',
        ],
      },
      {
        id: 'design-elegance',
        name: 'Élégance',
        tag: 'Sites Web · Portfolio Client',
        price: 75000,
        deliveryTime: 'À partir de 1 à 2 semaines (7–14 jours ouvrés)',
        blurb: 'Site portfolio client sur mesure conçu pour mettre en valeur vos réalisations.',
        items: [
          'Site portfolio client personnalisé (mobile et ordinateur)',
          'Intégration directe WhatsApp et contact',
          'Bannières d’en-tête assorties et intégration des liens sociaux',
          'Deux séries de révisions incluant les frais de livraison',
          'Délai de livraison : À partir de 1 à 2 semaines (7–14 jours ouvrés)',
        ],
      },
      {
        id: 'design-signature',
        name: 'Signature',
        tag: 'Sites Web · Entreprise & Portfolio',
        price: 150000,
        top: true,
        deliveryTime: 'À partir de 2 semaines et plus (14+ jours ouvrés)',
        blurb: 'Site web complet avec espace portfolio intégré sous notre pôle Sites Web.',
        items: [
          'Site Web Entreprise multi-sections + section Portfolio Client intégrée',
          'Design responsive mobile et ordinateur',
          'Parcours de contact / réservation directe WhatsApp',
          'Accompagnement domaine, hébergement et mise en ligne',
          'Trois séries de révisions incluant les frais de livraison',
          'Délai de livraison : À partir de 2 semaines et plus (14+ jours ouvrés)',
        ],
      },
    ],
    chipsTitle: 'Prestations & Tarifs de départ',
    chips: [
      'Flyers & Bannières · Dès 10 000 FCFA',
      'Logo de Marque · Dès 15 000 FCFA',
      'Portfolio Client Élégance · 75 000 FCFA',
      'Site Web Signature · 150 000 FCFA',
    ],
    extras: [
      { id: 'extra-flyer-single', name: 'Bannière ou flyer supplémentaire', price: 10000 },
      { id: 'extra-flyer-pack', name: 'Pack 3 flyers / bannières promo', price: 25000 },
      { id: 'addon-logo', name: 'Logo sur mesure & charte couleurs', price: 15000 },
      { id: 'addon-business-cards', name: 'Design cartes de visite (prêt à imprimer)', price: 15000 },
      { id: 'addon-domain-hosting', name: 'Accompagnement domaine & hébergement', price: 25000, from: true },
      { id: 'addon-brand-shoot', name: 'Séance photo marque au studio (Jacquino)', price: 25000, from: true },
    ],
    compare: [
      ['Tarif', '10 000 FCFA', '15 000 FCFA', '75 000 FCFA', '150 000 FCFA'],
      ['Objet principal', 'Flyers & Bannières', 'Logo de Marque', 'Site Portfolio Client', 'Site Web & Portfolio'],
      ['Site Web & Portfolio', '–', '–', 'Portfolio Client sur mesure', 'Site complet + Portfolio'],
      ['Intégration WhatsApp', '–', '–', 'WhatsApp & contact directs', 'Parcours réservation complet'],
      ['Bannières & Liens sociaux', 'Formats WhatsApp/Print', 'Avatars réseaux', 'En-tête assortie & liens', 'Bannières Web complètes'],
      ['Révisions', '2 séries', '2 séries', '2 séries (livraison incl.)', '3 séries (livraison incl.)'],
      ['Délai de livraison', 'À partir d’1 semaine', 'À partir d’1 semaine', 'À partir de 1–2 semaines', 'À partir de 2 semaines+'],
    ],
    notes: [
      'Tarifs autonomes : Flyers & Bannières dès 10 000 FCFA (1+ sem.), Logo dès 15 000 FCFA (1+ sem.), Portfolio Élégance 75 000 FCFA (1–2 sem.), Site Signature 150 000 FCFA (2+ sem.).',
      'Besoin de négocier le tarif ? Utilisez l’option « Négocier / Proposer un tarif » directement dans le formulaire ci-dessous.',
      'Modalités de paiement : acompte de 50 % au démarrage du projet, et solde de 50 % à la validation et livraison finale.',
    ],
  },
};

export function getLocalizedPackageCategory(
  key: PackageTabKey,
  lang: Language,
  overrides?: PackageCatalogOverrides,
  includeHidden = false
): PackageCategory {
  const base = lang === 'fr' ? FR_PACKAGE_CATEGORIES[key] : PACKAGE_CATEGORIES[key];
  const catOverride = overrides?.[key];
  if (!catOverride && !overrides?.customServicePrices) {
    return base;
  }

  const isFr = lang === 'fr';
  const planOverrides = catOverride?.plans ?? {};
  const mergedDefaultPlans: PackagePlan[] = base.plans.map((pl) => {
    const ov = planOverrides[pl.id];
    if (!ov) return { ...pl };
    const pickedName = isFr
      ? ov.nameFr?.trim() || ov.name?.trim() || pl.name
      : ov.name?.trim() || pl.name;
    const pickedTag = isFr
      ? ov.tagFr?.trim() || ov.tag?.trim() || pl.tag
      : ov.tag?.trim() || pl.tag;
    const pickedPromoLabel = isFr
      ? (typeof ov.promoLabelFr === 'string' && ov.promoLabelFr.trim()) ||
        (typeof ov.promoLabel === 'string' && ov.promoLabel.trim()) ||
        (ov.promoPrice === null ? undefined : pl.promoLabel)
      : (typeof ov.promoLabel === 'string' && ov.promoLabel.trim()) ||
        (ov.promoPrice === null ? undefined : pl.promoLabel);
    const pickedDelivery = isFr
      ? ov.deliveryTimeFr?.trim() || ov.deliveryTime?.trim() || pl.deliveryTime
      : ov.deliveryTime?.trim() || pl.deliveryTime;
    const pickedBlurb = isFr
      ? ov.blurbFr?.trim() || ov.blurb?.trim() || pl.blurb
      : ov.blurb?.trim() || pl.blurb;
    const pickedItems = isFr
      ? Array.isArray(ov.itemsFr) && ov.itemsFr.length > 0
        ? ov.itemsFr
        : Array.isArray(ov.items) && ov.items.length > 0
          ? ov.items
          : pl.items
      : Array.isArray(ov.items) && ov.items.length > 0
        ? ov.items
        : pl.items;

    return {
      ...pl,
      name: pickedName,
      tag: pickedTag,
      price: typeof ov.price === 'number' && Number.isFinite(ov.price) ? Math.round(ov.price) : pl.price,
      promoPrice:
        ov.promoPrice === null
          ? undefined
          : typeof ov.promoPrice === 'number' && Number.isFinite(ov.promoPrice)
            ? Math.round(ov.promoPrice)
            : pl.promoPrice,
      promoLabel: pickedPromoLabel || undefined,
      deliveryTime: pickedDelivery,
      blurb: pickedBlurb,
      items: pickedItems,
      hidden: Boolean(ov.hidden),
    };
  });

  const customPlans: PackagePlan[] = Array.isArray(catOverride?.customPlans)
    ? catOverride.customPlans.map((cp: PackagePlanConfig) => ({
        ...cp,
        name: isFr && cp.nameFr?.trim() ? cp.nameFr.trim() : cp.name,
        tag: isFr && cp.tagFr?.trim() ? cp.tagFr.trim() : cp.tag,
        promoLabel:
          isFr && cp.promoLabelFr?.trim() ? cp.promoLabelFr.trim() : cp.promoLabel,
        deliveryTime:
          isFr && cp.deliveryTimeFr?.trim() ? cp.deliveryTimeFr.trim() : cp.deliveryTime,
        blurb: isFr && cp.blurbFr?.trim() ? cp.blurbFr.trim() : cp.blurb,
        items:
          isFr && Array.isArray(cp.itemsFr) && cp.itemsFr.length > 0 ? cp.itemsFr : cp.items,
        isCustom: true,
      }))
    : [];

  const allPlans = [...mergedDefaultPlans, ...customPlans];
  const visiblePlans = includeHidden ? allPlans : allPlans.filter((p) => !p.hidden);
  const safePlans = visiblePlans.length > 0 ? visiblePlans : mergedDefaultPlans;

  // Keep formats and compare table aligned with overridden prices and any added/hidden plans
  const updatedCompare = base.compare.map((row, rowIdx) => {
    const labelCell = row[0];
    if (rowIdx === 0) {
      return [
        labelCell,
        ...safePlans.map((pl) => {
          const eff = getEffectivePlanPrice(pl);
          return formatFCFA(eff, lang);
        }),
      ];
    }
    const baseByPlanId = new Map<string, string>();
    base.plans.forEach((bPlan, bIdx) => {
      if (row[bIdx + 1] !== undefined) {
        baseByPlanId.set(bPlan.id, row[bIdx + 1]);
      }
    });
    const isDeliveryRow = /turnaround|délai|delivery/i.test(labelCell);
    return [
      labelCell,
      ...safePlans.map((pl) => {
        if (isDeliveryRow && pl.deliveryTime) {
          return pl.deliveryTime;
        }
        return baseByPlanId.get(pl.id) ?? (isDeliveryRow ? pl.deliveryTime || '–' : '–');
      }),
    ];
  });

  const updatedFormats = base.formats?.map((fmt) => {
    if (!fmt.planId) return fmt;
    const matchedPlan = safePlans.find((p) => p.id === fmt.planId);
    if (!matchedPlan) return fmt;
    const effPrice = getEffectivePlanPrice(matchedPlan);
    return {
      ...fmt,
      priceLabel: `${lang === 'fr' ? 'Dès ' : 'From '}${formatFCFA(effPrice, lang)}`,
      note: matchedPlan.deliveryTime ? matchedPlan.deliveryTime : fmt.note,
    };
  });

  const localizedCategoryPromo = isFr
    ? catOverride?.categoryPromoLabelFr?.trim() || catOverride?.categoryPromoLabel?.trim()
    : catOverride?.categoryPromoLabel?.trim();

  return {
    ...base,
    intro: isFr && catOverride?.introFr?.trim() ? catOverride.introFr.trim() : base.intro,
    formats: updatedFormats,
    plans: safePlans,
    compare: updatedCompare,
    categoryPromoLabel: localizedCategoryPromo || undefined,
  };
}

const OPTION_FR_MAP: Record<string, string> = {
  // Settings
  'In the studio': 'Au studio',
  'Outdoor, at your preferred location': 'En extérieur, au lieu de votre choix',
  'Studio and outdoor': 'Studio et extérieur',
  'Outdoor, at your event location': 'En extérieur, sur le lieu de l’événement',

  // Photo styles
  'Personal portraits': 'Portraits personnels',
  'Family portraits': 'Portraits de famille',
  'Professional profiles (CV, LinkedIn)': 'Profils professionnels (CV, LinkedIn)',
  'Fashion & modelling': 'Mode & mannequinat',
  'Special occasions': 'Occasions spéciales',
  'Maternity & newborn': 'Maternité & nouveau-né',
  'Product & brand photography': 'Photographie produit & marque',

  // Birthday focus
  'Birthday party & cake cutting': 'Fête & découpe du gâteau',
  'Pre-birthday portrait session': 'Séance portrait pré-anniversaire',
  'Preparation & decoration shots': 'Préparatifs & décoration',
  'Family & friends group portraits': 'Photos de groupe famille & amis',
  'Speeches & dancing': 'Discours & soirée dansante',

  // Marriage ceremonies
  'Civil wedding & Reception (same day)': 'Mariage civil & Réception (même jour)',
  'Church wedding & Reception (same day)': 'Mariage religieux & Réception (même jour)',
  'Traditional wedding': 'Mariage traditionnel',
  'Civil wedding': 'Mariage civil',
  'Church wedding': 'Mariage religieux',
  'Reception': 'Réception',

  // Event chips
  'Baptism & child dedication': 'Baptême & présentation d’enfant',
  'Graduation & school events': 'Remise de diplôme & événements scolaires',
  'Church programs & conferences': 'Programmes d’église & conférences',
  'Corporate events & seminars': 'Événements d’entreprise & séminaires',
  'Engagement & traditional ceremonies': 'Fiançailles & cérémonies traditionnelles',
  'Baby showers & gender reveals': 'Baby shower & gender reveal',
  'Concerts & live performances': 'Concerts & spectacles live',
  'Funerals & memorial services': 'Funérailles & cérémonies d’hommage',

  // Video types
  'Corporate & business videos': 'Vidéos d’entreprise & corporate',
  'Music video production': 'Production de clips musicaux',
  'Short films & documentaries': 'Courts métrages & documentaires',
  'Product / brand advertisement videos': 'Vidéos publicitaires produit / marque',
  'Real estate video tours': 'Visites vidéo immobilières',
  'Content creation (Reels, TikTok, YouTube)': 'Création de contenu (Reels, TikTok, YouTube)',
  'Drone (Aerial photo & video)': 'Drone (Prises aériennes photo & vidéo)',

  // Broadcast types
  'Wedding livestreaming': 'Diffusion en direct de mariage',
  'Church & conference livestreaming': 'Diffusion en direct église & conférence',
  'Corporate / seminar livestreaming': 'Diffusion séminaire & entreprise',
  'Concert & live show broadcast': 'Retransmission concert & spectacle',
  'Special event broadcast': 'Diffusion d’événement spécial',

  // Custom services & scopes
  'Video editing': 'Montage vidéo',
  'Photo editing & retouching': 'Retouche & traitement photo',
  'Logo design': 'Création de logo',
  'Banner & flyer design': 'Création de bannières & flyers',
  'Website & client portfolio': 'Site web & portfolio client',
  'The full brand package': 'Pack identité de marque complet',
  'Cutting & pacing': 'Montage & rythme',
  'Color grading': 'Étalonnage couleur',
  'Sound & effects': 'Son & effets visuels',
  'Motion graphics & titles': 'Motion design & titrages',
  'Social media reels': 'Reels réseaux sociaux',
  'Portrait retouching': 'Retouche portrait',
  'Background & lighting enhancement': 'Optimisation lumière & arrière-plan',
  'Product photo cleanup': 'Détourage & finition produit',
  'New brand logo': 'Nouveau logo de marque',
  'Logo refresh / redesign': 'Refonte de logo',
  'Brand color & typography guide': 'Charte couleurs & typographie',
  'Event flyer / poster': 'Flyer / affiche d’événement',
  'Promotional banner': 'Bannière promotionnelle',
  'Business cards': 'Cartes de visite',
  'Social media graphics': 'Visuels réseaux sociaux',
  'Business website': 'Site web d’entreprise',
  'Client portfolio site': 'Site portfolio client',
  'Booking / landing page': 'Page de réservation / atterrissage',
  'Website redesign': 'Refonte de site web',
  'Logo & brand identity': 'Logo & identité visuelle',
  'Flyers & banners': 'Flyers & bannières',
  'Website & portfolio': 'Site web & portfolio',
  'Photo & promo video launch': 'Séance photo & vidéo de lancement',
  'Banner & flyer design (from 10,000 FCFA)': 'Bannières & flyers (dès 10 000 FCFA)',
  'Logo design (from 15,000 FCFA)': 'Création de logo (dès 15 000 FCFA)',
  'Client portfolio website (from 75,000 FCFA)': 'Site portfolio client (dès 75 000 FCFA)',
  'Business website & portfolio (from 150,000 FCFA)': 'Site web & portfolio (dès 150 000 FCFA)',
  'Business cards & stationery (from 15,000 FCFA)': 'Cartes de visite & papeterie (dès 15 000 FCFA)',
};

export function getLocalizedOptionLabel(option: string, lang: Language): string {
  if (lang === 'en') return option;
  return OPTION_FR_MAP[option] ?? option;
}

export const DEFAULT_SEED_MEDIA: MediaItem[] = [
  {
    id: 'seed-design-auren',
    title: 'Auren Design Studio Logo',
    titleFr: 'Logo Auren Design Studio',
    caption: 'Extruded sculptural monogram & luxury minimal wordmark designed by Kisito.',
    captionFr: 'Monogramme minimaliste sculpté et identité visuelle conçue par Kisito.',
    clientName: 'Auren Design Studio',
    sessionDate: '2026-12-02',
    category: 'design',
    kind: 'image',
    url: '/assets/aistudio/Soft_Extruded_Minimal_Logo_ccbb2ae7.jpg',
    featured: true,
    published: true,
    createdAt: '2026-12-02T11:00:00.000Z',
  },
  {
    id: 'seed-design-aethel',
    title: 'Aethel Brand Identity & Stationery',
    titleFr: 'Identité & Papeterie Aethel',
    caption: 'Gold foil monogram logo system, brand book, and business cards.',
    captionFr: 'Système de logo doré à chaud, charte graphique et cartes de visite.',
    clientName: 'Aethel Creative',
    sessionDate: '2026-12-02',
    category: 'design',
    kind: 'image',
    url: '/assets/images/logo_brand_identity_1796302200694.jpg',
    featured: true,
    published: true,
    createdAt: '2026-12-02T10:55:00.000Z',
  },
  {
    id: 'seed-design-jt-gold',
    title: 'JT Studio Official Emblem',
    titleFr: 'Emblème Officiel JT Studio',
    caption: 'Custom brushed-gold camera shutter monogram & studio wordmark.',
    captionFr: 'Monogramme officiel doré avec diaphragme photo pour JT Studios.',
    clientName: 'JT Studios',
    sessionDate: '2026-12-01',
    category: 'design',
    kind: 'image',
    url: '/assets/aistudio/IMG_0613_f56d3dfc.JPG',
    featured: false,
    published: true,
    createdAt: '2026-12-02T10:50:00.000Z',
  },
  {
    id: 'seed-portfolio-elara',
    title: 'Creative Director Portfolio Site',
    titleFr: 'Site Portfolio Direction Artistique',
    caption: 'Responsive desktop & mobile portfolio built from scratch by Kisito.',
    captionFr: 'Portfolio client responsive sur ordinateur et mobile conçu par Kisito.',
    clientName: 'Elara Studio',
    sessionDate: '2026-12-02',
    category: 'portfolio',
    kind: 'image',
    url: '/assets/images/portfolio_creative_director_1796302200426.jpg',
    featured: true,
    published: true,
    createdAt: '2026-12-02T10:45:00.000Z',
  },
  {
    id: 'seed-portfolio-eloise',
    title: 'Fashion Stylist & Visual Artist Portfolio',
    titleFr: 'Portfolio Styliste & Artiste Visuelle',
    caption: 'Minimalist dark editorial client portfolio with curated lookbook grid.',
    captionFr: 'Portfolio éditorial sombre sur mesure avec grille de lookbooks.',
    clientName: 'Atelier Chen',
    sessionDate: '2026-12-02',
    category: 'portfolio',
    kind: 'image',
    url: '/assets/images/portfolio_fashion_showcase_1796302200356.jpg',
    featured: false,
    published: true,
    createdAt: '2026-12-02T10:40:00.000Z',
  },
  {
    id: 'seed-photo-graduation',
    title: 'Outdoor Golden-Hour Graduation Shoot',
    titleFr: 'Séance Remise de Diplôme en Extérieur',
    caption: 'Natural unretouched outdoor portrait session captured on 85mm prime lens.',
    captionFr: 'Portrait naturel en extérieur capturé à l’heure dorée sans retouche lourde.',
    clientName: 'Clarisse M.',
    sessionDate: '2026-12-02',
    category: 'photo',
    kind: 'image',
    url: '/assets/images/raw_outdoor_graduation_1796302200235.jpg',
    featured: true,
    published: true,
    createdAt: '2026-12-02T10:35:00.000Z',
  },
  {
    id: 'seed-photo-corporate',
    title: 'Corporate Studio Headshot Session',
    titleFr: 'Portrait Corporate en Studio',
    caption: 'Clean softbox key-light portrait captured in our Damas studio for executive profile.',
    captionFr: 'Portrait corporate naturel sous boîte à lumière dans notre studio à Damas.',
    clientName: 'Brice N.',
    sessionDate: '2026-12-02',
    category: 'photo',
    kind: 'image',
    url: '/assets/images/raw_studio_corporate_portrait_1796302201176.jpg',
    featured: false,
    published: true,
    createdAt: '2026-12-02T10:30:00.000Z',
  },
  {
    id: 'seed-photo-bts',
    title: 'Cyclorama Studio & Ronin Set',
    titleFr: 'Séance Studio Cyclorama & Ronin',
    caption: 'Full-frame studio session in our white cyclorama set with gimbal cinema rig.',
    captionFr: 'Séance studio sur cyclorama blanc avec stabilisateur cinéma Ronin.',
    clientName: 'JT Studios',
    sessionDate: '2026-12-01',
    category: 'photo',
    kind: 'image',
    url: '/assets/aistudio/background_1_a089c0bc.jpg',
    featured: false,
    published: true,
    createdAt: '2026-12-02T10:25:00.000Z',
  },
  {
    id: 'seed-flyer-cinematography',
    title: 'Cinematography Course Flyer',
    titleFr: 'Flyer Formation Cinématographie',
    caption: 'Creative videography class poster design & visual direction.',
    captionFr: 'Création d’affiche et direction artistique pour atelier vidéographie.',
    clientName: 'JT Studios',
    sessionDate: '2026-12-01',
    category: 'banner',
    kind: 'image',
    url: '/assets/aistudio/Cinematography_Course_Flyer___Creative_Videography_Class_Poster_Design_affe8d94.jpg',
    featured: true,
    published: true,
    createdAt: '2026-12-01T10:10:00.000Z',
  },
  {
    id: 'seed-web-gadget-store',
    title: 'Gadget Store Website',
    titleFr: 'Site E-Commerce Électronique',
    caption: 'Electronics & gadget e-commerce UI/UX web design showcase.',
    captionFr: 'Conception UI/UX d’une boutique en ligne high-tech et accessoires.',
    clientName: 'Oddawurld Electronics',
    sessionDate: '2026-12-01',
    category: 'website',
    kind: 'image',
    url: '/assets/aistudio/Gadget_Store_Website_Design___Electronics___Gadget_E-Commerce_UI_UX_609e3e57.jpg',
    featured: true,
    published: true,
    createdAt: '2026-12-01T10:09:00.000Z',
  },
  {
    id: 'seed-ps-photo-2',
    title: 'Warm Bokeh Portrait Retouch',
    titleFr: 'Retouche Portrait Bokeh Chaleureux',
    caption: 'Skin tone grading, beauty retouching & bokeh studio lighting.',
    captionFr: 'Étalonnage teinte de peau, retouche beauté et bokeh studio.',
    clientName: 'JT Studios',
    sessionDate: '2026-12-01',
    category: 'photoshop',
    kind: 'image',
    url: '/assets/aistudio/photo_2_49084b6d.jpg',
    featured: true,
    published: true,
    createdAt: '2026-12-01T10:08:00.000Z',
  },
  {
    id: 'seed-ps-photo-1',
    title: 'Studio White Shirt Editorial',
    titleFr: 'Éditorial Chemise Blanche Studio',
    caption: 'High-key portrait retouching and tonal balance in Photoshop.',
    captionFr: 'Retouche portrait high-key et équilibre tonal sous Photoshop.',
    clientName: 'JT Studios',
    sessionDate: '2026-12-01',
    category: 'photoshop',
    kind: 'image',
    url: '/assets/aistudio/photo_1_63faae7a.jpg',
    featured: false,
    published: true,
    createdAt: '2026-12-01T10:07:00.000Z',
  },
  {
    id: 'seed-ps-photo-6',
    title: 'Classic Camel & White Couple Portrait',
    titleFr: 'Portrait Couple Classique Camel & Blanc',
    caption: 'Color grading, backdrop cleanup & couple studio retouching.',
    captionFr: 'Étalonnage couleur, nettoyage d’arrière-plan et retouche couple.',
    clientName: 'JT Studios',
    sessionDate: '2026-12-01',
    category: 'photoshop',
    kind: 'image',
    url: '/assets/aistudio/photo_6_be12330c.jpg',
    featured: false,
    published: true,
    createdAt: '2026-12-01T10:06:00.000Z',
  },
  {
    id: 'seed-ps-photo-8',
    title: 'Golden Glow Couple Retouch',
    titleFr: 'Retouche Couple Lueur Dorée',
    caption: 'Editorial warmth, skin retouching & studio light sculpting.',
    captionFr: 'Chaleur éditoriale, retouche peau et sculpture lumineuse.',
    clientName: 'JT Studios',
    sessionDate: '2026-12-01',
    category: 'photoshop',
    kind: 'image',
    url: '/assets/aistudio/photo_8_f92742ca.jpg',
    featured: false,
    published: true,
    createdAt: '2026-12-01T10:05:00.000Z',
  },
  {
    id: 'seed-ps-photo-3',
    title: 'Ceremony Wedding Portrait',
    titleFr: 'Portrait Cérémonie de Mariage',
    caption: 'Outdoor wedding backdrop atmosphere & gown detail polish.',
    captionFr: 'Ambiance extérieure de mariage et mise en valeur des détails.',
    clientName: 'JT Studios',
    sessionDate: '2026-12-01',
    category: 'photoshop',
    kind: 'image',
    url: '/assets/aistudio/photo_3_01abc8f3.jpg',
    featured: false,
    published: true,
    createdAt: '2026-12-01T10:04:00.000Z',
  },
  {
    id: 'seed-ps-photo-5',
    title: 'Studio Eyewear Beauty Grade',
    titleFr: 'Étalonnage Beauté Studio',
    caption: 'Fine skin retouching, catchlight polish & monochrome backdrop.',
    captionFr: 'Retouche grain de peau, éclat du regard et fond monochrome.',
    clientName: 'JT Studios',
    sessionDate: '2026-12-01',
    category: 'photoshop',
    kind: 'image',
    url: '/assets/aistudio/photo_5_ff96ae03.jpg',
    featured: false,
    published: true,
    createdAt: '2026-12-01T10:03:00.000Z',
  },
  {
    id: 'seed-ps-wa-07',
    title: 'Ivory Suit Editorial Session',
    titleFr: 'Séance Éditoriale Costume Ivoire',
    caption: 'Full-length studio retouching and architectural backdrop blend.',
    captionFr: 'Retouche plein pied et intégration de décor architectural.',
    clientName: 'JT Studios',
    sessionDate: '2026-12-01',
    category: 'photoshop',
    kind: 'image',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-01_at_14.08.07_f5217253.jpeg',
    featured: false,
    published: true,
    createdAt: '2026-12-01T10:02:00.000Z',
  },
  {
    id: 'seed-ps-wa-08',
    title: 'Crimson Petals Composite',
    titleFr: 'Photomontage Pétales Pourpres',
    caption: 'Studio fashion composite with floating petal depth.',
    captionFr: 'Composite mode studio avec profondeur et pétales flottants.',
    clientName: 'JT Studios',
    sessionDate: '2026-12-01',
    category: 'photoshop',
    kind: 'image',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-01_at_14.08.08_ef94082c.jpeg',
    featured: true,
    published: true,
    createdAt: '2026-12-01T10:01:00.000Z',
  },
  {
    id: 'seed-ps-bg-4',
    title: 'Canon EOS R5 Rim-Light Composite',
    titleFr: 'Composite Produit Canon EOS R5',
    caption: 'Dual-tone cobalt & crimson studio product composite.',
    captionFr: 'Composite produit bi-ton cobalt et cramoisi en studio.',
    clientName: 'JT Studios',
    sessionDate: '2026-12-01',
    category: 'photoshop',
    kind: 'image',
    url: '/assets/aistudio/background_4_9adc783e.jpg',
    featured: false,
    published: true,
    createdAt: '2026-12-01T10:00:00.000Z',
  },
];

export const ORIGINAL_THEME_PRESET: 'royal-blue-gold' = 'royal-blue-gold';

export type BarometerTier = 'IDLE' | 'CRUISE' | 'BOOST' | 'PEAK';

export interface BarometerMetrics {
  value: number;
  scaleMax: number;
  ratio: number;
  percent: number;
  activeSegments: number;
  segmentsCount: number;
  tier: BarometerTier;
}

export function computeBarometerMetrics(
  rawValue: number,
  baseScaleMax = 12,
  segmentsCount = 16
): BarometerMetrics {
  const value = Number.isFinite(rawValue) ? Math.max(0, Math.round(rawValue)) : 0;
  const safeBase = Math.max(4, Math.round(baseScaleMax));
  let scaleMax = safeBase;
  while (value > scaleMax) {
    scaleMax *= 2;
  }
  const ratio = value === 0 ? 0 : Math.min(1, value / scaleMax);
  const percent = Math.round(ratio * 100);
  const activeSegments =
    value === 0 ? 0 : Math.max(1, Math.min(segmentsCount, Math.ceil(ratio * segmentsCount)));

  let tier: BarometerTier = 'IDLE';
  if (percent >= 85) {
    tier = 'PEAK';
  } else if (percent >= 45) {
    tier = 'BOOST';
  } else if (value > 0) {
    tier = 'CRUISE';
  }

  return {
    value,
    scaleMax,
    ratio,
    percent,
    activeSegments,
    segmentsCount,
    tier,
  };
}

export const HERO_SLIDES_STORAGE_KEY = 'jt_hero_slides_v1';
export const FAVORITES_STORAGE_KEY = 'jt_gallery_favorites_v1';

export const DEFAULT_HERO_SLIDES: HeroSlideConfig[] = [
  {
    id: 'hero-slide-1',
    src: '/assets/aistudio/background_1_a089c0bc.jpg',
    alt: 'Photographer seated in minimalist white cyclorama studio with Ronin gimbal',
    labelEn: 'Studio Portrait Set',
    labelFr: 'Set Portrait Studio',
    objectPosition: '50% 22%',
    enabled: true,
  },
  {
    id: 'hero-slide-2',
    src: '/assets/aistudio/background_2_6cd8009c.jpg',
    alt: 'Studio photographer holding mirrorless camera through atmospheric haze',
    labelEn: 'Atmospheric Shoot',
    labelFr: 'Capture Studio',
    objectPosition: '50% 42%',
    enabled: true,
  },
  {
    id: 'hero-slide-3',
    src: '/assets/aistudio/background_3_5f660b6e.jpg',
    alt: 'Editorial studio portrait lit against cool studio backdrop',
    labelEn: 'Editorial Portraits',
    labelFr: 'Portraits Éditoriaux',
    objectPosition: '50% 18%',
    enabled: true,
  },
  {
    id: 'hero-slide-4',
    src: '/assets/aistudio/background_5_ff2338e5.jpg',
    alt: 'Canon macro 100mm camera lens framed in studio smoke',
    labelEn: 'Macro & Optics',
    labelFr: 'Optique & Macro',
    objectPosition: '50% 50%',
    enabled: true,
  },
  {
    id: 'hero-slide-5',
    src: '/assets/aistudio/background_7_78043ff6.jpg',
    alt: 'Sony cinema camera mounted on Ronin stabilizer rig',
    labelEn: 'Gimbal Cinema Rig',
    labelFr: 'Système Ronin',
    objectPosition: '50% 42%',
    enabled: true,
  },
  {
    id: 'hero-slide-6',
    src: '/assets/aistudio/background_6_08137729.jpg',
    alt: 'Camera surrounded by floating cinema film strips and warm light',
    labelEn: 'Film & Storytelling',
    labelFr: 'Cinéma & Récit',
    objectPosition: '50% 48%',
    enabled: true,
  },
  {
    id: 'hero-slide-7',
    src: '/assets/images/hero_photo_studio_1796243879170.jpg',
    alt: 'Photographer adjusting softbox studio lighting at JT Studios',
    labelEn: 'Photography Studio',
    labelFr: 'Studio Photo',
    objectPosition: '50% 40%',
    enabled: true,
  },
  {
    id: 'hero-slide-8',
    src: '/assets/images/hero_cinema_video_1796243880077.jpg',
    alt: 'Cinema camera rig filming inside JT Studios production set',
    labelEn: 'Cinema & Video',
    labelFr: 'Cinéma & Vidéo',
    objectPosition: '50% 45%',
    enabled: true,
  },
  {
    id: 'hero-slide-9',
    src: '/assets/images/hero_editing_suite_1796243880604.jpg',
    alt: 'Color grading, editing, and web design suite at JT Studios',
    labelEn: 'Editing & Web Suite',
    labelFr: 'Montage & Web',
    objectPosition: '50% 50%',
    enabled: true,
  },
  {
    id: 'hero-slide-10',
    src: '/assets/images/hero_event_golden_1796243880426.jpg',
    alt: 'Golden-hour celebration and wedding photography coverage',
    labelEn: 'Events & Celebrations',
    labelFr: 'Événements',
    objectPosition: '50% 35%',
    enabled: true,
  },
];

export function normalizeHeroSlides(rawSlides: HeroSlideConfig[]): HeroSlideConfig[] {
  if (!Array.isArray(rawSlides)) return DEFAULT_HERO_SLIDES.map((s) => ({ ...s }));
  const cleaned = rawSlides
    .filter((slide) => slide && typeof slide.src === 'string' && slide.src.trim().length > 0)
    .map((slide, idx) => ({
      id: slide.id?.trim() || `hero-slide-custom-${idx + 1}`,
      src: slide.src.trim(),
      alt: slide.alt?.trim() || slide.labelEn?.trim() || 'JT Studios showcase photo',
      labelEn: slide.labelEn?.trim() || `Studio Scene ${idx + 1}`,
      labelFr: slide.labelFr?.trim() || slide.labelEn?.trim() || `Scène Studio ${idx + 1}`,
      objectPosition: slide.objectPosition?.trim() || '50% 50%',
      enabled: slide.enabled !== false,
    }));
  return cleaned;
}

export function getActiveHeroSlides(slides: HeroSlideConfig[]): HeroSlideConfig[] {
  const normalized = normalizeHeroSlides(slides);
  const enabled = normalized.filter((s) => s.enabled !== false);
  return enabled.length > 0 ? enabled : DEFAULT_HERO_SLIDES;
}

export function moveHeroSlide(
  slides: HeroSlideConfig[],
  index: number,
  direction: 'up' | 'down'
): HeroSlideConfig[] {
  if (index < 0 || index >= slides.length) return slides;
  const target = direction === 'up' ? index - 1 : index + 1;
  if (target < 0 || target >= slides.length) return slides;
  const copy = [...slides];
  const [moved] = copy.splice(index, 1);
  copy.splice(target, 0, moved);
  return copy;
}

export function loadStoredHeroSlides(): HeroSlideConfig[] {
  if (typeof window === 'undefined') return DEFAULT_HERO_SLIDES.map((s) => ({ ...s }));
  try {
    const raw = window.localStorage.getItem(HERO_SLIDES_STORAGE_KEY);
    if (!raw) return DEFAULT_HERO_SLIDES.map((s) => ({ ...s }));
    const parsed = JSON.parse(raw) as HeroSlideConfig[];
    const normalized = normalizeHeroSlides(parsed);
    return normalized.length > 0 ? normalized : DEFAULT_HERO_SLIDES.map((s) => ({ ...s }));
  } catch {
    return DEFAULT_HERO_SLIDES.map((s) => ({ ...s }));
  }
}

export function saveStoredHeroSlides(slides: HeroSlideConfig[]): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(HERO_SLIDES_STORAGE_KEY, JSON.stringify(slides));
    return true;
  } catch {
    return false;
  }
}

export function toggleFavoriteId(favoriteIds: string[], targetId: string): string[] {
  if (!targetId) return favoriteIds;
  return favoriteIds.includes(targetId)
    ? favoriteIds.filter((id) => id !== targetId)
    : [...favoriteIds, targetId];
}

export function loadStoredFavoriteIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

export function saveStoredFavoriteIds(ids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
}

export function formatFavoritesForInquiry(items: MediaItem[], lang: Language): string {
  if (items.length === 0) return '';
  const header =
    lang === 'fr'
      ? `Références sélectionnées dans la galerie (${items.length}) :`
      : `Selected style references from Gallery (${items.length}):`;
  const lines = items.map((item, idx) => {
    const title = lang === 'fr' && item.titleFr ? item.titleFr : item.title;
    const cat = getMediaCategoryLabel(item.category, lang);
    return `${idx + 1}. ${title} (${cat})`;
  });
  return `${header}\n${lines.join('\n')}`;
}

export interface CalendarDayCell {
  isoDate: string;
  dayNumber: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  isPast: boolean;
  isBusy: boolean;
  isSelected: boolean;
  isSelectable: boolean;
}

export function parseIsoDateParts(isoDate: string): { year: number; monthIndex: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (monthIndex < 0 || monthIndex > 11 || day < 1 || day > 31) return null;
  return { year, monthIndex, day };
}

export function shiftCalendarMonth(
  year: number,
  monthIndex: number,
  delta: number
): { year: number; monthIndex: number } {
  const total = year * 12 + monthIndex + delta;
  const nextYear = Math.floor(total / 12);
  const nextMonth = ((total % 12) + 12) % 12;
  return { year: nextYear, monthIndex: nextMonth };
}

export function formatCalendarMonthTitle(
  year: number,
  monthIndex: number,
  lang: Language
): string {
  const enMonths = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  const frMonths = [
    'Janvier',
    'Février',
    'Mars',
    'Avril',
    'Mai',
    'Juin',
    'Juillet',
    'Août',
    'Septembre',
    'Octobre',
    'Novembre',
    'Décembre',
  ];
  const monthName = (lang === 'fr' ? frMonths : enMonths)[monthIndex] ?? enMonths[0];
  return `${monthName} ${year}`;
}

function toIsoDateString(year: number, monthIndex: number, day: number): string {
  const normalized = new Date(Date.UTC(year, monthIndex, day));
  const y = normalized.getUTCFullYear();
  const m = String(normalized.getUTCMonth() + 1).padStart(2, '0');
  const d = String(normalized.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function buildCalendarMonthGrid(
  year: number,
  monthIndex: number,
  opts: {
    todayIso: string;
    busyDates: string[];
    selectedDate?: string;
  }
): CalendarDayCell[] {
  const busySet = new Set(opts.busyDates);
  const firstDayUtc = new Date(Date.UTC(year, monthIndex, 1));
  const weekdaySundayFirst = firstDayUtc.getUTCDay();
  const mondayFirstOffset = (weekdaySundayFirst + 6) % 7;

  const cells: CalendarDayCell[] = [];
  for (let i = 0; i < 42; i++) {
    const dayOffset = 1 - mondayFirstOffset + i;
    const cellDate = new Date(Date.UTC(year, monthIndex, dayOffset));
    const cellYear = cellDate.getUTCFullYear();
    const cellMonth = cellDate.getUTCMonth();
    const cellDay = cellDate.getUTCDate();
    const isoDate = toIsoDateString(cellYear, cellMonth, cellDay);
    const inCurrentMonth = cellYear === year && cellMonth === monthIndex;
    const isToday = isoDate === opts.todayIso;
    const isPast = isoDate < opts.todayIso;
    const isBusy = busySet.has(isoDate);
    const isSelected = Boolean(opts.selectedDate && opts.selectedDate === isoDate);
    const isSelectable = !isPast && !isBusy;

    cells.push({
      isoDate,
      dayNumber: cellDay,
      inCurrentMonth,
      isToday,
      isPast,
      isBusy,
      isSelected,
      isSelectable,
    });
  }
  return cells;
}

export interface ActivePromotionItem {
  categoryKey: PackageTabKey;
  categoryLabel: string;
  promoLabel: string;
  maxDiscountPercent: number;
  lowestEffectivePrice: number;
}

export interface ActivePromotionsSummary {
  hasActivePromo: boolean;
  primaryCategory: PackageTabKey | null;
  primaryLabel: string;
  maxDiscountPercent: number;
  items: ActivePromotionItem[];
}

export function getActivePromotionsSummary(
  overrides?: PackageCatalogOverrides,
  lang: Language = 'en'
): ActivePromotionsSummary {
  const keys: PackageTabKey[] = ['design', 'photo', 'event', 'birthday', 'marriage'];
  const items: ActivePromotionItem[] = [];
  let maxDiscountPercent = 0;

  for (const key of keys) {
    const cat = getLocalizedPackageCategory(key, lang, overrides, false);
    const discountedPlans = cat.plans.filter(
      (p) => p.price > 0 && getEffectivePlanPrice(p) < p.price
    );
    if (!cat.categoryPromoLabel && discountedPlans.length === 0) {
      continue;
    }

    let catMaxPct = 0;
    let lowestEff = Number.POSITIVE_INFINITY;
    for (const p of cat.plans) {
      const eff = getEffectivePlanPrice(p);
      if (eff < lowestEff) lowestEff = eff;
      if (p.price > 0 && eff < p.price) {
        const pct = Math.round(((p.price - eff) / p.price) * 100);
        if (pct > catMaxPct) catMaxPct = pct;
      }
    }
    if (catMaxPct > maxDiscountPercent) maxDiscountPercent = catMaxPct;

    const firstPromoBadge = discountedPlans.find((p) => p.promoLabel)?.promoLabel;
    const fallbackLabel = lang === 'fr' ? 'Offre Promotionnelle' : 'Studio Promo';

    items.push({
      categoryKey: key,
      categoryLabel: cat.label,
      promoLabel: cat.categoryPromoLabel || firstPromoBadge || fallbackLabel,
      maxDiscountPercent: catMaxPct,
      lowestEffectivePrice: Number.isFinite(lowestEff) ? lowestEff : 0,
    });
  }

  return {
    hasActivePromo: items.length > 0,
    primaryCategory: items[0]?.categoryKey ?? null,
    primaryLabel: items[0]?.promoLabel ?? '',
    maxDiscountPercent,
    items,
  };
}

export interface StudioMoMoInstructions {
  accountHolder: string;
  mtnNumber: string;
  mtnDisplay: string;
  orangeNumber: string;
  orangeDisplay: string;
  note: string;
}

export function getStudioMoMoInstructions(lang: Language = 'en'): StudioMoMoInstructions {
  return {
    accountHolder: 'JT Studios · Gemoh Jacquino',
    mtnNumber: '+237 650 241 568',
    mtnDisplay: '650 241 568',
    orangeNumber: '+237 652 913 854',
    orangeDisplay: '652 913 854',
    note:
      lang === 'fr'
        ? 'Envoyez votre acompte de 50 % par MTN MoMo ou Orange Money, puis confirmez simplement sur WhatsApp avec votre nom.'
        : 'Send your 50% booking deposit via MTN MoMo or Orange Money, then message us on WhatsApp with your name.',
  };
}

export function buildDepositWhatsAppUrl(
  booking: Pick<BookingRecord, 'id' | 'name' | 'serviceLabel' | 'packageName' | 'date'>,
  depositDue: number,
  lang: Language = 'en'
): string {
  const pkgPart = booking.packageName ? `${booking.serviceLabel} (${booking.packageName})` : booking.serviceLabel;
  const amountText = formatFCFA(depositDue, lang);
  const text =
    lang === 'fr'
      ? `Bonjour JT Studios, je viens d'envoyer mon acompte de 50 % (${amountText}) pour la réservation ${booking.id}.\nClient : ${booking.name}\nService : ${pkgPart}\nDate : ${booking.date}`
      : `Hello JT Studios, I just sent my 50% deposit (${amountText}) for booking ${booking.id}.\nClient: ${booking.name}\nService: ${pkgPart}\nDate: ${booking.date}`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

export function getDefaultMaxRevisions(booking: Pick<BookingRecord, 'packageName' | 'maxRevisions'>): number {
  if (typeof booking.maxRevisions === 'number' && Number.isFinite(booking.maxRevisions) && booking.maxRevisions >= 1) {
    return Math.round(booking.maxRevisions);
  }
  return (booking.packageName ?? '').toLowerCase().includes('signature') ? 3 : 2;
}

export function getBookingRevisionSummary(
  booking: Pick<BookingRecord, 'revisions' | 'packageName' | 'maxRevisions'>
): { used: number; max: number; remaining: number; canRequest: boolean } {
  const max = getDefaultMaxRevisions(booking);
  const used = Array.isArray(booking.revisions) ? booking.revisions.length : 0;
  const remaining = Math.max(0, max - used);
  return {
    used,
    max,
    remaining,
    canRequest: remaining > 0,
  };
}

export interface BookingAnalyticsBucket {
  label: string;
  count: number;
  revenue: number;
}

export interface BookingAnalyticsSummary {
  totalBookings: number;
  confirmedCount: number;
  pendingCount: number;
  confirmedRevenue: number;
  pendingPipelineRevenue: number;
  expectedDeposits: number;
  verifiedDeposits: number;
  submittedDepositCount: number;
  verifiedDepositCount: number;
  bargainCount: number;
  agreedBargainCount: number;
  bargainConversionRate: number;
  topPackages: BookingAnalyticsBucket[];
  topCategories: BookingAnalyticsBucket[];
}

export function computeBookingAnalytics(bookings: BookingRecord[]): BookingAnalyticsSummary {
  let confirmedCount = 0;
  let pendingCount = 0;
  let confirmedRevenue = 0;
  let pendingPipelineRevenue = 0;
  let expectedDeposits = 0;
  let verifiedDeposits = 0;
  let submittedDepositCount = 0;
  let verifiedDepositCount = 0;
  let bargainCount = 0;
  let agreedBargainCount = 0;

  const pkgMap = new Map<string, BookingAnalyticsBucket>();
  const catMap = new Map<string, BookingAnalyticsBucket>();

  for (const bk of bookings) {
    const effectiveTotal =
      typeof bk.agreedPrice === 'number' && bk.agreedPrice >= 0
        ? Math.round(bk.agreedPrice)
        : Math.max(0, Math.round(bk.estimatedTotal || 0));
    const dep = Math.max(0, Math.round(bk.depositAmount || 0));

    if (bk.status === 'pending') {
      pendingCount += 1;
      pendingPipelineRevenue += effectiveTotal;
    } else {
      confirmedCount += 1;
      confirmedRevenue += effectiveTotal;
      expectedDeposits += dep;
    }

    if (bk.depositPayment?.status === 'submitted') {
      submittedDepositCount += 1;
    } else if (bk.depositPayment?.status === 'verified') {
      verifiedDepositCount += 1;
      verifiedDeposits += dep;
    }

    if (bk.bargainRequested) {
      bargainCount += 1;
      if (typeof bk.agreedPrice === 'number' && bk.agreedPrice > 0) {
        agreedBargainCount += 1;
      }
    }

    const pkgLabel = bk.packageName
      ? `${bk.serviceLabel} — ${bk.packageName}`
      : bk.serviceLabel;
    const prevPkg = pkgMap.get(pkgLabel) ?? { label: pkgLabel, count: 0, revenue: 0 };
    pkgMap.set(pkgLabel, {
      label: pkgLabel,
      count: prevPkg.count + 1,
      revenue: prevPkg.revenue + effectiveTotal,
    });

    const catLabel = bk.serviceLabel || bk.serviceKey;
    const prevCat = catMap.get(catLabel) ?? { label: catLabel, count: 0, revenue: 0 };
    catMap.set(catLabel, {
      label: catLabel,
      count: prevCat.count + 1,
      revenue: prevCat.revenue + effectiveTotal,
    });
  }

  const sortBuckets = (list: BookingAnalyticsBucket[]) =>
    list.sort((a, b) => b.count - a.count || b.revenue - a.revenue).slice(0, 4);

  return {
    totalBookings: bookings.length,
    confirmedCount,
    pendingCount,
    confirmedRevenue,
    pendingPipelineRevenue,
    expectedDeposits,
    verifiedDeposits,
    submittedDepositCount,
    verifiedDepositCount,
    bargainCount,
    agreedBargainCount,
    bargainConversionRate:
      bargainCount > 0 ? Math.round((agreedBargainCount / bargainCount) * 100) : 0,
    topPackages: sortBuckets(Array.from(pkgMap.values())),
    topCategories: sortBuckets(Array.from(catMap.values())),
  };
}

export function buildGalleryItemWhatsAppShareUrl(
  item: Pick<MediaItem, 'title' | 'titleFr' | 'clientName' | 'category'>,
  originUrl: string,
  lang: Language = 'en'
): string {
  const safeOrigin = sanitizeHttpUrl(originUrl) ?? 'https://jtstudios.cm';
  const galleryLink = `${safeOrigin.replace(/\/+$/, '')}/#gallery`;
  const title = lang === 'fr' && item.titleFr ? item.titleFr : item.title;
  const category = getMediaCategoryLabel(item.category, lang);
  const msg =
    lang === 'fr'
      ? `Découvrez cette création de JT Studios : « ${title} » (${category} · ${item.clientName})\n${galleryLink}`
      : `Check out this work from JT Studios: "${title}" (${category} · ${item.clientName})\n${galleryLink}`;
  return `https://wa.me/?text=${encodeURIComponent(msg)}`;
}

