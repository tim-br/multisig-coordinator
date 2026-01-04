import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getSafe, getProposals } from '../utils/api';
import { useWallet } from '../context/WalletContext';

export default function SafeDetail() {
  const { address } = useParams();
  const [safe, setSafe] = useState(null);
  const [proposals, setProposals] = useState([]);
  const [loading, setLoading] = useState(true);
  const { account, isConnected } = useWallet();

  useEffect(() => {
    loadSafeData();
  }, [address]);

  async function loadSafeData() {
    try {
      setLoading(true);
      const [safeData, proposalsData] = await Promise.all([
        getSafe(address),
        getProposals(address)
      ]);
      setSafe(safeData);
      setProposals(proposalsData);
    } catch (err) {
      console.error('Failed to load safe data:', err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return <div className="page"><p>Loading...</p></div>;
  }

  if (!safe) {
    return <div className="page"><p>Safe not found</p></div>;
  }

  const isOwner = account && safe.owners.map(a => a.toLowerCase()).includes(account.toLowerCase());

  function getStatusBadge(proposal) {
    if (proposal.status === 'executed') {
      return <span className="badge badge-success">Executed</span>;
    }
    if (proposal.status === 'ready') {
      return <span className="badge badge-ready">Ready to Execute</span>;
    }
    return (
      <span className="badge badge-pending">
        {proposal.signatures_count}/{proposal.threshold} signatures
      </span>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <h2>Safe Detail</h2>
        <div className="safe-address-full">{safe.address}</div>
      </div>

      <div className="card">
        <h3>Safe Information</h3>
        <div className="info-grid">
          <div className="info-item">
            <label>Threshold</label>
            <div>{safe.threshold} of {safe.owners.length} owners</div>
          </div>
          <div className="info-item">
            <label>Chain</label>
            <div>Sepolia Testnet</div>
          </div>
        </div>

        <div className="info-item">
          <label>Owners</label>
          <div className="owners-list">
            {safe.owners.map((owner, idx) => (
              <div key={idx} className="owner-address">
                {owner}
                {account && owner.toLowerCase() === account.toLowerCase() && (
                  <span className="badge badge-primary">You</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>Proposals</h3>
          {isOwner && (
            <Link
              to={`/safe/${address}/proposals/new`}
              className="btn btn-primary"
            >
              Create Proposal
            </Link>
          )}
        </div>

        {proposals.length === 0 ? (
          <p className="empty-state">No proposals yet. Create one to get started.</p>
        ) : (
          <div className="proposals-list">
            {proposals.map((proposal) => (
              <Link
                key={proposal.id}
                to={`/proposal/${proposal.id}`}
                className="proposal-item"
              >
                <div className="proposal-info">
                  <div className="proposal-title">
                    Send {(Number(proposal.value) / 1e18).toFixed(4)} ETH
                  </div>
                  <div className="proposal-meta">
                    To: {proposal.to_address.slice(0, 10)}...{proposal.to_address.slice(-8)}
                  </div>
                  <div className="proposal-meta">
                    Created: {new Date(proposal.created_at).toLocaleString()}
                  </div>
                </div>
                <div className="proposal-status">
                  {getStatusBadge(proposal)}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {!isConnected && (
        <div className="info-banner">
          Connect your wallet to create proposals and sign transactions
        </div>
      )}

      {isConnected && !isOwner && (
        <div className="info-banner">
          You are not an owner of this Safe. You can view proposals but cannot create or sign them.
        </div>
      )}
    </div>
  );
}
