import { useEffect, useState } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';

export default function BookParcelPage() {
  const { token } = useAuth();

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [hubsError, setHubsError] = useState('');

  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [serviceType, setServiceType] = useState('standard');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState('');

  // Load available hubs once on mount
  useEffect(() => {
    let ignore = false;

    async function fetchHubs() {
      try {
        const res = await api.get('/hubs');
        if (!ignore) {
          setHubs(res.data.data || []);
        }
      } catch (err) {
        if (!ignore) {
          setHubsError(err.response?.data?.message || 'Unable to load hubs. Please try again.');
        }
      } finally {
        if (!ignore) {
          setHubsLoading(false);
        }
      }
    }

    fetchHubs();
    return () => {
      ignore = true;
    };
  }, []);

  // Derive estimated charge during render instead of storing it in state
  const numericWeight = Number(weightKg);
  const hasValidWeight = weightKg !== '' && !Number.isNaN(numericWeight) && numericWeight > 0;
  const estimate = hasValidWeight
    ? Math.round((50 + 20 * numericWeight) * (serviceType === 'express' ? 1.5 : 1))
    : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setBookingSuccess('');
    setSubmitting(true);

    try {
      const res = await api.post(
        '/parcels',
        {
          originHubId,
          destinationCity,
          weightKg: Number(weightKg),
          serviceType,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      setBookingSuccess(`Parcel booked. Your tracking ID is ${res.data.data.trackingId}`);
      setOriginHubId('');
      setDestinationCity('');
      setWeightKg('');
      setServiceType('standard');
    } catch (err) {
      setSubmitError(err.response?.data?.message || 'Unable to book parcel. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="book-section">
      <div className="page-header">
        <h1>Book a parcel</h1>
        <p className="page-subtitle">Choose an operational origin hub and shipment details.</p>
      </div>

      {hubsLoading && <p className="status-text">Loading hubs...</p>}
      {hubsError && (
        <p className="form-error" role="alert">
          {hubsError}
        </p>
      )}

      {!hubsLoading && !hubsError && (
        <div className="card">
          <form onSubmit={handleSubmit} className="form-stack">
            <div className="field">
              <label htmlFor="originHub">Origin hub</label>
              <select
                id="originHub"
                value={originHubId}
                onChange={(e) => setOriginHubId(e.target.value)}
                required
              >
                <option value="">Select an origin hub</option>
                {hubs.map((hub) => (
                  <option key={hub._id} value={hub._id} disabled={!hub.isOperational}>
                    {hub.name} - {hub.city}
                    {!hub.isOperational ? ' (not operational)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="destinationCity">Destination city</label>
              <input
                id="destinationCity"
                type="text"
                value={destinationCity}
                onChange={(e) => setDestinationCity(e.target.value)}
                placeholder="Rajkot"
                required
              />
            </div>

            <div className="form-row">
              <div className="field">
                <label htmlFor="weightKg">Weight (kg)</label>
                <input
                  id="weightKg"
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="30"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  placeholder="0.1 to 30"
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="serviceType">Service type</label>
                <select
                  id="serviceType"
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value)}
                >
                  <option value="standard">Standard</option>
                  <option value="express">Express</option>
                </select>
              </div>
            </div>

            <p className="estimate-banner">
              Estimated charge: <strong>₹{estimate !== null ? estimate : '—'}</strong>
            </p>

            {submitError && (
              <p className="form-error" role="alert">
                {submitError}
              </p>
            )}

            {bookingSuccess && (
              <p className="form-success" role="status">
                {bookingSuccess}
              </p>
            )}

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Please wait' : 'Book parcel'}
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
