// main app file
// password manager that stores everything locally (no server needed)

var { useState, useEffect } = React


// ---- small helper functions ----

function saveToStorage(key, value) {
    localStorage.setItem(key, JSON.stringify(value))
}

function getFromStorage(key) {
    var item = localStorage.getItem(key)
    if (item == null) return null
    return JSON.parse(item)
}

// check if user has already set a master password before
function isFirstTime() {
    var check = localStorage.getItem('vault_check')
    if (check == null) return true
    return false
}


// ---- Login / Setup Screen ----

function LoginScreen({ onLogin }) {

    var [password, setPassword] = useState('')
    var [confirm, setConfirm] = useState('')
    var [error, setError] = useState('')
    var [loading, setLoading] = useState(false)
    var [firstTime, setFirstTime] = useState(isFirstTime())

    async function handleSubmit() {
        if (password.length < 6) {
            setError('Password must be at least 6 characters')
            return
        }

        if (firstTime && password !== confirm) {
            setError('Passwords do not match')
            return
        }

        setLoading(true)
        setError('')

        if (firstTime) {
            // first time setup - encrypt a test string to verify later
            var encrypted = await encryptText('vault_ok', password)
            localStorage.setItem('vault_check', encrypted)
            localStorage.setItem('passwords', JSON.stringify([]))
            onLogin(password)
        } else {
            // returning user - check if password is correct
            var stored = localStorage.getItem('vault_check')
            var result = await decryptText(stored, password)
            if (result === 'vault_ok') {
                onLogin(password)
            } else {
                setError('Wrong master password')
                setLoading(false)
            }
        }
    }

    function handleKeyDown(e) {
        if (e.key === 'Enter') {
            handleSubmit()
        }
    }

    return (
        <div className="app-container">
            <div className="login-box">
                <h2>{firstTime ? 'Welcome 👋' : 'Welcome back'}</h2>
                <p>{firstTime ? 'Create a master password to get started' : 'Enter your master password to unlock your vault'}</p>

                {error && <div className="error-msg">{error}</div>}

                <input
                    type="password"
                    placeholder="Master password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    onKeyDown={handleKeyDown}
                />

                {firstTime && (
                    <input
                        type="password"
                        placeholder="Confirm master password"
                        value={confirm}
                        onChange={e => setConfirm(e.target.value)}
                        onKeyDown={handleKeyDown}
                    />
                )}

                <button className="btn-primary" onClick={handleSubmit} disabled={loading}>
                    {loading ? 'Please wait...' : firstTime ? 'Create vault' : 'Unlock'}
                </button>
            </div>
        </div>
    )
}


// ---- Add Password Form ----

function AddPasswordForm({ masterPassword, onSave, onCancel }) {

    var [site, setSite] = useState('')
    var [username, setUsername] = useState('')
    var [pass, setPass] = useState('')
    var [loading, setLoading] = useState(false)
    var [error, setError] = useState('')

    async function handleSave() {
        if (site.trim() === '') {
            setError('Site name is required')
            return
        }
        if (pass.trim() === '') {
            setError('Password is required')
            return
        }

        setLoading(true)

        // encrypt the password before saving
        var encryptedPass = await encryptText(pass, masterPassword)

        var newEntry = {
            id: Date.now(),  // use timestamp as id, simple enough
            site: site.trim(),
            username: username.trim(),
            password: encryptedPass
        }

        onSave(newEntry)
    }

    return (
        <div className="add-form">
            <h3>Add new password</h3>

            {error && <div className="error-msg">{error}</div>}

            <div className="form-row">
                <label>Website / App name</label>
                <input
                    type="text"
                    placeholder="e.g. Gmail, Twitter"
                    value={site}
                    onChange={e => setSite(e.target.value)}
                />
            </div>

            <div className="form-row">
                <label>Username or email</label>
                <input
                    type="text"
                    placeholder="your@email.com"
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                />
            </div>

            <div className="form-row">
                <label>Password</label>
                <input
                    type="password"
                    placeholder="Enter password"
                    value={pass}
                    onChange={e => setPass(e.target.value)}
                />
            </div>

            <button className="btn-small" onClick={handleSave} disabled={loading}>
                {loading ? 'Saving...' : 'Save'}
            </button>
            <button className="btn-cancel" onClick={onCancel}>Cancel</button>
        </div>
    )
}


// ---- View Password Modal ----

