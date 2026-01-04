import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getProposal, submitSignature, getExecutionData, markProposalExecuted } from '../utils/api';
import { useWallet } from '../context/WalletContext';
import { Contract, keccak256, AbiCoder } from 'ethers';

const SAFE_ABI = [
  'function execTransaction(address to, uint256 value, bytes calldata data, uint8 operation, uint256 safeTxGas, uint256 baseGas, uint256 gasPrice, address gasToken, address payable refundReceiver, bytes memory signatures) public payable returns (bool success)',
  'function nonce() public view returns (uint256)'
];

export default function ProposalDetail() {
  const { id } = useParams();
  const { account, provider, isConnected } = useWallet();

  const [proposal, setProposal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [signing, setSigning] = useState(false);
  const [executing, setExecuting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    loadProposal();
  }, [id]);

  async function loadProposal() {
    try {
      setLoading(true);
      const data = await getProposal(id);
      setProposal(data);
    } catch (err) {
      setError('Failed to load proposal');
    } finally {
      setLoading(false);
    }
  }

  async function handleSign() {
    if (!isConnected || !provider) {
      setError('Please connect your wallet');
      return;
    }

    try {
      setSigning(true);
      setError('');
      setSuccess('');

      // Get the signer
      const signer = await provider.getSigner();

      // Build EIP-712 typed data for Gnosis Safe
      const domain = {
        chainId: 11155111, // Sepolia
        verifyingContract: proposal.safe_address
      };

      const types = {
        SafeTx: [
          { name: 'to', type: 'address' },
          { name: 'value', type: 'uint256' },
          { name: 'data', type: 'bytes' },
          { name: 'operation', type: 'uint8' },
          { name: 'safeTxGas', type: 'uint256' },
          { name: 'baseGas', type: 'uint256' },
          { name: 'gasPrice', type: 'uint256' },
          { name: 'gasToken', type: 'address' },
          { name: 'refundReceiver', type: 'address' },
          { name: 'nonce', type: 'uint256' }
        ]
      };

      const message = {
        to: proposal.to_address,
        value: proposal.value,
        data: proposal.data,
        operation: proposal.operation,
        safeTxGas: '0',
        baseGas: '0',
        gasPrice: '0',
        gasToken: '0x0000000000000000000000000000000000000000',
        refundReceiver: '0x0000000000000000000000000000000000000000',
        nonce: proposal.nonce
      };

      // Sign using EIP-712
      const signature = await signer.signTypedData(domain, types, message);

      // Submit signature to backend
      await submitSignature(id, {
        signer: account,
        signature: signature
      });

      setSuccess('Signature submitted successfully!');
      await loadProposal();
    } catch (err) {
      console.error('Signing error:', err);
      setError(err.message || 'Failed to sign transaction');
    } finally {
      setSigning(false);
    }
  }

  async function handleExecute() {
    if (!isConnected || !provider) {
      setError('Please connect your wallet');
      return;
    }

    try {
      setExecuting(true);
      setError('');
      setSuccess('');

      // Get execution data from backend (packed signatures)
      const executionData = await getExecutionData(id);

      console.log('Execution data:', executionData);
      console.log('Transaction details:', {
        to: executionData.transaction.to,
        value: executionData.transaction.value,
        data: executionData.transaction.data,
        operation: executionData.transaction.operation,
        nonce: executionData.transaction.nonce
      });

      // Get signer
      const signer = await provider.getSigner();

      // Create Safe contract instance
      const safeContract = new Contract(
        executionData.to,
        SAFE_ABI,
        signer
      );

      // Verify nonce matches current Safe nonce
      const currentNonce = await safeContract.nonce();
      console.log('Proposal nonce:', executionData.transaction.nonce);
      console.log('Current Safe nonce:', currentNonce.toString());
      console.log('Signatures (hex):', executionData.signatures);
      console.log('Signatures length:', executionData.signatures.length - 2, 'characters =', (executionData.signatures.length - 2) / 2, 'bytes');

      if (BigInt(executionData.transaction.nonce) !== currentNonce) {
        throw new Error(`Nonce mismatch! Proposal nonce is ${executionData.transaction.nonce} but Safe nonce is ${currentNonce}. Another transaction may have been executed.`);
      }

      // First, try to estimate gas to catch errors early
      try {
        await safeContract.execTransaction.estimateGas(
          executionData.transaction.to,
          executionData.transaction.value,
          executionData.transaction.data,
          executionData.transaction.operation,
          executionData.transaction.safeTxGas,
          executionData.transaction.baseGas,
          executionData.transaction.gasPrice,
          executionData.transaction.gasToken,
          executionData.transaction.refundReceiver,
          executionData.signatures
        );
      } catch (estimateErr) {
        console.error('Gas estimation failed:', estimateErr);
        throw new Error(`Transaction will fail: ${estimateErr.reason || estimateErr.message}`);
      }

      // Execute transaction
      const tx = await safeContract.execTransaction(
        executionData.transaction.to,
        executionData.transaction.value,
        executionData.transaction.data,
        executionData.transaction.operation,
        executionData.transaction.safeTxGas,
        executionData.transaction.baseGas,
        executionData.transaction.gasPrice,
        executionData.transaction.gasToken,
        executionData.transaction.refundReceiver,
        executionData.signatures
      );

      setSuccess(`Transaction submitted! Hash: ${tx.hash}`);

      // Wait for confirmation
      await tx.wait();

      // Mark as executed in backend
      await markProposalExecuted(id, tx.hash);

      setSuccess(`Transaction executed successfully! Hash: ${tx.hash}`);
      await loadProposal();
    } catch (err) {
      console.error('Execution error:', err);
      setError(err.reason || err.message || 'Failed to execute transaction');
    } finally {
      setExecuting(false);
    }
  }

  if (loading) {
    return <div className="page"><p>Loading...</p></div>;
  }

  if (!proposal) {
    return <div className="page"><p>Proposal not found</p></div>;
  }

  const isOwner = account && proposal.owners.map(a => a.toLowerCase()).includes(account.toLowerCase());
  const hasSigned = account && proposal.signatures.some(
    sig => sig.signer_address.toLowerCase() === account.toLowerCase()
  );
  const canSign = isOwner && !hasSigned && proposal.status !== 'executed';
  const canExecute = proposal.status === 'ready' && proposal.status !== 'executed';

  return (
    <div className="page">
      <div className="page-header">
        <h2>Proposal Detail</h2>
        <Link to={`/safe/${proposal.safe_address}`} className="back-link">
          ← Back to Safe
        </Link>
      </div>

      <div className="card">
        <div className="proposal-status-banner">
          {proposal.status === 'executed' && (
            <div className="status-banner status-executed">
              ✓ Executed
              {proposal.executed_tx_hash && (
                <a
                  href={`https://sepolia.etherscan.io/tx/${proposal.executed_tx_hash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tx-link"
                >
                  View on Etherscan →
                </a>
              )}
            </div>
          )}
          {proposal.status === 'ready' && (
            <div className="status-banner status-ready">
              Ready to Execute ({proposal.signatures.length}/{proposal.threshold} signatures)
            </div>
          )}
          {proposal.status === 'pending' && (
            <div className="status-banner status-pending">
              Collecting Signatures ({proposal.signatures.length}/{proposal.threshold})
            </div>
          )}
        </div>

        <h3>Transaction Details</h3>
        <div className="info-grid">
          <div className="info-item">
            <label>Action</label>
            <div>Send ETH</div>
          </div>
          <div className="info-item">
            <label>To</label>
            <div className="mono">{proposal.to_address}</div>
          </div>
          <div className="info-item">
            <label>Amount</label>
            <div>{(Number(proposal.value) / 1e18).toFixed(6)} ETH</div>
          </div>
          <div className="info-item">
            <label>Nonce</label>
            <div>{proposal.nonce}</div>
          </div>
        </div>

        <div className="info-item">
          <label>Safe Transaction Hash</label>
          <div className="mono tx-hash">{proposal.safe_tx_hash}</div>
        </div>

        {proposal.creator_address && (
          <div className="info-item">
            <label>Created By</label>
            <div className="mono">{proposal.creator_address}</div>
          </div>
        )}
      </div>

      <div className="card">
        <h3>Signatures ({proposal.signatures.length}/{proposal.threshold})</h3>

        {proposal.signatures.length === 0 ? (
          <p className="empty-state">No signatures yet. Be the first to sign!</p>
        ) : (
          <div className="signatures-list">
            {proposal.signatures.map((sig, idx) => (
              <div key={idx} className="signature-item">
                <div className="signature-info">
                  <div className="signer-address">
                    {sig.signer_address}
                    {account && sig.signer_address.toLowerCase() === account.toLowerCase() && (
                      <span className="badge badge-primary">You</span>
                    )}
                  </div>
                  <div className="signature-time">
                    {new Date(sig.created_at).toLocaleString()}
                  </div>
                </div>
                <div className="signature-check">✓</div>
              </div>
            ))}
          </div>
        )}

        {canSign && (
          <button
            onClick={handleSign}
            className="btn btn-primary"
            disabled={signing}
          >
            {signing ? 'Signing...' : 'Sign Transaction'}
          </button>
        )}

        {hasSigned && proposal.status !== 'executed' && (
          <div className="info-banner success">
            You have signed this transaction
          </div>
        )}
      </div>

      {canExecute && (
        <div className="card">
          <h3>Execute Transaction</h3>
          <p>
            This proposal has collected enough signatures and is ready to be executed.
            Anyone can trigger the execution.
          </p>

          <button
            onClick={handleExecute}
            className="btn btn-success"
            disabled={executing}
          >
            {executing ? 'Executing...' : 'Execute Transaction'}
          </button>
        </div>
      )}

      {error && <div className="error-banner">{error}</div>}
      {success && <div className="success-banner">{success}</div>}

      {!isConnected && (
        <div className="info-banner">
          Connect your wallet to sign this transaction
        </div>
      )}

      {isConnected && !isOwner && (
        <div className="info-banner">
          You are not an owner of this Safe
        </div>
      )}
    </div>
  );
}
