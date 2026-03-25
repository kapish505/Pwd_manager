import React, { useState, useEffect } from 'react';

const ViewPasswords = ({ contract }) => {
  var [passwordsList, setPasswordsList] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
    // Beginner way: just store ONE index for whichever password is being shown
    let [visibleIndex, setVisibleIndex] = useState(-1);

  async function loadPasswords() {
    if (contract == null) return;
    
    setIsLoading(true);
    try {
        // fetch from contract
      let data = await contract.getPasswords();
      
      let formatted = [];
      for(let i=0; i<data.length; i++) {
          let item = data[i];
        try {
          var decryptedPwd = atob(item.pwd); // decrypt it
        } catch(e) {
            console.log("could not decrypt");
          var decryptedPwd = item.pwd; 
        }
        
        formatted.push({
          website: item.websiteName,
          username: item.userName,
          password: decryptedPwd
        });
      }
      setPasswordsList(formatted);
    } catch (err) {
      console.log("error fetching", err);
    }
    setIsLoading(false);
  }

  useEffect(() => {
      // load when contract is ready
    if (contract) {
      loadPasswords();
    }
  }, [contract]);

  function toggleShow(index) {
        if (visibleIndex == index) {
            setVisibleIndex(-1); // hide it
        } else {
            setVisibleIndex(index); // show this one
        }
  }

  return (
    <div className="panel box-panel vault-panel">
      <div className="panel-header">
    <h3>My Vault</h3>
        <button className="btn-icon" onClick={loadPasswords} disabled={isLoading} title="Refresh Vault">
          {isLoading ? "..." : "🔄"}
        </button>
      </div>

      <div className="vault-list">
        {isLoading == true ? (
          <div className="loading-spinner">Loading passwords from blockchain...</div>
        ) : passwordsList.length == 0 ? (
          <div className="empty-state">No passwords saved yet. Add one!</div>
        ) : (
          passwordsList.map(function(item, index) {
            return (
              <div key={index} className="vault-item">
                <div className="vault-info">
                  <h4>{item.website}</h4>
                  <p>{item.username}</p>
                </div>
                
                <div className="vault-secret">
                  <input 
                    type={visibleIndex == index ? "text" : "password"} 
                    value={item.password} 
                    readOnly 
                    className="secret-input"
                  />
                  <button onClick={() => toggleShow(index)} className="btn-toggle" title="Show/Hide">
                    {visibleIndex == index ? "👁️" : "👁️‍🗨️"}
                  </button>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  );
}
export default ViewPasswords;
