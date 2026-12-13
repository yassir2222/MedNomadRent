import React, { useState } from 'react';
import {
  CATEGORY_META,
  Category,
  DiscountType,
  PromoCodePayloadSchema,
  PromoCodeRecord,
} from '@nomad/shared';
import { createPromo, deletePromo, togglePromo, updatePromo } from '../../lib/api';

interface AdminPromosTabProps {
  promos: PromoCodeRecord[];
  onRefresh: () => Promise<void> | void;
  loading: boolean;
}

function generateRandomCode(): string {
  const prefixes = ['MARRAKECH', 'ATLAS', 'PALMERAIE', 'NOMAD', 'VIP'];
  const p = prefixes[Math.floor(Math.random() * prefixes.length)];
  const n = Math.floor(10 + Math.random() * 89);
  return `${p}${n}`;
}

export function AdminPromosTab({ promos, onRefresh, loading }: AdminPromosTabProps) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<DiscountType>('PERCENT');
  const [discountValue, setDiscountValue] = useState<number>(15);
  const [minOrderMad, setMinOrderMad] = useState<string>('');
  const [maxUses, setMaxUses] = useState<string>('');
  const [category, setCategory] = useState<string>('all');
  const [expiresAt, setExpiresAt] = useState<string>('');
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [busyPromoId, setBusyPromoId] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);

  const openCreate = () => {
    setEditingId(null);
    setCode(generateRandomCode());
    setDiscountType('PERCENT');
    setDiscountValue(15);
    setMinOrderMad('');
    setMaxUses('');
    setCategory('all');
    setExpiresAt('');
    setIsActive(true);
    setError(null);
    setShowForm(true);
  };

  const openEdit = (p: PromoCodeRecord) => {
    setEditingId(p.id);
    setCode(p.code);
    setDiscountType(p.discountType);
    setDiscountValue(p.discountValue);
    setMinOrderMad(p.minOrderMad !== null ? String(p.minOrderMad) : '');
    setMaxUses(p.maxUses !== null ? String(p.maxUses) : '');
    setCategory(p.category ?? 'all');
    setExpiresAt(p.expiresAt ? p.expiresAt.slice(0, 10) : '');
    setIsActive(p.isActive);
    setError(null);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const raw = {
      code,
      discountType,
      discountValue: Number(discountValue),
      minOrderMad: minOrderMad.trim() ? Number(minOrderMad) : null,
      maxUses: maxUses.trim() ? Number(maxUses) : null,
      category: category === 'all' ? null : (category as Category),
      expiresAt: expiresAt.trim() ? expiresAt : null,
      isActive,
    };

    const parsed = PromoCodePayloadSchema.safeParse(raw);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Code promo invalide');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await updatePromo(editingId, parsed.data);
      } else {
        await createPromo(parsed.data);
      }
      setShowForm(false);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de l’enregistrement');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (p: PromoCodeRecord) => {
    setListError(null);
    setBusyPromoId(p.id);
    try {
      await togglePromo(p.id, !p.isActive);
      await onRefresh();
    } catch (err) {
      setListError(err instanceof Error ? err.message : `Impossible de modifier ${p.code}.`);
    } finally {
      setBusyPromoId(null);
    }
  };

  const handleDelete = async (p: PromoCodeRecord) => {
    if (!window.confirm(`Supprimer le code promo ${p.code} ?`)) return;
    setListError(null);
    setBusyPromoId(p.id);
    try {
      await deletePromo(p.id);
      await onRefresh();
    } catch (err) {
      setListError(err instanceof Error ? err.message : `Impossible de supprimer ${p.code}.`);
    } finally {
      setBusyPromoId(null);
    }
  };

  const copyCode = async (p: PromoCodeRecord) => {
    try {
      await navigator.clipboard.writeText(p.code);
      setCopiedId(p.id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <div className="dusk-stack">
      <div className="dusk-toolbar">
        <div>
          <h2>Codes promotionnels ({promos.length})</h2>
          <p className="dusk-panel-sub">
            Remises en pourcentage ou montant fixe MAD, par catégorie et plafond d’utilisation.
          </p>
        </div>

        <button type="button" onClick={openCreate} className="dusk-btn-quiet">
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            add
          </span>
          <span>Nouveau code promo</span>
        </button>
      </div>

      {listError && (
        <div className="dusk-banner-error" role="alert">
          <p>{listError}</p>
          <button type="button" onClick={() => setListError(null)} className="dusk-btn-quiet">
            Fermer
          </button>
        </div>
      )}

      {showForm && (
        <form onSubmit={handleSubmit} className="dusk-glass">
          <div className="dusk-panel-head">
            <h3>{editingId ? 'Modifier le code promo' : 'Créer un code promo'}</h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="dusk-btn-quiet"
            >
              Annuler
            </button>
          </div>

          {error && (
            <div className="dusk-form-section">
              <div className="dusk-banner-error" role="alert">
                <span>{error}</span>
              </div>
            </div>
          )}

          <div className="dusk-form-section">
            <div className="dusk-grid-fields">
              <div>
                <label htmlFor="promo-code" className="dusk-label">
                  Code (obligatoire)
                </label>
                <div className="dusk-cluster">
                  <input
                    id="promo-code"
                    type="text"
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder="NOMAD15"
                    className="dusk-field num"
                    style={{ flex: 1 }}
                  />
                  <button
                    type="button"
                    onClick={() => setCode(generateRandomCode())}
                    aria-label="Générer un code automatiquement"
                    className="dusk-btn-quiet"
                  >
                    Auto
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="promo-type" className="dusk-label">
                  Type de remise
                </label>
                <select
                  id="promo-type"
                  value={discountType}
                  onChange={(e) => setDiscountType(e.target.value as DiscountType)}
                  className="dusk-field"
                >
                  <option value="PERCENT">Pourcentage (%)</option>
                  <option value="FIXED_MAD">Montant fixe (MAD)</option>
                </select>
              </div>

              <div>
                <label htmlFor="promo-value" className="dusk-label">
                  Valeur ({discountType === 'PERCENT' ? '%' : 'MAD'})
                </label>
                <input
                  id="promo-value"
                  type="number"
                  required
                  min={1}
                  max={discountType === 'PERCENT' ? 95 : 100000}
                  value={discountValue}
                  onChange={(e) => setDiscountValue(Number(e.target.value))}
                  className="dusk-field num"
                />
              </div>

              <div>
                <label htmlFor="promo-category" className="dusk-label">
                  Catégorie ciblée
                </label>
                <select
                  id="promo-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="dusk-field"
                >
                  <option value="all">Toutes catégories</option>
                  <option value="CAR">Voitures uniquement</option>
                  <option value="MOTO">Motos uniquement</option>
                  <option value="APARTMENT">Appartements uniquement</option>
                  <option value="VILLA">Villas uniquement</option>
                </select>
              </div>

              <div>
                <label htmlFor="promo-min" className="dusk-label">
                  Commande minimum (MAD)
                </label>
                <input
                  id="promo-min"
                  type="number"
                  min={0}
                  value={minOrderMad}
                  onChange={(e) => setMinOrderMad(e.target.value)}
                  placeholder="Optionnel"
                  className="dusk-field num"
                />
              </div>

              <div>
                <label htmlFor="promo-max" className="dusk-label">
                  Limite d’utilisations
                </label>
                <input
                  id="promo-max"
                  type="number"
                  min={1}
                  value={maxUses}
                  onChange={(e) => setMaxUses(e.target.value)}
                  placeholder="Illimité"
                  className="dusk-field num"
                />
              </div>

              <div>
                <label htmlFor="promo-expiry" className="dusk-label">
                  Date d’expiration
                </label>
                <input
                  id="promo-expiry"
                  type="date"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  className="dusk-field"
                />
              </div>

              <div className="dusk-cluster" style={{ alignItems: 'flex-end', paddingBottom: 'var(--space-xs)' }}>
                <label className="dusk-check-label">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="dusk-checkbox"
                  />
                  <span>Code actif immédiatement</span>
                </label>
              </div>
            </div>
          </div>

          <div className="dusk-form-section">
            <div className="dusk-cluster" style={{ justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="dusk-btn-quiet"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={saving}
                aria-busy={saving}
                className="dusk-btn-primary"
              >
                {saving
                  ? 'Enregistrement…'
                  : editingId
                    ? 'Mettre à jour'
                    : 'Créer le code'}
              </button>
            </div>
          </div>
        </form>
      )}

      {loading ? (
        <div className="dusk-stack--sm" aria-busy="true">
          {[1, 2, 3].map((n) => (
            <div key={n} className="dusk-skeleton" />
          ))}
        </div>
      ) : (
        <section className="dusk-glass" aria-label="Liste des codes promotionnels">
          {promos.length === 0 ? (
            <div className="dusk-empty">
              <h2 className="dusk-title-md">Aucun code promo créé</h2>
              <p>
                Lancez votre première campagne promotionnelle pour Marrakech, par exemple ATLAS15.
              </p>
              <button type="button" onClick={openCreate} className="dusk-btn-quiet">
                Créer un premier code
              </button>
            </div>
          ) : (
            <div className="dusk-list">
              {promos.map((p) => {
                const isExpired = Boolean(
                  p.expiresAt && new Date(p.expiresAt).getTime() < Date.now(),
                );
                const isExhausted = Boolean(p.maxUses !== null && p.usedCount >= p.maxUses);
                const usageRatio = p.maxUses ? Math.min(1, p.usedCount / p.maxUses) : 0;
                const matchedState = p.isActive && !isExpired && !isExhausted;
                const isBusy = busyPromoId === p.id;

                return (
                  <article key={p.id} className="dusk-row">
                    <div className="dusk-row__lead" style={{ alignItems: 'flex-start' }}>
                      <div className="dusk-stack--sm" style={{ flex: 1 }}>
                        <div className="dusk-cluster">
                          <span className="dusk-promo-code">{p.code}</span>
                          <button
                            type="button"
                            onClick={() => copyCode(p)}
                            className="dusk-btn-quiet"
                          >
                            {copiedId === p.id ? 'Copié' : 'Copier'}
                          </button>
                          <span className="dusk-muted num">
                            {p.discountType === 'PERCENT'
                              ? `-${p.discountValue} % sur la réservation`
                              : `-${p.discountValue.toLocaleString('fr-FR')} MAD de remise`}
                          </span>
                        </div>

                        <div className="dusk-row__meta">
                          <span>
                            {p.category
                              ? CATEGORY_META[p.category].labelPlural
                              : 'Toutes catégories'}
                          </span>
                          {p.minOrderMad ? (
                            <span className="num">
                              Minimum {p.minOrderMad.toLocaleString('fr-FR')} MAD
                            </span>
                          ) : null}
                          {p.expiresAt ? (
                            <span className="num">
                              Expire le {new Date(p.expiresAt).toLocaleDateString('fr-FR')}
                            </span>
                          ) : null}
                          <span className="num">
                            {p.usedCount} utilisation{p.usedCount > 1 ? 's' : ''}
                          </span>
                        </div>

                        {p.maxUses !== null && (
                          <div className="dusk-cluster">
                            <div className="dusk-progress-track">
                              <div
                                className="dusk-progress-fill"
                                style={{ transform: `scaleX(${usageRatio})` }}
                              />
                            </div>
                            <span className="dusk-meta-xs">
                              {p.usedCount} sur {p.maxUses} utilisations
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="dusk-row__actions">
                      <button
                        type="button"
                        disabled={isBusy}
                        aria-pressed={p.isActive}
                        aria-label={`Statut du code ${p.code} : ${
                          p.isActive ? 'Actif, cliquer pour désactiver' : 'Inactif, cliquer pour activer'
                        }`}
                        onClick={() => handleToggle(p)}
                        className={`dusk-status-btn ${
                          matchedState ? 'dusk-status-btn--matched' : 'dusk-status-btn--open'
                        }`}
                      >
                        {isExpired
                          ? 'Expiré'
                          : isExhausted
                            ? 'Épuisé'
                            : p.isActive
                              ? 'Actif'
                              : 'Inactif'}
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => openEdit(p)}
                        className="dusk-btn-quiet"
                      >
                        Éditer
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDelete(p)}
                        className="dusk-btn-danger"
                      >
                        Supprimer
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
