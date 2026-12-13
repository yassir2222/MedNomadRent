import React, { useEffect, useRef, useState } from 'react';
import {
  APARTMENT_FEATURES,
  CAR_FEATURES,
  CATEGORY_META,
  CATEGORY_SUGGESTED_TAGS,
  Category,
  ListingPayloadSchema,
  ListingRecord,
  MARRAKECH_NEIGHBORHOODS,
  MARRAKECH_NEIGHBORHOOD_COORDS,
  MOTO_FEATURES,
  VILLA_FEATURES,
} from '@nomad/shared';
import {
  createListing,
  LocationSearchResult,
  resolveLocationLink,
  searchLocations,
  updateListing,
  uploadMediaFile,
} from '../../lib/api';
import { ListingLocationMap, parseGoogleMapsCoords } from '../../components/map/ListingLocationMap';

interface AdminListingEditorProps {
  initialListing: ListingRecord | null;
  duskMode?: 'dark' | 'light';
  onCancel: () => void;
  onSaved: () => Promise<void> | void;
}

interface CategoryFormConfig {
  identitySubtitle: string;
  titleLabel: string;
  titlePlaceholder: string;
  neighborhoodLabel: string;
  descriptionLabel: string;
  descriptionPlaceholder: string;
  specsTitle: string;
  featuresTitle: string;
  supportsLocationMap: boolean;
}

const CATEGORY_FORM_CONFIG: Record<Category, CategoryFormConfig> = {
  CAR: {
    identitySubtitle: 'Configuration automobile : motorisation, places, bagages et caution.',
    titleLabel: 'Modèle de voiture (obligatoire)',
    titlePlaceholder: 'ex. Range Rover Autobiography P530',
    neighborhoodLabel: 'Zone de livraison / Quartier',
    descriptionLabel: 'Présentation du véhicule (min. 20 caractères, obligatoire)',
    descriptionPlaceholder:
      'Précisez la finition intérieure, les conditions de livraison à Marrakech-Menara (RAK) et les prestations incluses.',
    specsTitle: 'Fiche technique automobile',
    featuresTitle: 'Options véhicule & services inclus',
    supportsLocationMap: false,
  },
  MOTO: {
    identitySubtitle: 'Configuration deux-roues : cylindrée, type de châssis, permis et casques.',
    titleLabel: 'Modèle de moto ou scooter (obligatoire)',
    titlePlaceholder: 'ex. Yamaha TMAX 560 Tech MAX ou R1',
    neighborhoodLabel: 'Base de départ / Quartier',
    descriptionLabel: 'Présentation de la moto (min. 20 caractères, obligatoire)',
    descriptionPlaceholder:
      'Précisez l’équipement fourni (casques, gants, support téléphone), les itinéraires conseillés et la livraison.',
    specsTitle: 'Spécifications mécaniques',
    featuresTitle: 'Équipements pilote & assistance',
    supportsLocationMap: false,
  },
  APARTMENT: {
    identitySubtitle: 'Configuration résidence : chambres, surface, étage, fibre optique et carte.',
    titleLabel: 'Nom de l’appartement ou penthouse (obligatoire)',
    titlePlaceholder: 'ex. Penthouse Guéliz Panorama Atlas',
    neighborhoodLabel: 'Quartier du bien',
    descriptionLabel: 'Description de la résidence (min. 20 caractères, obligatoire)',
    descriptionPlaceholder:
      'Décrivez l’agencement des pièces, la terrasse, la qualité du Wi-Fi et l’environnement immédiat.',
    specsTitle: 'Capacité & équipements du bien',
    featuresTitle: 'Prestations & commodités de l’immeuble',
    supportsLocationMap: true,
  },
  VILLA: {
    identitySubtitle: 'Configuration domaine privé : suites, terrain, piscine, personnel et carte.',
    titleLabel: 'Nom de la villa ou du riad (obligatoire)',
    titlePlaceholder: 'ex. Villa Oasis Palmeraie',
    neighborhoodLabel: 'Secteur du domaine',
    descriptionLabel: 'Présentation du domaine (min. 20 caractères, obligatoire)',
    descriptionPlaceholder:
      'Décrivez les suites, les espaces extérieurs, le personnel inclus et les possibilités sur mesure.',
    specsTitle: 'Capacité & architecture du domaine',
    featuresTitle: 'Personnel, piscine & services de villa',
    supportsLocationMap: true,
  },
};

const DEFAULT_ATTRS: Record<Category, Record<string, unknown>> = {
  CAR: {
    brand: 'Porsche',
    modelYear: 2025,
    transmission: 'Automatic',
    fuelType: 'Petrol',
    seats: 5,
    luggageBags: 4,
    horsepower: 380,
    depositMad: 15000,
  },
  MOTO: {
    brand: 'Yamaha',
    modelYear: 2025,
    engineCc: 562,
    motoType: 'Scooter',
    licenseRequired: 'A',
    depositMad: 8000,
  },
  APARTMENT: {
    bedrooms: 2,
    bathrooms: 2,
    maxGuests: 4,
    areaSqm: 140,
    floor: 3,
    wifiSpeedMbps: 500,
    minStayNights: 2,
    cleaningFeeMad: 400,
  },
  VILLA: {
    bedrooms: 4,
    bathrooms: 4,
    maxGuests: 8,
    landAreaSqm: 2500,
    poolType: 'Heated Private Pool',
    minStayNights: 3,
  },
};

const FEATURE_OPTIONS: Record<Category, readonly string[]> = {
  CAR: CAR_FEATURES,
  MOTO: MOTO_FEATURES,
  APARTMENT: APARTMENT_FEATURES,
  VILLA: VILLA_FEATURES,
};

