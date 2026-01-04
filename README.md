# Multisig Coordinator

A web application for coordinating multi-signature transactions for Gnosis Safe wallets on Ethereum Sepolia testnet. Users can register existing Safes, create ETH transfer proposals, collect signatures from multiple owners, and execute transactions when the threshold is met.

## Tech Stack

- **Backend**: Ruby on Rails 7 API
- **Database**: SQLite
- **Frontend**: React 19 + Vite
- **Blockchain**: Ethereum Sepolia testnet
- **Web3**: ethers.js v6

## Features

- ✅ Register existing Gnosis Safe wallets
- ✅ Create proposals to send ETH
- ✅ Sign proposals with MetaMask (EIP-712)
- ✅ Automatic status tracking (pending → ready → executed)
- ✅ Execute transactions when threshold is met
- ✅ Clean, modern fintech UI

## Prerequisites

- Ruby 3.0.2+
- Node.js 18+
- MetaMask browser extension
- A Gnosis Safe deployed on Sepolia (or create one at https://app.safe.global)

## Local Development Setup

### 1. Clone and Install Dependencies

```bash
# Install Rails dependencies
bundle install

# Install frontend dependencies
cd client
npm install
cd ..
```

### 2. Configure Environment

```bash
# Copy environment file
cp .env.example .env

# Edit .env if needed (default Sepolia RPC should work)
```

### 3. Setup Database

```bash
# Run migrations
bin/rails db:migrate
```

### 4. Start Development Servers

**Terminal 1 - Rails API:**
```bash
bin/rails server
# Runs on http://localhost:3000
```

**Terminal 2 - React Frontend:**
```bash
cd client
npm run dev
# Runs on http://localhost:5173
```

Visit http://localhost:5173 in your browser.

## Usage Flow

### 1. Register a Safe

1. Go to the home page
2. Paste your existing Gnosis Safe address (Sepolia network)
3. Click "Register Safe"
   - The backend will fetch owners and threshold from the blockchain
   - Safe details are stored in the database

### 2. Create a Proposal

1. Click on your registered Safe
2. Click "Create Proposal"
3. Enter:
   - **Recipient address**: Where to send ETH
   - **Amount**: ETH to send (e.g., 0.1)
4. Submit
   - Backend generates the Safe transaction hash
   - Proposal is created with status "pending"

### 3. Sign the Proposal

1. View the proposal details
2. If you're an owner and haven't signed:
   - Click "Sign Transaction"
   - MetaMask will prompt you to sign the message
   - Signature is stored in the database
3. When threshold signatures are collected, status becomes "ready"

### 4. Execute the Transaction

1. Once status is "ready", click "Execute Transaction"
2. MetaMask prompts you to submit the on-chain transaction
3. The transaction is sent to the Gnosis Safe contract
4. On confirmation, the proposal is marked as "executed"

## API Endpoints

### Safes
- `POST /api/safes` - Register existing Safe
- `GET /api/safes` - List all Safes
- `GET /api/safes/:address` - Get Safe details

### Proposals
- `POST /api/safes/:address/proposals` - Create proposal
- `GET /api/safes/:address/proposals` - List proposals for Safe
- `GET /api/proposals/:id` - Get proposal details

### Signatures
- `POST /api/proposals/:id/signatures` - Submit signature

### Execution
- `POST /api/proposals/:id/execute` - Get execution data (packed signatures)
- `PATCH /api/proposals/:id/executed` - Mark proposal as executed

## Architecture

### Backend Services

**EthereumRpc** (`app/services/ethereum_rpc.rb`)
- Makes JSON-RPC calls to Sepolia
- Methods: `eth_call`, `get_code`, `get_transaction_receipt`

**GnosisSafeService** (`app/services/gnosis_safe_service.rb`)
- Fetches Safe info from blockchain
- Methods: `fetch_owners`, `fetch_threshold`, `fetch_nonce`

**SafeTxHashService** (`app/services/safe_tx_hash_service.rb`)
- Generates EIP-712 Safe transaction hashes
- Returns structured EIP-712 data for frontend signing

### Frontend

**WalletContext** (`client/src/context/WalletContext.jsx`)
- Manages MetaMask connection
- Provides wallet state throughout app
- Handles network switching to Sepolia

**Pages:**
- `Home` - Register and list Safes
- `SafeDetail` - View Safe info and proposals
- `CreateProposal` - Create new ETH transfer proposals
- `ProposalDetail` - Sign and execute proposals

## Production Build

### Local Production Build

```bash
# Build frontend (outputs to public/)
cd client
npm run build
cd ..

# Start Rails server (serves built frontend)
bin/rails server -e production
```

Rails will serve the React app from `public/` and handle API requests at `/api/*`.

### Deployment to Fly.io

This app is configured for deployment to Fly.io with Docker.

#### Initial Setup

```bash
# Install Fly CLI
brew install flyctl

# Login to Fly.io
fly auth login

# Create app (only needed once)
fly apps create multisig-coordinator

# Create persistent volume for SQLite database
fly volumes create data --size 1 --region sjc

# Set environment variables
fly secrets set SEPOLIA_RPC_URL=https://eth-sepolia.public.blastapi.io
fly secrets set CHAIN_ID=11155111
```

#### Deploy

```bash
# Deploy the application
fly deploy

# Check deployment status
fly status

# View logs
fly logs

# SSH into the container
fly ssh console

# Reset database (if needed)
fly ssh console -C "sh -c 'cd /app && DISABLE_DATABASE_ENVIRONMENT_CHECK=1 bin/rails db:reset'"
```

The app will be available at `https://multisig-coordinator.fly.dev/`

## Environment Variables

```bash
SEPOLIA_RPC_URL=https://eth-sepolia.public.blastapi.io  # Sepolia RPC endpoint
CHAIN_ID=11155111                                       # Sepolia chain ID
RAILS_ENV=development                                   # Rails environment
```

## Testing

### Manual Testing with a Real Safe

1. **Create a Safe on Sepolia**:
   - Go to https://app.safe.global
   - Connect wallet to Sepolia
   - Create a new Safe (2/3 or 1/2 multisig recommended for testing)
   - Note the Safe address

2. **Fund the Safe**:
   - Get Sepolia ETH from https://sepoliafaucet.com
   - Send some ETH to your Safe address

3. **Register and Test**:
   - Register Safe in Multisig Coordinator
   - Create a proposal to send 0.01 ETH to any address
   - Sign with required number of owners
   - Execute the transaction
   - Verify on https://sepolia.etherscan.io

## Troubleshooting

**"No contract found at address"**
- Verify Safe is deployed on Sepolia network
- Check address is correct (42 characters, starts with 0x)

**"Not enough signatures"**
- Ensure all owners have signed
- Check threshold requirement (e.g., 2/3 needs 2 signatures)

**MetaMask signature fails**
- Make sure you're connected to Sepolia network
- Try refreshing the page

**Transaction execution fails**
- Verify Safe has sufficient ETH balance
- Check that the nonce is current
- Ensure all signatures are from valid owners

## How It Works

### EIP-712 Signature Flow

1. **Proposal Creation**: Backend generates a Safe transaction hash using EIP-712 typed data
2. **Signature Collection**: Owners sign the EIP-712 message via MetaMask (off-chain)
3. **Signature Packing**: Backend sorts signatures by signer address and concatenates them
4. **Execution**: Anyone can submit the transaction to the Safe contract with packed signatures

### Safe Transaction Hash Calculation

The backend implements Gnosis Safe's EIP-712 hash calculation in Ruby:

```ruby
# Domain separator
keccak256(abi.encode(
  DOMAIN_SEPARATOR_TYPEHASH,
  chainId,
  safeAddress
))

# Safe transaction data
keccak256(abi.encode(
  SAFE_TX_TYPEHASH,
  to,
  value,
  keccak256(data),
  operation,
  safeTxGas,
  baseGas,
  gasPrice,
  gasToken,
  refundReceiver,
  nonce
))

# Final hash: keccak256("\x19\x01" + domainSeparator + safeTxHash)
```

This matches the hash that Gnosis Safe contracts verify on-chain.

## Security Considerations

- This is a **coordination tool** - it collects and relays signatures but does not hold funds
- Signatures are **non-custodial** - only owners can sign with their private keys
- All signatures are **verified on-chain** by the Safe contract during execution
- The backend cannot forge signatures or execute transactions without proper threshold
- Always verify transaction details before signing in MetaMask

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

MIT License - see [LICENSE](LICENSE) file for details
