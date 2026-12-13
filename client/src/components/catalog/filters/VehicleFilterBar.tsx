import { MARRAKECH_NEIGHBORHOODS } from '@nomad/shared';

export interface VehicleFilterState {
  neighborhood: string;
  transmission: string;
  fuelType: string;
  motoType: string;
  minCc: string;
  maxPrice: number;
}

interface VehicleFilterBarProps {
  mode: 'CAR' | 'MOTO';
  filters: VehicleFilterState;
  onChange: (next: VehicleFilterState) => void;
  onReset: () => void;
}

const FIELD_CLASS =
  'w-full rounded-md border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-terracotta dark:focus:border-dark-secondary focus:ring-terracotta dark:focus:ring-dark-secondary';

export function VehicleFilterBar({ mode, filters, onChange, onReset }: VehicleFilterBarProps) {
  const maxCeiling = mode === 'CAR' ? 8000 : 2500;

  return (
    <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md lg:p-gutter-lg mb-gutter-xl">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-gutter-md items-end">
        <div>
          <label className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
            Zone de livraison à Marrakech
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

        {mode === 'CAR' ? (
          <>
            <div>
              <label className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                Boîte de vitesses
              </label>
              <select
                value={filters.transmission}
                onChange={(e) => onChange({ ...filters, transmission: e.target.value })}
                className={FIELD_CLASS}
              >
                <option value="all">Toutes boîtes</option>
                <option value="Automatic">Automatique</option>
                <option value="Manual">Manuelle</option>
              </select>
            </div>
            <div>
              <label className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                Motorisation
              </label>
              <select
                value={filters.fuelType}
                onChange={(e) => onChange({ ...filters, fuelType: e.target.value })}
                className={FIELD_CLASS}
              >
                <option value="all">Tous carburants</option>
                <option value="Petrol">Essence</option>
                <option value="Diesel">Diesel</option>
                <option value="Hybrid">Hybride</option>
              </select>
            </div>
          </>
        ) : (
          <>
            <div>
              <label className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                Style de moto
              </label>
              <select
                value={filters.motoType}
                onChange={(e) => onChange({ ...filters, motoType: e.target.value })}
                className={FIELD_CLASS}
              >
                <option value="all">Tous styles</option>
                <option value="Scooter">Scooter</option>
                <option value="Roadster">Roadster</option>
                <option value="Adventure">Trail / Aventure</option>
              </select>
            </div>
            <div>
              <label className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                Cylindrée minimale
              </label>
              <select
                value={filters.minCc}
                onChange={(e) => onChange({ ...filters, minCc: e.target.value })}
                className={FIELD_CLASS}
              >
                <option value="">Toute cylindrée</option>
                <option value="125">125 cm³ +</option>
                <option value="500">500 cm³ +</option>
                <option value="800">800 cm³ + Touring</option>
              </select>
            </div>
          </>
        )}

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Tarif max / jour
            </label>
            <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {filters.maxPrice >= maxCeiling
                ? 'Illimité'
                : `${filters.maxPrice.toLocaleString('fr-FR')} MAD/j`}
            </span>
          </div>
          <input
            type="range"
            min={mode === 'CAR' ? 1000 : 400}
            max={maxCeiling}
            step={mode === 'CAR' ? 200 : 50}
            value={filters.maxPrice}
            onChange={(e) => onChange({ ...filters, maxPrice: Number(e.target.value) })}
            className="w-full accent-terracotta dark:accent-dark-secondary cursor-pointer"
          />
        </div>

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