const CATEGORY_CARDS: Array<{ id: Category; icon: string; desc: string }> = [
  { id: 'CAR', icon: 'directions_car', desc: 'SUV, GT & 4x4' },
  { id: 'MOTO', icon: 'two_wheeler', desc: 'TMAX, R1, Trails' },
  { id: 'APARTMENT', icon: 'apartment', desc: 'Guéliz & Hivernage' },
  { id: 'VILLA', icon: 'villa', desc: 'Palmeraie & Riads' },
];

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function AdminListingEditor({
  initialListing,
  duskMode = 'dark',
  onCancel,
  onSaved,
}: AdminListingEditorProps) {
  const isEditing = Boolean(initialListing);

  const [category, setCategory] = useState<Category>(initialListing?.category ?? 'CAR');
  const [title, setTitle] = useState(initialListing?.title ?? '');
  const [slug, setSlug] = useState(initialListing?.slug ?? '');
  const [neighborhood, setNeighborhood] = useState(initialListing?.neighborhood ?? 'Guéliz');
  const [pricePerDay, setPricePerDay] = useState<number>(
    initialListing?.pricePerDay ?? CATEGORY_META.CAR.startingPriceMad,
  );
  const [description, setDescription] = useState(initialListing?.description ?? '');
  const [images, setImages] = useState<string[]>(
    initialListing?.images.length ? initialListing.images : [CATEGORY_META.CAR.heroImage],
  );
  const [videos, setVideos] = useState<string[]>(initialListing?.videos ?? []);
  const [attributes, setAttributes] = useState<Record<string, unknown>>(
    initialListing
      ? { ...(initialListing.attributes as unknown as Record<string, unknown>) }
      : { ...DEFAULT_ATTRS.CAR },
  );
  const [features, setFeatures] = useState<string[]>(
    initialListing?.features ?? [...CAR_FEATURES.slice(0, 2)],
  );
  const [tags, setTags] = useState<string[]>(initialListing?.tags ?? []);
  const [tagInput, setTagInput] = useState('');

  const [latitude, setLatitude] = useState<number | null>(initialListing?.latitude ?? null);
  const [longitude, setLongitude] = useState<number | null>(initialListing?.longitude ?? null);
  const [locationLabel, setLocationLabel] = useState<string>(initialListing?.locationLabel ?? '');
  const [mapLinkInput, setMapLinkInput] = useState('');
  const [resolvingLink, setResolvingLink] = useState(false);

  const [placeQuery, setPlaceQuery] = useState('');
  const [searchingPlace, setSearchingPlace] = useState(false);
  const [placeResults, setPlaceResults] = useState<LocationSearchResult[]>([]);

  const [dragImageIdx, setDragImageIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

  const [isFeatured, setIsFeatured] = useState(initialListing?.isFeatured ?? false);
  const [isAvailable, setIsAvailable] = useState(initialListing?.isAvailable ?? true);

  const [mediaUrlInput, setMediaUrlInput] = useState('');
  const [mediaUrlKind, setMediaUrlKind] = useState<'image' | 'video'>('image');
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialListing) {
      setCategory(initialListing.category);
      setTitle(initialListing.title);
      setSlug(initialListing.slug);
      setNeighborhood(initialListing.neighborhood);
      setPricePerDay(initialListing.pricePerDay);
      setDescription(initialListing.description);
      setImages(
        initialListing.images.length
          ? initialListing.images
          : [CATEGORY_META[initialListing.category].heroImage],
      );
      setVideos(initialListing.videos ?? []);
      setAttributes({ ...(initialListing.attributes as unknown as Record<string, unknown>) });
      setFeatures([...initialListing.features]);
      setTags([...(initialListing.tags ?? [])]);
      setLatitude(initialListing.latitude ?? null);
      setLongitude(initialListing.longitude ?? null);
      setLocationLabel(initialListing.locationLabel ?? '');
      setIsFeatured(initialListing.isFeatured);
      setIsAvailable(initialListing.isAvailable);
    }
  }, [initialListing]);

  const handleCategorySwitch = (nextCat: Category) => {
    if (isEditing || nextCat === category) return;
    setCategory(nextCat);
    setAttributes({ ...DEFAULT_ATTRS[nextCat] });
    setFeatures([...FEATURE_OPTIONS[nextCat].slice(0, 2)]);
    setPricePerDay(CATEGORY_META[nextCat].startingPriceMad);
    if (nextCat === 'CAR' || nextCat === 'MOTO') {
      setLatitude(null);
      setLongitude(null);
      setLocationLabel('');
      setMapLinkInput('');
    }
    if (
      images.length === 1 &&
      Object.values(CATEGORY_META).some((m) => m.heroImage === images[0])
    ) {
      setImages([CATEGORY_META[nextCat].heroImage]);
    }
    setFormError(null);
  };

  const updateAttr = (key: string, value: unknown) => {
    setAttributes((prev) => ({ ...prev, [key]: value }));
  };

  const toggleFeature = (feat: string) => {
    setFeatures((prev) =>
      prev.includes(feat) ? prev.filter((f) => f !== feat) : [...prev, feat],
    );
  };

  const addTag = (rawTag: string) => {
    const clean = rawTag.trim().slice(0, 32);
    if (!clean) return;
    setTags((prev) => {
      if (prev.some((t) => t.toLowerCase() === clean.toLowerCase()) || prev.length >= 12) {
        return prev;
      }
      return [...prev, clean];
    });
    setTagInput('');
  };

  const removeTag = (target: string) => {
    setTags((prev) => prev.filter((t) => t !== target));
  };

  const handleApplyMapLink = async () => {
    const raw = mapLinkInput.trim();
    if (!raw) return;

    setFormError(null);
    const localCoords = parseGoogleMapsCoords(raw);
    if (localCoords && !/https?:\/\/(?:maps\.app\.goo\.gl|goo\.gl\/maps|snapchat\.com|t\.snapchat\.com|maps\.apple\.com)/i.test(raw)) {
      setLatitude(localCoords.lat);
      setLongitude(localCoords.lng);
      setMapLinkInput('');
      return;
    }

    setResolvingLink(true);
    try {
      const resolved = await resolveLocationLink(raw);
      setLatitude(resolved.latitude);
      setLongitude(resolved.longitude);
      if (resolved.label && !locationLabel.trim()) {
        setLocationLabel(resolved.label);
      }
      setMapLinkInput('');
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Lien ou coordonnées non reconnus. Essayez la recherche de lieu ou cliquez sur la carte.',
      );
    } finally {
      setResolvingLink(false);
    }
  };

  const handleSearchPlace = async () => {
    const q = placeQuery.trim();
    if (q.length < 2) {
      setFormError('Saisissez au moins 2 caractères pour rechercher une localisation exacte.');
      return;
    }
    setFormError(null);
    setSearchingPlace(true);
    try {
      const results = await searchLocations(q);
      setPlaceResults(results);
      if (results.length === 0) {
        setFormError('Aucun lieu trouvé à Marrakech pour cette recherche. Essayez un quartier ou avenue.');
      }
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Erreur lors de la recherche de localisation.',
      );
    } finally {
      setSearchingPlace(false);
    }
  };

  const handlePickPlaceResult = (item: LocationSearchResult) => {
    setLatitude(item.latitude);
    setLongitude(item.longitude);
    setLocationLabel(item.shortLabel);
    setPlaceResults([]);
    setPlaceQuery(item.shortLabel);
  };

  const handleReorderDrop = (targetIdx: number) => {
    if (dragImageIdx === null || dragImageIdx === targetIdx) {
      setDragImageIdx(null);
      setDragOverIdx(null);
      return;
    }
    setImages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(dragImageIdx, 1);
      next.splice(targetIdx, 0, moved);
      return next;
    });
    setDragImageIdx(null);
    setDragOverIdx(null);
  };

  const handleCenterOnNeighborhood = () => {
    const coords = MARRAKECH_NEIGHBORHOOD_COORDS[neighborhood] ?? { lat: 31.6295, lng: -7.9811 };
    setLatitude(coords.lat);
    setLongitude(coords.lng);
  };

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingMedia(true);
    setFormError(null);

    try {
      const results = await Promise.all(Array.from(files).map((file) => uploadMediaFile(file)));
      const newImages = results.filter((r) => r.mediaType === 'image').map((r) => r.url);
      const newVideos = results.filter((r) => r.mediaType === 'video').map((r) => r.url);

      if (newImages.length > 0) {
        setImages((prev) => {
          const isOnlyDefault =
            prev.length === 1 && Object.values(CATEGORY_META).some((m) => m.heroImage === prev[0]);
          return isOnlyDefault && !isEditing ? [...newImages] : [...prev, ...newImages];
        });
      }
      if (newVideos.length > 0) {
        setVideos((prev) => [...prev, ...newVideos]);
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Erreur lors du téléversement du média');
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleAddMediaUrl = () => {
    const trimmed = mediaUrlInput.trim();
    if (!trimmed) return;
    if (!trimmed.startsWith('/') && !/^https?:\/\/.+/.test(trimmed)) {
      setFormError('L’URL doit commencer par / ou http(s)://');
      return;
    }
    setFormError(null);
    if (mediaUrlKind === 'image') {
      setImages((prev) => [...prev, trimmed]);
    } else {
      setVideos((prev) => [...prev, trimmed]);
    }
    setMediaUrlInput('');
  };

  const moveImage = (index: number, dir: -1 | 1) => {
    setImages((prev) => {
      const target = index + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const setAsCover = (index: number) => {
    setImages((prev) => {
      if (index <= 0 || index >= prev.length) return prev;
      const picked = prev[index];
      return [picked, ...prev.filter((_, i) => i !== index)];
    });
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const removeVideo = (index: number) => {
    setVideos((prev) => prev.filter((_, i) => i !== index));
  };

  const formCfg = CATEGORY_FORM_CONFIG[category];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const rawPayload = {
      category,
      title,
      slug: slug || slugify(title),
      neighborhood,
      pricePerDay: Number(pricePerDay),
      description,
      images,
      videos,
      attributes,
      features,
      tags,
      latitude: formCfg.supportsLocationMap ? latitude : null,
      longitude: formCfg.supportsLocationMap ? longitude : null,
      locationLabel: formCfg.supportsLocationMap ? locationLabel.trim() || null : null,
      isFeatured,
      isAvailable,
    };

    const parsed = ListingPayloadSchema.safeParse(rawPayload);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      setFormError(
        firstIssue ? `${firstIssue.path.join('.')} : ${firstIssue.message}` : 'Données invalides',
      );
      return;
    }

    setSaving(true);
    try {
      if (initialListing) {
        await updateListing(initialListing.id, parsed.data);
      } else {
        await createListing(parsed.data);
      }
      await onSaved();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Échec de l’enregistrement');
    } finally {
      setSaving(false);
    }
  };

  const eurPreview = Math.round((Number(pricePerDay) || 0) / 10.9);
  const unitLabel = CATEGORY_META[category].unitLabel;
  const suggestedTags = CATEGORY_SUGGESTED_TAGS[category];

  return (
    <form onSubmit={handleSubmit} className="dusk-glass">
      <div className="dusk-panel-head">
        <div>
          <h2>
            {isEditing
              ? `Modifier : ${initialListing?.title}`
              : `Nouvel article (${CATEGORY_META[category].labelSingular})`}
          </h2>
          <p className="dusk-panel-sub">{formCfg.identitySubtitle}</p>
        </div>
        <button type="button" onClick={onCancel} className="dusk-btn-quiet">
          Fermer
        </button>
      </div>

      {formError && (
        <div className="dusk-form-section">
          <div className="dusk-banner-error" role="alert">
            <span>{formError}</span>
          </div>
        </div>
      )}

      {/* 1. Dynamic Category Selector */}
      <div className="dusk-form-section">
        <span className="dusk-label">Type d’article</span>
        <div className="dusk-cat-grid">
          {CATEGORY_CARDS.map((card) => {
            const selected = category === card.id;
            return (
              <button
                key={card.id}
                type="button"
                disabled={isEditing}
                aria-pressed={selected}
                onClick={() => handleCategorySwitch(card.id)}
                className="dusk-cat-option"
              >
                <span className="dusk-cluster">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    {card.icon}
                  </span>
                  <span className="dusk-title-md">{CATEGORY_META[card.id].labelSingular}</span>
                </span>
                <span className="dusk-meta-xs">{card.desc}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Core Identity & Price */}
      <div className="dusk-form-section">
        <div className="dusk-grid-fields">
          <div className="dusk-span-2">
            <label htmlFor="listing-title" className="dusk-label">
              {formCfg.titleLabel}
            </label>
            <input
              id="listing-title"
              type="text"
              required
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (!isEditing) setSlug(slugify(e.target.value));
              }}
              placeholder={formCfg.titlePlaceholder}
              className="dusk-field"
            />
          </div>

          <div>
            <label htmlFor="listing-neighborhood" className="dusk-label">
              {formCfg.neighborhoodLabel}
            </label>
            <select
              id="listing-neighborhood"
              value={neighborhood}
              onChange={(e) => setNeighborhood(e.target.value)}
              className="dusk-field"
            >
              {MARRAKECH_NEIGHBORHOODS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="listing-price" className="dusk-label">
              Tarif par {unitLabel} (MAD)
            </label>
            <input
              id="listing-price"
              type="number"
              min={100}
              required
              value={pricePerDay}
              onChange={(e) => setPricePerDay(Number(e.target.value))}
              className="dusk-field num"
            />
            <p className="dusk-helper">Environ {eurPreview.toLocaleString('fr-FR')} €</p>
          </div>

          <div className="dusk-span-2">
            <label htmlFor="listing-slug" className="dusk-label">
              Identifiant URL
            </label>
            <input
              id="listing-slug"
              type="text"
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="range-rover-autobiography"
              className="dusk-field"
            />
          </div>

          <div className="dusk-span-2 dusk-cluster">
            <label className="dusk-check-label">
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
                className="dusk-checkbox"
              />
              <span>Visible et disponible à la location</span>
            </label>
            <label className="dusk-check-label">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="dusk-checkbox"
              />
              <span>Mettre en vedette sur l’accueil</span>
            </label>
          </div>
        </div>
      </div>

      {/* 3. Dynamic Description */}
      <div className="dusk-form-section">
        <div>
          <label htmlFor="listing-description" className="dusk-label">
            {formCfg.descriptionLabel}
          </label>
          <textarea
            id="listing-description"
            rows={4}
            required
            minLength={20}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={formCfg.descriptionPlaceholder}
            className="dusk-field dusk-textarea"
          />
          <p className="dusk-helper">{description.trim().length} caractères saisis</p>
        </div>
      </div>

      {/* 4. Custom Tags (Persisted in DB) */}
      <div className="dusk-form-section">
        <div className="dusk-toolbar">
          <div>
            <h3>Tags et mots-clés ({tags.length} sur 12)</h3>
            <p className="dusk-section-note">
              Ajoutez des étiquettes affichées sur les fiches et indexées dans la recherche.
            </p>
          </div>
        </div>

        <div className="dusk-cluster">
          <input
            type="text"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addTag(tagInput);
              }
            }}
            placeholder="Ajouter un tag (ex. Chauffeur inclus, Vue Atlas)"
            aria-label="Nouveau tag"
            className="dusk-field"
            style={{ flex: '1 1 240px', maxWidth: '420px' }}
          />
          <button
            type="button"
            disabled={!tagInput.trim() || tags.length >= 12}
            onClick={() => addTag(tagInput)}
            className="dusk-btn-quiet"
          >
            Ajouter le tag
          </button>
        </div>

        {tags.length > 0 && (
          <div className="dusk-cluster" aria-label="Tags actifs">
            {tags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => removeTag(tag)}
                aria-label={`Retirer le tag ${tag}`}
                className="dusk-tag-active"
              >
                <span>{tag}</span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            ))}
          </div>
        )}

        <div className="dusk-stack--sm">
          <span className="dusk-meta-xs">
            Suggestions rapides pour {CATEGORY_META[category].labelPlural.toLowerCase()}
          </span>
          <div className="dusk-cluster">
            {suggestedTags.map((st) => {
              const active = tags.some((t) => t.toLowerCase() === st.toLowerCase());
              return (
                <button
                  key={st}
                  type="button"
                  aria-pressed={active}
                  onClick={() => (active ? removeTag(st) : addTag(st))}
                  className="dusk-chip"
                >
                  {st}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 5. Category-Specific Dynamic Specs */}
      <div className="dusk-form-section">
        <h3>{formCfg.specsTitle}</h3>

        {category === 'CAR' && (
          <div className="dusk-grid-fields">
            <div>
              <label htmlFor="spec-car-brand" className="dusk-label">
                Marque
              </label>
              <input
                id="spec-car-brand"
                type="text"
                value={String(attributes.brand ?? '')}
                onChange={(e) => updateAttr('brand', e.target.value)}
                className="dusk-field"
              />
            </div>
            <div>
              <label htmlFor="spec-car-year" className="dusk-label">
                Année
              </label>
              <input
                id="spec-car-year"
                type="number"
                value={Number(attributes.modelYear ?? 2025)}
                onChange={(e) => updateAttr('modelYear', Number(e.target.value))}
                className="dusk-field num"
              />
            </div>
            <div>
              <label htmlFor="spec-car-trans" className="dusk-label">
                Boîte
              </label>
              <select
                id="spec-car-trans"
                value={String(attributes.transmission ?? 'Automatic')}
                onChange={(e) => updateAttr('transmission', e.target.value)}
                className="dusk-field"
              >
                <option value="Automatic">Automatique</option>
                <option value="Manual">Manuelle</option>
              </select>
            </div>
            <div>
              <label htmlFor="spec-car-fuel" className="dusk-label">
                Carburant
              </label>
              <select
                id="spec-car-fuel"
                value={String(attributes.fuelType ?? 'Petrol')}
                onChange={(e) => updateAttr('fuelType', e.target.value)}
                className="dusk-field"
              >
                <option value="Petrol">Essence</option>
                <option value="Diesel">Diesel</option>
                <option value="Hybrid">Hybride</option>
              </select>
            </div>
            <div>
              <label htmlFor="spec-car-seats" className="dusk-label">
                Places
              </label>
              <input
                id="spec-car-seats"
                type="number"
                value={Number(attributes.seats ?? 5)}
                onChange={(e) => updateAttr('seats', Number(e.target.value))}
                className="dusk-field num"
              />
            </div>
            <div>
              <label htmlFor="spec-car-bags" className="dusk-label">
                Bagages
              </label>
              <input
                id="spec-car-bags"
                type="number"
                value={Number(attributes.luggageBags ?? 4)}
                onChange={(e) => updateAttr('luggageBags', Number(e.target.value))}
                className="dusk-field num"
              />
            </div>
            <div>
              <label htmlFor="spec-car-hp" className="dusk-label">
                Puissance (ch)
              </label>
              <input
                id="spec-car-hp"
                type="number"
                value={Number(attributes.horsepower ?? 350)}
                onChange={(e) => updateAttr('horsepower', Number(e.target.value))}
                className="dusk-field num"
              />
            </div>
            <div>
              <label htmlFor="spec-car-deposit" className="dusk-label">
                Caution (MAD)
              </label>
              <input
                id="spec-car-deposit"
                type="number"
                value={Number(attributes.depositMad ?? 15000)}
                onChange={(e) => updateAttr('depositMad', Number(e.target.value))}
                className="dusk-field num"
              />
            </div>
          </div>
        )}

        {category === 'MOTO' && (
          <div className="dusk-grid-fields--3">
            <div>
              <label htmlFor="spec-moto-brand" className="dusk-label">
                Marque
              </label>
              <input
                id="spec-moto-brand"
                type="text"
                value={String(attributes.brand ?? '')}
                onChange={(e) => updateAttr('brand', e.target.value)}
                className="dusk-field"
              />
            </div>
            <div>
              <label htmlFor="spec-moto-year" className="dusk-label">
                Année
              </label>
              <input
                id="spec-moto-year"
                type="number"
                value={Number(attributes.modelYear ?? 2025)}
                onChange={(e) => updateAttr('modelYear', Number(e.target.value))}
                className="dusk-field num"
              />
            </div>
            <div>
              <label htmlFor="spec-moto-cc" className="dusk-label">
                Cylindrée (cm³)
              </label>
              <input
                id="spec-moto-cc"
                type="number"
                value={Number(attributes.engineCc ?? 562)}
                onChange={(e) => updateAttr('engineCc', Number(e.target.value))}
                className="dusk-field num"
              />
            </div>
            <div>
              <label htmlFor="spec-moto-type" className="dusk-label">
                Type
              </label>
              <select
                id="spec-moto-type"
                value={String(attributes.motoType ?? 'Scooter')}
                onChange={(e) => updateAttr('motoType', e.target.value)}
                className="dusk-field"
              >
                <option value="Scooter">Scooter</option>
                <option value="Adventure">Trail / Aventure</option>
                <option value="Roadster">Roadster / Sport</option>
              </select>
            </div>
            <div>
              <label htmlFor="spec-moto-license" className="dusk-label">
                Permis
              </label>
              <select
                id="spec-moto-license"
                value={String(attributes.licenseRequired ?? 'A')}
                onChange={(e) => updateAttr('licenseRequired', e.target.value)}
                className="dusk-field"
              >
                <option value="A">Permis A</option>
                <option value="A1">Permis A1</option>
              </select>
            </div>
            <div>
              <label htmlFor="spec-moto-deposit" className="dusk-label">
                Caution (MAD)
              </label>
              <input
                id="spec-moto-deposit"
                type="number"
                value={Number(attributes.depositMad ?? 8000)}
                onChange={(e) => updateAttr('depositMad', Number(e.target.value))}
                className="dusk-field num"
              />
            </div>
          </div>
        )}

        {category === 'APARTMENT' && (
          <div className="dusk-grid-fields">
            <div>
              <label htmlFor="spec-apt-beds" className="dusk-label">
                Chambres
              </label>
              <input
                id="spec-apt-beds"
                type="number"
                value={Number(attributes.bedrooms ?? 2)}
                onChange={(e) => updateAttr('bedrooms', Number(e.target.value))}
                className="dusk-field num"
              />
            </div>
            <div>
              <label htmlFor="spec-apt-baths" className="dusk-label">
                Salles de bain
              </label>
              <input
                id="spec-apt-baths"
                type="number"
                value={Number(attributes.bathrooms ?? 2)}
                onChange={(e) => updateAttr('bathrooms', Number(e.target.value))}
                className="dusk-field num"
              />
            </div>
            <div>
              <label htmlFor="spec-apt-guests" className="dusk-label">
                Voyageurs max
              </label>
              <input
                id="spec-apt-guests"
                type="number"
                value={Number(attributes.maxGuests ?? 4)}
                onChange={(e) => updateAttr('maxGuests', Number(e.target.value))}
                className="dusk-field num"
              />
            </div>
            <div>
              <label htmlFor="spec-apt-area" className="dusk-label">
                Surface (m²)
              </label>
              <input
                id="spec-apt-area"
                type="number"
                value={Number(attributes.areaSqm ?? 140)}
                onChange={(e) => updateAttr('areaSqm', Number(e.target.value))}
                className="dusk-field num"
              />
            </div>
            <div>
              <label htmlFor="spec-apt-floor" className="dusk-label">
                Étage
              </label>
              <input
                id="spec-apt-floor"
                type="number"
                value={Number(attributes.floor ?? 3)}
                onChange={(e) => updateAttr('floor', Number(e.target.value))}
                className="dusk-field num"
              />
            </div>
            <div>
              <label htmlFor="spec-apt-wifi" className="dusk-label">
                Fibre (Mbps)
              </label>
              <input
                id="spec-apt-wifi"
                type="number"
                value={Number(attributes.wifiSpeedMbps ?? 500)}
                onChange={(e) => updateAttr('wifiSpeedMbps', Number(e.target.value))}
                className="dusk-field num"
              />
            </div>
            <div>
              <label htmlFor="spec-apt-stay" className="dusk-label">
                Séjour min. (nuits)
              </label>
              <input
                id="spec-apt-stay"
                type="number"
                value={Number(attributes.minStayNights ?? 2)}
                onChange={(e) => updateAttr('minStayNights', Number(e.target.value))}
                className="dusk-field num"
              />
            </div>
            <div>
              <label htmlFor="spec-apt-clean" className="dusk-label">
                Frais ménage (MAD)
              </label>
              <input
                id="spec-apt-clean"
                type="number"
                value={Number(attributes.cleaningFeeMad ?? 400)}
                onChange={(e) => updateAttr('cleaningFeeMad', Number(e.target.value))}
                className="dusk-field num"
              />
            </div>
          </div>
        )}

        {category === 'VILLA' && (
          <div className="dusk-grid-fields--3">
            <div>
              <label htmlFor="spec-villa-beds" className="dusk-label">
                Chambres / Suites
              </label>
              <input
                id="spec-villa-beds"
                type="number"
                value={Number(attributes.bedrooms ?? 4)}
                onChange={(e) => updateAttr('bedrooms', Number(e.target.value))}
                className="dusk-field num"
              />
            </div>
            <div>
              <label htmlFor="spec-villa-baths" className="dusk-label">
                Salles de bain
              </label>
              <input
                id="spec-villa-baths"
                type="number"
                value={Number(attributes.bathrooms ?? 4)}
                onChange={(e) => updateAttr('bathrooms', Number(e.target.value))}
                className="dusk-field num"
              />
            </div>
            <div>
              <label htmlFor="spec-villa-guests" className="dusk-label">
                Voyageurs max
              </label>
              <input
                id="spec-villa-guests"
                type="number"
                value={Number(attributes.maxGuests ?? 8)}
                onChange={(e) => updateAttr('maxGuests', Number(e.target.value))}
                className="dusk-field num"
              />
            </div>
            <div>
              <label htmlFor="spec-villa-land" className="dusk-label">
                Terrain (m²)
              </label>
              <input
                id="spec-villa-land"
                type="number"
                value={Number(attributes.landAreaSqm ?? 2500)}
                onChange={(e) => updateAttr('landAreaSqm', Number(e.target.value))}
                className="dusk-field num"
              />
            </div>
            <div>
              <label htmlFor="spec-villa-pool" className="dusk-label">
                Piscine
              </label>
              <select
                id="spec-villa-pool"
                value={String(attributes.poolType ?? 'Heated Private Pool')}
                onChange={(e) => updateAttr('poolType', e.target.value)}
                className="dusk-field"
              >
                <option value="Heated Private Pool">Piscine Privée Chauffée</option>
                <option value="Infinity Pool">Piscine à Débordement</option>
                <option value="Private Plunge Pool">Bassin Privé Chauffé</option>
              </select>
            </div>
            <div>
              <label htmlFor="spec-villa-stay" className="dusk-label">
                Séjour min. (nuits)
              </label>
              <input
                id="spec-villa-stay"
                type="number"
                value={Number(attributes.minStayNights ?? 3)}
                onChange={(e) => updateAttr('minStayNights', Number(e.target.value))}
                className="dusk-field num"
              />
            </div>
          </div>
        )}
      </div>

      {/* 6. Optional Location Map for Apartments & Villas */}
      {formCfg.supportsLocationMap && (
        <div className="dusk-form-section">
          <div className="dusk-toolbar">
            <div>
              <h3>Localisation sur la carte (optionnel)</h3>
              <p className="dusk-section-note">
                Cliquez sur la carte pour placer un repère affiché sur la fiche{' '}
                {CATEGORY_META[category].labelSingular.toLowerCase()}.
              </p>
            </div>

            <div className="dusk-cluster">
              <button
                type="button"
                onClick={handleCenterOnNeighborhood}
                className="dusk-btn-quiet"
              >
                Placer sur {neighborhood}
              </button>
              {latitude !== null && longitude !== null && (
                <button
                  type="button"
                  onClick={() => {
                    setLatitude(null);
                    setLongitude(null);
                    setLocationLabel('');
                  }}
                  className="dusk-btn-danger"
                >
                  Retirer la localisation
                </button>
              )}
            </div>
          </div>

          <div className="dusk-grid-fields">
            <div className="dusk-span-2">
              <label htmlFor="listing-place-search" className="dusk-label">
                Rechercher une localisation exacte dans l’app
              </label>
              <div className="dusk-cluster">
                <input
                  id="listing-place-search"
                  type="search"
                  value={placeQuery}
                  onChange={(e) => setPlaceQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSearchPlace();
                    }
                  }}
                  placeholder="ex. Avenue Mohammed VI, Palmeraie, Rue de la Liberté"
                  className="dusk-field"
                  style={{ flex: 1 }}
                />
                <button
                  type="button"
                  disabled={searchingPlace}
                  aria-busy={searchingPlace}
                  onClick={handleSearchPlace}
                  className="dusk-btn-quiet"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    search
                  </span>
                  <span>{searchingPlace ? 'Recherche…' : 'Chercher'}</span>
                </button>
              </div>
            </div>

            <div className="dusk-span-2">
              <label htmlFor="listing-map-link" className="dusk-label">
                Lien Google Maps (maps.app.goo.gl), WhatsApp, Snapchat ou GPS
              </label>
              <div className="dusk-cluster">
                <input
                  id="listing-map-link"
                  type="text"
                  value={mapLinkInput}
                  onChange={(e) => setMapLinkInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleApplyMapLink();
                    }
                  }}
                  placeholder="Collez un lien maps.app.goo.gl, WhatsApp, Snapchat ou lat, lng"
                  className="dusk-field"
                  style={{ flex: 1 }}
                />
                <button
                  type="button"
                  disabled={resolvingLink || !mapLinkInput.trim()}
                  aria-busy={resolvingLink}
                  onClick={handleApplyMapLink}
                  className="dusk-btn-quiet"
                >
                  {resolvingLink ? 'Lecture…' : 'Importer'}
                </button>
              </div>
            </div>

            {placeResults.length > 0 && (
              <div className="dusk-span-2" style={{ gridColumn: '1 / -1' }}>
                <div className="dusk-search-results" role="listbox" aria-label="Résultats de localisation">
                  {placeResults.map((resItem, rIdx) => (
                    <button
                      key={`${resItem.latitude}-${resItem.longitude}-${rIdx}`}
                      type="button"
                      onClick={() => handlePickPlaceResult(resItem)}
                      className="dusk-search-item"
                    >
                      <div className="min-w-0">
                        <div className="dusk-title-md">{resItem.shortLabel}</div>
                        <div className="dusk-meta-xs">{resItem.displayName}</div>
                      </div>
                      <span className="dusk-badge dusk-badge--matched shrink-0">Sélectionner</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="dusk-span-2" style={{ gridColumn: '1 / -1' }}>
              <label htmlFor="listing-location-label" className="dusk-label">
                Nom / indication d’adresse affichée sur la fiche (optionnel)
              </label>
              <input
                id="listing-location-label"
                type="text"
                value={locationLabel}
                onChange={(e) => setLocationLabel(e.target.value)}
                placeholder="ex. Avenue Mohammed VI, Hivernage, Marrakech"
                className="dusk-field"
              />
            </div>
          </div>

          <div className="dusk-map-box">
            <ListingLocationMap
              editable
              variant="dusk"
              darkMode={duskMode === 'dark'}
              latitude={latitude}
              longitude={longitude}
              neighborhood={neighborhood}
              onChange={(coords) => {
                if (coords) {
                  setLatitude(coords.latitude);
                  setLongitude(coords.longitude);
                }
              }}
            />
          </div>

          <p className="dusk-helper">
            {latitude !== null && longitude !== null
              ? `Position enregistrée : ${latitude}, ${longitude}`
              : 'Aucune position enregistrée : la carte publique reste masquée tant qu’aucun repère n’est placé.'}
          </p>
        </div>
      )}

      {/* 7. Dynamic Media Manager (1..N Photos & Videos) */}
      <div className="dusk-form-section">
        <div className="dusk-toolbar">
          <div>
            <h3>Galerie médias</h3>
            <div className="dusk-row__meta">
              <span className="num">
                {images.length} photo{images.length > 1 ? 's' : ''}
              </span>
              <span className="num">
                {videos.length} vidéo{videos.length > 1 ? 's' : ''}
              </span>
              <span>
                Cliquez sur une photo ou glissez-la pour choisir la photo principale (couverture).
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={uploadingMedia}
            aria-busy={uploadingMedia}
            onClick={() => fileInputRef.current?.click()}
            className="dusk-btn-quiet"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              upload
            </span>
            <span>{uploadingMedia ? 'Envoi en cours…' : 'Importer photos ou vidéos'}</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,video/mp4,video/webm,video/quicktime"
            hidden
            onChange={(e) => handleFilesSelected(e.target.files)}
          />
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            handleFilesSelected(e.dataTransfer.files);
          }}
          className={`dusk-dropzone ${dragActive ? 'is-drag' : ''}`}
        >
          <p className="dusk-muted">
            Glissez-déposez des photos (JPG, PNG, WEBP) ou vidéos (MP4, WEBM), ou ajoutez une URL :
          </p>
          <div className="dusk-cluster" style={{ justifyContent: 'center', marginTop: 'var(--space-sm)' }}>
            <select
              aria-label="Type de média URL"
              value={mediaUrlKind}
              onChange={(e) => setMediaUrlKind(e.target.value as 'image' | 'video')}
              className="dusk-field"
              style={{ width: 'auto' }}
            >
              <option value="image">Photo</option>
              <option value="video">Vidéo</option>
            </select>
            <input
              type="text"
              aria-label="URL du média"
              value={mediaUrlInput}
              onChange={(e) => setMediaUrlInput(e.target.value)}
              placeholder="/images/... ou https://..."
              className="dusk-field"
              style={{ width: 'min(100%, 340px)' }}
            />
            <button type="button" onClick={handleAddMediaUrl} className="dusk-btn-quiet">
              Ajouter URL
            </button>
          </div>
        </div>

        {images.length > 0 && (
          <div className="dusk-media-grid">
            {images.map((src, idx) => (
              <div
                key={`${src}-${idx}`}
                draggable
                onDragStart={() => setDragImageIdx(idx)}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverIdx(idx);
                }}
                onDragLeave={() => setDragOverIdx(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  handleReorderDrop(idx);
                }}
                onDragEnd={() => {
                  setDragImageIdx(null);
                  setDragOverIdx(null);
                }}
                className={`dusk-media-item ${idx === 0 ? 'is-cover' : ''} ${
                  dragOverIdx === idx && dragImageIdx !== idx ? 'is-drag-target' : ''
                }`}
                style={{ position: 'relative' }}
              >
                <button
                  type="button"
                  onClick={() => idx > 0 && setAsCover(idx)}
                  aria-label={
                    idx === 0
                      ? 'Photo principale actuelle'
                      : `Définir l’image ${idx + 1} comme photo principale`
                  }
                  className="dusk-media-pick"
                >
                  <img
                    src={src}
                    alt={`Aperçu ${idx + 1} de l’article`}
                    width={240}
                    height={150}
                    className="dusk-media-thumb"
                  />
                  {idx > 0 && (
                    <span className="dusk-media-hint">Choisir comme principale</span>
                  )}
                </button>
                {idx === 0 && <span className="dusk-cover-badge">Photo principale</span>}
                <div className="dusk-media-bar">
                  <div className="dusk-cluster">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveImage(idx, -1)}
                      aria-label="Déplacer la photo vers la gauche"
                      className="dusk-icon-btn"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        chevron_left
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={idx === images.length - 1}
                      onClick={() => moveImage(idx, 1)}
                      aria-label="Déplacer la photo vers la droite"
                      className="dusk-icon-btn"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        chevron_right
                      </span>
                    </button>
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => setAsCover(idx)}
                        aria-label="Définir comme photo principale"
                        className="dusk-icon-btn"
                      >
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          star
                        </span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={images.length <= 1}
                    onClick={() => removeImage(idx)}
                    aria-label="Supprimer cette photo"
                    className="dusk-icon-btn"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      delete
                    </span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {videos.length > 0 && (
          <div className="dusk-stack--sm">
            <span className="dusk-label">Vidéos associées ({videos.length})</span>
            <div className="dusk-video-grid">
              {videos.map((vSrc, idx) => (
                <div key={`${vSrc}-${idx}`} className="dusk-video-item">
                  <video
                    src={vSrc}
                    poster={images[0] ?? CATEGORY_META[category].heroImage}
                    controls
                    preload="metadata"
                    width={112}
                    height={64}
                    className="dusk-video-player"
                  />
                  <div className="min-w-0" style={{ flex: 1 }}>
                    <p className="dusk-title-md">Vidéo {idx + 1}</p>
                    <p className="dusk-meta-xs truncate">{vSrc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeVideo(idx)}
                    aria-label="Supprimer la vidéo"
                    className="dusk-icon-btn"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      delete
                    </span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 8. Category-Specific Features */}
      <div className="dusk-form-section">
        <span className="dusk-label">{formCfg.featuresTitle}</span>
        <div className="dusk-cluster">
          {FEATURE_OPTIONS[category].map((feat) => {
            const active = features.includes(feat);
            return (
              <button
                key={feat}
                type="button"
                aria-pressed={active}
                onClick={() => toggleFeature(feat)}
                className="dusk-chip"
              >
                {feat}
              </button>
            );
          })}
        </div>
      </div>

      <div className="dusk-form-section">
        <div className="dusk-cluster" style={{ justifyContent: 'flex-end' }}>
          <button type="button" onClick={onCancel} className="dusk-btn-quiet">
            Annuler
          </button>
          <button
            type="submit"
            disabled={saving || uploadingMedia}
            aria-busy={saving}
            className="dusk-btn-primary"
          >
            {saving
              ? 'Enregistrement…'
              : isEditing
                ? 'Enregistrer les modifications'
                : 'Publier l’article'}
          </button>
        </div>
      </div>
    </form>
  );
}
