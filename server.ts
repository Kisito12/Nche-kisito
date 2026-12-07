import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import type {
  BookingDeliverable,
  BookingRecord,
  BookingStatus,
  DepositPaymentProvider,
  DepositPaymentStatus,
  MediaCategory,
  MediaItem,
  PackageCatalogOverrides,
  PackageCategoryKey,
  StudioDatabase,
  ThemePreset,
} from './src/types/studio.ts';
import {
  DEFAULT_SEED_MEDIA,
  PENDING_BOOKING_TTL_MS,
  getBookingRevisionSummary,
  getDefaultMaxRevisions,
  getTodayIsoDate,
  pruneExpiredPendingBookings,
  sanitizeHttpUrl,
  validateBookingInput,
} from './src/utils/studioLogic.ts';

const PORT = 3000;
const ROOT_DIR = process.cwd();
const DATA_DIR = path.resolve(ROOT_DIR, 'data');
const DB_PATH = path.resolve(DATA_DIR, 'studio-db.json');
const UPLOADS_DIR = path.resolve(ROOT_DIR, 'uploads');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const CURRENT_SEED_VERSION = 4;

const SEED_MEDIA: MediaItem[] = DEFAULT_SEED_MEDIA;

const DEFAULT_THEME: ThemePreset = 'royal-blue-gold';
const VALID_THEMES = new Set<ThemePreset>([
  'royal-blue-gold',
  'warm-editorial',
  'minimal-white',
  'midnight-silver',
  'dark-gold',
]);

function readDb(): StudioDatabase {
  if (!fs.existsSync(DB_PATH)) {
    const initial: StudioDatabase = {
      media: SEED_MEDIA,
      bookings: [],
      busyDates: [],
      themePreset: DEFAULT_THEME,
      seedVersion: CURRENT_SEED_VERSION,
    };
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw) as StudioDatabase;
    const existingMedia = Array.isArray(parsed.media) ? parsed.media : [];
    const currentSeedVersion = typeof parsed.seedVersion === 'number' ? parsed.seedVersion : 1;

    let reconciledMedia = existingMedia;
    let needsPersist = false;
    if (currentSeedVersion < CURRENT_SEED_VERSION) {
      const seedById = new Map(SEED_MEDIA.map((item) => [item.id, item]));
      reconciledMedia = existingMedia.map((item) => {
        const latestSeed = seedById.get(item.id);
        const migratedUrl =
          typeof item.url === 'string' && item.url.startsWith('/src/assets/images/')
            ? latestSeed?.url ?? item.url.replace('/src/assets/images/', '/assets/images/')
            : item.url;
        return latestSeed
          ? {
              ...item,
              url: migratedUrl,
              titleFr: item.titleFr ?? latestSeed.titleFr,
              caption:
                typeof item.caption === 'string' && item.caption.includes('Ghost')
                  ? latestSeed.caption
                  : item.caption,
              captionFr:
                typeof item.captionFr === 'string' && item.captionFr.includes('Ghost')
                  ? latestSeed.captionFr
                  : (item.captionFr ?? latestSeed.captionFr),
            }
          : migratedUrl !== item.url
            ? { ...item, url: migratedUrl }
            : item;
      });
      const existingIds = new Set(reconciledMedia.map((m) => m.id));
      const newSeeds = SEED_MEDIA.filter((s) => !existingIds.has(s.id));
      reconciledMedia = [...newSeeds, ...reconciledMedia];
      needsPersist = true;
    }

    const db: StudioDatabase = {
      media: reconciledMedia,
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
      busyDates: Array.isArray(parsed.busyDates) ? parsed.busyDates : [],
      adminHash: typeof parsed.adminHash === 'string' ? parsed.adminHash : undefined,
      themePreset: VALID_THEMES.has(parsed.themePreset as ThemePreset)
        ? (parsed.themePreset as ThemePreset)
        : DEFAULT_THEME,
      packageOverrides:
        parsed.packageOverrides && typeof parsed.packageOverrides === 'object'
          ? parsed.packageOverrides
          : {},
      seedVersion: CURRENT_SEED_VERSION,
    };

    if (needsPersist) {
      writeDb(db);
    }
    return db;
  } catch {
    return {
      media: SEED_MEDIA,
      bookings: [],
      busyDates: [],
      themePreset: DEFAULT_THEME,
      packageOverrides: {},
      seedVersion: CURRENT_SEED_VERSION,
    };
  }
}

function writeDb(db: StudioDatabase): void {
  const tempPath = `${DB_PATH}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tempPath, DB_PATH);
}

function hashPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyScryptHash(passcode: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const expected = Buffer.from(keyHex, 'hex');
  const actual = crypto.scryptSync(passcode, salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

function verifyEnvPasscode(candidate: string, envPasscode: string): boolean {
  const a = Buffer.from(candidate, 'utf8');
  const b = Buffer.from(envPasscode, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function signToken(): string {
  const payload = Buffer.from(
    JSON.stringify({ role: 'studio-admin', exp: Date.now() + 1000 * 60 * 60 * 12 }),
    'utf8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return decoded.role === 'studio-admin' && typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

function requireStudioAuth(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Studio sign-in required.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  if (!verifyToken(token)) {
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }
  next();
}

const ALLOWED_IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const ALLOWED_VIDEO_EXT = new Set(['.mp4', '.mov', '.webm']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ALLOWED_IMAGE_EXT.has(ext) || ALLOWED_VIDEO_EXT.has(ext) ? ext : '';
    cb(null, `${Date.now()}-${crypto.randomUUID()}${safeExt}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 250 * 1024 * 1024, // 250MB max per photo/video
    files: 12,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const mime = (file.mimetype || '').toLowerCase();
    const isImage = ALLOWED_IMAGE_EXT.has(ext) && mime.startsWith('image/');
    const isVideo = ALLOWED_VIDEO_EXT.has(ext) && mime.startsWith('video/');
    if (isImage || isVideo) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported file format. Upload JPG, PNG, WebP, MP4, MOV, or WebM files.'));
    }
  },
});

const proofUpload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max for MoMo / Orange Money receipt screenshot
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const mime = (file.mimetype || '').toLowerCase();
    if (ALLOWED_IMAGE_EXT.has(ext) && mime.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Payment receipt must be a JPG, PNG, or WebP image.'));
    }
  },
});

