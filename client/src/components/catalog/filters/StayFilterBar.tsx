import { MARRAKECH_NEIGHBORHOODS } from '@nomad/shared';

export interface StayFilterState {
  neighborhood: string;
  minBedrooms: string;
  minGuests: string;
  heatedPool: boolean;
  maxPrice: number;
}

interface StayFilterBarProps {
  mode: 'APARTMENT' | 'VILLA';
  filters: StayFilterState;
  onChange: (next: StayFilterState) => void;
  onReset: () => void;
}

const FIELD_CLASS =
  'w-full rounded-md border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-terracotta dark:focus:border-dark-secondary focus:ring-terracotta dark:focus:ring-dark-secondary';

export function StayFilterBar({ mode, filters, onChange, onReset }: StayFilterBarProps) {
  const maxCeiling = mode === 'VILLA' ? 15000 : 6000;

  return (
    <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md lg:p-gutter-lg mb-gutter-xl">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-gutter-md items-end">
        <div>
          <label className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
            Quartier
          </label>
          <select
            value={filters.neighborhood}
            onChange={(e) => onChange({ ...filters, neighborhood: e.target.value })}
            className={FIELD_CLASS}
          >
            <option value="all">Tout Marrakech</option>
            {MARRAKECH_NEIGHBORHOODS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
            Chambres
          </label>
          <select
            value={filters.minBedrooms}
            onChange={(e) => onChange({ ...filters, minBedrooms: e.target.value })}
            className={FIELD_CLASS}
          >
            <option value="">Toutes</option>
            <option value="1">1+ Chambres</option>
            <option value="2">2+ Chambres</option>
            <option value="3">3+ Chambres</option>
            <option value="4">4+ Suites</option>
          </select>
        </div>

        <div>
          <label className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
            Voyageurs
          </label>
          <select
            value={filters.minGuests}
            onChange={(e) => onChange({ ...filters, minGuests: e.target.value })}
            className={FIELD_CLASS}
          >
            <option value="">Toute capacité</option>
            <option value="2">2+ Voyageurs</option>
            <option value="4">4+ Voyageurs</option>
            <option value="6">6+ Voyageurs</option>
            <option value="8">8+ Voyageurs</option>
          </select>
        </div>

        {mode === 'VILLA' ? (
          <div className="flex items-center gap-3 pb-2">
            <input
              id="heated-pool-toggle"
              type="checkbox"
              checked={filters.heatedPool}
              onChange={(e) => onChange({ ...filters, heatedPool: e.target.checked })}
              className="h-5 w-5 rounded border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low text-terracotta dark:text-dark-secondary focus:ring-terracotta dark:focus:ring-dark-secondary cursor-pointer"
            />
            <label
              htmlFor="heated-pool-toggle"
              className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface cursor-pointer"
            >
              Piscine chauffée uniquement
            </label>
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Tarif max / nuit
              </label>
              <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {filters.maxPrice >= maxCeiling
                  ? 'Illimité'
                  : `${filters.maxPrice.toLocaleString('fr-FR')} MAD`}
              </span>
            </div>
            <input
              type="range"
              min={1500}
              max={maxCeiling}
              step={250}
              value={filters.maxPrice}
              onChange={(e) => onChange({ ...filters, maxPrice: Number(e.target.value) })}
              className="w-full accent-terracotta dark:accent-dark-secondary cursor-pointer"
            />
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onReset}
            className="w-full sm:w-auto rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low px-5 py-2.5 font-label text-label-sm text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
          >
            Réinitialiser
          </button>
        </div>
      </div>
    </div>
  );
}
