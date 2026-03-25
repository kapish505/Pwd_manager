import React, { useState } from 'react';

function AddPassword({ contract }) {
    // state variables
  const [website, setWebsite] = useState("");
      const [username, setUsername] = useState("");
  const [pwd, setPwd] = useState("");
  const [statusMsg, setStatusMsg] = useState({ text: "", type: "" });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatusMsg({ text: "", type: "" });

    if (contract == null) {
      setStatusMsg({ text: "Contract is not loaded yet!", type: "error" });
      return;
    }

    try {
        console.log("encrypting...");
      // basic encryption
      let encryptedPwd = btoa(pwd); 
      
      setStatusMsg({ text: "Sending to blockchain please wait...", type: "info" });
      
      // send to contract
      const tx = await contract.addPassword(website, username, encryptedPwd);
      await tx.wait(); // wait for mine
      
      console.log("success");
      setStatusMsg({ text: "Password saved on blockchain successfully!", type: "success" });
      
      // clear form
      setWebsite("");
      setUsername("");
      setPwd("");
      
      setTimeout(() => {
        setStatusMsg({ text: "", type: "" });
      }, 5000);

    } catch (err) {
        console.error("error adding", err);
      setStatusMsg({ text: "Error saving password: " + err.message, type: "error" });
    }
  };

  return (
    <div className="panel box-panel">
      <h3>Add Credential</h3>
  <form onSubmit={handleSubmit} className="custom-form">
        <div className="input-group">
          <input 
            type="text" 
            placeholder="Website Name" 
            value={website} 
            onChange={(e) => setWebsite(e.target.value)} 
            required
          />
        </div>
        
    <div className="input-group">
          <input 
            type="text" 
            placeholder="Username" 
            value={username} 
            onChange={(e) => setUsername(e.target.value)} 
            required
          />
        </div>

        <div className="input-group">
          <input 
            type="password" 
            placeholder="Password" 
            value={pwd} 
            onChange={(e) => setPwd(e.target.value)} 
            required
          />
        </div>

        <button type="submit" className="btn-primary">Save to Vault</button>
  </form>

      {statusMsg.text != "" ? (
        <div className={`status-msg ${statusMsg.type}`}>
          {statusMsg.text}
        </div>
      ) : null}
    </div>
  );
}
export default AddPassword;
