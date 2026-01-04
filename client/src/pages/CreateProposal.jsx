import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getSafe, createProposal } from '../utils/api';
import { useWallet } from '../context/WalletContext';
import { parseEther } from 'ethers';

export default function CreateProposal() {
  const { address } = useParams();
  const navigate = useNavigate();
  const { account, isConnected } = useWallet();

  const [safe, setSafe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');

  useEffect(() => {
    loadSafe();
  }, [address]);

  async function loadSafe() {
    try {
      const data = await getSafe(address);
      setSafe(data);

      // Check if user is an owner
      if (account && !data.owners.map(a => a.toLowerCase()).includes(account.toLowerCase())) {
        setError('You are not an owner of this Safe');
      }
    } catch (err) {
      setError('Failed to load Safe');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!isConnected) {
      setError('Please connect your wallet');
      return;
    }

    if (!recipient.match(/^0x[a-fA-F0-9]{40}$/)) {
      setError('Invalid recipient address');
      return;
    }

    if (!amount || Number(amount) <= 0) {
      setError('Invalid amount');
      return;
    }

    try {
      setCreating(true);

      // Convert ETH to wei
      const valueInWei = parseEther(amount).toString();

      const proposal = await createProposal(address, {
        to: recipient,
        value: valueInWei,
        creatorAddress: account
      });

      navigate(`/proposal/${proposal.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  }

  if (loading) {
    return <div className="page"><p>Loading...</p></div>;
  }

  if (!safe) {
    return <div className="page"><p>Safe not found</p></div>;
  }

  return (
    <div className="page">
      <div className="page-header">
        <h2>Create Proposal</h2>
        <p>Create a proposal to send ETH from the Safe</p>
      </div>

      <div className="card">
        <div className="info-item">
          <label>Safe Address</label>
          <div className="safe-address-full">{safe.address}</div>
        </div>

        <form onSubmit={handleSubmit} className="form">
          <div className="form-group">
            <label htmlFor="recipient">Recipient Address</label>
            <input
              type="text"
              id="recipient"
              placeholder="0x..."
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              className="input"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="amount">Amount (ETH)</label>
            <input
              type="number"
              id="amount"
              placeholder="0.1"
              step="0.000001"
              min="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="input"
              required
            />
          </div>

          {error && <div className="error">{error}</div>}

          <div className="form-actions">
            <button
              type="button"
              onClick={() => navigate(`/safe/${address}`)}
              className="btn btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={creating || !isConnected}
            >
              {creating ? 'Creating...' : 'Create Proposal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
