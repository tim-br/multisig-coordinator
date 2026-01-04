import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { WalletProvider } from './context/WalletContext';
import Header from './components/Header';
import Home from './pages/Home';
import SafeDetail from './pages/SafeDetail';
import CreateProposal from './pages/CreateProposal';
import ProposalDetail from './pages/ProposalDetail';
import './App.css';

function App() {
  return (
    <WalletProvider>
      <BrowserRouter>
        <div className="app">
          <Header />
          <main className="container">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/safe/:address" element={<SafeDetail />} />
              <Route path="/safe/:address/proposals/new" element={<CreateProposal />} />
              <Route path="/proposal/:id" element={<ProposalDetail />} />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </WalletProvider>
  );
}

export default App;
