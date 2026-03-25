import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import './App.css';
import AddPassword from './components/AddPassword';
import ViewPasswords from './components/ViewPasswords';

var contractAddress = "0x781439c1cA5D94e4663b67763EbE6c49Aa3d40E7";
// ABI
const contractABI = [
"function addPassword(string website, string username, string password) public",
"function getPasswords() public view returns (tuple(string websiteName, string userName, string pwd)[])"
];

function App() {
  const [currentAccount, setCurrentAccount] = useState("");
  let [contract, setContract] = useState(null);
    const [isConnecting, setIsConnecting] = useState(false);
  const [errorStatus, setErrorStatus] = useState("");

  let targetNetworkId = "0xaa36a7"; // Sepolia network id

  useEffect(() => {
    checkWalletIsConnected();
  }, []);

  async function checkNetwork(eth) {
      if (!eth) { return false; }
      try {
    let chainId = await eth.request({ method: 'eth_chainId' });
    if (chainId.toLowerCase() == targetNetworkId) {
      return true;
    } else {
        try {
            await eth.request({
                method: 'wallet_switchEthereumChain',
                params: [{ chainId: targetNetworkId }],
            });
            return true;
        } catch (e) {
            alert("PLEASE CHANGE YOUR METAMASK NETWORK TO SEPOLIA TESTNET!");
            return false;
        }
    }
      } catch (error) {
    console.error("switch failed", error);
    return false; 
      }
  }

  const checkWalletIsConnected = async () => {
    let { ethereum } = window;
    if (!ethereum) {
        return;
    } else {
        try {
          // get accounts
          let accounts = await ethereum.request({ method: 'eth_accounts' });
          if (accounts.length != 0) {
            setCurrentAccount(accounts[0]);
            let isNetworkCorrect = await checkNetwork(ethereum);
            if (isNetworkCorrect == true) {
              setupContract(ethereum);
            } else {
              setErrorStatus("Please switch to the Sepolia Network in MetaMask to continue using the app.");
            }
          }
        } catch (e) {
          console.log(e);
        }
    }
  }

  const connectWallet = async () => {
    setIsConnecting(true);
    setErrorStatus("");
    try {
      let eth = window.ethereum;
      if (!eth) {
        setErrorStatus("MetaMask is not installed. Please install it to use this app!");
        setIsConnecting(false);
        return;
      }

      let netOk = await checkNetwork(eth);
      if (netOk == false) {
        setErrorStatus("Please switch to Sepolia in your MetaMask to continue.");
        setIsConnecting(false);
        return;
      }

      const accs = await eth.request({ method: "eth_requestAccounts" });
      setCurrentAccount(accs[0]);
      setupContract(eth);
    } catch (error) {
      console.log(error);
      setErrorStatus("Failed to connect wallet: " + error.message);
    }
    setIsConnecting(false);
  }

  const setupContract = async (ethereumProvider) => {
    try {
      let provider = new ethers.BrowserProvider(ethereumProvider);
      let network = await provider.getNetwork();
      
      // confirm it is 11155111
      if (network.chainId != 11155111n) {
          setErrorStatus("Wrong network detected. Please switch to Sepolia (11155111) in your MetaMask.");
          return;
      }

      const signer = await provider.getSigner();
      // create contract
      var passwordContract = new ethers.Contract(contractAddress, contractABI, signer);
      setContract(passwordContract);
      setErrorStatus(""); 
    } catch (err) {
      console.log("Setup contract error:", err);
      // alert("error setting up");
      setErrorStatus("Failed to setup contract. Ensure you are on the Sepolia network.");
    }
  }

  return (
    <div className="app-main-wrapper">
        <div className="background-shapes">
          <div className="shape shape-1"></div>
          <div className="shape shape-2"></div>
        </div>

      <div className="main-container">
        <header className="app-header">
                <h1>Web3 Vault</h1>
            <p className="subtitle">Decentralized Password Manager</p>
        </header>

        {errorStatus != "" ? <div className="error-banner">{errorStatus}</div> : null}

        {currentAccount == "" ? (
          <div className="connect-section">
            <button 
              onClick={connectWallet} 
              className="btn-primary btn-large" 
              disabled={isConnecting}
            >
              {isConnecting ? "Connecting..." : "Connect MetaMask"}
            </button>
          </div>
        ) : (
          <div className="dashboard">
            <div className="wallet-badge">
              <span className="dot online"></span>
              {currentAccount.substring(0, 6)}...{currentAccount.substring(currentAccount.length - 4)}
            </div>

            <div className="panels-container">
                    <AddPassword contract={contract} />
              <ViewPasswords contract={contract} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
