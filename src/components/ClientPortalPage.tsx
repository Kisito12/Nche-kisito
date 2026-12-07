import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Film,
  Image as ImageIcon,
  Lock,
  MessageSquare,
  Search,
  Send,
  ShieldCheck,
} from 'lucide-react';
import type { BookingRecord, Language } from '../types/studio';
import {
  buildDeliveryPortalHash,
  formatFCFA,
  getBookingRevisionSummary,
  getBookingStatusLabel,
  sanitizeHttpUrl,
} from '../utils/studioLogic';
import { MoMoDepositCard } from './MoMoDepositCard';

interface ClientPortalPageProps {
  bookingId: string | null;
  lang: Language;
  onSelectBookingId: (nextId: string) => void;
  onBackHome: () => void;
  onGoToBooking: () => void;
}

export function ClientPortalPage({
  bookingId,
  lang,
  onSelectBookingId,
  onBackHome,
  onGoToBooking,
}: ClientPortalPageProps) {
  const isFr = lang === 'fr';
  const [lookupInput, setLookupInput] = useState(bookingId ?? '');
  const [booking, setBooking] = useState<BookingRecord | null>(null);
  const [loading, setLoading] = useState(Boolean(bookingId));
  const [notFoundError, setNotFoundError] = useState<string | null>(null);

  const [revisionNote, setRevisionNote] = useState('');
  const [submittingRevision, setSubmittingRevision] = useState(false);
  const [revisionFeedback, setRevisionFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (bookingId) {
      setLookupInput(bookingId);
    }
  }, [bookingId]);

  const fetchBooking = useCallback(async (id: string) => {
    setLoading(true);
    setNotFoundError(null);
    try {
      const res = await fetch(`/api/bookings/${encodeURIComponent(id)}`);
      const json = (await res.json().catch(() => ({}))) as {
        booking?: BookingRecord;
        error?: string;
      };
      if (!res.ok || !json.booking) {
        setBooking(null);
        setNotFoundError(
          json.error ||
            (lang === 'fr'
              ? 'Aucune réservation trouvée avec cette référence.'
              : 'No booking found with that reference ID.')
        );
        return;
      }
      setBooking(json.booking);
    } catch {
      setNotFoundError(
        lang === 'fr'
          ? 'Impossible de charger votre portail client pour le moment.'
          : 'Could not reach JT Studios server right now.'
      );
    } finally {
      setLoading(false);
    }
  }, [lang]);

  useEffect(() => {
    if (!bookingId || !bookingId.startsWith('bk-')) {
      setBooking(null);
      setLoading(false);
      return;
    }
    fetchBooking(bookingId);

    const sse = new EventSource(`/api/bookings/${encodeURIComponent(bookingId)}/events`);
    const onUpdated = (event: MessageEvent) => {
      try {
        const payload = JSON.parse(event.data) as { booking?: BookingRecord };
        if (payload.booking) {
          setBooking(payload.booking);
          setNotFoundError(null);
        }
      } catch {
        // ignore malformed SSE event
      }
    };
    const onExpired = () => {
      setBooking(null);
      setNotFoundError(
        lang === 'fr'
          ? 'Cette demande non confirmée a expiré après 30 minutes.'
          : 'This unconfirmed session request expired after 30 minutes.'
      );
    };

    sse.addEventListener('booking:updated', onUpdated as EventListener);
    sse.addEventListener('booking:expired', onExpired);
    return () => {
      sse.removeEventListener('booking:updated', onUpdated as EventListener);
      sse.removeEventListener('booking:expired', onExpired);
      sse.close();
    };
  }, [bookingId, fetchBooking, lang]);

  const handleLookupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = lookupInput.trim().toLowerCase();
    if (!cleaned.startsWith('bk-')) {
      setNotFoundError(
        isFr
          ? 'Saisissez un code de réservation valide commençant par bk-.'
          : 'Please enter a valid booking ID starting with bk-.'
      );
      return;
    }
    onSelectBookingId(cleaned);
  };

  const handleSubmitRevision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!booking) return;
    const trimmed = revisionNote.trim();
    if (trimmed.length < 3) {
      setRevisionFeedback({
        type: 'error',
        text: isFr
          ? 'Décrivez vos modifications souhaitées (au moins 3 caractères).'
          : 'Describe your requested changes (at least 3 characters).',
      });
      return;
    }

    setSubmittingRevision(true);
    setRevisionFeedback(null);
    try {
      const res = await fetch(`/api/bookings/${encodeURIComponent(booking.id)}/revisions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note: trimmed }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        booking?: BookingRecord;
        error?: string;
      };
      if (!res.ok || !json.booking) {
        setRevisionFeedback({
          type: 'error',
          text:
            json.error ||
            (isFr ? 'Impossible d’envoyer la révision.' : 'Failed to submit revision request.'),
        });
        return;
      }
      setBooking(json.booking);
      setRevisionNote('');
      setRevisionFeedback({
        type: 'success',
        text: isFr
          ? 'Votre demande de révision a été envoyée à l’équipe JT Studios.'
          : 'Your revision request has been sent to JT Studios.',
      });
    } catch {
      setRevisionFeedback({
        type: 'error',
        text: isFr ? 'Erreur réseau.' : 'Network error submitting revision.',
      });
    } finally {
      setSubmittingRevision(false);
    }
  };

  const deliverables = booking?.deliverables ?? [];
  const draftDeliverables = deliverables.filter((d) => d.stage === 'draft');
  const finalDeliverables = deliverables.filter((d) => d.stage === 'final');
  const finalsUnlocked = Boolean(
    booking &&
      (booking.finalUnlocked || booking.status === 'delivered') &&
      (booking.depositAmount <= 0 || booking.depositPayment?.status === 'verified')
  );
  const revisionSummary = booking
    ? getBookingRevisionSummary(booking)
    : { used: 0, max: 2, remaining: 2, canRequest: true };

  return (
    <div
      data-testid="client-delivery-portal"
      className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--accent)]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{isFr ? 'Retour à l’accueil' : 'Back to Home'}</span>
        </button>

        {booking && (
          <span className="font-mono text-xs text-[var(--text-muted)]">
            {buildDeliveryPortalHash(booking.id)}
          </span>
        )}
      </div>

      {/* Header & Lookup Bar */}
      <header className="mt-6 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-6">
        <div className="max-w-xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
            {isFr ? 'Espace Client JT Studios' : 'JT Studios Client Portal'}
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold text-[var(--text-primary)] sm:text-4xl">
            {isFr ? 'Acompte, Aperçus & Livraison' : 'Deposit, Proofs & Delivery'}
          </h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            {isFr
              ? 'Suivez votre confirmation en direct, consultez le statut de votre acompte Mobile Money, vérifiez les maquettes et demandez vos retouches incluses.'
              : 'Track your live booking confirmation, check your 50% Mobile Money deposit status, review watermarked drafts, and request included revisions.'}
          </p>
        </div>

        <form onSubmit={handleLookupSubmit} className="flex w-full max-w-xs gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={lookupInput}
              onChange={(e) => setLookupInput(e.target.value)}
              aria-label={isFr ? 'Référence de réservation' : 'Booking reference ID'}
              placeholder="bk-xxxxxxxx"
              className="h-10 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-8 pr-3 font-mono text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="h-10 shrink-0 rounded-[var(--radius-btn)] bg-[var(--accent)] px-4 text-xs font-bold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
          >
            {isFr ? 'Ouvrir' : 'Open'}
          </button>
        </form>
      </header>

      {loading ? (
        <div className="mt-8 rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-secondary)]">
          {isFr ? 'Chargement de votre espace projet...' : 'Loading your client portal...'}
        </div>
      ) : notFoundError || !booking ? (
        <div className="mt-8 space-y-4 rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center">
          <p className="font-display text-lg font-bold text-[var(--text-primary)]">
            {notFoundError ||
              (isFr
                ? 'Saisissez votre référence de réservation pour accéder à votre espace.'
                : 'Enter your booking reference ID to open your client portal.')}
          </p>
          <p className="mx-auto max-w-md text-xs text-[var(--text-secondary)]">
            {isFr
              ? 'Votre lien personnel ressemble à #delivery/bk-xxxxxxxx et s’affiche juste après l’envoi de votre réservation.'
              : 'Your personal link looks like #delivery/bk-xxxxxxxx and appears immediately after submitting a booking.'}
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onGoToBooking}
              className="inline-flex h-10 items-center rounded-[var(--radius-btn)] bg-[var(--accent)] px-5 text-xs font-bold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
            >
              {isFr ? 'Nouvelle réservation' : 'Book a Session'}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          {/* Booking Summary Card */}
          <section className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
              <div>
                <p className="font-mono text-xs text-[var(--text-muted)]">#{booking.id}</p>
                <h2 className="mt-1 font-display text-2xl font-bold text-[var(--text-primary)]">
                  {booking.name}
                </h2>
                <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
                  {booking.serviceLabel}
                  {booking.packageName ? ` — ${booking.packageName}` : ''}
                </p>
              </div>

              <div className="flex flex-col items-end gap-1.5">
                <span
                  data-testid="portal-booking-status"
                  className={`inline-flex items-center gap-1.5 rounded-[var(--radius-btn)] border px-3 py-1 text-xs font-bold ${
                    booking.status === 'pending'
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--status-ok)] bg-[var(--bg-elevated)] text-[var(--status-ok)]'
                  }`}
                >
                  {booking.status === 'pending' ? (
                    <Clock className="h-3.5 w-3.5" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  )}
                  <span>{getBookingStatusLabel(booking.status, lang)}</span>
                </span>
                <span className="font-mono text-xs text-[var(--text-secondary)] tabular-nums">
                  {booking.date}
                  {booking.preferredTime ? ` · ${booking.preferredTime}` : ''}
                </span>
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div className="rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {booking.agreedPrice
                    ? isFr
                      ? 'Tarif convenu'
                      : 'Agreed Price'
                    : isFr
                      ? 'Montant estimé'
                      : 'Session Total'}
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-[var(--accent)] tabular-nums">
                  {booking.agreedPrice || booking.estimatedTotal > 0
                    ? `${booking.isFromPrice && !booking.agreedPrice ? (isFr ? 'Dès ' : 'From ') : ''}${formatFCFA(
                        booking.agreedPrice ?? booking.estimatedTotal,
                        lang
                      )}`
                    : isFr
                      ? 'À confirmer'
                      : 'Quote with studio'}
                </p>
              </div>

              <div className="rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {isFr ? 'Révisions incluses' : 'Included Revisions'}
                </p>
                <p
                  data-testid="portal-revision-counter"
                  className="mt-1 font-mono text-lg font-bold text-[var(--text-primary)] tabular-nums"
                >
                  {revisionSummary.used} / {revisionSummary.max}
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                  {revisionSummary.remaining}{' '}
                  {isFr ? 'retouche(s) restante(s)' : 'round(s) remaining'}
                </p>
              </div>

              <div className="rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {isFr ? 'Note du studio' : 'Studio Message'}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-primary)]">
                  {booking.adminNote ||
                    (isFr
                      ? 'En attente de confirmation ou de mise à jour par Jacquino & Kisito.'
                      : 'Awaiting live confirmation or updates from Jacquino & Kisito.')}
                </p>
              </div>
            </div>
          </section>

          {/* 50% MTN MoMo / Orange Money Deposit Tracker */}
          <MoMoDepositCard booking={booking} lang={lang} onBookingUpdated={setBooking} />

          {/* Deliverables & Draft Proofs */}
          <section
            data-testid="portal-deliverables-section"
            className="space-y-5 rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                  {isFr ? 'Aperçus & Fichiers Finaux' : 'Proofs & Final Deliverables'}
                </h2>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  {isFr
                    ? 'Les maquettes d’aperçu portent un filigrane de protection jusqu’au déblocage final.'
                    : 'Draft proofs display a review watermark until final deliverables are unlocked.'}
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-[var(--radius-btn)] border px-3 py-1 text-xs font-semibold ${
                  finalsUnlocked
                    ? 'border-[var(--status-ok)] bg-[var(--bg-elevated)] text-[var(--status-ok)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                }`}
              >
                {finalsUnlocked ? (
                  <>
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>{isFr ? 'Finaux débloqués' : 'Finals Unlocked'}</span>
                  </>
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5" />
                    <span>{isFr ? 'Finaux verrouillés' : 'Finals Locked'}</span>
                  </>
                )}
              </span>
            </div>

            {deliverables.length === 0 ? (
              <div className="rounded-[var(--radius-btn)] border border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-8 text-center">
                <p className="text-sm font-medium text-[var(--text-secondary)]">
                  {isFr
                    ? 'Aucun aperçu ni fichier final publié pour le moment.'
                    : 'No draft proofs or final files have been uploaded yet.'}
                </p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  {isFr
                    ? 'Dès que JT Studios ajoute vos aperçus, ils apparaîtront ici automatiquement.'
                    : 'As soon as JT Studios attaches proofs or links, they will appear here live.'}
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {draftDeliverables.length > 0 && (
                  <div>
                    <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                      {isFr
                        ? `Aperçus / Maquettes (${draftDeliverables.length})`
                        : `Draft Proofs for Review (${draftDeliverables.length})`}
                    </h3>
                    <div className="mt-3 grid gap-4 sm:grid-cols-2">
                      {draftDeliverables.map((item) => {
                        const safeUrl =
                          item.url.startsWith('/uploads/') || item.url.startsWith('/assets/')
                            ? item.url
                            : sanitizeHttpUrl(item.url);
                        return (
                          <article
                            key={item.id}
                            data-testid={`portal-deliverable-${item.id}`}
                            className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
                          >
                            {item.kind === 'image' && safeUrl && (
                              <div className="relative aspect-[4/3] w-full overflow-hidden bg-black">
                                <img
                                  src={safeUrl}
                                  alt={item.title}
                                  className="h-full w-full object-cover"
                                />
                                <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/20">
                                  <span className="-rotate-12 border border-white/40 bg-black/45 px-3 py-1 font-mono text-xs font-bold tracking-[0.2em] text-white/85">
                                    JT STUDIOS PROOF
                                  </span>
                                </div>
                              </div>
                            )}
                            {item.kind === 'video' && safeUrl && (
                              <div className="relative aspect-[4/3] w-full overflow-hidden bg-black">
                                <video
                                  src={safeUrl}
                                  controls
                                  controlsList="nodownload"
                                  className="h-full w-full object-cover"
                                />
                                <span className="pointer-events-none absolute left-3 top-3 rounded bg-black/70 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                                  DRAFT PROOF
                                </span>
                              </div>
                            )}
                            <div className="flex items-center justify-between gap-3 p-4">
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                                  {item.kind === 'video' ? (
                                    <Film className="h-3.5 w-3.5 text-[var(--accent)]" />
                                  ) : item.kind === 'image' ? (
                                    <ImageIcon className="h-3.5 w-3.5 text-[var(--accent)]" />
                                  ) : (
                                    <ExternalLink className="h-3.5 w-3.5 text-[var(--accent)]" />
                                  )}
                                  <span className="truncate">{item.title}</span>
                                </div>
                                <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                                  {new Date(item.createdAt).toLocaleDateString()}
                                </p>
                              </div>
                              {item.kind === 'link' && safeUrl && (
                                <a
                                  href={safeUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex h-8 shrink-0 items-center gap-1 rounded-[var(--radius-btn)] border border-[var(--accent)] px-3 text-xs font-bold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-contrast)]"
                                >
                                  <span>{isFr ? 'Aperçu' : 'Open Proof'}</span>
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </div>
                )}

                {finalDeliverables.length > 0 && (
                  <div>
                    <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--status-ok)]">
                      {isFr
                        ? `Livrables Finaux (${finalDeliverables.length})`
                        : `Final Deliverables (${finalDeliverables.length})`}
                    </h3>
                    {!finalsUnlocked ? (
                      <div className="mt-3 flex items-start gap-3 rounded-[var(--radius-btn)] border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-4 text-xs">
                        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                        <div>
                          <p className="font-semibold text-[var(--text-primary)]">
                            {isFr
                              ? `${finalDeliverables.length} fichier(s) final(aux) prêt(s) mais verrouillé(s)`
                              : `${finalDeliverables.length} final deliverable(s) uploaded and awaiting unlock`}
                          </p>
                          <p className="mt-1 text-[var(--text-secondary)]">
                            {isFr
                              ? 'Les téléchargements haute résolution se débloquent automatiquement dès validation du paiement et confirmation par JT Studios.'
                              : 'Full-resolution downloads unlock once your Mobile Money deposit is verified and JT Studios unlocks final delivery.'}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-3 grid gap-4 sm:grid-cols-2">
                        {finalDeliverables.map((item) => {
                          const safeUrl =
                            item.url.startsWith('/uploads/') || item.url.startsWith('/assets/')
                              ? item.url
                              : sanitizeHttpUrl(item.url);
                          return (
                            <article
                              key={item.id}
                              data-testid={`portal-final-${item.id}`}
                              className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--status-ok)]/50 bg-[var(--bg-elevated)]"
                            >
                              {item.kind === 'image' && safeUrl && (
                                <div className="aspect-[4/3] w-full overflow-hidden bg-black">
                                  <img
                                    src={safeUrl}
                                    alt={item.title}
                                    className="h-full w-full object-cover"
                                  />
                                </div>
                              )}
                              {item.kind === 'video' && safeUrl && (
                                <div className="aspect-[4/3] w-full overflow-hidden bg-black">
                                  <video
                                    src={safeUrl}
                                    controls
                                    className="h-full w-full object-cover"
                                  />
                                </div>
                              )}
                              <div className="flex items-center justify-between gap-3 p-4">
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-bold text-[var(--text-primary)]">
                                    {item.title}
                                  </p>
                                  <p className="mt-0.5 font-mono text-[11px] text-[var(--status-ok)]">
                                    {isFr ? 'Prêt à télécharger' : 'Ready for download'}
                                  </p>
                                </div>
                                {safeUrl && (
                                  <a
                                    href={safeUrl}
                                    download={item.kind !== 'link'}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[var(--radius-btn)] bg-[var(--status-ok)] px-3 text-xs font-bold text-black hover:opacity-90"
                                  >
                                    {item.kind === 'link' ? (
                                      <ExternalLink className="h-3.5 w-3.5" />
                                    ) : (
                                      <Download className="h-3.5 w-3.5" />
                                    )}
                                    <span>{isFr ? 'Télécharger' : 'Download'}</span>
                                  </a>
                                )}
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Revisions Section */}
          <section
            data-testid="portal-revisions-section"
            className="space-y-4 rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-[var(--accent)]" />
                <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                  {isFr ? 'Demandes de Révisions' : 'Revision Requests'}
                </h2>
              </div>
              <span className="font-mono text-xs font-semibold text-[var(--accent)] tabular-nums">
                {revisionSummary.used} / {revisionSummary.max}{' '}
                {isFr ? 'utilisée(s)' : 'rounds used'}
              </span>
            </div>

            {Array.isArray(booking.revisions) && booking.revisions.length > 0 && (
              <div className="space-y-2.5" data-testid="portal-revisions-list">
                {booking.revisions.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-bold text-[var(--accent)]">
                        {isFr ? `Tour #${rev.round}` : `Round #${rev.round}`}
                      </span>
                      <span
                        className={`rounded-[var(--radius-btn)] border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                          rev.resolved
                            ? 'border-[var(--status-ok)] text-[var(--status-ok)]'
                            : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                        }`}
                      >
                        {rev.resolved
                          ? isFr
                            ? 'Corrigé'
                            : 'Resolved'
                          : isFr
                            ? 'En cours'
                            : 'Pending Studio Edit'}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-[var(--text-primary)]">{rev.note}</p>
                    <p className="mt-1 font-mono text-[10px] text-[var(--text-muted)]">
                      {new Date(rev.createdAt).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {revisionSummary.canRequest ? (
              <form onSubmit={handleSubmitRevision} className="space-y-3">
                <div>
                  <label
                    htmlFor="portal-revision-note"
                    className="block text-xs font-semibold text-[var(--text-secondary)]"
                  >
                    {isFr
                      ? `Demander le tour de révision #${revisionSummary.used + 1}`
                      : `Submit Revision Round #${revisionSummary.used + 1}`}
                  </label>
                  <textarea
                    id="portal-revision-note"
                    data-testid="portal-revision-note-input"
                    rows={3}
                    value={revisionNote}
                    onChange={(e) => setRevisionNote(e.target.value)}
                    placeholder={
                      isFr
                        ? 'Précisez les ajustements souhaités (couleurs, texte, cadrage, musique...)'
                        : 'Specify requested adjustments (colors, typography, crop, pacing...)'
                    }
                    className="mt-1.5 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                {revisionFeedback && (
                  <p
                    role={revisionFeedback.type === 'error' ? 'alert' : 'status'}
                    className={`text-xs font-medium ${
                      revisionFeedback.type === 'error'
                        ? 'text-[var(--status-err)]'
                        : 'text-[var(--status-ok)]'
                    }`}
                  >
                    {revisionFeedback.text}
                  </p>
                )}

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={submittingRevision}
                    data-testid="portal-submit-revision-btn"
                    className="reactive-btn inline-flex h-10 items-center gap-2 rounded-[var(--radius-btn)] bg-[var(--accent)] px-5 text-xs font-bold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>
                      {submittingRevision
                        ? isFr
                          ? 'Envoi...'
                          : 'Sending...'
                        : isFr
                          ? 'Envoyer la demande de révision'
                          : 'Send Revision Request'}
                    </span>
                  </button>
                </div>
              </form>
            ) : (
              <div className="rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 text-xs text-[var(--text-secondary)]">
                {isFr
                  ? `Vous avez utilisé vos ${revisionSummary.max} tours de révision inclus. Contactez JT Studios sur WhatsApp pour toute retouche supplémentaire.`
                  : `All ${revisionSummary.max} included revision rounds have been used. Reach out to JT Studios on WhatsApp if additional edits are needed.`}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
