import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  CalendarX2,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Film,
  FolderOpen,
  Globe,
  Image as ImageIcon,
  Layers,
  Link2,
  Lock,
  LogOut,
  MessageSquare,
  Palette,
  Phone,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Tag,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import type {
  BookingRecord,
  BookingStatus,
  DepositPaymentStatus,
  HeroSlideConfig,
  MediaCategory,
  MediaItem,
  PackageCatalogOverrides,
  ThemePreset,
} from '../types/studio';
import {
  DEFAULT_HERO_SLIDES,
  ORIGINAL_THEME_PRESET,
  PENDING_BOOKING_TTL_MS,
  buildClientWhatsAppUrl,
  buildDeliveryPortalHash,
  computeBookingAnalytics,
  extractDomainLabel,
  filterBookings,
  filterMediaItems,
  formatBytes,
  formatCountdownMmSs,
  formatFCFA,
  getBookingRevisionSummary,
  getBookingStatusLabel,
  getRemainingPendingMs,
  getTodayIsoDate,
  MEDIA_CATEGORY_LABELS,
  sanitizeHttpUrl,
} from '../utils/studioLogic';
import { DigitalBarometerCard } from './DigitalBarometerCard';
import { HeroSlidesManager } from './HeroSlidesManager';
import { PackagesPricingManager } from './PackagesPricingManager';

interface DashboardViewProps {
  token: string | null;
  onTokenChange: (token: string | null) => void;
  themePreset: ThemePreset;
  onThemeChanged: (preset: ThemePreset) => void;
  heroSlides: HeroSlideConfig[];
  onHeroSlidesChanged: (slides: HeroSlideConfig[]) => boolean;
  onResetHeroSlides: () => void;
  packageOverrides?: PackageCatalogOverrides;
  onPackagesUpdated?: (next: PackageCatalogOverrides) => Promise<void> | void;
  onMediaUpdated: () => Promise<void>;
  onGoToGallery: () => void;
  onGoToPackages?: () => void;
  onGoHome: () => void;
}

interface StagedFile {
  id: string;
  file: File;
  previewUrl: string;
  isVideo: boolean;
}

type DashboardTab = 'media' | 'bookings' | 'packages' | 'hero' | 'appearance';

const THEME_OPTIONS: Array<{
  id: ThemePreset;
  name: string;
  subtitle: string;
  swatches: [string, string, string];
  isOriginal?: boolean;
}> = [
  {
    id: 'royal-blue-gold',
    name: 'Original Website Template (Royal Blue & Gold)',
    subtitle: 'Original JT Studios design: deep royal blue surfaces with gold highlights.',
    swatches: ['#12161F', '#172238', '#D4A73A'],
    isOriginal: true,
  },
  {
    id: 'warm-editorial',
    name: 'Warm Editorial Cream & Espresso',
    subtitle: 'Ivory paper, espresso serif typography, warm amber buttons, hairline dividers.',
    swatches: ['#FAF7F2', '#1C1917', '#B45309'],
  },
  {
    id: 'minimal-white',
    name: 'Crisp Minimalist White & Slate',
    subtitle: 'Centered architectural layout, gallery white canvas, cobalt pill CTA.',
    swatches: ['#FFFFFF', '#0F172A', '#2563EB'],
  },
  {
    id: 'midnight-silver',
    name: 'Modern Studio Midnight & Silver',
    subtitle: 'Left vertical side-rail navigation on deep midnight slate with cyan accents.',
    swatches: ['#0B1120', '#F8FAFC', '#38BDF8'],
  },
  {
    id: 'dark-gold',
    name: 'Studio Noir & Gold',
    subtitle: 'Obsidian studio surfaces paired with burnished gold highlights.',
    swatches: ['#09090B', '#F4F4F5', '#D4A73A'],
  },
];

