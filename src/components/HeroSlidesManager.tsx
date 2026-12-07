import { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  ImagePlus,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type { HeroSlideConfig, MediaItem } from '../types/studio';
import { moveHeroSlide, sanitizeHttpUrl } from '../utils/studioLogic';

interface HeroSlidesManagerProps {
  slides: HeroSlideConfig[];
  libraryMedia: MediaItem[];
  onChangeSlides: (nextSlides: HeroSlideConfig[]) => boolean;
  onResetSlides: () => void;
  onPreviewHome: () => void;
}

const FOCAL_OPTIONS = [
  { value: '50% 20%', label: 'Upper / Portraits' },
  { value: '50% 50%', label: 'Center' },
  { value: '50% 78%', label: 'Lower / Foreground' },
];

async function readImageFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('Empty image data.'));
        return;
      }
      const img = new Image();
      img.onload = () => {
        const maxWidth = 1440;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.onerror = () => resolve(result);
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export function HeroSlidesManager({
  slides,
  libraryMedia,
  onChangeSlides,
  onResetSlides,
  onPreviewHome,
}: HeroSlidesManagerProps) {
  const [newSrc, setNewSrc] = useState('');
  const [newLabelEn, setNewLabelEn] = useState('');
  const [newLabelFr, setNewLabelFr] = useState('');
  const [newFocal, setNewFocal] = useState('50% 50%');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const visibleCount = useMemo(
    () => slides.filter((s) => s.enabled !== false).length,
    [slides]
  );

  const libraryPhotos = useMemo(
    () => libraryMedia.filter((m) => m.kind === 'image' && m.url),
    [libraryMedia]
  );

  const existingSrcSet = useMemo(() => new Set(slides.map((s) => s.src)), [slides]);

  const commitSlides = (next: HeroSlideConfig[], message: string) => {
    const saved = onChangeSlides(next);
    if (!saved) {
      setFeedback({
        type: 'err',
        text: 'Slides updated for this session, but browser storage is full for oversized images.',
      });
      return;
    }
    setFeedback({ type: 'ok', text: message });
  };

  const handleFilePick = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFeedback({ type: 'err', text: 'Please select an image file (JPG, PNG, or WebP).' });
      return;
    }
    setUploadingPhoto(true);
    setFeedback(null);
    try {
      const dataUrl = await readImageFileToDataUrl(file);
      const baseTitle = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      setNewSrc(dataUrl);
      if (!newLabelEn.trim()) setNewLabelEn(baseTitle || 'Studio Showcase');
      if (!newLabelFr.trim()) setNewLabelFr(baseTitle || 'Vitrine Studio');
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to process image.',
      });
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddSlide = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedSrc = newSrc.trim();
    const isLocalOrData =
      trimmedSrc.startsWith('/assets/') ||
      trimmedSrc.startsWith('/uploads/') ||
      trimmedSrc.startsWith('data:image/');
    if (!isLocalOrData && !sanitizeHttpUrl(trimmedSrc)) {
      setFeedback({
        type: 'err',
        text: 'Choose a photo from your device, pick one from the library, or enter a valid http(s):// image URL.',
      });
      return;
    }

    const labelEn = newLabelEn.trim() || `Studio Scene ${slides.length + 1}`;
    const labelFr = newLabelFr.trim() || labelEn;
    const nextSlide: HeroSlideConfig = {
      id: `hero-custom-${Date.now().toString(36)}`,
      src: trimmedSrc,
      alt: labelEn,
      labelEn,
      labelFr,
      objectPosition: newFocal,
      enabled: true,
    };

    commitSlides([nextSlide, ...slides], `"${labelEn}" added to the Home hero slideshow.`);
    setNewSrc('');
    setNewLabelEn('');
    setNewLabelFr('');
    setNewFocal('50% 50%');
  };

  const handleAddFromLibrary = (item: MediaItem) => {
    if (existingSrcSet.has(item.url)) return;
    const nextSlide: HeroSlideConfig = {
      id: `hero-lib-${item.id}-${Date.now().toString(36)}`,
      src: item.url,
      alt: item.title,
      labelEn: item.title,
      labelFr: item.titleFr || item.title,
      objectPosition: '50% 25%',
      enabled: true,
    };
    commitSlides([nextSlide, ...slides], `"${item.title}" added to the Home hero slideshow.`);
  };

  const handleMove = (index: number, direction: 'up' | 'down') => {
    const moved = moveHeroSlide(slides, index, direction);
    commitSlides(moved, 'Slide playback order updated.');
  };

  const handleToggleEnabled = (id: string) => {
    const target = slides.find((s) => s.id === id);
    if (!target) return;
    const currentlyEnabled = target.enabled !== false;
    if (currentlyEnabled && visibleCount <= 1) {
      setFeedback({
        type: 'err',
        text: 'At least one slide must stay visible on the Home page.',
      });
      return;
    }
    const next = slides.map((s) =>
      s.id === id ? { ...s, enabled: !currentlyEnabled } : s
    );
    commitSlides(
      next,
      currentlyEnabled ? `"${target.labelEn}" hidden from Home slideshow.` : `"${target.labelEn}" visible on Home slideshow.`
    );
  };

  const handleRemove = (id: string) => {
    if (slides.length <= 1) {
      setFeedback({
        type: 'err',
        text: 'Keep at least one slide in the slideshow, or click Reset Defaults.',
      });
      return;
    }
    const target = slides.find((s) => s.id === id);
    const remaining = slides.filter((s) => s.id !== id);
    const hasEnabled = remaining.some((s) => s.enabled !== false);
    const normalized = hasEnabled
      ? remaining
      : remaining.map((s, idx) => (idx === 0 ? { ...s, enabled: true } : s));
    commitSlides(normalized, `Removed "${target?.labelEn ?? 'slide'}" from Hero slideshow.`);
  };

  const handleUpdateField = (
    id: string,
    patch: Partial<Pick<HeroSlideConfig, 'labelEn' | 'labelFr' | 'objectPosition'>>
  ) => {
    const next = slides.map((s) => (s.id === id ? { ...s, ...patch } : s));
    onChangeSlides(next);
  };

  return (
    <section
      data-testid="hero-slides-manager"
      className="mt-8 rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div className="max-w-2xl">
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
            Home Hero Slideshow Manager
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Add new studio photos, pick from your Gallery, reorder sequence, or hide slides from
            the full-screen Home hero slideshow ({visibleCount} visible of {slides.length} total).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            data-testid="reset-hero-slides-btn"
            onClick={() => {
              onResetSlides();
              setFeedback({
                type: 'ok',
                text: 'Hero slideshow restored to all 10 original studio scenes.',
              });
            }}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Default Slides
          </button>
          <button
            type="button"
            onClick={onPreviewHome}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[var(--radius-btn)] bg-[var(--accent)] px-4 text-xs font-bold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
          >
            <Eye className="h-3.5 w-3.5" />
            Preview Home Slideshow
          </button>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          data-testid="hero-slides-feedback"
          className={`mt-4 flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-btn)] border px-4 py-2.5 text-xs ${
            feedback.type === 'ok'
              ? 'border-[var(--status-ok)] bg-[var(--bg-elevated)] text-[var(--status-ok)]'
              : 'border-[var(--status-err)] bg-[var(--bg-elevated)] text-[var(--status-err)]'
          }`}
        >
          <span className="flex items-center gap-2 font-medium">
            {feedback.type === 'ok' && <CheckCircle2 className="h-4 w-4 shrink-0" />}
            {feedback.text}
          </span>
          {feedback.type === 'ok' && (
            <button
              type="button"
              onClick={onPreviewHome}
              className="font-bold text-[var(--accent)] underline hover:text-[var(--accent-hover)]"
            >
              Open Home Page
            </button>
          )}
        </div>
      )}

      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        {/* Left: Add a Slide (Device Upload, URL, or Pick from Library) */}
        <div className="space-y-6 lg:col-span-5">
          <form
            onSubmit={handleAddSlide}
            className="space-y-3.5 rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5"
          >
            <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
              Add a New Hero Picture
            </h3>

            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => handleFilePick(e.target.files)}
                className="sr-only"
                aria-label="Upload picture for hero slideshow"
              />
              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-[var(--radius-btn)] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <ImagePlus className="h-4 w-4 text-[var(--accent)]" />
                <span>{uploadingPhoto ? 'Preparing image...' : 'Choose Image from Device'}</span>
              </button>
            </div>

            {newSrc && (
              <div className="overflow-hidden rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-black">
                <img
                  src={newSrc}
                  alt="Hero slide preview"
                  className="h-32 w-full object-cover"
                  style={{ objectPosition: newFocal }}
                />
              </div>
            )}

            <div>
              <label
                htmlFor="hs-src"
                className="block text-xs font-semibold text-[var(--text-secondary)]"
              >
                Or paste image URL
              </label>
              <input
                id="hs-src"
                type="text"
                value={newSrc}
                onChange={(e) => setNewSrc(e.target.value)}
                placeholder="https://... or /assets/..."
                className="mt-1 h-10 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="hs-en"
                  className="block text-xs font-semibold text-[var(--text-secondary)]"
                >
                  Caption (EN)
                </label>
                <input
                  id="hs-en"
                  type="text"
                  value={newLabelEn}
                  onChange={(e) => setNewLabelEn(e.target.value)}
                  placeholder="Luxury Portraits"
                  className="mt-1 h-10 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="hs-fr"
                  className="block text-xs font-semibold text-[var(--text-secondary)]"
                >
                  Caption (FR)
                </label>
                <input
                  id="hs-fr"
                  type="text"
                  value={newLabelFr}
                  onChange={(e) => setNewLabelFr(e.target.value)}
                  placeholder="Portraits de Luxe"
                  className="mt-1 h-10 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="hs-focal"
                className="block text-xs font-semibold text-[var(--text-secondary)]"
              >
                Crop Framing
              </label>
              <select
                id="hs-focal"
                value={newFocal}
                onChange={(e) => setNewFocal(e.target.value)}
                className="mt-1 h-10 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              >
                {FOCAL_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              data-testid="add-hero-slide-btn"
              className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-[var(--radius-btn)] bg-[var(--accent)] px-4 text-xs font-bold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
            >
              <Plus className="h-4 w-4" />
              Add Slide to Hero
            </button>
          </form>

          {/* One-Click Add From Gallery Library */}
          {libraryPhotos.length > 0 && (
            <div className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5">
              <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                Quick Add From Your Gallery ({libraryPhotos.length})
              </h3>
              <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                Click any studio photo below to place it at the start of the Hero slideshow.
              </p>
              <div className="mt-3 grid max-h-60 grid-cols-3 gap-2 overflow-y-auto pr-1">
                {libraryPhotos.map((item) => {
                  const alreadyInHero = existingSrcSet.has(item.url);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={alreadyInHero}
                      data-testid={`hero-lib-pick-${item.id}`}
                      onClick={() => handleAddFromLibrary(item)}
                      className={`group relative aspect-square overflow-hidden rounded-[var(--radius-btn)] border text-left ${
                        alreadyInHero
                          ? 'cursor-default border-[var(--status-ok)] opacity-75'
                          : 'border-[var(--border-subtle)] hover:border-[var(--accent)]'
                      }`}
                    >
                      <img
                        src={item.url}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-0 flex items-end bg-gradient-to-t from-black/80 via-black/15 to-transparent p-1.5">
                        <span className="inline-flex items-center gap-1 truncate text-[10px] font-bold text-white">
                          {alreadyInHero ? (
                            <>
                              <Check className="h-3 w-3 text-[var(--status-ok)]" />
                              In Hero
                            </>
                          ) : (
                            <>
                              <Plus className="h-3 w-3 text-[var(--accent)]" />
                              Add
                            </>
                          )}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right: Ordered Slideshow Stack */}
        <div className="space-y-3 lg:col-span-7" data-testid="hero-slides-list">
          {slides.map((slide, idx) => {
            const isVisible = slide.enabled !== false;
            return (
              <div
                key={slide.id}
                data-testid={`hero-slide-row-${idx}`}
                className={`flex flex-col gap-3 rounded-[var(--radius-card)] border p-3.5 sm:flex-row sm:items-start ${
                  isVisible
                    ? 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-page)] opacity-60'
                }`}
              >
                <div className="flex items-center gap-3 sm:pt-1">
                  <span className="w-6 shrink-0 font-mono text-xs font-bold text-[var(--accent)] tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="h-16 w-24 shrink-0 overflow-hidden rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-black">
                    <img
                      src={slide.src}
                      alt={slide.alt}
                      className="h-full w-full object-cover"
                      style={{ objectPosition: slide.objectPosition ?? '50% 50%' }}
                    />
                  </div>
                </div>

                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      value={slide.labelEn}
                      aria-label={`English caption for slide ${idx + 1}`}
                      onChange={(e) => handleUpdateField(slide.id, { labelEn: e.target.value })}
                      placeholder="English label"
                      className="h-9 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={slide.labelFr}
                      aria-label={`French caption for slide ${idx + 1}`}
                      onChange={(e) => handleUpdateField(slide.id, { labelFr: e.target.value })}
                      placeholder="French label"
                      className="h-9 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <select
                      value={slide.objectPosition ?? '50% 50%'}
                      aria-label={`Framing for slide ${idx + 1}`}
                      onChange={(e) =>
                        handleUpdateField(slide.id, { objectPosition: e.target.value })
                      }
                      className="h-8 min-w-[160px] flex-1 rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none sm:max-w-[210px]"
                    >
                      {FOCAL_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>

                    <div className="flex shrink-0 items-center justify-end gap-1.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMove(idx, 'up')}
                        aria-label={`Move ${slide.labelEn} earlier`}
                        data-testid={`hero-move-up-${idx}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-35"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === slides.length - 1}
                        onClick={() => handleMove(idx, 'down')}
                        aria-label={`Move ${slide.labelEn} later`}
                        data-testid={`hero-move-down-${idx}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-35"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleEnabled(slide.id)}
                        aria-label={
                          isVisible ? `Hide ${slide.labelEn}` : `Show ${slide.labelEn}`
                        }
                        aria-pressed={isVisible}
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-btn)] border transition-colors ${
                          isVisible
                            ? 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--status-ok)] hover:border-[var(--accent)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-[var(--accent)]'
                        }`}
                      >
                        {isVisible ? (
                          <Eye className="h-3.5 w-3.5" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemove(slide.id)}
                        aria-label={`Remove ${slide.labelEn}`}
                        data-testid={`hero-delete-${idx}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-[var(--status-err)] hover:text-[var(--status-err)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
