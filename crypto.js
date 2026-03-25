// this file handles encrypting and decrypting passwords
// i found this on MDN and modified it a bit

// turn a string into an array buffer (needed for crypto stuff)
function stringToBuffer(str) {
    var encoder = new TextEncoder()
    return encoder.encode(str)
}

// turn buffer back to string
function bufferToString(buf) {
    var decoder = new TextDecoder()
    return decoder.decode(buf)
}

// convert buffer to base64 so we can store it as a string
function bufferToBase64(buf) {
    var bytes = new Uint8Array(buf)
    var binary = ''
    for (var i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i])
    }
    return window.btoa(binary)
}

// base64 back to buffer
function base64ToBuffer(b64) {
    var binary = window.atob(b64)
    var bytes = new Uint8Array(binary.length)
    for (var i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i)
    }
    return bytes.buffer
}

// make a key from the master password
async function makeKey(masterPassword, salt) {
    var keyMaterial = await window.crypto.subtle.importKey(
        'raw',
        stringToBuffer(masterPassword),
        'PBKDF2',
        false,
        ['deriveKey']
    )

    var key = await window.crypto.subtle.deriveKey(
        {
            name: 'PBKDF2',
            salt: salt,
            iterations: 100000,
            hash: 'SHA-256'
        },
        keyMaterial,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt']
    )

    return key
}

// encrypt some text using the master password
async function encryptText(text, masterPassword) {
    var salt = window.crypto.getRandomValues(new Uint8Array(16))
    var iv = window.crypto.getRandomValues(new Uint8Array(12))
    var key = await makeKey(masterPassword, salt)

    var encrypted = await window.crypto.subtle.encrypt(
        { name: 'AES-GCM', iv: iv },
        key,
        stringToBuffer(text)
    )

    // save salt + iv + encrypted data together
    var result = {
        salt: bufferToBase64(salt),
        iv: bufferToBase64(iv),
        data: bufferToBase64(encrypted)
    }

    return JSON.stringify(result)
}

// decrypt text using master password
async function decryptText(encryptedStr, masterPassword) {
    try {
        var parsed = JSON.parse(encryptedStr)
        var salt = base64ToBuffer(parsed.salt)
        var iv = base64ToBuffer(parsed.iv)
        var data = base64ToBuffer(parsed.data)

        var key = await makeKey(masterPassword, salt)

        var decrypted = await window.crypto.subtle.decrypt(
            { name: 'AES-GCM', iv: iv },
            key,
            data
        )

        return bufferToString(decrypted)
    } catch (e) {
        // wrong password probably
        return null
    }
}
