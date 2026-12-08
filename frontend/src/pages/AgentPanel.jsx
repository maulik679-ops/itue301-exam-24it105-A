import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';

const STATUS_COLOR_MAP = {
  booked: 'pill-blue',
  'in-transit': 'pill-orange',
  'out-for-delivery': 'pill-purple',
  delivered: 'pill-green',
  cancelled: 'pill-grey',
};

const NEXT_STATUS = {
  booked: 'in-transit',
  'in-transit': 'out-for-delivery',
  'out-for-delivery': 'delivered',
};

const STATUS_OPTIONS = ['All', 'booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];

export default function AgentPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [statusFilter, setStatusFilter] = useState('All');

  // Load hubs and all parcels once on mount
  useEffect(() => {
    let ignore = false;

    async function fetchAgentData() {
      try {
        const [hubsRes, parcelsRes] = await Promise.all([
          api.get('/hubs'),
          api.get('/parcels', {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);
        if (!ignore) {
          setHubs(hubsRes.data.data || []);
          setParcels(parcelsRes.data.data || []);
        }
      } catch (err) {
        if (ignore) return;
        if (err.response?.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        setError(err.response?.data?.message || 'Unable to load agent data. Please try again.');
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    fetchAgentData();
    return () => {
      ignore = true;
    };
  }, [token, logout, navigate]);

  // Toggle hub operational status and update state in place
  const handleToggleHub = async (hubId) => {
    setActionError('');
    setBusyId(hubId);

    try {
      const res = await api.patch(
        `/hubs/${hubId}`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const updated = res.data.data;
      setHubs((prev) => prev.map((h) => (h._id === updated._id ? updated : h)));
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setActionError(err.response?.data?.message || 'Unable to update hub status.');
    } finally {
      setBusyId(null);
    }
  };

  // Advance a parcel one step forward and update state in place
  const handleAdvanceStatus = async (parcel) => {
    const nextStatus = NEXT_STATUS[parcel.status];
    if (!nextStatus) return;

    setActionError('');
    setBusyId(parcel._id);

    try {
      const res = await api.patch(
        `/parcels/${parcel._id}/status`,
        { status: nextStatus },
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
      setActionError(err.response?.data?.message || 'Unable to update parcel status.');
    } finally {
      setBusyId(null);
    }
  };

  const visibleParcels =
    statusFilter === 'All' ? parcels : parcels.filter((p) => p.status === statusFilter);

  return (
    <section className="agent-section">
      <div className="page-header">
        <h1>Agent panel</h1>
        <p className="page-subtitle">Manage hub availability and advance parcel delivery stages.</p>
      </div>

      {loading && <p className="status-text">Loading agent tools...</p>}

      {!loading && error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {!loading && !error && actionError && (
        <p className="form-error" role="alert">
          {actionError}
        </p>
      )}

      {!loading && !error && (
        <>
          <div className="agent-block">
            <h2 className="section-heading">Hub availability</h2>
            {hubs.length === 0 ? (
              <p className="status-text">No hubs found.</p>
            ) : (
              <div className="agent-list">
                {hubs.map((hub) => (
                  <div key={hub._id} className="card agent-row">
                    <div className="agent-row-info">
                      <div className="agent-row-title">
                        <strong>{hub.name}</strong>
                        <span
                          className={`status-pill ${
                            hub.isOperational ? 'pill-green' : 'pill-grey'
                          }`}
                        >
                          {hub.isOperational ? 'Operational' : 'Not operational'}
                        </span>
                      </div>
                      <p className="agent-row-meta">
                        {hub.city} - {hub.pincode}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn btn-outline"
                      disabled={busyId === hub._id}
                      onClick={() => handleToggleHub(hub._id)}
                    >
                      {busyId === hub._id
                        ? 'Please wait'
                        : hub.isOperational
                        ? 'Mark offline'
                        : 'Mark operational'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="agent-block">
            <div className="parcels-header">
              <h2 className="section-heading">Parcel status updates</h2>
              <div className="filter-group">
                <label htmlFor="agentStatusFilter">Filter by status</label>
                <select
                  id="agentStatusFilter"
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

            {visibleParcels.length === 0 ? (
              <p className="status-text">
                {parcels.length === 0
                  ? 'No parcels have been booked yet.'
                  : 'No parcels match the selected status.'}
              </p>
            ) : (
              <div className="agent-list">
                {visibleParcels.map((parcel) => {
                  const nextStatus = NEXT_STATUS[parcel.status];
                  const pillClass = STATUS_COLOR_MAP[parcel.status] || 'pill-grey';

                  return (
                    <div key={parcel._id} className="card agent-row">
                      <div className="agent-row-info">
                        <div className="agent-row-title">
                          <strong>{parcel.trackingId}</strong>
                          {parcel.serviceType === 'express' && (
                            <span className="express-tag">EXPRESS</span>
                          )}
                          <span className={`status-pill ${pillClass}`}>{parcel.status}</span>
                        </div>
                        <p className="agent-row-meta">
                          {parcel.originHubId?.name || 'Origin hub'} to {parcel.destinationCity} |{' '}
                          {parcel.weightKg} kg | ₹{parcel.charge}
                        </p>
                        {parcel.customerId && (
                          <p className="agent-row-meta">
                            Customer: {parcel.customerId.name} ({parcel.customerId.email})
                          </p>
                        )}
                      </div>

                      {nextStatus && (
                        <button
                          type="button"
                          className="btn btn-primary"
                          disabled={busyId === parcel._id}
                          onClick={() => handleAdvanceStatus(parcel)}
                        >
                          {busyId === parcel._id ? 'Please wait' : `Move to ${nextStatus}`}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
