import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getSafes, registerSafe } from '../utils/api';
import { useWallet } from '../context/WalletContext';

export default function Home() {
  const [safes, setSafes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [newSafeAddress, setNewSafeAddress] = useState('');
  const [error, setError] = useState('');
  const { isConnected } = useWallet();

  useEffect(() => {
    loadSafes();
  }, []);

  async function loadSafes() {
    try {
      setLoading(true);
      const data = await getSafes();
      setSafes(data);
    } catch (err) {
      console.error('Failed to load safes:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleRegisterSafe(e) {
    e.preventDefault();
    setError('');

    if (!newSafeAddress.match(/^0x[a-fA-F0-9]{40}$/)) {
      setError('Invalid Ethereum address');
      return;
    }

    try {
      setRegistering(true);
      await registerSafe(newSafeAddress);
      setNewSafeAddress('');
      await loadSafes();
    } catch (err) {
      setError(err.message);
    } finally {
      setRegistering(false);
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <h2>Gnosis Safe Multisig Coordinator</h2>
        <p>Coordinate multi-signature transactions for Gnosis Safe wallets on Sepolia testnet</p>
      </div>

      <div className="card">
        <h3>Register Existing Safe</h3>
        <form onSubmit={handleRegisterSafe} className="form">
          <div className="form-group">
            <label htmlFor="safeAddress">Safe Address</label>
            <input
              type="text"
              id="safeAddress"
              placeholder="0x..."
              value={newSafeAddress}
              onChange={(e) => setNewSafeAddress(e.target.value)}
              className="input"
              disabled={registering}
            />
          </div>
          {error && <div className="error">{error}</div>}
          <button type="submit" className="btn btn-primary" disabled={registering}>
            {registering ? 'Registering...' : 'Register Safe'}
          </button>
        </form>
      </div>

      <div className="card">
        <h3>Registered Safes</h3>
        {loading ? (
          <p>Loading...</p>
        ) : safes.length === 0 ? (
          <p className="empty-state">No Safes registered yet. Register an existing Safe or deploy a new one.</p>
        ) : (
          <div className="safe-list">
            {safes.map((safe) => (
              <Link key={safe.id} to={`/safe/${safe.address}`} className="safe-item">
                <div className="safe-info">
                  <div className="safe-address">{safe.address}</div>
                  <div className="safe-meta">
                    <span>{safe.owners.length} owners</span>
                    <span>•</span>
                    <span>{safe.threshold} threshold</span>
                  </div>
                </div>
                <div className="arrow">→</div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
