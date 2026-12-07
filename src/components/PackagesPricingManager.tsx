import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Languages,
  Percent,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Tag,
  Trash2,
} from 'lucide-react';
import type {
  PackageCatalogOverrides,
  PackageCategoryKey,
  PackagePlanConfig,
} from '../types/studio';
import {
  CUSTOM_SERVICE_BASE_PRICES,
  PACKAGE_CATEGORIES,
  applyCategoryPromotion,
  clearCategoryPromotion,
  formatFCFA,
  getEffectivePlanPrice,
  getLocalizedPackageCategory,
} from '../utils/studioLogic';

interface PackagesPricingManagerProps {
  token: string;
  packageOverrides: PackageCatalogOverrides;
  onOverridesUpdated: (next: PackageCatalogOverrides) => Promise<void> | void;
  onPreviewPackages: () => void;
}

const CATEGORY_KEYS: PackageCategoryKey[] = ['photo', 'event', 'birthday', 'marriage', 'design'];

const CATEGORY_LABELS: Record<PackageCategoryKey, string> = {
  photo: 'Photo shoot',
  event: 'Event coverage',
  birthday: 'Birthday coverage',
  marriage: 'Marriage coverage',
  design: 'Design & Web',
};

export function PackagesPricingManager({
  token,
  packageOverrides,
  onOverridesUpdated,
  onPreviewPackages,
}: PackagesPricingManagerProps) {
  const [draft, setDraft] = useState<PackageCatalogOverrides>(() =>
    structuredClone(packageOverrides ?? {})
  );
  const [selectedCat, setSelectedCat] = useState<PackageCategoryKey>('design');
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Seasonal promo bar state
  const [promoLabel, setPromoLabel] = useState('Christmas Promo');
  const [promoLabelFr, setPromoLabelFr] = useState('Promo de Noël');
  const [promoDiscount, setPromoDiscount] = useState('20');
  const [openFrPlanIds, setOpenFrPlanIds] = useState<Record<string, boolean>>({});

  // New package builder state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newNameFr, setNewNameFr] = useState('');
  const [newTag, setNewTag] = useState('');
  const [newTagFr, setNewTagFr] = useState('');
  const [newPrice, setNewPrice] = useState('25000');
  const [newPromoPrice, setNewPromoPrice] = useState('');
  const [newPromoLabel, setNewPromoLabel] = useState('');
  const [newPromoLabelFr, setNewPromoLabelFr] = useState('');
  const [newDeliveryTime, setNewDeliveryTime] = useState('From 1 week and above (7+ business days)');
  const [newDeliveryTimeFr, setNewDeliveryTimeFr] = useState(
    'À partir d’une semaine et plus (7+ jours ouvrables)'
  );
  const [newBlurb, setNewBlurb] = useState('');
  const [newBlurbFr, setNewBlurbFr] = useState('');
  const [newItemsText, setNewItemsText] = useState('');
  const [newItemsFrText, setNewItemsFrText] = useState('');

  useEffect(() => {
    if (!isDirty) {
      setDraft(structuredClone(packageOverrides ?? {}));
    }
  }, [packageOverrides, isDirty]);

  const activeCategory = getLocalizedPackageCategory(selectedCat, 'en', draft, true);

  const persistOverrides = async (
    nextOverrides: PackageCatalogOverrides,
    successMessage: string
  ) => {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/packages', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ packageOverrides: nextOverrides }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        packageOverrides?: PackageCatalogOverrides;
        error?: string;
      };
      if (!res.ok) {
        setFeedback({ type: 'error', text: json.error || 'Could not save package changes.' });
        return;
      }
      const saved = json.packageOverrides ?? nextOverrides;
      setDraft(structuredClone(saved));
      setIsDirty(false);
      await onOverridesUpdated(saved);
      setFeedback({ type: 'success', text: successMessage });
    } catch {
      setFeedback({ type: 'error', text: 'Network error while saving packages.' });
    } finally {
      setSaving(false);
    }
  };

  const updateDefaultPlanField = (
    planId: string,
    patch: Partial<{
      name: string;
      nameFr: string;
      tag: string;
      tagFr: string;
      price: number;
      promoPrice: number | null;
      promoLabel: string;
      promoLabelFr: string;
      deliveryTime: string;
      deliveryTimeFr: string;
      blurb: string;
      blurbFr: string;
      items: string[];
      itemsFr: string[];
      hidden: boolean;
    }>
  ) => {
    setIsDirty(true);
    setFeedback(null);
    setDraft((prev) => {
      const next = structuredClone(prev);
      const catOv = { ...(next[selectedCat] ?? {}) };
      const plansOv = { ...(catOv.plans ?? {}) };
      plansOv[planId] = { ...(plansOv[planId] ?? {}), ...patch };
      catOv.plans = plansOv;
      next[selectedCat] = catOv;
      return next;
    });
  };

  const updateCustomPlanField = (planId: string, patch: Partial<PackagePlanConfig>) => {
    setIsDirty(true);
    setFeedback(null);
    setDraft((prev) => {
      const next = structuredClone(prev);
      const catOv = { ...(next[selectedCat] ?? {}) };
      catOv.customPlans = (catOv.customPlans ?? []).map((cp) =>
        cp.id === planId ? { ...cp, ...patch } : cp
      );
      next[selectedCat] = catOv;
      return next;
    });
  };

  const handleDeleteCustomPlan = async (planId: string) => {
    const next = structuredClone(draft);
    const catOv = { ...(next[selectedCat] ?? {}) };
    catOv.customPlans = (catOv.customPlans ?? []).filter((cp) => cp.id !== planId);
    next[selectedCat] = catOv;
    await persistOverrides(next, 'Removed custom package.');
  };

  const handleApplyPromo = async (scope: 'current' | 'all') => {
    const pct = Number(promoDiscount);
    if (!Number.isFinite(pct) || pct < 1 || pct > 90) {
      setFeedback({ type: 'error', text: 'Enter a promo discount between 1% and 90%.' });
      return;
    }
    const keys = scope === 'all' ? CATEGORY_KEYS : [selectedCat];
    const next = applyCategoryPromotion(draft, keys, pct, promoLabel, promoLabelFr);
    await persistOverrides(
      next,
      `Applied ${Math.round(pct)}% "${promoLabel.trim() || 'Promo'}" discount to ${
        scope === 'all' ? 'all 5 package categories' : CATEGORY_LABELS[selectedCat]
      }.`
    );
  };

  const handleClearPromo = async (scope: 'current' | 'all') => {
    const keys = scope === 'all' ? CATEGORY_KEYS : [selectedCat];
    const next = clearCategoryPromotion(draft, keys);
    await persistOverrides(
      next,
      `Cleared promotional discounts from ${
        scope === 'all' ? 'all package categories' : CATEGORY_LABELS[selectedCat]
      }.`
    );
  };

  const handleAddCustomPackage = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedPrice = Number(newPrice);
    if (!newName.trim() || !Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setFeedback({ type: 'error', text: 'Enter a package name and valid FCFA price.' });
      return;
    }
    const parsedPromo =
      newPromoPrice.trim() && Number.isFinite(Number(newPromoPrice))
        ? Math.max(0, Math.round(Number(newPromoPrice)))
        : undefined;

    const items = newItemsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    const itemsFr = newItemsFrText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const newPlan: PackagePlanConfig = {
      id: `custom-${selectedCat}-${Date.now()}`,
      name: newName.trim(),
      nameFr: newNameFr.trim() || undefined,
      tag: newTag.trim() || CATEGORY_LABELS[selectedCat],
      tagFr: newTagFr.trim() || undefined,
      price: Math.round(parsedPrice),
      promoPrice: parsedPromo,
      promoLabel: parsedPromo !== undefined ? newPromoLabel.trim() || 'Promo' : undefined,
      promoLabelFr: parsedPromo !== undefined ? newPromoLabelFr.trim() || undefined : undefined,
      deliveryTime: newDeliveryTime.trim() || undefined,
      deliveryTimeFr: newDeliveryTimeFr.trim() || undefined,
      blurb: newBlurb.trim() || undefined,
      blurbFr: newBlurbFr.trim() || undefined,
      items:
        items.length > 0
          ? items
          : [`${newName.trim()} tailored deliverable`, newDeliveryTime.trim() || 'Standard delivery'],
      itemsFr: itemsFr.length > 0 ? itemsFr : undefined,
      isCustom: true,
      hidden: false,
    };

    const next = structuredClone(draft);
    const catOv = { ...(next[selectedCat] ?? {}) };
    catOv.customPlans = [...(catOv.customPlans ?? []), newPlan];
    next[selectedCat] = catOv;

    await persistOverrides(next, `Added new package "${newPlan.name}" to ${CATEGORY_LABELS[selectedCat]}.`);
    setNewName('');
    setNewNameFr('');
    setNewTag('');
    setNewTagFr('');
    setNewPrice('25000');
    setNewPromoPrice('');
    setNewPromoLabel('');
    setNewPromoLabelFr('');
    setNewBlurb('');
    setNewBlurbFr('');
    setNewItemsText('');
    setNewItemsFrText('');
    setShowAddForm(false);
  };

  const handleResetPackages = async (categoryKey?: PackageCategoryKey) => {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/packages/reset', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(categoryKey ? { categoryKey } : {}),
      });
      if (!res.ok) {
        setFeedback({ type: 'error', text: 'Failed to reset package pricing.' });
        return;
      }
      const json = (await res.json()) as { packageOverrides?: PackageCatalogOverrides };
      const resetState = json.packageOverrides ?? {};
      setDraft(structuredClone(resetState));
      setIsDirty(false);
      await onOverridesUpdated(resetState);
      setFeedback({
        type: 'success',
        text: categoryKey
          ? `Restored default pricing for ${CATEGORY_LABELS[categoryKey]}.`
          : 'Restored default pricing and packages across all categories.',
      });
    } finally {
      setSaving(false);
    }
  };

  const defaultIds = new Set(PACKAGE_CATEGORIES[selectedCat].plans.map((p) => p.id));

  return (
    <div className="mt-8 space-y-6">
      {/* Header & Global Save / Preview Controls */}
      <section className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
          <div className="max-w-2xl">
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
              Packages, Dynamic Pricing &amp; Seasonal Promotions
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)] sm:text-sm">
              Raise prices when demand grows, launch festival or Christmas discounts across any
              category, adjust delivery timelines, or add new packages live to the public Packages
              page.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onPreviewPackages}
              className="inline-flex h-10 items-center gap-1.5 rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <Eye className="h-4 w-4" />
              Preview Public Packages
            </button>
            <button
              type="button"
              data-testid="save-packages-btn"
              disabled={saving}
              onClick={() =>
                persistOverrides(draft, 'Saved all package prices, promotions, and timelines.')
              }
              className={`inline-flex h-10 items-center gap-1.5 rounded-[var(--radius-btn)] px-4 text-xs font-bold transition-colors disabled:opacity-60 ${
                isDirty
                  ? 'bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]'
                  : 'border border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-contrast)]'
              }`}
            >
              <Save className="h-4 w-4" />
              <span>{saving ? 'Saving...' : isDirty ? 'Save All Changes *' : 'Save Changes'}</span>
            </button>
          </div>
        </div>

        {/* Category Selector */}
        <div className="mt-4 flex flex-wrap gap-2">
          {CATEGORY_KEYS.map((catKey) => {
            const active = selectedCat === catKey;
            const hasPromo = Boolean(draft?.[catKey]?.categoryPromoLabel);
            return (
              <button
                key={catKey}
                type="button"
                data-testid={`pkg-mgr-cat-${catKey}`}
                onClick={() => setSelectedCat(catKey)}
                className={`inline-flex items-center gap-1.5 rounded-[var(--radius-btn)] border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>{CATEGORY_LABELS[catKey]}</span>
                {hasPromo && (
                  <span className="font-mono text-[10px] uppercase opacity-90">· Promo</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Seasonal / Festival Promo Toolbar */}
        <div className="mt-5 rounded-[var(--radius-card)] border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[var(--accent)]" />
            <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
              Seasonal / Festival Promotion (Christmas, Holiday, Flash Sale)
            </h3>
          </div>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Automatically calculate discounted promo prices while keeping original prices visible
            with strikethrough on the public site.
          </p>

          <div className="mt-3 grid gap-3 sm:grid-cols-12">
            <div className="sm:col-span-3">
              <label
                htmlFor="promo-label-input"
                className="block text-[11px] font-semibold text-[var(--text-secondary)]"
              >
                Promo Label (EN)
              </label>
              <input
                id="promo-label-input"
                data-testid="promo-label-input"
                type="text"
                value={promoLabel}
                onChange={(e) => setPromoLabel(e.target.value)}
                placeholder="e.g. Christmas Promo"
                className="mt-1 h-9 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-3">
              <label
                htmlFor="promo-label-fr-input"
                className="block text-[11px] font-semibold text-[var(--text-secondary)]"
              >
                Promo Label (FR)
              </label>
              <input
                id="promo-label-fr-input"
                data-testid="promo-label-fr-input"
                type="text"
                value={promoLabelFr}
                onChange={(e) => setPromoLabelFr(e.target.value)}
                placeholder="ex. Promo de Noël"
                className="mt-1 h-9 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="promo-pct-input"
                className="block text-[11px] font-semibold text-[var(--text-secondary)]"
              >
                Discount %
              </label>
              <div className="relative mt-1">
                <input
                  id="promo-pct-input"
                  data-testid="promo-pct-input"
                  type="number"
                  min={1}
                  max={90}
                  value={promoDiscount}
                  onChange={(e) => setPromoDiscount(e.target.value)}
                  className="h-9 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-3 pr-7 font-mono text-xs text-[var(--text-primary)] tabular-nums focus:border-[var(--accent)] focus:outline-none"
                />
                <Percent className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
              </div>
            </div>

            <div className="flex flex-wrap items-end gap-2 sm:col-span-4">
              <button
                type="button"
                data-testid="apply-promo-cat-btn"
                disabled={saving}
                onClick={() => handleApplyPromo('current')}
                className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-btn)] bg-[var(--accent)] px-3 text-xs font-bold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
              >
                <Tag className="h-3.5 w-3.5" />
                Apply to {CATEGORY_LABELS[selectedCat]}
              </button>
              <button
                type="button"
                data-testid="apply-promo-all-btn"
                disabled={saving}
                onClick={() => handleApplyPromo('all')}
                className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-btn)] border border-[var(--accent)] bg-[var(--accent-soft)] px-3 text-xs font-bold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-contrast)] disabled:opacity-60"
              >
                All 5 Categories
              </button>
              <button
                type="button"
                data-testid="clear-promo-btn"
                disabled={saving}
                onClick={() => handleClearPromo('all')}
                className="inline-flex h-9 items-center gap-1 rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--status-err)] hover:text-[var(--status-err)] disabled:opacity-60"
              >
                Clear Promos
              </button>
            </div>
          </div>
        </div>

        {feedback && (
          <div
            role="status"
            data-testid="pkg-mgr-feedback"
            className={`mt-4 flex items-center gap-2 rounded-[var(--radius-btn)] border px-3.5 py-2.5 text-xs font-medium ${
              feedback.type === 'success'
                ? 'border-[var(--status-ok)] bg-[var(--bg-elevated)] text-[var(--status-ok)]'
                : 'border-[var(--status-err)] bg-[var(--bg-elevated)] text-[var(--status-err)]'
            }`}
          >
            {feedback.type === 'success' && <CheckCircle2 className="h-4 w-4 shrink-0" />}
            <span>{feedback.text}</span>
          </div>
        )}
      </section>

      {/* Active Category Packages List */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
              {CATEGORY_LABELS[selectedCat]} Packages ({activeCategory.plans.length})
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Edit prices up or down, set individual sale prices, update delivery times, or hide a
              package.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="toggle-add-pkg-btn"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-btn)] bg-[var(--accent)] px-3.5 text-xs font-bold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add New Package
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleResetPackages(selectedCat)}
              className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Category Defaults
            </button>
          </div>
        </div>

        {/* Category French Intro Override */}
        <div className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="cat-intro-fr"
                className="block text-[11px] font-semibold text-[var(--text-secondary)]"
              >
                Category Intro (FR — optional override)
              </label>
              <input
                id="cat-intro-fr"
                type="text"
                value={draft?.[selectedCat]?.introFr ?? ''}
                onChange={(e) => {
                  setIsDirty(true);
                  const val = e.target.value;
                  setDraft((prev) => ({
                    ...prev,
                    [selectedCat]: {
                      ...(prev[selectedCat] ?? {}),
                      introFr: val,
                    },
                  }));
                }}
                placeholder="ex. Des forfaits clairs et sur mesure en français..."
                className="mt-1 h-9 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="cat-promo-fr"
                className="block text-[11px] font-semibold text-[var(--text-secondary)]"
              >
                Category Promo Banner Label (FR — optional)
              </label>
              <input
                id="cat-promo-fr"
                data-testid="cat-promo-fr-input"
                type="text"
                value={draft?.[selectedCat]?.categoryPromoLabelFr ?? ''}
                onChange={(e) => {
                  setIsDirty(true);
                  const val = e.target.value;
                  setDraft((prev) => ({
                    ...prev,
                    [selectedCat]: {
                      ...(prev[selectedCat] ?? {}),
                      categoryPromoLabelFr: val,
                    },
                  }));
                }}
                placeholder="ex. Promo Fêtes de Fin d’Année"
                className="mt-1 h-9 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Add New Package Form */}
        {showAddForm && (
          <form
            onSubmit={handleAddCustomPackage}
            data-testid="add-custom-pkg-form"
            className="space-y-4 rounded-[var(--radius-card)] border border-[var(--accent)] bg-[var(--bg-surface)] p-5"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-display text-base font-bold text-[var(--text-primary)]">
                Add New Package under {CATEGORY_LABELS[selectedCat]}
              </h4>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                Cancel
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                  Package Name (EN) *
                </label>
                <input
                  type="text"
                  required
                  data-testid="new-pkg-name"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Executive Rebrand"
                  className="mt-1 h-9 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                  Discipline Tag (EN)
                </label>
                <input
                  type="text"
                  data-testid="new-pkg-tag"
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  placeholder="e.g. Flyers & Social"
                  className="mt-1 h-9 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                  Regular Price (FCFA) *
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  data-testid="new-pkg-price"
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  className="mt-1 h-9 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 font-mono text-xs text-[var(--text-primary)] tabular-nums focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                  Delivery Timeline (EN)
                </label>
                <input
                  type="text"
                  data-testid="new-pkg-delivery"
                  value={newDeliveryTime}
                  onChange={(e) => setNewDeliveryTime(e.target.value)}
                  placeholder="From 1 week and above"
                  className="mt-1 h-9 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                  Optional Promo Price (FCFA)
                </label>
                <input
                  type="number"
                  min={0}
                  value={newPromoPrice}
                  onChange={(e) => setNewPromoPrice(e.target.value)}
                  placeholder="Leave blank if no sale"
                  className="mt-1 h-9 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 font-mono text-xs text-[var(--text-primary)] tabular-nums focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                  Optional Promo Label (EN)
                </label>
                <input
                  type="text"
                  value={newPromoLabel}
                  onChange={(e) => setNewPromoLabel(e.target.value)}
                  placeholder="e.g. Launch Offer"
                  className="mt-1 h-9 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                  Short Summary (EN)
                </label>
                <input
                  type="text"
                  value={newBlurb}
                  onChange={(e) => setNewBlurb(e.target.value)}
                  placeholder="Who this package is built for..."
                  className="mt-1 h-9 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                  Included Items (EN — one per line)
                </label>
                <textarea
                  rows={2}
                  data-testid="new-pkg-items"
                  value={newItemsText}
                  onChange={(e) => setNewItemsText(e.target.value)}
                  placeholder={'2 custom promotional flyers\n2 revision rounds included'}
                  className="mt-1 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
            </div>

            {/* French Translation Sub-Panel */}
            <div className="space-y-3 rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
              <p className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--accent)]">
                <Languages className="h-3.5 w-3.5" />
                French Translations (FR — Optional)
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                    Nom du forfait (FR)
                  </label>
                  <input
                    type="text"
                    data-testid="new-pkg-name-fr"
                    value={newNameFr}
                    onChange={(e) => setNewNameFr(e.target.value)}
                    placeholder="ex. Refonte Exécutive"
                    className="mt-1 h-9 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                    Tag (FR)
                  </label>
                  <input
                    type="text"
                    value={newTagFr}
                    onChange={(e) => setNewTagFr(e.target.value)}
                    placeholder="ex. Flyers & Réseaux"
                    className="mt-1 h-9 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                    Badge Promo (FR)
                  </label>
                  <input
                    type="text"
                    value={newPromoLabelFr}
                    onChange={(e) => setNewPromoLabelFr(e.target.value)}
                    placeholder="ex. Offre de lancement"
                    className="mt-1 h-9 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                    Délai de livraison (FR)
                  </label>
                  <input
                    type="text"
                    value={newDeliveryTimeFr}
                    onChange={(e) => setNewDeliveryTimeFr(e.target.value)}
                    className="mt-1 h-9 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                  <label className="mt-2 block text-[11px] font-semibold text-[var(--text-secondary)]">
                    Résumé court (FR)
                  </label>
                  <input
                    type="text"
                    value={newBlurbFr}
                    onChange={(e) => setNewBlurbFr(e.target.value)}
                    placeholder="Pour qui est conçu ce forfait..."
                    className="mt-1 h-9 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                    Éléments inclus (FR — un par ligne)
                  </label>
                  <textarea
                    rows={4}
                    data-testid="new-pkg-items-fr"
                    value={newItemsFrText}
                    onChange={(e) => setNewItemsFrText(e.target.value)}
                    placeholder={'2 flyers promotionnels sur mesure\n2 tours de révision inclus'}
                    className="mt-1 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                data-testid="submit-new-pkg-btn"
                disabled={saving}
                className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-btn)] bg-[var(--accent)] px-4 text-xs font-bold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
              >
                <Plus className="h-3.5 w-3.5" />
                Save New Package
              </button>
            </div>
          </form>
        )}

        {/* Editable Plan Cards */}
        <div className="grid gap-4 md:grid-cols-2">
          {activeCategory.plans.map((plan) => {
            const isDefault = defaultIds.has(plan.id);
            const effPrice = getEffectivePlanPrice(plan);
            const hasActivePromo = effPrice < plan.price;
            const rawFrSource = isDefault
              ? draft?.[selectedCat]?.plans?.[plan.id]
              : draft?.[selectedCat]?.customPlans?.find((cp) => cp.id === plan.id);
            const isFrOpen = Boolean(openFrPlanIds[plan.id]);
            const updateField = (patch: Parameters<typeof updateDefaultPlanField>[1]) => {
              if (isDefault) {
                updateDefaultPlanField(plan.id, patch);
              } else {
                updateCustomPlanField(plan.id, {
                  ...patch,
                  promoPrice: patch.promoPrice === null ? undefined : patch.promoPrice,
                });
              }
            };

            return (
              <div
                key={plan.id}
                data-testid={`pkg-editor-${plan.id}`}
                className={`space-y-3 rounded-[var(--radius-card)] border p-5 ${
                  plan.hidden
                    ? 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] opacity-65'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-semibold uppercase text-[var(--accent)]">
                        {isDefault ? 'Built-in Package' : 'Custom Package'}
                      </span>
                      {hasActivePromo && (
                        <span className="rounded-[var(--radius-btn)] border border-[var(--accent)] bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[10px] font-bold text-[var(--accent)]">
                          {plan.promoLabel || 'Promo'}: {formatFCFA(effPrice, 'en')}
                        </span>
                      )}
                      {plan.hidden && (
                        <span className="rounded-[var(--radius-btn)] border border-[var(--status-err)] px-2 py-0.5 font-mono text-[10px] font-bold text-[var(--status-err)]">
                          Hidden
                        </span>
                      )}
                    </div>
                    <h4 className="mt-1 font-display text-base font-bold text-[var(--text-primary)]">
                      {plan.name}
                    </h4>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      data-testid={`pkg-fr-toggle-${plan.id}`}
                      onClick={() =>
                        setOpenFrPlanIds((prev) => ({ ...prev, [plan.id]: !prev[plan.id] }))
                      }
                      className={`inline-flex h-8 items-center gap-1 rounded-[var(--radius-btn)] border px-2.5 text-[11px] font-semibold transition-colors ${
                        isFrOpen
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]'
                      }`}
                    >
                      <Languages className="h-3.5 w-3.5" />
                      <span>FR</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => updateField({ hidden: !plan.hidden })}
                      className="inline-flex h-8 items-center gap-1 rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-[11px] font-semibold text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                    >
                      {plan.hidden ? (
                        <>
                          <Eye className="h-3.5 w-3.5" /> Show
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3.5 w-3.5" /> Hide
                        </>
                      )}
                    </button>
                    {!isDefault && (
                      <button
                        type="button"
                        onClick={() => handleDeleteCustomPlan(plan.id)}
                        aria-label={`Delete ${plan.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--status-err)] hover:text-[var(--status-err)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                      Package Name
                    </label>
                    <input
                      type="text"
                      value={plan.name}
                      onChange={(e) => updateField({ name: e.target.value })}
                      className="mt-1 h-9 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                      Tag / Discipline
                    </label>
                    <input
                      type="text"
                      value={plan.tag}
                      onChange={(e) => updateField({ tag: e.target.value })}
                      className="mt-1 h-9 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                      Regular Price (FCFA)
                    </label>
                    <input
                      type="number"
                      min={0}
                      data-testid={`pkg-price-input-${plan.id}`}
                      value={plan.price}
                      onChange={(e) =>
                        updateField({
                          price: Math.max(0, Math.round(Number(e.target.value) || 0)),
                        })
                      }
                      className="mt-1 h-9 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 font-mono text-xs font-bold text-[var(--text-primary)] tabular-nums focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                      Promo Price (FCFA)
                    </label>
                    <input
                      type="number"
                      min={0}
                      data-testid={`pkg-promo-input-${plan.id}`}
                      value={plan.promoPrice ?? ''}
                      placeholder="None"
                      onChange={(e) => {
                        const raw = e.target.value.trim();
                        updateField({
                          promoPrice: raw === '' ? null : Math.max(0, Math.round(Number(raw) || 0)),
                        });
                      }}
                      className="mt-1 h-9 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 font-mono text-xs font-bold text-[var(--accent)] tabular-nums focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                      Promo Badge
                    </label>
                    <input
                      type="text"
                      value={plan.promoLabel ?? ''}
                      placeholder="Christmas Promo"
                      onChange={(e) => updateField({ promoLabel: e.target.value })}
                      className="mt-1 h-9 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                    Delivery Timeline
                  </label>
                  <input
                    type="text"
                    value={plan.deliveryTime ?? ''}
                    placeholder="e.g. From 1 week and above (7+ business days)"
                    onChange={(e) => updateField({ deliveryTime: e.target.value })}
                    className="mt-1 h-9 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                    Included Features (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={plan.items.join('\n')}
                    onChange={(e) =>
                      updateField({
                        items: e.target.value
                          .split('\n')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    className="mt-1 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                {isFrOpen && (
                  <div
                    data-testid={`pkg-fr-fields-${plan.id}`}
                    className="space-y-2.5 rounded-[var(--radius-btn)] border border-[var(--accent)]/40 bg-[var(--bg-elevated)] p-3.5"
                  >
                    <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--accent)]">
                      Traduction Française (FR)
                    </p>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                          Nom du forfait (FR)
                        </label>
                        <input
                          type="text"
                          data-testid={`pkg-name-fr-input-${plan.id}`}
                          value={rawFrSource?.nameFr ?? ''}
                          placeholder={plan.name}
                          onChange={(e) => updateField({ nameFr: e.target.value })}
                          className="mt-1 h-8 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                          Tag / Discipline (FR)
                        </label>
                        <input
                          type="text"
                          value={rawFrSource?.tagFr ?? ''}
                          placeholder={plan.tag}
                          onChange={(e) => updateField({ tagFr: e.target.value })}
                          className="mt-1 h-8 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                          Badge Promo (FR)
                        </label>
                        <input
                          type="text"
                          data-testid={`pkg-promo-fr-input-${plan.id}`}
                          value={rawFrSource?.promoLabelFr ?? ''}
                          placeholder={plan.promoLabel ?? 'Promo de Noël'}
                          onChange={(e) => updateField({ promoLabelFr: e.target.value })}
                          className="mt-1 h-8 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                          Délai de livraison (FR)
                        </label>
                        <input
                          type="text"
                          value={rawFrSource?.deliveryTimeFr ?? ''}
                          placeholder={plan.deliveryTime ?? 'À partir de 1 semaine'}
                          onChange={(e) => updateField({ deliveryTimeFr: e.target.value })}
                          className="mt-1 h-8 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                        Description courte (FR)
                      </label>
                      <input
                        type="text"
                        value={rawFrSource?.blurbFr ?? ''}
                        placeholder={plan.blurb ?? ''}
                        onChange={(e) => updateField({ blurbFr: e.target.value })}
                        className="mt-1 h-8 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                        Éléments inclus (FR — un par ligne)
                      </label>
                      <textarea
                        rows={3}
                        data-testid={`pkg-items-fr-input-${plan.id}`}
                        value={(rawFrSource?.itemsFr ?? []).join('\n')}
                        placeholder="Laissez vide pour garder la traduction française par défaut"
                        onChange={(e) =>
                          updateField({
                            itemsFr: e.target.value
                              .split('\n')
                              .map((s) => s.trim())
                              .filter(Boolean),
                          })
                        }
                        className="mt-1 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Standalone Custom Inquiry Starting Rates */}
      <section className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
              Individual Creative Starting Prices (Dropdown &amp; Home Overview)
            </h3>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Adjust individual starting prices shown in the Home contact selector and custom booking
              dropdown.
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleResetPackages()}
            className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--status-err)] hover:text-[var(--status-err)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset All Studio Pricing
          </button>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(CUSTOM_SERVICE_BASE_PRICES).map(([label, defaultPrice]) => {
            const currentVal = draft.customServicePrices?.[label] ?? defaultPrice;
            return (
              <div
                key={label}
                className="rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5"
              >
                <label className="block text-xs font-semibold text-[var(--text-primary)]">
                  {label}
                </label>
                <input
                  type="number"
                  min={0}
                  value={currentVal}
                  onChange={(e) => {
                    const num = Math.max(0, Math.round(Number(e.target.value) || 0));
                    setIsDirty(true);
                    setDraft((prev) => ({
                      ...prev,
                      customServicePrices: {
                        ...(prev.customServicePrices ?? {}),
                        [label]: num,
                      },
                    }));
                  }}
                  className="mt-2 h-9 w-full rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 font-mono text-xs font-bold text-[var(--accent)] tabular-nums focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
