import { CheckCircle2, Clock, CreditCard, MessageCircle } from 'lucide-react';
import type { BookingRecord, Language } from '../types/studio';
import {
  buildDepositWhatsAppUrl,
  formatFCFA,
  getStudioMoMoInstructions,
} from '../utils/studioLogic';

interface MoMoDepositCardProps {
  booking: BookingRecord;
  lang: Language;
  onBookingUpdated?: (updated: BookingRecord) => void;
}

export function MoMoDepositCard({ booking, lang }: MoMoDepositCardProps) {
  const isFr = lang === 'fr';
  const info = getStudioMoMoInstructions(lang);
  const payment = booking.depositPayment ?? { status: 'unpaid' };

  const depositDue =
    booking.depositAmount > 0
      ? booking.depositAmount
      : Math.round((booking.agreedPrice ?? booking.estimatedTotal) / 2);

  if (depositDue <= 0) {
    return null;
  }

  const isVerified = payment.status === 'verified';

  const statusBadgeText = isVerified
    ? isFr
      ? 'Acompte vérifié'
      : 'Deposit Verified'
    : isFr
      ? 'Acompte 50 % en attente'
      : '50% Deposit Pending';

  const whatsAppUrl = buildDepositWhatsAppUrl(booking, depositDue, lang);

  return (
    <div
      data-testid="momo-deposit-panel"
      className="space-y-3.5 rounded-[var(--radius-card)] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 text-xs"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex items-start gap-2.5">
          <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
          <div>
            <p className="font-display text-sm font-bold text-[var(--text-primary)]">
              {isFr
                ? 'Acompte de réservation 50 % · MTN MoMo / Orange Money'
                : '50% Booking Deposit · MTN MoMo / Orange Money'}
            </p>
            <p className="mt-0.5 font-mono text-sm font-bold text-[var(--accent)] tabular-nums">
              {formatFCFA(depositDue, lang)}
            </p>
          </div>
        </div>

        <span
          data-testid="momo-deposit-status"
          className={`inline-flex items-center gap-1 rounded-[var(--radius-btn)] border px-2.5 py-1 text-[11px] font-bold ${
            isVerified
              ? 'border-[var(--status-ok)] bg-[var(--bg-elevated)] text-[var(--status-ok)]'
              : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
          }`}
        >
          {isVerified ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
          <span>{statusBadgeText}</span>
        </span>
      </div>

      {/* Studio Mobile Money Numbers */}
      <div className="grid gap-2.5 sm:grid-cols-2">
        <div className="rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
          <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#FACC15]">
            MTN Mobile Money
          </p>
          <p className="mt-1 font-mono text-sm font-bold text-[var(--text-primary)] tabular-nums">
            {info.mtnNumber}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">{info.accountHolder}</p>
        </div>
        <div className="rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
          <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#FB923C]">
            Orange Money
          </p>
          <p className="mt-1 font-mono text-sm font-bold text-[var(--text-primary)] tabular-nums">
            {info.orangeNumber}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">{info.accountHolder}</p>
        </div>
      </div>

      {isVerified ? (
        <div className="space-y-1.5 rounded-[var(--radius-btn)] border border-[var(--status-ok)] bg-[var(--bg-elevated)] p-3">
          <p className="font-semibold text-[var(--status-ok)]">
            {isFr
              ? 'Votre acompte de 50 % a été vérifié et confirmé par JT Studios.'
              : 'Your 50% booking deposit has been verified by JT Studios.'}
          </p>
          {payment.verifiedAt && (
            <p className="font-mono text-[11px] text-[var(--text-secondary)]">
              {isFr ? 'Vérifié le' : 'Verified on'} {new Date(payment.verifiedAt).toLocaleDateString()}
            </p>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
          <p className="max-w-md text-[11px] leading-relaxed text-[var(--text-secondary)]">
            {info.note}
          </p>
          <a
            href={whatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="momo-whatsapp-btn"
            className="reactive-btn inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[var(--radius-btn)] bg-[#25D366] px-4 text-xs font-bold text-black hover:opacity-90"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>
              {isFr ? 'Confirmer sur WhatsApp' : 'Confirm Payment on WhatsApp'}
            </span>
          </a>
        </div>
      )}
    </div>
  );
}
