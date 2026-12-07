import { useEffect, useId, useRef, useState } from 'react';
import { computeBarometerMetrics } from '../utils/studioLogic';

interface DigitalBarometerCardProps {
  label: string;
  sublabel?: string;
  value: number;
  baseScaleMax: number;
  accentTone?: 'default' | 'accent' | 'alert';
  enableTrend?: boolean;
  testId?: string;
  onClick?: () => void;
}

export function DigitalBarometerCard({
  label,
  sublabel,
  value,
  baseScaleMax,
  accentTone = 'default',
  enableTrend = true,
  testId,
  onClick,
}: DigitalBarometerCardProps) {
  const gradId = useId();
  const [animatedValue, setAnimatedValue] = useState<number>(0);
  const [trend, setTrend] = useState<{ dir: 'up' | 'down' | null; delta: number }>({
    dir: null,
    delta: 0,
  });

  const currentAnimRef = useRef<number>(0);
  const prevTargetRef = useRef<number | null>(null);

  useEffect(() => {
    const prevTarget = prevTargetRef.current;
    if (enableTrend && prevTarget !== null && prevTarget !== value) {
      const diff = value - prevTarget;
      setTrend({ dir: diff > 0 ? 'up' : 'down', delta: Math.abs(diff) });
    }
    prevTargetRef.current = value;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      currentAnimRef.current = value;
      setAnimatedValue(value);
      return;
    }

    const startVal = currentAnimRef.current;
    if (Math.abs(value - startVal) < 0.001) {
      currentAnimRef.current = value;
      setAnimatedValue(value);
      return;
    }

    const startTime = performance.now();
    const duration = 680;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Smooth cubic ease-out like an instrument needle/digital cluster climbing or dropping
      const eased = 1 - Math.pow(1 - t, 3);
      const next = startVal + (value - startVal) * eased;
      currentAnimRef.current = next;
      setAnimatedValue(next);
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        currentAnimRef.current = value;
        setAnimatedValue(value);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [value]);

  useEffect(() => {
    if (!trend.dir) return;
    const timer = window.setTimeout(() => {
      setTrend({ dir: null, delta: 0 });
    }, 2600);
    return () => window.clearTimeout(timer);
  }, [trend]);

  const metrics = computeBarometerMetrics(value, baseScaleMax, 16);
  const smoothRatio =
    metrics.scaleMax > 0 ? Math.min(1, Math.max(0, animatedValue / metrics.scaleMax)) : 0;
  const smoothSegments =
    animatedValue <= 0.04
      ? 0
      : Math.max(1, Math.min(metrics.segmentsCount, Math.ceil(smoothRatio * metrics.segmentsCount)));

  // SVG semi-arc geometry (220 deg sweep, centered at 90,74 with radius 54)
  const arcRadius = 52;
  const cx = 80;
  const cy = 68;
  const startAngleDeg = -200;
  const sweepDeg = 220;
  const currentAngleDeg = startAngleDeg + sweepDeg * smoothRatio;

  const polarToCartesian = (angleDeg: number, r: number) => {
    const rad = (angleDeg * Math.PI) / 180;
    return {
      x: cx + r * Math.cos(rad),
      y: cy + r * Math.sin(rad),
    };
  };

  const startPt = polarToCartesian(startAngleDeg, arcRadius);
  const endPt = polarToCartesian(startAngleDeg + sweepDeg, arcRadius);
  const trackPath = `M ${startPt.x.toFixed(2)} ${startPt.y.toFixed(2)} A ${arcRadius} ${arcRadius} 0 1 1 ${endPt.x.toFixed(2)} ${endPt.y.toFixed(2)}`;
  const arcTotalLen = (Math.PI * arcRadius * sweepDeg) / 180;
  const dashOffset = arcTotalLen * (1 - smoothRatio);

  const needleTip = polarToCartesian(currentAngleDeg, arcRadius - 8);
  const needleTail = polarToCartesian(currentAngleDeg + 180, 10);

  const borderTone =
    trend.dir === 'up'
      ? 'border-[var(--status-ok)]'
      : trend.dir === 'down'
        ? 'border-amber-400'
        : accentTone === 'alert' && value > 0
          ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
          : accentTone === 'accent'
            ? 'border-[var(--border-strong)] bg-[var(--bg-surface)]'
            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]';

  const cardInner = (
    <div className="flex h-full flex-col justify-between">
      {/* Top Instrument Label + Acceleration Status */}
      <div className="flex items-start justify-between gap-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
          {label}
        </span>
        {trend.dir === 'up' ? (
          <span
            data-testid={testId ? `${testId}-trend` : undefined}
            className="shrink-0 font-mono text-[10px] font-bold uppercase text-[var(--status-ok)] tabular-nums"
          >
            ▲ +{trend.delta}
          </span>
        ) : trend.dir === 'down' ? (
          <span
            data-testid={testId ? `${testId}-trend` : undefined}
            className="shrink-0 font-mono text-[10px] font-bold uppercase text-[var(--status-err)] tabular-nums"
          >
            ▼ -{trend.delta}
          </span>
        ) : (
          <span className="shrink-0 font-mono text-[10px] font-semibold uppercase text-[var(--text-muted)]">
            {metrics.tier}
          </span>
        )}
      </div>

      {/* Digital Car Speedometer / Barometer Arc */}
      <div className="relative mx-auto mt-1.5 w-full max-w-[158px]">
        <svg viewBox="0 0 160 100" className="w-full overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--status-ok)" />
              <stop offset="55%" stopColor="var(--accent)" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
          </defs>

          {/* Scale Tick Marks */}
          {Array.from({ length: 11 }).map((_, idx) => {
            const frac = idx / 10;
            const ang = startAngleDeg + sweepDeg * frac;
            const pOuter = polarToCartesian(ang, arcRadius + 6);
            const pInner = polarToCartesian(ang, arcRadius + 2);
            const activeTick = smoothRatio >= frac - 0.01 && value > 0;
            return (
              <line
                key={idx}
                x1={pInner.x.toFixed(1)}
                y1={pInner.y.toFixed(1)}
                x2={pOuter.x.toFixed(1)}
                y2={pOuter.y.toFixed(1)}
                stroke={activeTick ? 'var(--accent)' : 'var(--border-subtle)'}
                strokeWidth={idx % 5 === 0 ? '2' : '1.2'}
                strokeLinecap="round"
              />
            );
          })}

          {/* Track Background Arc */}
          <path
            d={trackPath}
            fill="none"
            stroke="var(--bg-elevated)"
            strokeWidth="8"
            strokeLinecap="round"
          />

          {/* Active Accelerating Barometer Arc */}
          <path
            d={trackPath}
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={arcTotalLen}
            strokeDashoffset={dashOffset}
          />

          {/* Digital Needle Sweep */}
          <line
            x1={needleTail.x.toFixed(1)}
            y1={needleTail.y.toFixed(1)}
            x2={needleTip.x.toFixed(1)}
            y2={needleTip.y.toFixed(1)}
            stroke="var(--accent)"
            strokeWidth="2"
            strokeLinecap="round"
            opacity={value > 0 || animatedValue > 0.05 ? 0.9 : 0.35}
          />
          <circle cx={cx} cy={cy} r="3" fill="var(--accent)" opacity="0.6" />
        </svg>

        {/* Center Digital Odometer Readout */}
        <div className="pointer-events-none absolute inset-x-0 bottom-2 flex flex-col items-center">
          <span
            data-testid={testId ? `${testId}-value` : undefined}
            className={`font-mono text-2xl font-bold leading-none tabular-nums ${
              accentTone === 'accent' || (accentTone === 'alert' && value > 0)
                ? 'text-[var(--accent)]'
                : 'text-[var(--text-primary)]'
            }`}
          >
            {Math.round(animatedValue)}
          </span>
          <span className="mt-0.5 font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
            {metrics.percent}% · /{metrics.scaleMax}
          </span>
        </div>
      </div>

      {/* 16-Segment Digital LED Barometer Strip */}
      <div className="mt-2">
        <div
          className="grid grid-cols-[repeat(16,minmax(0,1fr))] gap-0.5"
          role="progressbar"
          aria-label={label}
          aria-valuenow={value}
          aria-valuemin={0}
          aria-valuemax={metrics.scaleMax}
        >
          {Array.from({ length: metrics.segmentsCount }).map((_, idx) => {
            const lit = idx < smoothSegments;
            const segColor = !lit
              ? 'bg-[var(--bg-elevated)] opacity-55'
              : idx >= 13
                ? 'bg-amber-400'
                : idx >= 7
                  ? 'bg-[var(--accent)]'
                  : 'bg-[var(--status-ok)]';
            return (
              <span
                key={idx}
                className={`h-1.5 rounded-[1px] transition-colors duration-150 ${segColor}`}
              />
            );
          })}
        </div>

        {sublabel && (
          <p className="mt-1.5 truncate text-[11px] font-medium text-[var(--text-muted)]">
            {sublabel}
          </p>
        )}
      </div>
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        data-testid={testId}
        className={`rounded-[var(--radius-card)] border p-3.5 text-left transition-colors hover:border-[var(--accent)] ${borderTone}`}
      >
        {cardInner}
      </button>
    );
  }

  return (
    <div
      data-testid={testId}
      className={`rounded-[var(--radius-card)] border p-3.5 transition-colors ${borderTone}`}
    >
      {cardInner}
    </div>
  );
}
