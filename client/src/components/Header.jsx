import { Link } from 'react-router-dom';
import { useWallet } from '../context/WalletContext';

export default function Header() {
  const { account, connectWallet, disconnectWallet, isConnected, isConnecting } = useWallet();

  return (
    <header className="header">
      <div className="container header-content">
        <Link to="/" className="logo">
          <h1>Multisig Coordinator</h1>
        </Link>

        <nav className="nav">
          <Link to="/">Home</Link>
          <a
            href="https://github.com/tim-br/multisig-coordinator"
            target="_blank"
            rel="noopener noreferrer"
            className="github-link"
          >
            GitHub
          </a>
        </nav>

        <div className="wallet-section">
          {isConnected ? (
            <div className="wallet-connected">
              <span className="address">
                {account.slice(0, 6)}...{account.slice(-4)}
              </span>
              <button onClick={disconnectWallet} className="btn btn-secondary">
                Disconnect
              </button>
            </div>
          ) : (
            <button
              onClick={connectWallet}
              className="btn btn-primary"
              disabled={isConnecting}
            >
              {isConnecting ? 'Connecting...' : 'Connect Wallet'}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