export function DashboardView({
  token,
  onTokenChange,
  themePreset,
  onThemeChanged,
  heroSlides = DEFAULT_HERO_SLIDES,
  onHeroSlidesChanged,
  onResetHeroSlides,
  packageOverrides: initialPackageOverrides = {},
  onPackagesUpdated,
  onMediaUpdated,
  onGoToGallery,
  onGoToPackages,
  onGoHome,
}: DashboardViewProps) {
  const [authStatus, setAuthStatus] = useState<{
    loading: boolean;
    configured: boolean;
    envControlled: boolean;
  }>({ loading: true, configured: true, envControlled: false });

  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Dashboard workspace state
  const [activeTab, setActiveTab] = useState<DashboardTab>('media');
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [busyDates, setBusyDates] = useState<string[]>([]);
  const [adminPackageOverrides, setAdminPackageOverrides] = useState<PackageCatalogOverrides>(
    initialPackageOverrides
  );
  const [loadingData, setLoadingData] = useState(false);
  const [hasHydrated, setHasHydrated] = useState(false);
  const [savingTheme, setSavingTheme] = useState(false);
  const [themeFeedback, setThemeFeedback] = useState<string | null>(null);

  // Upload state
  const [stagedFiles, setStagedFiles] = useState<StagedFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadClient, setUploadClient] = useState('');
  const [uploadCategory, setUploadCategory] = useState<MediaCategory>('photo');
  const [uploadProjectUrl, setUploadProjectUrl] = useState('');
  const [uploadDate, setUploadDate] = useState(getTodayIsoDate());
  const [uploadCaption, setUploadCaption] = useState('');
  const [uploadPublished, setUploadPublished] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadFeedback, setUploadFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Library filter & editing modal
  const [mediaFilter, setMediaFilter] = useState<MediaCategory | 'all'>('all');
  const [mediaSearch, setMediaSearch] = useState('');
  const [editingItem, setEditingItem] = useState<MediaItem | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  // Bookings filter, notes, agreed price & busy date input
  const [bookingFilter, setBookingFilter] = useState<BookingStatus | 'all'>('all');
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingNotes, setBookingNotes] = useState<Record<string, string>>({});
  const [agreedPriceDrafts, setAgreedPriceDrafts] = useState<Record<string, string>>({});
  const [savingBookingId, setSavingBookingId] = useState<string | null>(null);
  const [expandedPortalIds, setExpandedPortalIds] = useState<Record<string, boolean>>({});
  const [copiedBookingLinkId, setCopiedBookingLinkId] = useState<string | null>(null);
  const [deliverableDrafts, setDeliverableDrafts] = useState<
    Record<
      string,
      {
        stage: 'draft' | 'final';
        title: string;
        projectUrl: string;
        files: File[];
        uploading?: boolean;
        error?: string;
      }
    >
  >({});
  const [newBusyDate, setNewBusyDate] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  const bookingAnalytics = useMemo(() => computeBookingAnalytics(bookings), [bookings]);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/status')
      .then((res) => res.json())
      .then((data: { configured: boolean; envControlled: boolean }) => {
        if (!active) return;
        setAuthStatus({
          loading: false,
          configured: Boolean(data.configured),
          envControlled: Boolean(data.envControlled),
        });
      })
      .catch(() => {
        if (active) setAuthStatus({ loading: false, configured: true, envControlled: false });
      });
    return () => {
      active = false;
    };
  }, []);

  const loadAdminData = useCallback(async (authToken: string) => {
    setLoadingData(true);
    try {
      const res = await fetch('/api/admin/studio', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) {
        onTokenChange(null);
        return;
      }
      const json = (await res.json()) as {
        media: MediaItem[];
        bookings: BookingRecord[];
        busyDates: string[];
        packageOverrides?: PackageCatalogOverrides;
      };
      setMedia(json.media ?? []);
      setBookings(json.bookings ?? []);
      setBusyDates(json.busyDates ?? []);
      if (json.packageOverrides) {
        setAdminPackageOverrides(json.packageOverrides);
      }
      window.setTimeout(() => setHasHydrated(true), 50);
    } finally {
      setLoadingData(false);
    }
  }, [onTokenChange]);

  useEffect(() => {
    if (!token) {
      setHasHydrated(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token) return;
    loadAdminData(token);
    const refreshQuietly = async () => {
      try {
        const res = await fetch('/api/admin/studio', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const json = (await res.json()) as {
          media: MediaItem[];
          bookings: BookingRecord[];
          busyDates: string[];
          packageOverrides?: PackageCatalogOverrides;
        };
        setMedia(json.media ?? []);
        setBookings(json.bookings ?? []);
        setBusyDates(json.busyDates ?? []);
        if (json.packageOverrides) {
          setAdminPackageOverrides(json.packageOverrides);
        }
      } catch {
        // Ignore transient background refresh errors
      }
    };

    const publicEvents = new EventSource('/api/public/events');
    const onBookingsChanged = () => {
      refreshQuietly();
    };
    publicEvents.addEventListener('bookings:changed', onBookingsChanged);
    const timer = window.setInterval(refreshQuietly, 60000);

    return () => {
      window.clearInterval(timer);
      publicEvents.removeEventListener('bookings:changed', onBookingsChanged);
      publicEvents.close();
    };
  }, [token, loadAdminData]);

  useEffect(() => {
    if (!token || !bookings.some((b) => b.status === 'pending')) return;
    setNowMs(Date.now());
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [token, bookings]);

  const stagedFilesRef = useRef<StagedFile[]>([]);
  useEffect(() => {
    stagedFilesRef.current = stagedFiles;
  }, [stagedFiles]);

  useEffect(() => {
    return () => {
      stagedFilesRef.current.forEach((sf) => URL.revokeObjectURL(sf.previewUrl));
    };
  }, []);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (!authStatus.configured) {
      if (passcode.trim().length < 4) {
        setAuthError('Choose a passcode with at least 4 characters.');
        return;
      }
      if (passcode !== confirmPasscode) {
        setAuthError('Passcodes do not match.');
        return;
      }
    }

    setAuthSubmitting(true);
    try {
      const endpoint = authStatus.configured ? '/api/auth/login' : '/api/auth/claim';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcode.trim() }),
      });
      const json = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !json.token) {
        setAuthError(json.error || 'Authentication failed.');
        return;
      }
      onTokenChange(json.token);
      setPasscode('');
      setConfirmPasscode('');
      setAuthStatus((prev) => ({ ...prev, configured: true }));
    } catch {
      setAuthError('Network error. Please try again.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const addFilesToStage = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploadFeedback(null);

    const incoming = Array.from(fileList).slice(0, 12);
    const nextStaged: StagedFile[] = incoming.map((file) => ({
      id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2)}`,
      file,
      previewUrl: URL.createObjectURL(file),
      isVideo: file.type.startsWith('video/') || /\.(mp4|mov|webm)$/i.test(file.name),
    }));

    setStagedFiles((prev) => {
      const combined = [...prev, ...nextStaged].slice(0, 12);
      if (prev.length === 0 && nextStaged[0]?.isVideo && uploadCategory === 'photo') {
        setUploadCategory('video');
      }
      return combined;
    });
  };

  const removeStagedFile = (id: string) => {
    setStagedFiles((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((f) => f.id !== id);
    });
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const trimmedUrl = uploadProjectUrl.trim();
    if (trimmedUrl && !sanitizeHttpUrl(trimmedUrl)) {
      setUploadFeedback({
        type: 'error',
        text: 'Live URL must start with http:// or https://.',
      });
      return;
    }
    if (stagedFiles.length === 0 && !trimmedUrl) {
      setUploadFeedback({
        type: 'error',
        text: 'Select files to upload or enter a live website / portfolio URL.',
      });
      return;
    }

    const formData = new FormData();
    stagedFiles.forEach((sf) => formData.append('files', sf.file));
    formData.append('title', uploadTitle.trim());
    formData.append('clientName', uploadClient.trim());
    formData.append('category', uploadCategory);
    formData.append('projectUrl', trimmedUrl);
    formData.append('sessionDate', uploadDate);
    formData.append('caption', uploadCaption.trim());
    formData.append('published', String(uploadPublished));

    setUploading(true);
    setUploadProgress(0);
    setUploadFeedback(null);

    try {
      const uploadedItems = await new Promise<MediaItem[]>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/api/admin/media/upload');
        xhr.setRequestHeader('Authorization', `Bearer ${token}`);

        xhr.upload.onprogress = (ev) => {
          if (ev.lengthComputable) {
            setUploadProgress(Math.round((ev.loaded / ev.total) * 100));
          }
        };

        xhr.onload = () => {
          try {
            const parsed = JSON.parse(xhr.responseText) as {
              items?: MediaItem[];
              error?: string;
            };
            if (xhr.status >= 200 && xhr.status < 300 && parsed.items) {
              resolve(parsed.items);
            } else {
              reject(new Error(parsed.error || 'Upload failed.'));
            }
          } catch {
            reject(new Error('Unexpected server response during upload.'));
          }
        };

        xhr.onerror = () => reject(new Error('Network error during upload.'));
        xhr.send(formData);
      });

      setMedia((prev) => [...uploadedItems, ...prev]);
      stagedFiles.forEach((sf) => URL.revokeObjectURL(sf.previewUrl));
      setStagedFiles([]);
      setUploadTitle('');
      setUploadCaption('');
      setUploadClient('');
      setUploadProjectUrl('');
      setUploadProgress(100);
      setUploadFeedback({
        type: 'success',
        text: `Saved ${uploadedItems.length} ${
          uploadedItems.length === 1 ? 'item' : 'items'
        } to your studio library.`,
      });
      await onMediaUpdated();
    } catch (err) {
      setUploadFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Save failed.',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleTogglePublished = async (item: MediaItem) => {
    if (!token) return;
    const res = await fetch(`/api/admin/media/${item.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ published: !item.published }),
    });
    if (res.ok) {
      const json = (await res.json()) as { item: MediaItem };
      setMedia((prev) => prev.map((m) => (m.id === item.id ? json.item : m)));
      await onMediaUpdated();
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !editingItem) return;
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/admin/media/${editingItem.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: editingItem.title,
          clientName: editingItem.clientName,
          category: editingItem.category,
          projectUrl: editingItem.projectUrl ?? '',
          sessionDate: editingItem.sessionDate,
          caption: editingItem.caption,
          published: editingItem.published,
          featured: editingItem.featured,
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as { item: MediaItem };
        setMedia((prev) => prev.map((m) => (m.id === editingItem.id ? json.item : m)));
        setEditingItem(null);
        await onMediaUpdated();
      }
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteMedia = async (item: MediaItem) => {
    if (!token) return;
    const res = await fetch(`/api/admin/media/${item.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setMedia((prev) => prev.filter((m) => m.id !== item.id));
      await onMediaUpdated();
    }
  };

  const handleUpdateBooking = async (
    id: string,
    payload: {
      status?: BookingStatus;
      adminNote?: string;
      agreedPrice?: number | null;
      depositStatus?: DepositPaymentStatus;
      finalUnlocked?: boolean;
      maxRevisions?: number;
      resolveRevisionId?: string;
    }
  ) => {
    if (!token) return;
    setSavingBookingId(id);
    try {
      const res = await fetch(`/api/admin/bookings/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const json = (await res.json()) as { booking?: BookingRecord };
        if (json.booking) {
          setBookings((prev) => prev.map((b) => (b.id === id ? json.booking! : b)));
        } else if (payload.status) {
          setBookings((prev) =>
            prev.map((b) =>
              b.id === id ? { ...b, status: payload.status!, adminNote: payload.adminNote } : b
            )
          );
        }
        await onMediaUpdated();
      }
    } finally {
      setSavingBookingId(null);
    }
  };

  const handleCopyDeliveryLink = async (bookingId: string) => {
    const url = `${window.location.origin}/${buildDeliveryPortalHash(bookingId)}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
    setCopiedBookingLinkId(bookingId);
    window.setTimeout(() => {
      setCopiedBookingLinkId((cur) => (cur === bookingId ? null : cur));
    }, 2000);
  };

  const handleAddDeliverable = async (bookingId: string, e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const draft = deliverableDrafts[bookingId] ?? {
      stage: 'draft' as const,
      title: '',
      projectUrl: '',
      files: [],
    };
    if (draft.files.length === 0 && !draft.projectUrl.trim()) {
      setDeliverableDrafts((prev) => ({
        ...prev,
        [bookingId]: { ...draft, error: 'Attach a proof file or enter a link.' },
      }));
      return;
    }

    setDeliverableDrafts((prev) => ({
      ...prev,
      [bookingId]: { ...draft, uploading: true, error: undefined },
    }));

    try {
      let res: Response;
      if (draft.files.length > 0) {
        const fd = new FormData();
        fd.append('stage', draft.stage);
        if (draft.title.trim()) fd.append('title', draft.title.trim());
        for (const f of draft.files) fd.append('files', f);
        res = await fetch(`/api/admin/bookings/${bookingId}/deliverables`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: fd,
        });
      } else {
        res = await fetch(`/api/admin/bookings/${bookingId}/deliverables`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            stage: draft.stage,
            title: draft.title.trim(),
            projectUrl: draft.projectUrl.trim(),
          }),
        });
      }

      const json = (await res.json().catch(() => ({}))) as {
        booking?: BookingRecord;
        error?: string;
      };
      if (!res.ok || !json.booking) {
        setDeliverableDrafts((prev) => ({
          ...prev,
          [bookingId]: {
            ...draft,
            uploading: false,
            error: json.error || 'Could not add deliverable.',
          },
        }));
        return;
      }

      setBookings((prev) => prev.map((b) => (b.id === bookingId ? json.booking! : b)));
      setExpandedPortalIds((prev) => ({ ...prev, [bookingId]: true }));
      setDeliverableDrafts((prev) => ({
        ...prev,
        [bookingId]: { stage: draft.stage, title: '', projectUrl: '', files: [], uploading: false },
      }));
      await onMediaUpdated();
    } catch {
      setDeliverableDrafts((prev) => ({
        ...prev,
        [bookingId]: { ...draft, uploading: false, error: 'Network error uploading proof.' },
      }));
    }
  };

  const handleDeleteDeliverable = async (bookingId: string, deliverableId: string) => {
    if (!token) return;
    const res = await fetch(
      `/api/admin/bookings/${bookingId}/deliverables/${encodeURIComponent(deliverableId)}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    if (res.ok) {
      const json = (await res.json().catch(() => ({}))) as { booking?: BookingRecord };
      if (json.booking) {
        setBookings((prev) => prev.map((b) => (b.id === bookingId ? json.booking! : b)));
      }
    }
  };

  const handleQuickBlockDate = async (dateStr: string) => {
    if (!token || !dateStr || busyDates.includes(dateStr)) return;
    const res = await fetch('/api/admin/busy-dates', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ date: dateStr }),
    });
    if (res.ok) {
      const json = (await res.json()) as { busyDates: string[] };
      setBusyDates(json.busyDates);
      await onMediaUpdated();
    }
  };

  const handleDeleteBooking = async (id: string) => {
    if (!token) return;
    const res = await fetch(`/api/admin/bookings/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setBookings((prev) => prev.filter((b) => b.id !== id));
      await onMediaUpdated();
    }
  };

  const handleAddBusyDate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !newBusyDate) return;
    const res = await fetch('/api/admin/busy-dates', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ date: newBusyDate }),
    });
    if (res.ok) {
      const json = (await res.json()) as { busyDates: string[] };
      setBusyDates(json.busyDates);
      setNewBusyDate('');
      await onMediaUpdated();
    }
  };

  const handleRemoveBusyDate = async (dateStr: string) => {
    if (!token) return;
    const res = await fetch(`/api/admin/busy-dates/${dateStr}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const json = (await res.json()) as { busyDates: string[] };
      setBusyDates(json.busyDates);
      await onMediaUpdated();
    }
  };

  const handleSelectTheme = async (preset: ThemePreset) => {
    if (!token) return;
    setSavingTheme(true);
    setThemeFeedback(null);
    try {
      const res = await fetch('/api/admin/theme', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ themePreset: preset }),
      });
      if (res.ok) {
        onThemeChanged(preset);
        setThemeFeedback(
          preset === ORIGINAL_THEME_PRESET
            ? 'Website and Home page restored to the Original Royal Blue & Gold template.'
            : 'Website UI theme updated across the Home page and studio site.'
        );
      }
    } finally {
      setSavingTheme(false);
    }
  };

  const filteredMedia = useMemo(
    () => filterMediaItems(media, mediaFilter, mediaSearch, false),
    [media, mediaFilter, mediaSearch]
  );

  const filteredBookings = useMemo(
    () => filterBookings(bookings, bookingFilter, bookingSearch),
    [bookings, bookingFilter, bookingSearch]
  );

  const stats = useMemo(() => {
    const photos = media.filter((m) => m.category === 'photo' || m.category === 'photoshop').length;
    const videos = media.filter((m) => m.category === 'video').length;
    const webAndDesign = media.filter((m) =>
      ['website', 'design', 'portfolio', 'banner', 'other'].includes(m.category)
    ).length;
    const publishedCount = media.filter((m) => m.published).length;
    const pendingBookings = bookings.filter((b) => b.status === 'pending').length;
    const confirmedBookings = bookings.filter((b) => b.status !== 'pending').length;
    return {
      photos,
      videos,
      webAndDesign,
      publishedCount,
      pendingBookings,
      confirmedBookings,
    };
  }, [media, bookings]);

  // --- SIGN-IN / FIRST-RUN SETUP SCREEN ---
  if (!token) {
    return (
      <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-14">
        <div className="w-full rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-btn)] border border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-[var(--text-primary)]">
                {authStatus.loading
                  ? 'Checking Admin Access'
                  : authStatus.configured
                    ? 'Restricted Admin Dashboard'
                    : 'Set Up Admin Passcode'}
              </h1>
              <p className="text-xs text-[var(--text-secondary)]">
                {authStatus.configured
                  ? 'Admins only. Sign in to add photos, videos, websites, designs, portfolios, and banners.'
                  : 'Create your private admin passcode to restrict dashboard access.'}
              </p>
            </div>
          </div>

          {!authStatus.loading && (
            <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="studio-pass"
                  className="block text-xs font-semibold text-[var(--text-secondary)]"
                >
                  {authStatus.configured ? 'Admin passcode' : 'Choose passcode (min 4 chars)'}
                </label>
                <input
                  id="studio-pass"
                  type="password"
                  required
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Enter admin passcode"
                  autoComplete="current-password"
                  className="mt-1.5 h-11 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              {!authStatus.configured && (
                <div>
                  <label
                    htmlFor="studio-pass-confirm"
                    className="block text-xs font-semibold text-[var(--text-secondary)]"
                  >
                    Confirm passcode
                  </label>
                  <input
                    id="studio-pass-confirm"
                    type="password"
                    required
                    value={confirmPasscode}
                    onChange={(e) => setConfirmPasscode(e.target.value)}
                    placeholder="Re-enter passcode"
                    autoComplete="new-password"
                    className="mt-1.5 h-11 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              )}

              {authError && (
                <p role="alert" className="text-sm font-medium text-[var(--status-err)]">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authSubmitting}
                className="inline-flex h-11 w-full items-center justify-center rounded-[var(--radius-btn)] bg-[var(--accent)] px-4 text-sm font-bold text-[var(--accent-contrast)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
              >
                {authSubmitting
                  ? 'Verifying...'
                  : authStatus.configured
                    ? 'Unlock Dashboard'
                    : 'Save Passcode & Open Dashboard'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // --- AUTHENTICATED STUDIO WORKSPACE ---
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      {/* Top Breadcrumb & Workspace Controls */}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-6 sm:flex-row sm:items-center">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
            JT Studios / Restricted Admin Dashboard
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            Studio Content &amp; Booking Manager
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onGoToGallery}
            className="inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <Eye className="h-4 w-4" />
            View Live Gallery
          </button>
          <button
            type="button"
            onClick={() => onTokenChange(null)}
            className="inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--status-err)] hover:text-[var(--status-err)]"
          >
            <LogOut className="h-4 w-4" />
            Lock Dashboard
          </button>
        </div>
      </div>

      {/* Digital Car-Cluster Studio Barometer Gauges */}
      <div
        data-testid="dashboard-barometers"
        className="mt-6 grid grid-cols-1 gap-3 border-b border-[var(--border-subtle)] pb-6 sm:grid-cols-2 lg:grid-cols-5"
      >
        <DigitalBarometerCard
          label="Photos & Photoshop"
          sublabel="Stills & retouched sets"
          value={stats.photos}
          baseScaleMax={24}
          enableTrend={hasHydrated}
          testId="gauge-photos"
        />
        <DigitalBarometerCard
          label="Videos"
          sublabel="Films, reels & clips"
          value={stats.videos}
          baseScaleMax={12}
          enableTrend={hasHydrated}
          testId="gauge-videos"
        />
        <DigitalBarometerCard
          label="Web, Designs & Flyers"
          sublabel="Websites, logos & banners"
          value={stats.webAndDesign}
          baseScaleMax={12}
          enableTrend={hasHydrated}
          testId="gauge-web"
        />
        <DigitalBarometerCard
          label="Live on Site"
          sublabel="Published in public Gallery"
          value={stats.publishedCount}
          baseScaleMax={32}
          accentTone="accent"
          enableTrend={hasHydrated}
          testId="gauge-live"
        />
        <DigitalBarometerCard
          label="Pending Bookings"
          sublabel={`${bookings.length} total · Click to view`}
          value={stats.pendingBookings}
          baseScaleMax={10}
          accentTone="alert"
          enableTrend={hasHydrated}
          testId="metric-pending-bookings"
          onClick={() => setActiveTab('bookings')}
        />
      </div>

      {/* Pending Bookings Alert Banner */}
      {stats.pendingBookings > 0 && activeTab !== 'bookings' && (
        <div
          role="status"
          data-testid="pending-bookings-banner"
          className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-[var(--accent)] bg-[var(--accent-soft)] px-4 py-3"
        >
          <div className="flex items-center gap-2.5">
            <Bell className="h-4 w-4 shrink-0 text-[var(--accent)]" />
            <p className="text-xs font-semibold text-[var(--text-primary)] sm:text-sm">
              You have {stats.pendingBookings}{' '}
              {stats.pendingBookings === 1
                ? 'new customer booking'
                : 'new customer bookings'}{' '}
              waiting for you to review and confirm.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('bookings')}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[var(--radius-btn)] bg-[var(--accent)] px-3.5 text-xs font-bold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
          >
            View &amp; Confirm Bookings
          </button>
        </div>
      )}

      {/* Workspace Segmented Tabs */}
      <div
        role="tablist"
        aria-label="Dashboard sections"
        className="mt-6 inline-flex flex-wrap gap-1.5 rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'media'}
          onClick={() => setActiveTab('media')}
          className={`shrink-0 whitespace-nowrap rounded-[var(--radius-btn)] px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === 'media'
              ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
        >
          Upload &amp; Library ({media.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'bookings'}
          onClick={() => setActiveTab('bookings')}
          data-testid="tab-bookings"
          className={`shrink-0 whitespace-nowrap rounded-[var(--radius-btn)] px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === 'bookings'
              ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
        >
          Bookings &amp; Busy Dates ({bookings.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'packages'}
          onClick={() => setActiveTab('packages')}
          data-testid="tab-packages"
          className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-btn)] px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === 'packages'
              ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Tag className="h-4 w-4" />
          <span>Packages &amp; Prices</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'hero'}
          onClick={() => setActiveTab('hero')}
          data-testid="tab-hero-slides"
          className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-btn)] px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === 'hero'
              ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Layers className="h-4 w-4" />
          <span>Hero Slideshow ({heroSlides.length})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'appearance'}
          onClick={() => setActiveTab('appearance')}
          className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-btn)] px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === 'appearance'
              ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Palette className="h-4 w-4" />
          <span>Website UI Theme</span>
        </button>
      </div>

      {activeTab === 'media' ? (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          {/* Post-Editing & Project Upload Form */}
          <section className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 lg:col-span-5">
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Add Studio Work
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Add photos, videos, Photoshop edits, flyers, websites, designs, portfolios, or other
              deliverables directly to the live site.
            </p>

            {/* Quick Category Picker across all 8 disciplines */}
            <div className="mt-4">
              <p className="text-xs font-semibold text-[var(--text-secondary)]">
                1. Choose what you are adding
              </p>
              <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-2">
                {(
                  [
                    ['photo', 'Photos'],
                    ['video', 'Videos'],
                    ['photoshop', 'Photoshop'],
                    ['banner', 'Flyers & Banners'],
                    ['website', 'Website'],
                    ['design', 'Designs & Logos'],
                    ['portfolio', 'Portfolios'],
                    ['other', 'Other'],
                  ] as Array<[MediaCategory, string]>
                ).map(([cat, label]) => {
                  const selected = uploadCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      data-testid={`upload-cat-btn-${cat}`}
                      aria-pressed={selected}
                      onClick={() => setUploadCategory(cat)}
                      className={`flex items-center justify-between rounded-[var(--radius-btn)] border px-2.5 py-2 text-left text-xs font-semibold transition-colors ${
                        selected
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span>{label}</span>
                      {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
              <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
                {uploadCategory === 'video'
                  ? 'Upload MP4/MOV/WebM clips above, or paste a hosted video URL below.'
                  : uploadCategory === 'website' || uploadCategory === 'portfolio'
                    ? 'Optionally drop a cover screenshot above, and enter the live website or portfolio URL below.'
                    : uploadCategory === 'photoshop'
                      ? 'Drop retouched or composite PNG/JPG/WebP exports above to showcase in the Photoshop section.'
                      : uploadCategory === 'banner'
                        ? 'Drop promotional flyers, posters, or event banners above.'
                        : uploadCategory === 'design'
                          ? 'Drop logos, visual identity sheets, or social media graphics above.'
                          : 'Drop files above or add a project link below.'}
              </p>
            </div>

            <form onSubmit={handleUploadSubmit} className="mt-4 space-y-4">
              {/* Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  addFilesToStage(e.dataTransfer.files);
                }}
                className={`rounded-[var(--radius-card)] border border-dashed p-5 text-center transition-colors ${
                  isDragging
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                }`}
              >
                <UploadCloud className="mx-auto h-7 w-7 text-[var(--accent)]" />
                <p className="mt-2 text-sm font-medium text-[var(--text-primary)]">
                  Drop photos, videos, banners, or screenshots
                </p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  JPG, PNG, WebP, MP4, MOV, WebM · Optional when adding a live website URL
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm"
                  aria-label="Choose edited photo or video files"
                  onChange={(e) => {
                    addFilesToStage(e.target.files);
                    e.target.value = '';
                  }}
                  className="sr-only"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Select Files
                </button>
              </div>

              {/* Staged File Previews */}
              {stagedFiles.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[var(--text-secondary)]">
                    Ready to upload ({stagedFiles.length})
                  </p>
                  <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                    {stagedFiles.map((sf) => (
                      <div
                        key={sf.id}
                        className="flex items-center justify-between gap-3 rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          {sf.isVideo ? (
                            <video
                              src={sf.previewUrl}
                              muted
                              className="h-11 w-14 shrink-0 rounded bg-black object-cover"
                            />
                          ) : (
                            <img
                              src={sf.previewUrl}
                              alt={sf.file.name}
                              className="h-11 w-14 shrink-0 rounded object-cover"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-[var(--text-primary)]">
                              {sf.file.name}
                            </p>
                            <p className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                              {sf.isVideo ? 'Video' : 'Photo'} · {formatBytes(sf.file.size)}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeStagedFile(sf.id)}
                          aria-label={`Remove ${sf.file.name}`}
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--status-err)]"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="up-title"
                  className="block text-xs font-semibold text-[var(--text-secondary)]"
                >
                  Session / Project Title
                </label>
                <input
                  id="up-title"
                  type="text"
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  placeholder="e.g. Studio Session Portrait"
                  className="mt-1.5 h-10 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="up-category"
                    className="block text-xs font-semibold text-[var(--text-secondary)]"
                  >
                    Work Category
                  </label>
                  <select
                    id="up-category"
                    value={uploadCategory}
                    onChange={(e) => setUploadCategory(e.target.value as MediaCategory)}
                    className="mt-1.5 h-10 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  >
                    <option value="photoshop">Photoshop</option>
                    <option value="banner">Flyers &amp; Banners</option>
                    <option value="website">Website</option>
                    <option value="photo">Photos</option>
                    <option value="video">Videos</option>
                    <option value="design">Designs &amp; Logos</option>
                    <option value="portfolio">Client Portfolios</option>
                    <option value="other">Other Work</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="up-client"
                    className="block text-xs font-semibold text-[var(--text-secondary)]"
                  >
                    Client / Brand Name
                  </label>
                  <input
                    id="up-client"
                    type="text"
                    value={uploadClient}
                    onChange={(e) => setUploadClient(e.target.value)}
                    placeholder="e.g. Amina K. or Kamer Store"
                    className="mt-1.5 h-10 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="up-url"
                  className="block text-xs font-semibold text-[var(--text-secondary)]"
                >
                  Live Website / Portfolio URL{' '}
                  <span className="font-normal text-[var(--text-muted)]">
                    (for websites, portfolios, or project links)
                  </span>
                </label>
                <input
                  id="up-url"
                  type="url"
                  value={uploadProjectUrl}
                  onChange={(e) => setUploadProjectUrl(e.target.value)}
                  placeholder="https://example.com"
                  className="mt-1.5 h-10 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="up-date"
                  className="block text-xs font-semibold text-[var(--text-secondary)]"
                >
                  Completion / Session Date
                </label>
                <input
                  id="up-date"
                  type="date"
                  value={uploadDate}
                  onChange={(e) => setUploadDate(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="up-caption"
                  className="block text-xs font-semibold text-[var(--text-secondary)]"
                >
                  Caption / Notes (optional)
                </label>
                <textarea
                  id="up-caption"
                  rows={2}
                  value={uploadCaption}
                  onChange={(e) => setUploadCaption(e.target.value)}
                  placeholder="Shot on 85mm f/1.4, or built custom e-commerce site..."
                  className="mt-1.5 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={uploadPublished}
                  onChange={(e) => setUploadPublished(e.target.checked)}
                  className="accent-[var(--accent)]"
                />
                <span>Publish immediately to public gallery</span>
              </label>

              {uploading && (
                <div className="space-y-1">
                  <div className="flex justify-between font-mono text-xs text-[var(--text-secondary)] tabular-nums">
                    <span>Uploading edited files...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]">
                    <div
                      className="h-full bg-[var(--accent)] transition-all"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {uploadFeedback && (
                <div
                  role="status"
                  className={`flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-btn)] border px-3 py-2.5 text-xs ${
                    uploadFeedback.type === 'success'
                      ? 'border-[var(--status-ok)] bg-[var(--bg-elevated)] text-[var(--status-ok)]'
                      : 'border-[var(--status-err)] bg-[var(--bg-elevated)] text-[var(--status-err)]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    {uploadFeedback.type === 'success' && (
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                    )}
                    <span>{uploadFeedback.text}</span>
                  </span>
                  {uploadFeedback.type === 'success' && (
                    <button
                      type="button"
                      onClick={onGoToGallery}
                      className="font-bold text-[var(--accent)] underline hover:text-[var(--accent-hover)]"
                    >
                      View Live Gallery
                    </button>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={uploading}
                className="inline-flex h-11 w-full items-center justify-center rounded-[var(--radius-btn)] bg-[var(--accent)] px-4 text-sm font-bold text-[var(--accent-contrast)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
              >
                {uploading ? 'Saving...' : 'Upload & Save to Studio'}
              </button>
            </form>
          </section>

          {/* Media Library Manager */}
          <section className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 lg:col-span-7">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Studio Media Library
              </h2>

              <div className="relative w-full sm:w-56">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="search"
                  value={mediaSearch}
                  onChange={(e) => setMediaSearch(e.target.value)}
                  placeholder="Search media..."
                  aria-label="Search studio media"
                  className="h-9 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-9 pr-3 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {(
                [
                  ['all', 'All'],
                  ['photoshop', 'Photoshop'],
                  ['banner', 'Flyers'],
                  ['website', 'Website'],
                  ['photo', 'Photos'],
                  ['video', 'Videos'],
                  ['design', 'Designs'],
                  ['portfolio', 'Portfolios'],
                  ['other', 'Other'],
                ] as const
              ).map(([cat, label]) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setMediaFilter(cat)}
                  className={`rounded-[var(--radius-btn)] px-3 py-1.5 text-xs font-medium transition-colors ${
                    mediaFilter === cat
                      ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {loadingData ? (
              <div className="mt-6 space-y-3">
                {[0, 1, 2].map((n) => (
                  <div
                    key={n}
                    className="h-20 animate-pulse rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
                  />
                ))}
              </div>
            ) : filteredMedia.length === 0 ? (
              <div className="mt-6 rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-10 text-center">
                <p className="text-sm text-[var(--text-secondary)]">
                  No studio items found for this filter.
                </p>
              </div>
            ) : (
              <div className="mt-5 space-y-3" data-testid="admin-media-list">
                {filteredMedia.map((item) => {
                  const safeUrl = sanitizeHttpUrl(item.projectUrl);
                  const domain = extractDomainLabel(safeUrl);
                  const categoryLabel = MEDIA_CATEGORY_LABELS[item.category] ?? item.category;
                  return (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between gap-4 rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 sm:flex-row sm:items-center"
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <div className="relative flex h-16 w-20 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                          {item.kind === 'video' ? (
                            <video
                              src={item.url}
                              poster={item.posterUrl}
                              muted
                              preload="metadata"
                              className="h-full w-full object-cover"
                            />
                          ) : item.kind === 'link' ? (
                            <Globe className="h-6 w-6 text-[var(--accent)]" />
                          ) : (
                            <img
                              src={item.url}
                              alt={item.title}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            {item.kind === 'video' ? (
                              <Film className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                            ) : item.kind === 'link' ? (
                              <Globe className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                            ) : (
                              <ImageIcon className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                            )}
                            <h3 className="truncate text-sm font-semibold text-[var(--text-primary)]">
                              {item.title}
                            </h3>
                          </div>
                          <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">
                            {item.clientName} · {categoryLabel} ·{' '}
                            <span className="font-mono tabular-nums">{item.sessionDate}</span>
                            {item.fileSizeBytes ? ` · ${formatBytes(item.fileSizeBytes)}` : ''}
                            {domain ? ` · ${domain}` : ''}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-3">
                            <p
                              className={`text-xs font-medium ${
                                item.published ? 'text-[var(--status-ok)]' : 'text-[var(--text-muted)]'
                              }`}
                            >
                              {item.published ? 'Published on site' : 'Hidden draft'}
                            </p>
                            {safeUrl && (
                              <a
                                href={safeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
                              >
                                <span>Open Link</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleTogglePublished(item)}
                          aria-label={
                            item.published ? `Hide ${item.title}` : `Publish ${item.title}`
                          }
                          title={item.published ? 'Hide from public site' : 'Publish to public site'}
                          className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                        >
                          {item.published ? (
                            <>
                              <EyeOff className="h-3.5 w-3.5" />
                              <span>Hide</span>
                            </>
                          ) : (
                            <>
                              <Eye className="h-3.5 w-3.5" />
                              <span>Publish</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => setEditingItem({ ...item })}
                          aria-label={`Edit ${item.title}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteMedia(item)}
                          aria-label={`Delete ${item.title}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--status-err)] hover:text-[var(--status-err)]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      ) : activeTab === 'bookings' ? (
        /* Bookings Analytics, Requests & Busy Dates Tab */
        <div className="mt-8 space-y-6">
          {/* Studio Revenue & Package Analytics */}
          <section
            data-testid="admin-booking-analytics"
            className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-4">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-[var(--accent)]" />
                <div>
                  <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                    Studio Revenue &amp; Package Analytics
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Live revenue breakdown, 50% Mobile Money deposits, and top-performing packages.
                  </p>
                </div>
              </div>
              <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                {bookingAnalytics.totalBookings} total booking(s)
              </span>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Confirmed Revenue
                </p>
                <p
                  data-testid="analytics-confirmed-revenue"
                  className="mt-1 font-mono text-xl font-bold text-[var(--status-ok)] tabular-nums"
                >
                  {formatFCFA(bookingAnalytics.confirmedRevenue, 'en')}
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--text-secondary)] tabular-nums">
                  {bookingAnalytics.confirmedCount} confirmed session(s)
                </p>
              </div>

              <div className="rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Pending Pipeline
                </p>
                <p className="mt-1 font-mono text-xl font-bold text-[var(--accent)] tabular-nums">
                  {formatFCFA(bookingAnalytics.pendingPipelineRevenue, 'en')}
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--text-secondary)] tabular-nums">
                  {bookingAnalytics.pendingCount} awaiting confirmation
                </p>
              </div>

              <div className="rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Verified 50% Deposits
                </p>
                <p
                  data-testid="analytics-verified-deposits"
                  className="mt-1 font-mono text-xl font-bold text-[var(--text-primary)] tabular-nums"
                >
                  {formatFCFA(bookingAnalytics.verifiedDeposits, 'en')}
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--text-secondary)] tabular-nums">
                  Expected: {formatFCFA(bookingAnalytics.expectedDeposits, 'en')}
                  {bookingAnalytics.submittedDepositCount > 0
                    ? ` · ${bookingAnalytics.submittedDepositCount} proof(s) to check`
                    : ''}
                </p>
              </div>

              <div className="rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Bargain Conversion
                </p>
                <p className="mt-1 font-mono text-xl font-bold text-[var(--text-primary)] tabular-nums">
                  {bookingAnalytics.bargainConversionRate}%
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--text-secondary)] tabular-nums">
                  {bookingAnalytics.agreedBargainCount} agreed of {bookingAnalytics.bargainCount}{' '}
                  negotiation(s)
                </p>
              </div>
            </div>

            {bookingAnalytics.topPackages.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
                <span className="font-mono text-[11px] font-bold uppercase text-[var(--text-muted)]">
                  Top Packages:
                </span>
                {bookingAnalytics.topPackages.map((bucket) => (
                  <span
                    key={bucket.label}
                    className="rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[var(--text-primary)] tabular-nums"
                  >
                    {bucket.label} · <strong>{bucket.count}×</strong> (
                    {formatFCFA(bucket.revenue, 'en')})
                  </span>
                ))}
              </div>
            )}
          </section>

          <div className="grid gap-8 lg:grid-cols-12">
            <section className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 lg:col-span-8">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                  Client Bookings &amp; Confirmations ({bookings.length})
                </h2>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Review each booking, then click{' '}
                  <strong className="text-[var(--text-primary)]">Confirm Session</strong> or{' '}
                  <strong className="text-[var(--text-primary)]">Confirm &amp; Notify on WhatsApp</strong>.
                </p>
              </div>

              <div className="relative w-full sm:w-56">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="search"
                  value={bookingSearch}
                  onChange={(e) => setBookingSearch(e.target.value)}
                  placeholder="Search client name, phone, date..."
                  aria-label="Search client bookings"
                  className="h-9 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-9 pr-3 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {(
                [
                  ['all', `All (${bookings.length})`],
                  [
                    'pending',
                    `Pending (${bookings.filter((b) => b.status === 'pending').length})`,
                  ],
                  [
                    'confirmed',
                    `Confirmed (${bookings.filter((b) => b.status === 'confirmed').length})`,
                  ],
                  [
                    'shooting',
                    `Shooting (${bookings.filter((b) => b.status === 'shooting').length})`,
                  ],
                  [
                    'editing',
                    `Editing (${bookings.filter((b) => b.status === 'editing').length})`,
                  ],
                  [
                    'delivered',
                    `Delivered (${bookings.filter((b) => b.status === 'delivered').length})`,
                  ],
                ] as const
              ).map(([statusKey, label]) => (
                <button
                  key={statusKey}
                  type="button"
                  onClick={() => setBookingFilter(statusKey)}
                  className={`rounded-[var(--radius-btn)] px-3 py-1.5 text-xs font-medium transition-colors ${
                    bookingFilter === statusKey
                      ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {bookings.length === 0 ? (
              <div className="mt-6 rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-10 text-center">
                <p className="text-sm text-[var(--text-secondary)]">
                  No booking requests yet. Requests sent from the Packages &amp; Booking page will
                  appear here with full amount and confirmation controls.
                </p>
              </div>
            ) : filteredBookings.length === 0 ? (
              <div className="mt-6 rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-10 text-center">
                <p className="text-sm text-[var(--text-secondary)]">
                  No bookings match the current filter or search.
                </p>
              </div>
            ) : (
              <div className="mt-5 space-y-4" data-testid="admin-bookings-list">
                {filteredBookings.map((bk) => {
                  const isPending = bk.status === 'pending';
                  const isBusyDate = busyDates.includes(bk.date);
                  const noteDraft = bookingNotes[bk.id] ?? bk.adminNote ?? '';
                  const agreedDraft =
                    agreedPriceDrafts[bk.id] ??
                    (bk.agreedPrice !== undefined
                      ? String(bk.agreedPrice)
                      : bk.proposedPrice !== undefined
                        ? String(bk.proposedPrice)
                        : '');
                  const parsedAgreedDraft =
                    agreedDraft.trim() !== '' && Number.isFinite(Number(agreedDraft))
                      ? Math.max(0, Math.round(Number(agreedDraft)))
                      : undefined;
                  const finalNote =
                    noteDraft.trim() || 'Session seen and confirmed by JT Studios.';
                  const waConfirmUrl = buildClientWhatsAppUrl(
                    {
                      ...bk,
                      adminNote: finalNote,
                      agreedPrice: parsedAgreedDraft ?? bk.agreedPrice,
                    },
                    'en'
                  );

                  return (
                    <article
                      key={bk.id}
                      data-testid={`admin-booking-${bk.id}`}
                      className={`space-y-3 rounded-[var(--radius-card)] border bg-[var(--bg-elevated)] p-4 sm:p-5 ${
                        isPending ? 'border-[var(--accent)]' : 'border-[var(--border-subtle)]'
                      }`}
                    >
                      {/* Header Row: Status & Timestamps */}
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-[var(--radius-btn)] border px-2.5 py-0.5 text-xs font-bold ${
                              isPending
                                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                                : 'border-[var(--status-ok)] bg-[var(--bg-surface)] text-[var(--status-ok)]'
                            }`}
                          >
                            {getBookingStatusLabel(bk.status, 'en')}
                          </span>
                          <span className="font-mono text-[11px] text-[var(--text-muted)]">
                            Received {new Date(bk.createdAt).toLocaleDateString()}
                          </span>
                        </div>

                        {isPending ? (
                          <span
                            data-testid={`admin-booking-ttl-${bk.id}`}
                            className="font-mono text-[11px] font-semibold text-[var(--accent)] tabular-nums"
                          >
                            Auto-deletes in{' '}
                            {formatCountdownMmSs(
                              getRemainingPendingMs(bk.createdAt, nowMs, PENDING_BOOKING_TTL_MS)
                            )}
                          </span>
                        ) : (
                          bk.confirmedAt && (
                            <span className="font-mono text-[11px] font-medium text-[var(--status-ok)]">
                              Confirmed {new Date(bk.confirmedAt).toLocaleString()}
                            </span>
                          )
                        )}
                      </div>

                      {/* Main Info + Amount Highlight */}
                      <div className="grid gap-4 sm:grid-cols-12">
                        <div className="space-y-1.5 sm:col-span-8">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                              {bk.name}
                            </h3>
                            {bk.phone && (
                              <a
                                href={`tel:${bk.phone.replace(/\s+/g, '')}`}
                                className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[var(--accent)] hover:underline"
                              >
                                <Phone className="h-3.5 w-3.5" />
                                <span>{bk.phone}</span>
                              </a>
                            )}
                          </div>

                          <p className="text-xs font-medium text-[var(--text-primary)]">
                            {bk.serviceLabel}
                            {bk.packageName ? ` — ${bk.packageName}` : ''}
                          </p>

                          <p className="font-mono text-xs text-[var(--text-secondary)] tabular-nums">
                            Session Date: <strong className="text-[var(--text-primary)]">{bk.date}</strong>
                            {bk.preferredTime ? ` at ${bk.preferredTime}` : ''}
                            {bk.venue || bk.locationPlace
                              ? ` · ${bk.venue || bk.locationPlace}`
                              : ''}
                          </p>

                          {bk.selectedItems && bk.selectedItems.length > 0 && (
                            <p className="text-xs text-[var(--text-secondary)]">
                              <span className="font-semibold text-[var(--text-primary)]">
                                Options:{' '}
                              </span>
                              {bk.selectedItems.join(', ')}
                            </p>
                          )}

                          {bk.extras && bk.extras.length > 0 && (
                            <p className="text-xs text-[var(--text-secondary)]">
                              <span className="font-semibold text-[var(--text-primary)]">
                                Extras:{' '}
                              </span>
                              {bk.extras.join(', ')}
                            </p>
                          )}

                          {bk.bargainRequested && (
                            <div
                              data-testid={`admin-booking-bargain-${bk.id}`}
                              className="rounded-[var(--radius-btn)] border border-[var(--accent)] bg-[var(--accent-soft)] px-3 py-2 text-xs"
                            >
                              <p className="font-bold text-[var(--accent)]">
                                Client Requested Price Bargaining
                              </p>
                              <p className="mt-0.5 text-[var(--text-primary)]">
                                {typeof bk.proposedPrice === 'number' && bk.proposedPrice > 0
                                  ? `Client proposed offer: ${formatFCFA(bk.proposedPrice, 'en')}`
                                  : 'Client asked to discuss / negotiate the package price.'}
                              </p>
                              {bk.bargainNote && (
                                <p className="mt-0.5 text-[var(--text-secondary)]">
                                  Note: {bk.bargainNote}
                                </p>
                              )}
                            </div>
                          )}

                          {bk.details && (
                            <p className="rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-secondary)]">
                              <span className="font-semibold text-[var(--text-primary)]">
                                Client note:{' '}
                              </span>
                              {bk.details}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-col justify-between rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 sm:col-span-4">
                          <div>
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                              {bk.agreedPrice ? 'Agreed Final Price' : 'Amount Summary'}
                            </p>
                            {bk.estimatedTotal > 0 ? (
                              <>
                                <p className="mt-1 font-mono text-lg font-bold text-[var(--accent)] tabular-nums">
                                  {bk.isFromPrice && !bk.agreedPrice ? 'From ' : ''}
                                  {formatFCFA(bk.agreedPrice ?? bk.estimatedTotal, 'en')}
                                </p>
                                {bk.depositAmount > 0 && (
                                  <p className="mt-0.5 font-mono text-xs text-[var(--text-secondary)] tabular-nums">
                                    50% Deposit: {formatFCFA(bk.depositAmount, 'en')}
                                  </p>
                                )}
                              </>
                            ) : (
                              <p className="mt-1 text-xs font-semibold text-[var(--text-secondary)]">
                                Price set with client
                              </p>
                            )}
                          </div>

                          <div className="mt-3">
                            {isBusyDate ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--status-ok)]">
                                <Check className="h-3.5 w-3.5" />
                                Date blocked on calendar
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleQuickBlockDate(bk.date)}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
                              >
                                <CalendarX2 className="h-3.5 w-3.5" />
                                Block {bk.date} on calendar
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Admin Note, Agreed Price & Confirmation Action Row */}
                      <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-3">
                        <div className="grid gap-2 sm:grid-cols-12">
                          <input
                            type="text"
                            value={noteDraft}
                            onChange={(e) =>
                              setBookingNotes((prev) => ({ ...prev, [bk.id]: e.target.value }))
                            }
                            aria-label={`Studio confirmation note for ${bk.name}`}
                            placeholder="Message to client (e.g. Confirmed! Agreed on your price.)"
                            className="h-9 min-w-0 rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none sm:col-span-6"
                          />
                          <div className="sm:col-span-3">
                            <input
                              type="number"
                              min={0}
                              data-testid={`agreed-price-input-${bk.id}`}
                              value={agreedDraft}
                              onChange={(e) =>
                                setAgreedPriceDrafts((prev) => ({
                                  ...prev,
                                  [bk.id]: e.target.value,
                                }))
                              }
                              aria-label={`Agreed final price in FCFA for ${bk.name}`}
                              placeholder="Agreed FCFA (optional)"
                              className="h-9 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 font-mono text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] tabular-nums focus:border-[var(--accent)] focus:outline-none"
                            />
                          </div>
                          <div className="sm:col-span-3">
                            {isPending ? (
                              <button
                                type="button"
                                disabled={savingBookingId === bk.id}
                                data-testid={`confirm-booking-btn-${bk.id}`}
                                onClick={() =>
                                  handleUpdateBooking(bk.id, {
                                    status: 'confirmed',
                                    adminNote: finalNote,
                                    ...(parsedAgreedDraft !== undefined
                                      ? { agreedPrice: parsedAgreedDraft }
                                      : {}),
                                  })
                                }
                                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[var(--radius-btn)] bg-[var(--accent)] px-3.5 text-xs font-bold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>
                                  {savingBookingId === bk.id ? 'Confirming...' : 'Confirm Session'}
                                </span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={savingBookingId === bk.id}
                                data-testid={`save-booking-btn-${bk.id}`}
                                onClick={() =>
                                  handleUpdateBooking(bk.id, {
                                    status: bk.status,
                                    adminNote: noteDraft.trim(),
                                    ...(parsedAgreedDraft !== undefined
                                      ? { agreedPrice: parsedAgreedDraft }
                                      : {}),
                                  })
                                }
                                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-60"
                              >
                                {savingBookingId === bk.id ? 'Saving...' : 'Save Note / Price'}
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <a
                            href={waConfirmUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            data-testid={`confirm-wa-booking-btn-${bk.id}`}
                            onClick={() => {
                              if (isPending) {
                                handleUpdateBooking(bk.id, {
                                  status: 'confirmed',
                                  adminNote: finalNote,
                                  ...(parsedAgreedDraft !== undefined
                                    ? { agreedPrice: parsedAgreedDraft }
                                    : {}),
                                });
                              }
                            }}
                            className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-btn)] bg-[#15803D] px-3.5 text-xs font-bold text-white"
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            <span>
                              {isPending
                                ? 'Confirm & Notify on WhatsApp'
                                : 'Send Notification on WhatsApp'}
                            </span>
                          </a>

                          <div className="flex items-center gap-2">
                            <select
                              aria-label={`Status for ${bk.name}`}
                              value={bk.status}
                              onChange={(e) =>
                                handleUpdateBooking(bk.id, {
                                  status: e.target.value as BookingStatus,
                                  adminNote: noteDraft.trim(),
                                })
                              }
                              className="h-9 rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                            >
                              <option value="pending">Pending</option>
                              <option value="confirmed">Confirmed (Seen)</option>
                              <option value="shooting">Shooting</option>
                              <option value="editing">Editing</option>
                              <option value="delivered">Delivered</option>
                            </select>

                            <button
                              type="button"
                              onClick={() => handleDeleteBooking(bk.id)}
                              aria-label={`Delete booking for ${bk.name}`}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--status-err)] hover:text-[var(--status-err)]"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        {/* 50% MoMo / Orange Money Verification Bar */}
                        {(bk.depositAmount > 0 ||
                          bk.estimatedTotal > 0 ||
                          bk.depositPayment?.status === 'submitted' ||
                          bk.depositPayment?.status === 'verified') && (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-xs">
                            <div className="flex flex-wrap items-center gap-2">
                              <CreditCard className="h-4 w-4 text-[var(--accent)]" />
                              <span className="font-semibold text-[var(--text-primary)]">
                                Deposit ({formatFCFA(bk.depositAmount, 'en')}):
                              </span>
                              <span
                                data-testid={`admin-deposit-status-${bk.id}`}
                                className={`font-mono font-bold uppercase ${
                                  bk.depositPayment?.status === 'verified'
                                    ? 'text-[var(--status-ok)]'
                                    : bk.depositPayment?.status === 'submitted'
                                      ? 'text-[var(--accent)]'
                                      : 'text-[var(--text-muted)]'
                                }`}
                              >
                                {bk.depositPayment?.status ?? 'unpaid'}
                              </span>
                              {bk.depositPayment?.provider && (
                                <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                                  · {bk.depositPayment.provider === 'orange' ? 'Orange Money' : 'MTN MoMo'}
                                </span>
                              )}
                              {bk.depositPayment?.reference && (
                                <span className="font-mono text-[11px] text-[var(--text-primary)]">
                                  · Ref: {bk.depositPayment.reference}
                                </span>
                              )}
                              {bk.depositPayment?.screenshotUrl && (
                                <a
                                  href={bk.depositPayment.screenshotUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[11px] font-semibold text-[var(--accent)] underline"
                                >
                                  View Receipt
                                </a>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              {bk.depositPayment?.status !== 'verified' ? (
                                <button
                                  type="button"
                                  disabled={savingBookingId === bk.id}
                                  data-testid={`verify-deposit-btn-${bk.id}`}
                                  onClick={() =>
                                    handleUpdateBooking(bk.id, { depositStatus: 'verified' })
                                  }
                                  className="inline-flex h-8 items-center gap-1 rounded-[var(--radius-btn)] bg-[var(--status-ok)] px-3 text-[11px] font-bold text-black hover:opacity-90 disabled:opacity-60"
                                >
                                  <ShieldCheck className="h-3.5 w-3.5" />
                                  Verify Deposit
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={savingBookingId === bk.id}
                                  onClick={() =>
                                    handleUpdateBooking(bk.id, { depositStatus: 'unpaid' })
                                  }
                                  className="inline-flex h-8 items-center rounded-[var(--radius-btn)] border border-[var(--border-subtle)] px-2.5 text-[11px] font-semibold text-[var(--text-secondary)] hover:border-[var(--status-err)] hover:text-[var(--status-err)]"
                                >
                                  Reset Deposit
                                </button>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Client Portal Link, Deliverables & Revisions Toolbar */}
                        {(() => {
                          const deliverables = bk.deliverables ?? [];
                          const revisions = bk.revisions ?? [];
                          const revSummary = getBookingRevisionSummary(bk);
                          const isPortalOpen = Boolean(
                            expandedPortalIds[bk.id] ||
                              deliverables.length > 0 ||
                              revisions.length > 0
                          );
                          const delDraft = deliverableDrafts[bk.id] ?? {
                            stage: 'draft' as const,
                            title: '',
                            projectUrl: '',
                            files: [],
                          };

                          return (
                            <div className="rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-xs">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <button
                                  type="button"
                                  data-testid={`toggle-portal-panel-${bk.id}`}
                                  onClick={() =>
                                    setExpandedPortalIds((prev) => ({
                                      ...prev,
                                      [bk.id]: !isPortalOpen,
                                    }))
                                  }
                                  className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)] hover:text-[var(--accent)]"
                                >
                                  <FolderOpen className="h-3.5 w-3.5 text-[var(--accent)]" />
                                  <span>
                                    Proofs &amp; Client Revisions ({deliverables.length} file
                                    {deliverables.length === 1 ? '' : 's'} · {revSummary.used}/
                                    {revSummary.max} rev)
                                  </span>
                                </button>

                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    data-testid={`admin-copy-portal-${bk.id}`}
                                    onClick={() => handleCopyDeliveryLink(bk.id)}
                                    className="inline-flex h-7 items-center gap-1 rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-[11px] font-semibold text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                                  >
                                    <Copy className="h-3 w-3" />
                                    <span>
                                      {copiedBookingLinkId === bk.id ? 'Copied!' : 'Copy Client Link'}
                                    </span>
                                  </button>
                                  <a
                                    href={`/${buildDeliveryPortalHash(bk.id)}`}
                                    data-testid={`admin-open-portal-${bk.id}`}
                                    className="inline-flex h-7 items-center gap-1 rounded-[var(--radius-btn)] border border-[var(--accent)] px-2.5 text-[11px] font-bold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-contrast)]"
                                  >
                                    <ExternalLink className="h-3 w-3" />
                                    <span>Open Portal</span>
                                  </a>
                                </div>
                              </div>

                              {isPortalOpen && (
                                <div className="mt-3 space-y-3 border-t border-[var(--border-subtle)] pt-3">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                      <label
                                        htmlFor={`max-rev-${bk.id}`}
                                        className="text-[11px] font-semibold text-[var(--text-secondary)]"
                                      >
                                        Included Revisions:
                                      </label>
                                      <select
                                        id={`max-rev-${bk.id}`}
                                        value={revSummary.max}
                                        onChange={(e) =>
                                          handleUpdateBooking(bk.id, {
                                            maxRevisions: Number(e.target.value),
                                          })
                                        }
                                        className="h-7 rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 font-mono text-[11px] text-[var(--text-primary)]"
                                      >
                                        <option value={1}>1 round</option>
                                        <option value={2}>2 rounds</option>
                                        <option value={3}>3 rounds</option>
                                        <option value={5}>5 rounds</option>
                                      </select>
                                    </div>

                                    <button
                                      type="button"
                                      data-testid={`admin-unlock-finals-${bk.id}`}
                                      disabled={savingBookingId === bk.id}
                                      onClick={() =>
                                        handleUpdateBooking(bk.id, {
                                          finalUnlocked: !bk.finalUnlocked,
                                        })
                                      }
                                      className={`inline-flex h-7 items-center gap-1 rounded-[var(--radius-btn)] border px-2.5 text-[11px] font-bold ${
                                        bk.finalUnlocked || bk.status === 'delivered'
                                          ? 'border-[var(--status-ok)] bg-[var(--bg-elevated)] text-[var(--status-ok)]'
                                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
                                      }`}
                                    >
                                      {bk.finalUnlocked || bk.status === 'delivered' ? (
                                        <>
                                          <ShieldCheck className="h-3 w-3" /> Finals Unlocked
                                        </>
                                      ) : (
                                        <>
                                          <Lock className="h-3 w-3" /> Unlock Final Files
                                        </>
                                      )}
                                    </button>
                                  </div>

                                  {/* Add Proof / Deliverable Form */}
                                  <form
                                    onSubmit={(e) => handleAddDeliverable(bk.id, e)}
                                    className="grid gap-2 sm:grid-cols-12"
                                  >
                                    <select
                                      aria-label="Deliverable stage"
                                      data-testid={`admin-del-stage-${bk.id}`}
                                      value={delDraft.stage}
                                      onChange={(e) =>
                                        setDeliverableDrafts((prev) => ({
                                          ...prev,
                                          [bk.id]: {
                                            ...delDraft,
                                            stage: e.target.value === 'final' ? 'final' : 'draft',
                                          },
                                        }))
                                      }
                                      className="h-8 rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 text-[11px] font-semibold text-[var(--text-primary)] sm:col-span-2"
                                    >
                                      <option value="draft">Draft Proof</option>
                                      <option value="final">Final File</option>
                                    </select>
                                    <input
                                      type="text"
                                      data-testid={`admin-del-title-${bk.id}`}
                                      value={delDraft.title}
                                      onChange={(e) =>
                                        setDeliverableDrafts((prev) => ({
                                          ...prev,
                                          [bk.id]: { ...delDraft, title: e.target.value },
                                        }))
                                      }
                                      placeholder="Title (e.g. Logo Proof v1)"
                                      className="h-8 rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-[11px] text-[var(--text-primary)] sm:col-span-3"
                                    />
                                    <input
                                      type="url"
                                      data-testid={`admin-del-url-${bk.id}`}
                                      value={delDraft.projectUrl}
                                      onChange={(e) =>
                                        setDeliverableDrafts((prev) => ({
                                          ...prev,
                                          [bk.id]: { ...delDraft, projectUrl: e.target.value },
                                        }))
                                      }
                                      placeholder="Or https:// preview/drive link"
                                      className="h-8 rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-[11px] text-[var(--text-primary)] sm:col-span-3"
                                    />
                                    <label className="flex h-8 cursor-pointer items-center gap-1 truncate rounded-[var(--radius-btn)] border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2 text-[11px] text-[var(--text-secondary)] sm:col-span-2">
                                      <UploadCloud className="h-3 w-3 shrink-0 text-[var(--accent)]" />
                                      <span className="truncate">
                                        {delDraft.files.length > 0
                                          ? `${delDraft.files.length} file`
                                          : 'File'}
                                      </span>
                                      <input
                                        type="file"
                                        multiple
                                        accept="image/*,video/*"
                                        className="sr-only"
                                        onChange={(e) =>
                                          setDeliverableDrafts((prev) => ({
                                            ...prev,
                                            [bk.id]: {
                                              ...delDraft,
                                              files: Array.from(e.target.files ?? []),
                                            },
                                          }))
                                        }
                                      />
                                    </label>
                                    <button
                                      type="submit"
                                      disabled={delDraft.uploading}
                                      data-testid={`admin-add-deliverable-${bk.id}`}
                                      className="h-8 rounded-[var(--radius-btn)] bg-[var(--accent)] px-2.5 text-[11px] font-bold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-60 sm:col-span-2"
                                    >
                                      {delDraft.uploading ? '...' : 'Attach'}
                                    </button>
                                  </form>

                                  {delDraft.error && (
                                    <p className="text-[11px] font-medium text-[var(--status-err)]">
                                      {delDraft.error}
                                    </p>
                                  )}

                                  {deliverables.length > 0 && (
                                    <div className="space-y-1.5">
                                      {deliverables.map((del) => (
                                        <div
                                          key={del.id}
                                          className="flex items-center justify-between gap-2 rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5"
                                        >
                                          <div className="flex min-w-0 items-center gap-2">
                                            <span
                                              className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                                                del.stage === 'final'
                                                  ? 'bg-[var(--status-ok)]/20 text-[var(--status-ok)]'
                                                  : 'bg-[var(--accent-soft)] text-[var(--accent)]'
                                              }`}
                                            >
                                              {del.stage}
                                            </span>
                                            {del.kind === 'link' ? (
                                              <Link2 className="h-3 w-3 shrink-0 text-[var(--text-muted)]" />
                                            ) : (
                                              <ImageIcon className="h-3 w-3 shrink-0 text-[var(--text-muted)]" />
                                            )}
                                            <span className="truncate text-[11px] font-medium text-[var(--text-primary)]">
                                              {del.title}
                                            </span>
                                          </div>
                                          <button
                                            type="button"
                                            aria-label={`Remove deliverable ${del.title}`}
                                            onClick={() => handleDeleteDeliverable(bk.id, del.id)}
                                            className="text-[11px] text-[var(--text-muted)] hover:text-[var(--status-err)]"
                                          >
                                            Remove
                                          </button>
                                        </div>
                                      ))}
                                    </div>
                                  )}

                                  {revisions.length > 0 && (
                                    <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-2">
                                      <p className="font-mono text-[10px] font-bold uppercase text-[var(--accent)]">
                                        Client Revision Notes
                                      </p>
                                      {revisions.map((rev) => (
                                        <div
                                          key={rev.id}
                                          className="flex items-start justify-between gap-2 rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2"
                                        >
                                          <div className="min-w-0">
                                            <span className="font-mono text-[10px] font-bold text-[var(--accent)]">
                                              Round #{rev.round}
                                            </span>
                                            <p className="mt-0.5 text-[11px] text-[var(--text-primary)]">
                                              {rev.note}
                                            </p>
                                          </div>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleUpdateBooking(bk.id, {
                                                resolveRevisionId: rev.id,
                                              })
                                            }
                                            className={`shrink-0 rounded-[var(--radius-btn)] border px-2 py-0.5 text-[10px] font-semibold ${
                                              rev.resolved
                                                ? 'border-[var(--status-ok)] text-[var(--status-ok)]'
                                                : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
                                            }`}
                                          >
                                            {rev.resolved ? 'Resolved' : 'Mark Resolved'}
                                          </button>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Busy Dates Manager */}
          <section className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 lg:col-span-4">
            <div className="flex items-center gap-2">
              <CalendarX2 className="h-5 w-5 text-[var(--accent)]" />
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Booked Dates
              </h2>
            </div>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Block dates when the studio is unavailable. Clients cannot submit bookings on blocked
              dates.
            </p>

            <form onSubmit={handleAddBusyDate} className="mt-4 flex gap-2">
              <input
                type="date"
                required
                min={getTodayIsoDate()}
                value={newBusyDate}
                onChange={(e) => setNewBusyDate(e.target.value)}
                aria-label="Select date to block"
                className="h-10 flex-1 rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex h-10 shrink-0 items-center rounded-[var(--radius-btn)] bg-[var(--accent)] px-3.5 text-xs font-bold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
              >
                Block Date
              </button>
            </form>

            <div className="mt-5 space-y-2">
              {busyDates.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">No blocked dates currently set.</p>
              ) : (
                busyDates.map((d) => (
                  <div
                    key={d}
                    className="flex items-center justify-between rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2"
                  >
                    <span className="font-mono text-xs text-[var(--text-primary)] tabular-nums">
                      {d}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveBusyDate(d)}
                      aria-label={`Unblock date ${d}`}
                      className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--status-err)]"
                    >
                      Remove
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>
          </div>
        </div>
      ) : activeTab === 'packages' ? (
        <PackagesPricingManager
          token={token}
          packageOverrides={adminPackageOverrides}
          onOverridesUpdated={async (next) => {
            setAdminPackageOverrides(next);
            if (onPackagesUpdated) {
              await onPackagesUpdated(next);
            } else {
              await onMediaUpdated();
            }
          }}
          onPreviewPackages={() => (onGoToPackages ? onGoToPackages() : onGoHome())}
        />
      ) : activeTab === 'hero' ? (
        <HeroSlidesManager
          slides={heroSlides}
          libraryMedia={media}
          onChangeSlides={onHeroSlidesChanged}
          onResetSlides={onResetHeroSlides}
          onPreviewHome={onGoHome}
        />
      ) : (
        /* Website UI Theme Switcher */
        <section className="mt-8 rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
            <div className="max-w-2xl">
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                Choose Active Website UI Theme
              </h2>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Switch the public website design anytime, or reset back to the original JT Studios
                Royal Blue &amp; Gold template across both the Home page and Dashboard.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                data-testid="reset-theme-dashboard-btn"
                disabled={savingTheme || themePreset === ORIGINAL_THEME_PRESET}
                onClick={() => handleSelectTheme(ORIGINAL_THEME_PRESET)}
                className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-[var(--radius-btn)] border px-4 text-xs font-bold transition-colors ${
                  themePreset === ORIGINAL_THEME_PRESET
                    ? 'cursor-default border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                    : 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]'
                }`}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>
                  {themePreset === ORIGINAL_THEME_PRESET
                    ? 'Original Template Active'
                    : 'Reset to Original UI'}
                </span>
              </button>
              <button
                type="button"
                onClick={onGoHome}
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                Preview Home Page
              </button>
            </div>
          </div>

          {themeFeedback && (
            <div
              role="status"
              data-testid="theme-reset-feedback"
              className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-btn)] border border-[var(--status-ok)] bg-[var(--bg-elevated)] px-4 py-2.5 text-xs text-[var(--status-ok)]"
            >
              <span className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {themeFeedback}
              </span>
              <button
                type="button"
                onClick={onGoHome}
                className="font-bold text-[var(--accent)] underline hover:text-[var(--accent-hover)]"
              >
                Open Home Page
              </button>
            </div>
          )}

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {THEME_OPTIONS.map((opt) => {
              const active = themePreset === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={savingTheme}
                  data-testid={`theme-option-${opt.id}`}
                  onClick={() => handleSelectTheme(opt.id)}
                  className={`flex flex-col justify-between rounded-[var(--radius-card)] border p-5 text-left transition-colors ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--accent)]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        {opt.swatches.map((hex) => (
                          <span
                            key={hex}
                            className="h-5 w-5 rounded-full border border-black/15"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                      <div className="flex items-center gap-2">
                        {opt.isOriginal && (
                          <span className="rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[var(--text-secondary)]">
                            Original
                          </span>
                        )}
                        {active && (
                          <span className="font-mono text-xs font-semibold uppercase text-[var(--accent)]">
                            Active
                          </span>
                        )}
                      </div>
                    </div>
                    <h3 className="mt-4 font-display text-base font-bold text-[var(--text-primary)]">
                      {opt.name}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {opt.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Edit Media Details Modal */}
      {editingItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Edit ${editingItem.title}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingItem(null);
          }}
        >
          <div className="w-full max-w-md rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Edit Item Details
              </h2>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                aria-label="Close edit dialog"
                className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-btn)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="mt-4 space-y-3.5">
              <div>
                <label
                  htmlFor="ed-title"
                  className="block text-xs font-semibold text-[var(--text-secondary)]"
                >
                  Title
                </label>
                <input
                  id="ed-title"
                  type="text"
                  required
                  value={editingItem.title}
                  onChange={(e) => setEditingItem({ ...editingItem, title: e.target.value })}
                  className="mt-1 h-10 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="ed-client"
                    className="block text-xs font-semibold text-[var(--text-secondary)]"
                  >
                    Client
                  </label>
                  <input
                    id="ed-client"
                    type="text"
                    value={editingItem.clientName}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, clientName: e.target.value })
                    }
                    className="mt-1 h-10 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="ed-cat"
                    className="block text-xs font-semibold text-[var(--text-secondary)]"
                  >
                    Category
                  </label>
                  <select
                    id="ed-cat"
                    value={editingItem.category}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        category: e.target.value as MediaCategory,
                      })
                    }
                    className="mt-1 h-10 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  >
                    <option value="photoshop">Photoshop</option>
                    <option value="banner">Flyers &amp; Banners</option>
                    <option value="website">Website</option>
                    <option value="photo">Photos</option>
                    <option value="video">Videos</option>
                    <option value="design">Designs &amp; Logos</option>
                    <option value="portfolio">Client Portfolios</option>
                    <option value="other">Other Work</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="ed-url"
                  className="block text-xs font-semibold text-[var(--text-secondary)]"
                >
                  Live Website / Portfolio URL (optional)
                </label>
                <input
                  id="ed-url"
                  type="url"
                  value={editingItem.projectUrl ?? ''}
                  onChange={(e) => setEditingItem({ ...editingItem, projectUrl: e.target.value })}
                  placeholder="https://example.com"
                  className="mt-1 h-10 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="ed-date"
                  className="block text-xs font-semibold text-[var(--text-secondary)]"
                >
                  Session / Completion Date
                </label>
                <input
                  id="ed-date"
                  type="date"
                  value={editingItem.sessionDate}
                  onChange={(e) => setEditingItem({ ...editingItem, sessionDate: e.target.value })}
                  className="mt-1 h-10 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="ed-cap"
                  className="block text-xs font-semibold text-[var(--text-secondary)]"
                >
                  Caption
                </label>
                <textarea
                  id="ed-cap"
                  rows={2}
                  value={editingItem.caption}
                  onChange={(e) => setEditingItem({ ...editingItem, caption: e.target.value })}
                  className="mt-1 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={editingItem.published}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, published: e.target.checked })
                  }
                  className="accent-[var(--accent)]"
                />
                <span>Published on public gallery</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="h-10 rounded-[var(--radius-btn)] border border-[var(--border-subtle)] px-4 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="h-10 rounded-[var(--radius-btn)] bg-[var(--accent)] px-4 text-xs font-bold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