function ViewModal({ entry, masterPassword, onClose }) {

    var [decryptedPass, setDecryptedPass] = useState('Decrypting...')
    var [copied, setCopied] = useState('')

    // decrypt when modal opens
    useEffect(() => {
        async function decrypt() {
            var plain = await decryptText(entry.password, masterPassword)
            if (plain == null) {
                setDecryptedPass('Error decrypting')
            } else {
                setDecryptedPass(plain)
            }
        }
        decrypt()
    }, [])

    function copyToClipboard(text, label) {
        navigator.clipboard.writeText(text).then(() => {
            setCopied(label)
            setTimeout(() => setCopied(''), 2000)
        })
    }

    return (
        <div className="modal-bg" onClick={onClose}>
            <div className="modal-box" onClick={e => e.stopPropagation()}>
                <h3>{entry.site}</h3>

                {entry.username !== '' && (
                    <div className="modal-field">
                        <label>Username</label>
                        <div className="value">
                            <span>{entry.username}</span>
                            <button className="copy-btn" onClick={() => copyToClipboard(entry.username, 'username')}>
                                {copied === 'username' ? 'Copied!' : 'Copy'}
                            </button>
                        </div>
                    </div>
                )}

                <div className="modal-field">
                    <label>Password</label>
                    <div className="value">
                        <span>{decryptedPass}</span>
                        <button className="copy-btn" onClick={() => copyToClipboard(decryptedPass, 'password')}>
                            {copied === 'password' ? 'Copied!' : 'Copy'}
                        </button>
                    </div>
                </div>

                <button className="modal-close" onClick={onClose}>Close</button>
            </div>
        </div>
    )
}


// ---- Main Dashboard ----

function Dashboard({ masterPassword, onLogout }) {

    var [passwords, setPasswords] = useState([])
    var [showAddForm, setShowAddForm] = useState(false)
    var [viewingEntry, setViewingEntry] = useState(null)

    // load saved passwords on start
    useEffect(() => {
        var saved = getFromStorage('passwords')
        if (saved != null) {
            setPasswords(saved)
        }
    }, [])

    function handleSaveNew(newEntry) {
        var updated = [...passwords, newEntry]
        setPasswords(updated)
        saveToStorage('passwords', updated)
        setShowAddForm(false)
    }

    function handleDelete(id) {
        var sure = window.confirm('Delete this password?')
        if (!sure) return

        var updated = passwords.filter(p => p.id !== id)
        setPasswords(updated)
        saveToStorage('passwords', updated)
    }

    function handleLogout() {
        onLogout()
    }

    return (
        <div className="app-container">
            <div className="header">
                <h1>🔐 My Vault</h1>
                <button className="logout-btn" onClick={handleLogout}>Lock</button>
            </div>

            {showAddForm ? (
                <AddPasswordForm
                    masterPassword={masterPassword}
                    onSave={handleSaveNew}
                    onCancel={() => setShowAddForm(false)}
                />
            ) : (
                <div className="top-bar">
                    <span>{passwords.length} saved {passwords.length === 1 ? 'password' : 'passwords'}</span>
                    <button className="btn-small" onClick={() => setShowAddForm(true)}>+ Add</button>
                </div>
            )}

            {passwords.length === 0 && !showAddForm && (
                <div className="empty-state">
                    <p>No passwords saved yet.</p>
                    <p>Click Add to get started.</p>
                </div>
            )}

            <ul className="pass-list">
                {passwords.map(function(item) {
                    return (
                        <li key={item.id} className="pass-item">
                            <div>
                                <div className="site-name">{item.site}</div>
                                {item.username && <div className="username">{item.username}</div>}
                            </div>
                            <div className="item-actions">
                                <button className="btn-icon" onClick={() => setViewingEntry(item)}>View</button>
                                <button className="btn-icon delete" onClick={() => handleDelete(item.id)}>Delete</button>
                            </div>
                        </li>
                    )
                })}
            </ul>

            {viewingEntry && (
                <ViewModal
                    entry={viewingEntry}
                    masterPassword={masterPassword}
                    onClose={() => setViewingEntry(null)}
                />
            )}
        </div>
    )
}


// ---- Root App Component ----

function App() {

    var [masterKey, setMasterKey] = useState(null)

    function handleLogin(password) {
        setMasterKey(password)
    }

    function handleLogout() {
        setMasterKey(null)
    }

    if (masterKey == null) {
        return <LoginScreen onLogin={handleLogin} />
    }

    return <Dashboard masterPassword={masterKey} onLogout={handleLogout} />
}


// render the app
var container = document.getElementById('root')
var root = ReactDOM.createRoot(container)
root.render(<App />)
