import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import ParcelCard from '../components/ParcelCard';

const STATUS_OPTIONS = ['All', 'booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];

export default function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [cancelError, setCancelError] = useState('');

  // Load the customer's parcels once on mount
  useEffect(() => {
    let ignore = false;

    async function fetchParcels() {
      try {
        const res = await api.get('/parcels/my', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!ignore) {
          setParcels(res.data.data || []);
        }
      } catch (err) {
        if (ignore) return;
        if (err.response?.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        setError('Unable to load your parcels. Please try again.');
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    fetchParcels();
    return () => {
      ignore = true;
    };
  }, [token, logout, navigate]);

  // Cancel one parcel by trackingId and update it in state without re-fetching
  const handleCancel = async (trackingId) => {
    setCancelError('');
    const target = parcels.find((p) => p.trackingId === trackingId);
    if (!target) return;

    try {
      const res = await api.patch(
        `/parcels/${target._id}/cancel`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const updated = res.data.data;
      setParcels((prev) => prev.map((p) => (p._id === updated._id ? updated : p)));
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setCancelError(err.response?.data?.message || 'Unable to cancel parcel. Please try again.');
    }
  };

  // Derive filtered list at render time from the full parcels array
  const visibleParcels =
    statusFilter === 'All' ? parcels : parcels.filter((p) => p.status === statusFilter);

  return (
    <section>
      <div className="parcels-header">
        <div>
          <h1>My parcels</h1>
          <p className="page-subtitle">Track booked shipments and cancel pending pickups.</p>
        </div>

        <div className="filter-group">
          <label htmlFor="statusFilter">Filter by status</label>
          <select
            id="statusFilter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading && <p className="status-text">Loading your parcels...</p>}

      {!loading && error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {!loading && !error && cancelError && (
        <p className="form-error" role="alert">
          {cancelError}
        </p>
      )}

      {!loading && !error && visibleParcels.length === 0 && (
        <p className="status-text">
          {parcels.length === 0
            ? 'You have not booked any parcels yet.'
            : 'No parcels match the selected status.'}
        </p>
      )}

      {!loading && !error && visibleParcels.length > 0 && (
        <div className="parcel-grid">
          {visibleParcels.map((parcel) => (
            <ParcelCard
              key={parcel._id}
              trackingId={parcel.trackingId}
              destinationCity={parcel.destinationCity}
              weightKg={parcel.weightKg}
              serviceType={parcel.serviceType}
              status={parcel.status}
              charge={parcel.charge}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </section>
  );
}
