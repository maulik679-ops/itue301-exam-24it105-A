// Maps each parcel status to its soft-background pill class in index.css
const STATUS_COLOR_MAP = {
  booked: 'pill-blue',
  'in-transit': 'pill-orange',
  'out-for-delivery': 'pill-purple',
  delivered: 'pill-green',
  cancelled: 'pill-grey',
};

export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
}) {
  const pillClass = STATUS_COLOR_MAP[status] || 'pill-grey';

  return (
    <article className="card parcel-card">
      <div className="parcel-card-top">
        <div className="parcel-id-group">
          <h2 className="parcel-tracking">{trackingId}</h2>
          {serviceType === 'express' && <span className="express-tag">EXPRESS</span>}
        </div>
        <span className={`status-pill ${pillClass}`}>{status}</span>
      </div>

      <dl className="parcel-details">
        <div className="parcel-detail-row">
          <dt>Destination</dt>
          <dd>{destinationCity}</dd>
        </div>
        <div className="parcel-detail-row">
          <dt>Weight</dt>
          <dd>{weightKg} kg</dd>
        </div>
        <div className="parcel-detail-row">
          <dt>Service</dt>
          <dd>{serviceType}</dd>
        </div>
        <div className="parcel-detail-row">
          <dt>Charge</dt>
          <dd>₹{charge}</dd>
        </div>
      </dl>

      {status === 'booked' && (
        <div className="parcel-actions">
          <button
            type="button"
            className="btn btn-danger-outline"
            onClick={() => onCancel(trackingId)}
          >
            Cancel
          </button>
        </div>
      )}
    </article>
  );
}
