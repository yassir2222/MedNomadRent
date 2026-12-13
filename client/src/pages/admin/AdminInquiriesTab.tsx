import { useState } from 'react';
import { InquiryRecord } from '@nomad/shared';
import { updateInquiryStatus } from '../../lib/api';

interface AdminInquiriesTabProps {
  inquiries: InquiryRecord[];
  onRefresh: () => Promise<void> | void;
  loading: boolean;
}

const STATUS_OPTIONS = [
  { value: 'NEW', label: 'Nouvelle' },
  { value: 'CONTACTED', label: 'Contactée' },
  { value: 'CONFIRMED', label: 'Confirmée' },
  { value: 'ARCHIVED', label: 'Archivée' },
] as const;

export function AdminInquiriesTab({ inquiries, onRefresh, loading }: AdminInquiriesTabProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);

  const handleStatusChange = async (id: string, status: string) => {
    setStatusError(null);
    setBusyId(id);
    try {
      await updateInquiryStatus(id, status);
      await onRefresh();
    } catch (err) {
      setStatusError(
        err instanceof Error ? err.message : 'Impossible de mettre à jour le statut de la demande.',
      );
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="dusk-stack--sm" aria-busy="true">
        {[1, 2, 3].map((n) => (
          <div key={n} className="dusk-skeleton" />
        ))}
      </div>
    );
  }

  return (
    <div className="dusk-stack">
      {statusError && (
        <div className="dusk-banner-error" role="alert">
          <p>{statusError}</p>
          <button type="button" onClick={() => setStatusError(null)} className="dusk-btn-quiet">
            Fermer
          </button>
        </div>
      )}

      <section className="dusk-glass" aria-label="Liste des demandes clients">
        {inquiries.length === 0 ? (
          <div className="dusk-empty">
            <h2 className="dusk-title-md">Aucune demande client pour le moment</h2>
            <p>
              Les demandes envoyées depuis les fiches articles et la conciergerie apparaîtront ici.
            </p>
          </div>
        ) : (
          <div className="dusk-list">
            {inquiries.map((inq) => {
              const cleanPhone = inq.phone.replace(/[^0-9+]/g, '');
              const isNew = inq.status === 'NEW';
              const isBusy = busyId === inq.id;
              return (
                <article key={inq.id} className="dusk-row">
                  <div className="dusk-row__lead" style={{ alignItems: 'flex-start' }}>
                    <div className="dusk-stack--sm" style={{ flex: 1 }}>
                      <div className="dusk-cluster">
                        <h2 className="dusk-title-md">{inq.fullName}</h2>
                        <span
                          className={`dusk-badge ${
                            isNew ? 'dusk-badge--open' : 'dusk-badge--neutral'
                          }`}
                        >
                          {inq.listingTitle || 'Demande Conciergerie'}
                        </span>
                      </div>

                      <div className="dusk-row__meta">
                        <span>{inq.email}</span>
                        <span className="num">{inq.phone}</span>
                        {inq.pickupLocation && <span>{inq.pickupLocation}</span>}
                        {(inq.startDate || inq.endDate) && (
                          <span className="num">
                            Du {inq.startDate ?? '—'} au {inq.endDate ?? '—'}
                          </span>
                        )}
                      </div>

                      {inq.message && <p className="dusk-quote">« {inq.message} »</p>}
                    </div>
                  </div>

                  <div className="dusk-row__actions">
                    <select
                      value={inq.status}
                      disabled={isBusy}
                      aria-busy={isBusy}
                      onChange={(e) => handleStatusChange(inq.id, e.target.value)}
                      aria-label="Statut de la demande"
                      className="dusk-field"
                      style={{ width: 'auto' }}
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>

                    <a
                      href={`https://wa.me/${cleanPhone.replace(/^\+/, '')}`}
                      target="_blank"
                      rel="noreferrer"
                      className="dusk-btn-quiet"
                    >
                      WhatsApp
                    </a>

                    <span className="dusk-meta-xs">
                      {new Date(inq.createdAt).toLocaleDateString('fr-FR')}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
