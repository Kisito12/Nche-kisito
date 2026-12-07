export type Language = 'en' | 'fr';

export type MediaCategory =
  | 'photoshop'
  | 'photo'
  | 'video'
  | 'website'
  | 'design'
  | 'portfolio'
  | 'banner'
  | 'other';

export type MediaKind = 'image' | 'video' | 'link';

export interface MediaItem {
  id: string;
  title: string;
  titleFr?: string;
  caption: string;
  captionFr?: string;
  clientName: string;
  sessionDate: string;
  category: MediaCategory;
  kind: MediaKind;
  url: string;
  projectUrl?: string;
  posterUrl?: string;
  featured: boolean;
  published: boolean;
  fileSizeBytes?: number;
  createdAt: string;
}

export type BookingServiceKey =
  | 'photo'
  | 'event'
  | 'birthday'
  | 'marriage'
  | 'video'
  | 'broadcast'
  | 'design'
  | 'other';

export type BookingStatus = 'pending' | 'confirmed' | 'shooting' | 'editing' | 'delivered';

export type PackageCategoryKey = 'photo' | 'event' | 'birthday' | 'marriage' | 'design';

export interface PackagePlanConfig {
  id: string;
  name: string;
  nameFr?: string;
  tag: string;
  tagFr?: string;
  price: number;
  promoPrice?: number;
  promoLabel?: string;
  promoLabelFr?: string;
  deliveryTime?: string;
  deliveryTimeFr?: string;
  blurb?: string;
  blurbFr?: string;
  places?: string[];
  items: string[];
  itemsFr?: string[];
  top?: boolean;
  isCustom?: boolean;
  hidden?: boolean;
}

export interface PackageCategoryOverride {
  introFr?: string;
  plans?: Record<
    string,
    {
      name?: string;
      nameFr?: string;
      tag?: string;
      tagFr?: string;
      price?: number;
      promoPrice?: number | null;
      promoLabel?: string;
      promoLabelFr?: string;
      deliveryTime?: string;
      deliveryTimeFr?: string;
      blurb?: string;
      blurbFr?: string;
      items?: string[];
      itemsFr?: string[];
      hidden?: boolean;
    }
  >;
  customPlans?: PackagePlanConfig[];
  formatPrices?: Record<string, string>;
  customServicePrices?: Record<string, number>;
  categoryPromoLabel?: string;
  categoryPromoLabelFr?: string;
}

export type PackageCatalogOverrides = Partial<
  Record<PackageCategoryKey, PackageCategoryOverride>
> & {
  customServicePrices?: Record<string, number>;
};

export type DepositPaymentProvider = 'mtn' | 'orange';
export type DepositPaymentStatus = 'unpaid' | 'submitted' | 'verified';

export interface DepositPaymentInfo {
  provider?: DepositPaymentProvider;
  reference?: string;
  screenshotUrl?: string;
  submittedAt?: string;
  status: DepositPaymentStatus;
  verifiedAt?: string;
}

export interface BookingDeliverable {
  id: string;
  title: string;
  kind: 'image' | 'video' | 'link';
  stage: 'draft' | 'final';
  url: string;
  createdAt: string;
}

export interface BookingRevision {
  id: string;
  round: number;
  note: string;
  createdAt: string;
  resolved?: boolean;
}

export interface BookingRecord {
  id: string;
  name: string;
  phone?: string;
  serviceKey: BookingServiceKey;
  serviceLabel: string;
  packageName?: string;
  selectedItems?: string[];
  eventType?: string;
  locationPlace?: string;
  venue?: string;
  extras: string[];
  estimatedTotal: number;
  isFromPrice: boolean;
  depositAmount: number;
  depositPayment?: DepositPaymentInfo;
  bargainRequested?: boolean;
  proposedPrice?: number;
  bargainNote?: string;
  agreedPrice?: number;
  deliverables?: BookingDeliverable[];
  revisions?: BookingRevision[];
  maxRevisions?: number;
  finalUnlocked?: boolean;
  date: string;
  preferredTime?: string;
  details?: string;
  status: BookingStatus;
  adminNote?: string;
  confirmedAt?: string;
  createdAt: string;
}

export type ThemePreset =
  | 'royal-blue-gold'
  | 'warm-editorial'
  | 'minimal-white'
  | 'midnight-silver'
  | 'dark-gold';

export interface HeroSlideConfig {
  id: string;
  src: string;
  alt: string;
  labelEn: string;
  labelFr: string;
  objectPosition?: string;
  enabled?: boolean;
}

export interface StudioDatabase {
  media: MediaItem[];
  bookings: BookingRecord[];
  busyDates: string[];
  adminHash?: string;
  themePreset?: ThemePreset;
  packageOverrides?: PackageCatalogOverrides;
  seedVersion?: number;
}