const VALID_CATEGORIES = new Set<MediaCategory>([
  'photoshop',
  'photo',
  'video',
  'website',
  'design',
  'portfolio',
  'banner',
  'other',
]);
const VALID_BOOKING_STATUSES = new Set<BookingStatus>([
  'pending',
  'confirmed',
  'shooting',
  'editing',
  'delivered',
]);

// Simple in-memory rate limit for admin auth attempts
const authAttempts = new Map<string, { count: number; resetAt: number }>();

function checkAuthRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = authAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    authAttempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 12) {
    return false;
  }
  entry.count += 1;
  return true;
}

function sanitizePublicBooking(booking: BookingRecord) {
  return {
    id: booking.id,
    name: booking.name,
    serviceKey: booking.serviceKey,
    serviceLabel: booking.serviceLabel,
    packageName: booking.packageName,
    selectedItems: booking.selectedItems ?? [],
    locationPlace: booking.locationPlace,
    venue: booking.venue,
    extras: booking.extras,
    estimatedTotal: booking.estimatedTotal,
    isFromPrice: booking.isFromPrice,
    depositAmount: booking.depositAmount,
    depositPayment: booking.depositPayment ?? { status: 'unpaid' },
    bargainRequested: Boolean(booking.bargainRequested),
    proposedPrice: booking.proposedPrice,
    bargainNote: booking.bargainNote,
    agreedPrice: booking.agreedPrice,
    deliverables: booking.deliverables ?? [],
    revisions: booking.revisions ?? [],
    maxRevisions: getDefaultMaxRevisions(booking),
    finalUnlocked: Boolean(booking.finalUnlocked),
    date: booking.date,
    preferredTime: booking.preferredTime,
    status: booking.status,
    adminNote: booking.adminNote,
    confirmedAt: booking.confirmedAt,
    createdAt: booking.createdAt,
  };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '2mb' }));

  // Serve uploaded files safely from UPLOADS_DIR without MIME sniffing
  app.use(
    '/uploads',
    express.static(UPLOADS_DIR, {
      fallthrough: false,
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    })
  );

  // Real-time Server-Sent Events (SSE) streams and 30-minute unconfirmed booking auto-cleanup
  const publicEventClients = new Set<express.Response>();
  const bookingWatchers = new Map<string, Set<express.Response>>();

  function sendSseEvent(res: express.Response, eventName: string, payload: unknown): void {
    if (res.writableEnded || res.destroyed) return;
    res.write(`event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`);
  }

  function broadcastPublicBookings(pendingBookingsCount: number): void {
    for (const client of publicEventClients) {
      if (client.writableEnded || client.destroyed) {
        publicEventClients.delete(client);
        continue;
      }
      sendSseEvent(client, 'bookings:changed', { pendingBookingsCount });
    }
  }

  function broadcastPublicPackagesChanged(packageOverrides: PackageCatalogOverrides): void {
    for (const client of publicEventClients) {
      if (client.writableEnded || client.destroyed) {
        publicEventClients.delete(client);
        continue;
      }
      sendSseEvent(client, 'packages:changed', { packageOverrides });
    }
  }

  function notifyBookingUpdated(booking: BookingRecord): void {
    const key = booking.id.toLowerCase();
    const watchers = bookingWatchers.get(key);
    if (!watchers || watchers.size === 0) return;
    const sanitized = sanitizePublicBooking(booking);
    for (const client of watchers) {
      if (client.writableEnded || client.destroyed) {
        watchers.delete(client);
        continue;
      }
      sendSseEvent(client, 'booking:updated', { booking: sanitized });
    }
  }

  function notifyBookingExpired(bookingId: string): void {
    const key = bookingId.toLowerCase();
    const watchers = bookingWatchers.get(key);
    if (!watchers || watchers.size === 0) return;
    for (const client of watchers) {
      if (client.writableEnded || client.destroyed) {
        watchers.delete(client);
        continue;
      }
      sendSseEvent(client, 'booking:expired', { id: bookingId });
    }
  }

  function pruneAndPersistExpiredBookings(dbInput?: StudioDatabase): StudioDatabase {
    const db = dbInput ?? readDb();
    const { active, expired } = pruneExpiredPendingBookings(
      db.bookings,
      Date.now(),
      PENDING_BOOKING_TTL_MS
    );
    if (expired.length > 0) {
      db.bookings = active;
      writeDb(db);
      for (const removed of expired) {
        notifyBookingExpired(removed.id);
      }
      const pendingBookingsCount = db.bookings.filter((b) => b.status === 'pending').length;
      broadcastPublicBookings(pendingBookingsCount);
    }
    return db;
  }

  const expirySweepTimer = setInterval(() => {
    try {
      pruneAndPersistExpiredBookings();
    } catch {
      // Ignore transient sweep read errors
    }
  }, 30_000);
  expirySweepTimer.unref();

  // --- AUTH ROUTES ---
  app.get('/api/auth/status', (_req, res) => {
    const envPass = (process.env.STUDIO_PASSCODE || '').trim();
    const db = readDb();
    res.json({
      configured: Boolean(envPass) || Boolean(db.adminHash),
      envControlled: Boolean(envPass),
    });
  });

  app.post('/api/auth/claim', (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkAuthRateLimit(clientIp)) {
      res.status(429).json({ error: 'Too many attempts. Please wait 15 minutes and try again.' });
      return;
    }
    const envPass = (process.env.STUDIO_PASSCODE || '').trim();
    const db = readDb();
    if (envPass || db.adminHash) {
      res.status(409).json({ error: 'Studio passcode is already configured.' });
      return;
    }
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < 4 || passcode.length > 64) {
      res.status(400).json({ error: 'Passcode must be between 4 and 64 characters.' });
      return;
    }
    db.adminHash = hashPasscode(passcode);
    writeDb(db);
    authAttempts.delete(clientIp);
    res.status(201).json({ token: signToken() });
  });

  app.post('/api/auth/login', (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkAuthRateLimit(clientIp)) {
      res.status(429).json({ error: 'Too many login attempts. Please wait 15 minutes and try again.' });
      return;
    }
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!passcode) {
      res.status(400).json({ error: 'Passcode is required.' });
      return;
    }
    const envPass = (process.env.STUDIO_PASSCODE || '').trim();
    const db = readDb();

    let valid = false;
    if (envPass) {
      valid = verifyEnvPasscode(passcode, envPass);
    } else if (db.adminHash) {
      valid = verifyScryptHash(passcode, db.adminHash);
    } else {
      res.status(400).json({ error: 'Studio passcode has not been set up yet.' });
      return;
    }

    if (!valid) {
      res.status(401).json({ error: 'Incorrect studio passcode.' });
      return;
    }
    authAttempts.delete(clientIp);
    res.json({ token: signToken() });
  });

  // --- PUBLIC ROUTES ---
  app.get('/api/public/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    publicEventClients.add(res);
    const db = pruneAndPersistExpiredBookings();
    const pendingBookingsCount = db.bookings.filter((b) => b.status === 'pending').length;
    sendSseEvent(res, 'bookings:changed', { pendingBookingsCount });

    const keepAlive = setInterval(() => {
      if (res.writableEnded || res.destroyed) return;
      res.write(':\n\n');
    }, 25_000);
    keepAlive.unref();

    req.on('close', () => {
      clearInterval(keepAlive);
      publicEventClients.delete(res);
    });
  });

  app.get('/api/public/studio', (_req, res) => {
    const db = pruneAndPersistExpiredBookings();
    const publishedMedia = db.media
      .filter((item) => item.published)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const pendingBookingsCount = db.bookings.filter((b) => b.status === 'pending').length;

    res.json({
      media: publishedMedia,
      busyDates: db.busyDates.slice().sort(),
      themePreset: db.themePreset ?? DEFAULT_THEME,
      packageOverrides: db.packageOverrides ?? {},
      pendingBookingsCount,
    });
  });

  app.get('/api/bookings/:id/events', (req, res) => {
    const lookupId = String(req.params.id || '').trim().toLowerCase();
    if (!lookupId || !lookupId.startsWith('bk-')) {
      res.status(400).json({ error: 'Valid booking reference ID is required.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    let watchers = bookingWatchers.get(lookupId);
    if (!watchers) {
      watchers = new Set();
      bookingWatchers.set(lookupId, watchers);
    }
    watchers.add(res);

    const db = pruneAndPersistExpiredBookings();
    const booking = db.bookings.find((b) => b.id.toLowerCase() === lookupId);
    if (booking) {
      sendSseEvent(res, 'booking:updated', { booking: sanitizePublicBooking(booking) });
    } else {
      sendSseEvent(res, 'booking:expired', { id: lookupId });
    }

    const keepAlive = setInterval(() => {
      if (res.writableEnded || res.destroyed) return;
      res.write(':\n\n');
    }, 25_000);
    keepAlive.unref();

    req.on('close', () => {
      clearInterval(keepAlive);
      const set = bookingWatchers.get(lookupId);
      if (set) {
        set.delete(res);
        if (set.size === 0) {
          bookingWatchers.delete(lookupId);
        }
      }
    });
  });

  app.get('/api/bookings/:id', (req, res) => {
    const lookupId = String(req.params.id || '').trim().toLowerCase();
    if (!lookupId) {
      res.status(400).json({ error: 'Booking reference ID is required.' });
      return;
    }
    const db = pruneAndPersistExpiredBookings();
    const booking = db.bookings.find((b) => b.id.toLowerCase() === lookupId);
    if (!booking) {
      res.status(404).json({ error: 'No booking found with that reference ID.' });
      return;
    }
    res.json({
      booking: sanitizePublicBooking(booking),
    });
  });

  app.post('/api/bookings', (req, res) => {
    const body = req.body || {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const date = typeof body.date === 'string' ? body.date.trim() : '';
    const db = pruneAndPersistExpiredBookings();

    const validation = validateBookingInput({ name, date }, db.busyDates, getTodayIsoDate());
    if (!validation.valid) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const validServiceKeys = new Set([
      'photo',
      'event',
      'birthday',
      'marriage',
      'video',
      'broadcast',
      'design',
      'other',
    ]);
    const serviceKey = validServiceKeys.has(body.serviceKey) ? body.serviceKey : 'other';

    const record: BookingRecord = {
      id: `bk-${crypto.randomUUID().slice(0, 8)}`,
      name: name.slice(0, 120),
      phone: typeof body.phone === 'string' ? body.phone.trim().slice(0, 40) : undefined,
      serviceKey,
      serviceLabel:
        typeof body.serviceLabel === 'string' ? body.serviceLabel.trim().slice(0, 80) : serviceKey,
      packageName:
        typeof body.packageName === 'string' ? body.packageName.trim().slice(0, 80) : undefined,
      selectedItems: Array.isArray(body.selectedItems)
        ? body.selectedItems.filter((x: unknown): x is string => typeof x === 'string').slice(0, 15)
        : [],
      eventType:
        typeof body.eventType === 'string' ? body.eventType.trim().slice(0, 120) : undefined,
      locationPlace:
        typeof body.locationPlace === 'string'
          ? body.locationPlace.trim().slice(0, 120)
          : undefined,
      venue: typeof body.venue === 'string' ? body.venue.trim().slice(0, 160) : undefined,
      extras: Array.isArray(body.extras)
        ? body.extras.filter((x: unknown): x is string => typeof x === 'string').slice(0, 10)
        : [],
      estimatedTotal: Number.isFinite(Number(body.estimatedTotal))
        ? Math.max(0, Math.round(Number(body.estimatedTotal)))
        : 0,
      isFromPrice: Boolean(body.isFromPrice),
      depositAmount: Number.isFinite(Number(body.depositAmount))
        ? Math.max(0, Math.round(Number(body.depositAmount)))
        : 0,
      depositPayment: { status: 'unpaid' },
      bargainRequested: Boolean(body.bargainRequested),
      proposedPrice:
        body.bargainRequested &&
        Number.isFinite(Number(body.proposedPrice)) &&
        Number(body.proposedPrice) > 0
          ? Math.round(Number(body.proposedPrice))
          : undefined,
      bargainNote:
        body.bargainRequested && typeof body.bargainNote === 'string' && body.bargainNote.trim()
          ? body.bargainNote.trim().slice(0, 400)
          : undefined,
      deliverables: [],
      revisions: [],
      maxRevisions: getDefaultMaxRevisions({
        packageName: typeof body.packageName === 'string' ? body.packageName.trim() : undefined,
      }),
      finalUnlocked: false,
      date,
      preferredTime:
        typeof body.preferredTime === 'string'
          ? body.preferredTime.trim().slice(0, 60)
          : undefined,
      details: typeof body.details === 'string' ? body.details.trim().slice(0, 800) : undefined,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    db.bookings.unshift(record);
    writeDb(db);
    const pendingBookingsCount = db.bookings.filter((b) => b.status === 'pending').length;
    broadcastPublicBookings(pendingBookingsCount);
    res.status(201).json({ booking: record });
  });

  // Public Client MoMo / Orange Money deposit payment proof submission
  app.post('/api/bookings/:id/payment-proof', (req, res) => {
    const lookupId = String(req.params.id || '').trim().toLowerCase();
    if (!lookupId || !lookupId.startsWith('bk-')) {
      res.status(400).json({ error: 'Valid booking reference ID is required.' });
      return;
    }

    const handleSubmission = (uploadedFile?: Express.Multer.File) => {
      const db = pruneAndPersistExpiredBookings();
      const booking = db.bookings.find((b) => b.id.toLowerCase() === lookupId);
      if (!booking) {
        if (uploadedFile && fs.existsSync(uploadedFile.path)) {
          fs.unlinkSync(uploadedFile.path);
        }
        res.status(404).json({ error: 'No booking found with that reference ID.' });
        return;
      }

      if (booking.depositPayment?.status === 'verified') {
        if (uploadedFile && fs.existsSync(uploadedFile.path)) {
          fs.unlinkSync(uploadedFile.path);
        }
        res.status(409).json({ error: 'Deposit is already verified by JT Studios.' });
        return;
      }

      const rawProvider = typeof req.body?.provider === 'string' ? req.body.provider.trim().toLowerCase() : 'mtn';
      const provider: DepositPaymentProvider = rawProvider === 'orange' ? 'orange' : 'mtn';
      const rawRef = typeof req.body?.reference === 'string' ? req.body.reference.trim().slice(0, 60) : '';

      if (!rawRef && !uploadedFile) {
        res.status(400).json({ error: 'Enter your Mobile Money transaction ID or attach a screenshot.' });
        return;
      }

      booking.depositPayment = {
        provider,
        reference: rawRef || undefined,
        screenshotUrl: uploadedFile
          ? `/uploads/${uploadedFile.filename}`
          : booking.depositPayment?.screenshotUrl,
        submittedAt: new Date().toISOString(),
        status: 'submitted',
      };

      writeDb(db);
      notifyBookingUpdated(booking);
      const pendingBookingsCount = db.bookings.filter((b) => b.status === 'pending').length;
      broadcastPublicBookings(pendingBookingsCount);
      res.json({ booking: sanitizePublicBooking(booking) });
    };

    if (req.is('multipart/form-data')) {
      proofUpload.single('file')(req, res, (err) => {
        if (err) {
          res.status(400).json({ error: err.message || 'Receipt upload failed.' });
          return;
        }
        handleSubmission(req.file);
      });
    } else {
      handleSubmission(undefined);
    }
  });

  // Public Client Revision Feedback submission (tracked against maxRevisions)
  app.post('/api/bookings/:id/revisions', (req, res) => {
    const lookupId = String(req.params.id || '').trim().toLowerCase();
    if (!lookupId || !lookupId.startsWith('bk-')) {
      res.status(400).json({ error: 'Valid booking reference ID is required.' });
      return;
    }

    const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 500) : '';
    if (note.length < 3) {
      res.status(400).json({ error: 'Please write clear revision feedback (at least 3 characters).' });
      return;
    }

    const db = pruneAndPersistExpiredBookings();
    const booking = db.bookings.find((b) => b.id.toLowerCase() === lookupId);
    if (!booking) {
      res.status(404).json({ error: 'No booking found with that reference ID.' });
      return;
    }

    const summary = getBookingRevisionSummary(booking);
    if (!summary.canRequest) {
      res.status(400).json({
        error: `All ${summary.max} included revision rounds have been used. Contact JT Studios for extra edits.`,
      });
      return;
    }

    if (!Array.isArray(booking.revisions)) {
      booking.revisions = [];
    }
    booking.revisions.push({
      id: `rev-${crypto.randomUUID().slice(0, 8)}`,
      round: summary.used + 1,
      note,
      createdAt: new Date().toISOString(),
      resolved: false,
    });

    writeDb(db);
    notifyBookingUpdated(booking);
    const pendingBookingsCount = db.bookings.filter((b) => b.status === 'pending').length;
    broadcastPublicBookings(pendingBookingsCount);
    res.status(201).json({ booking: sanitizePublicBooking(booking) });
  });

  // --- PROTECTED STUDIO ADMIN ROUTES ---
  app.get('/api/admin/studio', requireStudioAuth, (_req, res) => {
    const db = pruneAndPersistExpiredBookings();
    res.json({
      media: db.media.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      bookings: db.bookings.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      busyDates: db.busyDates.slice().sort(),
      themePreset: db.themePreset ?? DEFAULT_THEME,
      packageOverrides: db.packageOverrides ?? {},
    });
  });

  app.put('/api/admin/packages', requireStudioAuth, (req, res) => {
    const raw = req.body?.packageOverrides;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      res.status(400).json({ error: 'Invalid package catalog payload.' });
      return;
    }

    const validCategories = new Set<PackageCategoryKey>([
      'photo',
      'event',
      'birthday',
      'marriage',
      'design',
    ]);
    const sanitized: PackageCatalogOverrides = {};

    if (raw.customServicePrices && typeof raw.customServicePrices === 'object') {
      const cleanCustomPrices: Record<string, number> = {};
      for (const [k, v] of Object.entries(raw.customServicePrices)) {
        const num = Number(v);
        if (typeof k === 'string' && k.trim() && Number.isFinite(num) && num >= 0) {
          cleanCustomPrices[k.trim().slice(0, 80)] = Math.round(num);
        }
      }
      if (Object.keys(cleanCustomPrices).length > 0) {
        sanitized.customServicePrices = cleanCustomPrices;
      }
    }

    for (const catKey of validCategories) {
      const catRaw = (raw as Record<string, unknown>)[catKey];
      if (!catRaw || typeof catRaw !== 'object') continue;
      const catObj = catRaw as Record<string, unknown>;
      const cleanCat: NonNullable<PackageCatalogOverrides[PackageCategoryKey]> = {};

      if (typeof catObj.introFr === 'string' && catObj.introFr.trim()) {
        cleanCat.introFr = catObj.introFr.trim().slice(0, 400);
      }
      if (typeof catObj.categoryPromoLabel === 'string' && catObj.categoryPromoLabel.trim()) {
        cleanCat.categoryPromoLabel = catObj.categoryPromoLabel.trim().slice(0, 60);
      }
      if (typeof catObj.categoryPromoLabelFr === 'string' && catObj.categoryPromoLabelFr.trim()) {
        cleanCat.categoryPromoLabelFr = catObj.categoryPromoLabelFr.trim().slice(0, 60);
      }

      if (catObj.plans && typeof catObj.plans === 'object' && !Array.isArray(catObj.plans)) {
        const cleanPlans: NonNullable<typeof cleanCat.plans> = {};
        for (const [planId, planVal] of Object.entries(catObj.plans)) {
          if (!planVal || typeof planVal !== 'object') continue;
          const p = planVal as Record<string, unknown>;
          const entry: NonNullable<typeof cleanCat.plans>[string] = {};
          if (typeof p.name === 'string' && p.name.trim()) entry.name = p.name.trim().slice(0, 80);
          if (typeof p.nameFr === 'string' && p.nameFr.trim()) entry.nameFr = p.nameFr.trim().slice(0, 80);
          if (typeof p.tag === 'string' && p.tag.trim()) entry.tag = p.tag.trim().slice(0, 80);
          if (typeof p.tagFr === 'string' && p.tagFr.trim()) entry.tagFr = p.tagFr.trim().slice(0, 80);
          if (typeof p.price === 'number' && Number.isFinite(p.price) && p.price >= 0) {
            entry.price = Math.round(p.price);
          }
          if (p.promoPrice === null) {
            entry.promoPrice = null;
          } else if (
            typeof p.promoPrice === 'number' &&
            Number.isFinite(p.promoPrice) &&
            p.promoPrice >= 0
          ) {
            entry.promoPrice = Math.round(p.promoPrice);
          }
          if (typeof p.promoLabel === 'string' && p.promoLabel.trim()) {
            entry.promoLabel = p.promoLabel.trim().slice(0, 60);
          }
          if (typeof p.promoLabelFr === 'string' && p.promoLabelFr.trim()) {
            entry.promoLabelFr = p.promoLabelFr.trim().slice(0, 60);
          }
          if (typeof p.deliveryTime === 'string' && p.deliveryTime.trim()) {
            entry.deliveryTime = p.deliveryTime.trim().slice(0, 100);
          }
          if (typeof p.deliveryTimeFr === 'string' && p.deliveryTimeFr.trim()) {
            entry.deliveryTimeFr = p.deliveryTimeFr.trim().slice(0, 100);
          }
          if (typeof p.blurb === 'string' && p.blurb.trim()) {
            entry.blurb = p.blurb.trim().slice(0, 260);
          }
          if (typeof p.blurbFr === 'string' && p.blurbFr.trim()) {
            entry.blurbFr = p.blurbFr.trim().slice(0, 260);
          }
          if (Array.isArray(p.items)) {
            entry.items = p.items
              .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
              .map((x) => x.trim().slice(0, 180))
              .slice(0, 16);
          }
          if (Array.isArray(p.itemsFr)) {
            entry.itemsFr = p.itemsFr
              .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
              .map((x) => x.trim().slice(0, 180))
              .slice(0, 16);
          }
          if (typeof p.hidden === 'boolean') {
            entry.hidden = p.hidden;
          }
          if (Object.keys(entry).length > 0) {
            cleanPlans[planId.slice(0, 80)] = entry;
          }
        }
        if (Object.keys(cleanPlans).length > 0) {
          cleanCat.plans = cleanPlans;
        }
      }

      if (Array.isArray(catObj.customPlans)) {
        cleanCat.customPlans = catObj.customPlans
          .filter((cp): cp is Record<string, unknown> => Boolean(cp && typeof cp === 'object'))
          .slice(0, 12)
          .map((cp, idx) => ({
            id:
              typeof cp.id === 'string' && cp.id.trim()
                ? cp.id.trim().slice(0, 80)
                : `custom-${catKey}-${Date.now()}-${idx}`,
            name:
              typeof cp.name === 'string' && cp.name.trim()
                ? cp.name.trim().slice(0, 80)
                : 'Custom Package',
            nameFr:
              typeof cp.nameFr === 'string' && cp.nameFr.trim()
                ? cp.nameFr.trim().slice(0, 80)
                : undefined,
            tag:
              typeof cp.tag === 'string' && cp.tag.trim()
                ? cp.tag.trim().slice(0, 80)
                : 'Custom',
            tagFr:
              typeof cp.tagFr === 'string' && cp.tagFr.trim()
                ? cp.tagFr.trim().slice(0, 80)
                : undefined,
            price:
              typeof cp.price === 'number' && Number.isFinite(cp.price) && cp.price >= 0
                ? Math.round(cp.price)
                : 15000,
            promoPrice:
              typeof cp.promoPrice === 'number' &&
              Number.isFinite(cp.promoPrice) &&
              cp.promoPrice >= 0
                ? Math.round(cp.promoPrice)
                : undefined,
            promoLabel:
              typeof cp.promoLabel === 'string' && cp.promoLabel.trim()
                ? cp.promoLabel.trim().slice(0, 60)
                : undefined,
            promoLabelFr:
              typeof cp.promoLabelFr === 'string' && cp.promoLabelFr.trim()
                ? cp.promoLabelFr.trim().slice(0, 60)
                : undefined,
            deliveryTime:
              typeof cp.deliveryTime === 'string' && cp.deliveryTime.trim()
                ? cp.deliveryTime.trim().slice(0, 100)
                : undefined,
            deliveryTimeFr:
              typeof cp.deliveryTimeFr === 'string' && cp.deliveryTimeFr.trim()
                ? cp.deliveryTimeFr.trim().slice(0, 100)
                : undefined,
            blurb:
              typeof cp.blurb === 'string' && cp.blurb.trim()
                ? cp.blurb.trim().slice(0, 260)
                : undefined,
            blurbFr:
              typeof cp.blurbFr === 'string' && cp.blurbFr.trim()
                ? cp.blurbFr.trim().slice(0, 260)
                : undefined,
            items: Array.isArray(cp.items)
              ? cp.items
                  .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
                  .map((x) => x.trim().slice(0, 180))
                  .slice(0, 16)
              : [],
            itemsFr: Array.isArray(cp.itemsFr)
              ? cp.itemsFr
                  .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
                  .map((x) => x.trim().slice(0, 180))
                  .slice(0, 16)
              : undefined,
            top: Boolean(cp.top),
            isCustom: true,
            hidden: Boolean(cp.hidden),
          }));
      }

      if (Object.keys(cleanCat).length > 0) {
        sanitized[catKey] = cleanCat;
      }
    }

    const db = readDb();
    db.packageOverrides = sanitized;
    writeDb(db);
    broadcastPublicPackagesChanged(sanitized);
    res.json({ packageOverrides: sanitized });
  });

  app.post('/api/admin/packages/reset', requireStudioAuth, (req, res) => {
    const categoryKey = req.body?.categoryKey;
    const db = readDb();
    const current = { ...(db.packageOverrides ?? {}) };
    if (
      typeof categoryKey === 'string' &&
      ['photo', 'event', 'birthday', 'marriage', 'design'].includes(categoryKey)
    ) {
      delete current[categoryKey as PackageCategoryKey];
      db.packageOverrides = current;
    } else {
      db.packageOverrides = {};
    }
    writeDb(db);
    broadcastPublicPackagesChanged(db.packageOverrides);
    res.json({ packageOverrides: db.packageOverrides });
  });

  app.patch('/api/admin/theme', requireStudioAuth, (req, res) => {
    const preset = req.body?.themePreset;
    if (typeof preset !== 'string' || !VALID_THEMES.has(preset as ThemePreset)) {
      res.status(400).json({ error: 'Invalid UI theme preset.' });
      return;
    }
    const db = readDb();
    db.themePreset = preset as ThemePreset;
    writeDb(db);
    res.json({ themePreset: db.themePreset });
  });

  app.post('/api/admin/media/upload', requireStudioAuth, (req, res) => {
    upload.array('files', 12)(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'Upload failed.' });
        return;
      }

      const files = (req.files as Express.Multer.File[]) || [];
      const rawProjectUrl = typeof req.body?.projectUrl === 'string' ? req.body.projectUrl.trim() : '';
      const safeProjectUrl = rawProjectUrl ? sanitizeHttpUrl(rawProjectUrl) : undefined;

      if (rawProjectUrl && !safeProjectUrl) {
        // Remove any uploaded temp files if URL validation fails
        for (const f of files) {
          if (fs.existsSync(f.path)) fs.unlinkSync(f.path);
        }
        res.status(400).json({ error: 'Project URL must start with http:// or https://.' });
        return;
      }

      if (files.length === 0 && !safeProjectUrl) {
        res.status(400).json({
          error: 'Please select at least one photo/video/design file or enter a valid live project URL.',
        });
        return;
      }

      const rawTitle = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
      const rawCaption = typeof req.body?.caption === 'string' ? req.body.caption.trim() : '';
      const clientName =
        typeof req.body?.clientName === 'string' ? req.body.clientName.trim().slice(0, 100) : '';
      const sessionDate =
        typeof req.body?.sessionDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.body.sessionDate)
          ? req.body.sessionDate
          : getTodayIsoDate();
      const rawCategory = typeof req.body?.category === 'string' ? req.body.category : 'photo';
      const category: MediaCategory = VALID_CATEGORIES.has(rawCategory as MediaCategory)
        ? (rawCategory as MediaCategory)
        : 'photo';
      const published = req.body?.published !== 'false';
      const featured = req.body?.featured === 'true';

      const db = readDb();
      let created: MediaItem[];

      if (files.length === 0 && safeProjectUrl) {
        const fallbackTitle = (() => {
          try {
            return new URL(safeProjectUrl).hostname.replace(/^www\./, '');
          } catch {
            return 'Studio Project';
          }
        })();
        created = [
          {
            id: `media-${crypto.randomUUID().slice(0, 8)}`,
            title: (rawTitle || fallbackTitle).slice(0, 120),
            caption: (
              rawCaption || `${clientName ? `${clientName} — ` : ''}Live digital project.`
            ).slice(0, 400),
            clientName: clientName || 'JT Studios Client',
            sessionDate,
            category: category === 'photo' ? 'website' : category,
            kind: 'link',
            url: '',
            projectUrl: safeProjectUrl,
            featured,
            published,
            createdAt: new Date().toISOString(),
          },
        ];
      } else {
        created = files.map((file, idx) => {
          const ext = path.extname(file.originalname).toLowerCase();
          const isVideo = ALLOWED_VIDEO_EXT.has(ext) || file.mimetype.startsWith('video/');
          const fallbackTitle = path
            .basename(file.originalname, ext)
            .replace(/[-_]+/g, ' ')
            .trim();
          const itemTitle = rawTitle
            ? files.length > 1
              ? `${rawTitle} (${idx + 1})`
              : rawTitle
            : fallbackTitle || 'Studio Showcase';

          return {
            id: `media-${crypto.randomUUID().slice(0, 8)}`,
            title: itemTitle.slice(0, 120),
            caption: (
              rawCaption || `${clientName ? `${clientName} — ` : ''}Studio deliverable.`
            ).slice(0, 400),
            clientName: clientName || 'JT Studios Client',
            sessionDate,
            category: isVideo && category === 'photo' ? 'video' : category,
            kind: isVideo ? 'video' : 'image',
            url: `/uploads/${file.filename}`,
            projectUrl: safeProjectUrl,
            featured,
            published,
            fileSizeBytes: file.size,
            createdAt: new Date(Date.now() + idx).toISOString(),
          };
        });
      }

      db.media.unshift(...created);
      writeDb(db);
      res.status(201).json({ items: created });
    });
  });

  app.patch('/api/admin/media/:id', requireStudioAuth, (req, res) => {
    const id = req.params.id;
    const db = readDb();
    const target = db.media.find((m) => m.id === id);
    if (!target) {
      res.status(404).json({ error: 'Media item not found.' });
      return;
    }

    const body = req.body || {};
    if (typeof body.projectUrl === 'string') {
      const trimmed = body.projectUrl.trim();
      if (trimmed) {
        const safe = sanitizeHttpUrl(trimmed);
        if (!safe) {
          res.status(400).json({ error: 'Project URL must start with http:// or https://.' });
          return;
        }
        target.projectUrl = safe;
      } else {
        delete target.projectUrl;
      }
    }
    if (typeof body.title === 'string' && body.title.trim()) {
      target.title = body.title.trim().slice(0, 120);
    }
    if (typeof body.caption === 'string') {
      target.caption = body.caption.trim().slice(0, 400);
    }
    if (typeof body.clientName === 'string') {
      target.clientName = body.clientName.trim().slice(0, 100) || 'JT Studios Client';
    }
    if (typeof body.sessionDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.sessionDate)) {
      target.sessionDate = body.sessionDate;
    }
    if (typeof body.category === 'string' && VALID_CATEGORIES.has(body.category as MediaCategory)) {
      target.category = body.category as MediaCategory;
    }
    if (typeof body.published === 'boolean') {
      target.published = body.published;
    }
    if (typeof body.featured === 'boolean') {
      target.featured = body.featured;
    }

    writeDb(db);
    res.json({ item: target });
  });

  app.delete('/api/admin/media/:id', requireStudioAuth, (req, res) => {
    const id = req.params.id;
    const db = readDb();
    const index = db.media.findIndex((m) => m.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Media item not found.' });
      return;
    }
    const [removed] = db.media.splice(index, 1);
    writeDb(db);

    if (removed.url.startsWith('/uploads/')) {
      const filename = path.basename(removed.url);
      const resolved = path.resolve(UPLOADS_DIR, filename);
      if (resolved.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(resolved)) {
        fs.unlinkSync(resolved);
      }
    }

    res.json({ deletedId: id });
  });

  app.patch('/api/admin/bookings/:id', requireStudioAuth, (req, res) => {
    const id = req.params.id;
    const status = req.body?.status;
    const adminNote = req.body?.adminNote;
    const rawAgreedPrice = req.body?.agreedPrice;
    const rawDepositStatus = req.body?.depositStatus;
    const rawFinalUnlocked = req.body?.finalUnlocked;
    const rawMaxRevisions = req.body?.maxRevisions;
    const resolveRevisionId = req.body?.resolveRevisionId;

    if (status !== undefined && (typeof status !== 'string' || !VALID_BOOKING_STATUSES.has(status as BookingStatus))) {
      res.status(400).json({ error: 'Invalid booking status.' });
      return;
    }
    const db = pruneAndPersistExpiredBookings();
    const booking = db.bookings.find((b) => b.id === id);
    if (!booking) {
      res.status(404).json({ error: 'Booking not found.' });
      return;
    }
    if (typeof status === 'string') {
      booking.status = status as BookingStatus;
      if (status === 'confirmed' && !booking.confirmedAt) {
        booking.confirmedAt = new Date().toISOString();
      }
      if (status === 'delivered') {
        booking.finalUnlocked = true;
      }
    }
    if (rawAgreedPrice !== undefined) {
      if (rawAgreedPrice === null || rawAgreedPrice === '') {
        delete booking.agreedPrice;
      } else {
        const parsedAgreed = Number(rawAgreedPrice);
        if (!Number.isFinite(parsedAgreed) || parsedAgreed < 0) {
          res.status(400).json({ error: 'Agreed price must be a positive number.' });
          return;
        }
        const roundedAgreed = Math.round(parsedAgreed);
        booking.agreedPrice = roundedAgreed;
        booking.estimatedTotal = roundedAgreed;
        if (
          booking.depositAmount > 0 ||
          booking.serviceKey === 'birthday' ||
          booking.serviceKey === 'marriage' ||
          booking.serviceKey === 'design'
        ) {
          booking.depositAmount = Math.round(roundedAgreed / 2);
        }
      }
    }
    if (
      typeof rawDepositStatus === 'string' &&
      ['unpaid', 'submitted', 'verified'].includes(rawDepositStatus)
    ) {
      const nextStatus = rawDepositStatus as DepositPaymentStatus;
      booking.depositPayment = {
        ...(booking.depositPayment ?? { status: 'unpaid' }),
        status: nextStatus,
        verifiedAt:
          nextStatus === 'verified'
            ? booking.depositPayment?.verifiedAt ?? new Date().toISOString()
            : undefined,
      };
    }
    if (typeof rawFinalUnlocked === 'boolean') {
      booking.finalUnlocked = rawFinalUnlocked;
    }
    if (
      typeof rawMaxRevisions === 'number' &&
      Number.isFinite(rawMaxRevisions) &&
      rawMaxRevisions >= 1 &&
      rawMaxRevisions <= 10
    ) {
      booking.maxRevisions = Math.round(rawMaxRevisions);
    }
    if (typeof resolveRevisionId === 'string' && Array.isArray(booking.revisions)) {
      booking.revisions = booking.revisions.map((rev) =>
        rev.id === resolveRevisionId ? { ...rev, resolved: !rev.resolved } : rev
      );
    }
    if (typeof adminNote === 'string') {
      const trimmedNote = adminNote.trim().slice(0, 400);
      if (trimmedNote) {
        booking.adminNote = trimmedNote;
      } else {
        delete booking.adminNote;
      }
    }
    writeDb(db);
    notifyBookingUpdated(booking);
    const pendingBookingsCount = db.bookings.filter((b) => b.status === 'pending').length;
    broadcastPublicBookings(pendingBookingsCount);
    res.json({ booking });
  });

  app.post('/api/admin/bookings/:id/deliverables', requireStudioAuth, (req, res) => {
    const id = req.params.id;
    const handleAdd = (files: Express.Multer.File[]) => {
      const db = pruneAndPersistExpiredBookings();
      const booking = db.bookings.find((b) => b.id === id);
      if (!booking) {
        for (const f of files) {
          if (fs.existsSync(f.path)) fs.unlinkSync(f.path);
        }
        res.status(404).json({ error: 'Booking not found.' });
        return;
      }

      const rawTitle = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 120) : '';
      const rawStage = req.body?.stage === 'final' ? 'final' : 'draft';
      const rawUrl = typeof req.body?.projectUrl === 'string' ? req.body.projectUrl.trim() : '';
      const safeUrl = rawUrl ? sanitizeHttpUrl(rawUrl) : undefined;

      if (rawUrl && !safeUrl) {
        for (const f of files) {
          if (fs.existsSync(f.path)) fs.unlinkSync(f.path);
        }
        res.status(400).json({ error: 'Deliverable link must start with http:// or https://.' });
        return;
      }
      if (files.length === 0 && !safeUrl) {
        res.status(400).json({ error: 'Attach a proof file or enter a valid project link.' });
        return;
      }

      if (!Array.isArray(booking.deliverables)) {
        booking.deliverables = [];
      }

      const added: BookingDeliverable[] =
        files.length > 0
          ? files.map((file, idx) => {
              const ext = path.extname(file.originalname).toLowerCase();
              const isVideo = ALLOWED_VIDEO_EXT.has(ext) || file.mimetype.startsWith('video/');
              const fallback = path.basename(file.originalname, ext).replace(/[-_]+/g, ' ').trim();
              const title = rawTitle
                ? files.length > 1
                  ? `${rawTitle} (${idx + 1})`
                  : rawTitle
                : fallback || `${rawStage === 'final' ? 'Final' : 'Draft'} Proof`;
              return {
                id: `del-${crypto.randomUUID().slice(0, 8)}`,
                title: title.slice(0, 120),
                kind: isVideo ? 'video' : 'image',
                stage: rawStage,
                url: `/uploads/${file.filename}`,
                createdAt: new Date(Date.now() + idx).toISOString(),
              };
            })
          : [
              {
                id: `del-${crypto.randomUUID().slice(0, 8)}`,
                title: rawTitle || `${rawStage === 'final' ? 'Final' : 'Draft'} Preview Link`,
                kind: 'link',
                stage: rawStage,
                url: safeUrl!,
                createdAt: new Date().toISOString(),
              },
            ];

      booking.deliverables.unshift(...added);
      if (rawStage === 'final' && booking.depositPayment?.status === 'verified') {
        booking.finalUnlocked = true;
      }
      writeDb(db);
      notifyBookingUpdated(booking);
      const pendingBookingsCount = db.bookings.filter((b) => b.status === 'pending').length;
      broadcastPublicBookings(pendingBookingsCount);
      res.status(201).json({ booking });
    };

    if (req.is('multipart/form-data')) {
      upload.array('files', 12)(req, res, (err) => {
        if (err) {
          res.status(400).json({ error: err.message || 'Upload failed.' });
          return;
        }
        handleAdd((req.files as Express.Multer.File[]) || []);
      });
    } else {
      handleAdd([]);
    }
  });

  app.delete('/api/admin/bookings/:id/deliverables/:deliverableId', requireStudioAuth, (req, res) => {
    const { id, deliverableId } = req.params;
    const db = pruneAndPersistExpiredBookings();
    const booking = db.bookings.find((b) => b.id === id);
    if (!booking) {
      res.status(404).json({ error: 'Booking not found.' });
      return;
    }
    const list = booking.deliverables ?? [];
    const idx = list.findIndex((d) => d.id === deliverableId);
    if (idx === -1) {
      res.status(404).json({ error: 'Deliverable not found.' });
      return;
    }
    const [removed] = list.splice(idx, 1);
    booking.deliverables = list;
    writeDb(db);

    if (removed.url.startsWith('/uploads/')) {
      const filename = path.basename(removed.url);
      const resolved = path.resolve(UPLOADS_DIR, filename);
      if (resolved.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(resolved)) {
        fs.unlinkSync(resolved);
      }
    }

    notifyBookingUpdated(booking);
    res.json({ booking });
  });

  app.delete('/api/admin/bookings/:id', requireStudioAuth, (req, res) => {
    const id = req.params.id;
    const db = pruneAndPersistExpiredBookings();
    const index = db.bookings.findIndex((b) => b.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Booking not found.' });
      return;
    }
    db.bookings.splice(index, 1);
    writeDb(db);
    notifyBookingExpired(id);
    const pendingBookingsCount = db.bookings.filter((b) => b.status === 'pending').length;
    broadcastPublicBookings(pendingBookingsCount);
    res.json({ deletedId: id });
  });

  app.post('/api/admin/busy-dates', requireStudioAuth, (req, res) => {
    const date = typeof req.body?.date === 'string' ? req.body.date.trim() : '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      res.status(400).json({ error: 'Date must be YYYY-MM-DD.' });
      return;
    }
    const db = readDb();
    if (!db.busyDates.includes(date)) {
      db.busyDates.push(date);
      db.busyDates.sort();
      writeDb(db);
    }
    res.status(201).json({ busyDates: db.busyDates });
  });

  app.delete('/api/admin/busy-dates/:date', requireStudioAuth, (req, res) => {
    const date = req.params.date;
    const db = readDb();
    db.busyDates = db.busyDates.filter((d) => d !== date);
    writeDb(db);
    res.json({ busyDates: db.busyDates });
  });

  // Prevent Vite dev middleware or fallback handlers from exposing server data, source, or dotfiles
  app.use((req, res, next) => {
    let decoded: string;
    try {
      decoded = decodeURIComponent(req.path || '/');
    } catch {
      res.status(400).end();
      return;
    }
    const pathname = path.posix.normalize(decoded).toLowerCase();
    const isVitePrebundledDep = pathname.startsWith('/node_modules/.vite/');
    const hasBlockedDotSegment =
      !isVitePrebundledDep &&
      pathname
        .split('/')
        .some((seg) => seg.startsWith('.') && seg.length > 1 && seg !== '.well-known');

    if (
      pathname === '/data' ||
      pathname.startsWith('/data/') ||
      pathname === '/server.ts' ||
      pathname === '/vite.config.ts' ||
      pathname === '/tsconfig.json' ||
      pathname === '/package.json' ||
      pathname === '/package-lock.json' ||
      pathname === '/bun.lock' ||
      pathname === '/metadata.json' ||
      hasBlockedDotSegment
    ) {
      res.status(404).end();
      return;
    }
    next();
  });

  // Vite dev middleware vs production dist
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`JT Studios server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
