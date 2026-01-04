const API_BASE = '/api';

export async function registerSafe(address) {
  const response = await fetch(`${API_BASE}/safes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ address })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to register Safe');
  }

  return response.json();
}

export async function getSafes() {
  const response = await fetch(`${API_BASE}/safes`);

  if (!response.ok) {
    throw new Error('Failed to fetch Safes');
  }

  return response.json();
}

export async function getSafe(address) {
  const response = await fetch(`${API_BASE}/safes/${address}`);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to fetch Safe');
  }

  return response.json();
}

export async function createProposal(safeAddress, { to, value, creatorAddress }) {
  const response = await fetch(`${API_BASE}/safes/${safeAddress}/proposals`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      to,
      value,
      creator_address: creatorAddress
    })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to create proposal');
  }

  return response.json();
}

export async function getProposals(safeAddress) {
  const response = await fetch(`${API_BASE}/safes/${safeAddress}/proposals`);

  if (!response.ok) {
    throw new Error('Failed to fetch proposals');
  }

  return response.json();
}

export async function getProposal(proposalId) {
  const response = await fetch(`${API_BASE}/proposals/${proposalId}`);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to fetch proposal');
  }

  return response.json();
}

export async function submitSignature(proposalId, { signer, signature }) {
  const response = await fetch(`${API_BASE}/proposals/${proposalId}/signatures`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ signer, signature })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to submit signature');
  }

  return response.json();
}

export async function getExecutionData(proposalId) {
  const response = await fetch(`${API_BASE}/proposals/${proposalId}/execute`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to get execution data');
  }

  return response.json();
}

export async function markProposalExecuted(proposalId, txHash) {
  const response = await fetch(`${API_BASE}/proposals/${proposalId}/executed`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tx_hash: txHash })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to mark proposal as executed');
  }

  return response.json();
}

export async function prepareSafeDeployment(owners, threshold) {
  const response = await fetch(`${API_BASE}/safe_deployments/prepare`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ owners, threshold })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to prepare deployment');
  }

  return response.json();
}
