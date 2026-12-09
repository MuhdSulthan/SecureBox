# SecureBox - PQC Encrypted File Storage App

A secure mobile application that uses Post-Quantum Cryptography to protect your sensitive files, photos, and videos behind a currency converter interface.

## Features

- **Post-Quantum Cryptography**: Uses Kyber for key encapsulation and Dilithium for digital signatures
- **Stealth Mode**: Disguised as a currency converter app
- **Secure Storage**: Encrypted file storage for photos, videos, and documents
- **Biometric Authentication**: Fingerprint and face recognition support
- **Customizable Interface**: Change app icon and name dynamically
- **Cross-Platform**: Works on both Android and iOS

## Security Features

- **Kyber-768**: NIST-approved post-quantum key encapsulation mechanism
- **AES-256-GCM**: Symmetric encryption for file content
- **PBKDF2**: Key derivation from user passwords
- **Secure Keychain**: Hardware-backed key storage
- **Anti-Forensics**: Secure deletion and metadata wiping

## Installation

1. Clone the repository
2. Copy `src/config.example.js` to `src/config.js` and add your API key
3. Install dependencies: `npm install`
4. For iOS: `cd ios && pod install`
5. Run the app: `npm run android` or `npm run ios`

For full debug and release build instructions, see [BUILD.md](BUILD.md).

## Usage

1. Launch the app (appears as currency converter)
2. Use the secret gesture or PIN to access secure mode
3. Authenticate with biometrics or password
4. Store and access your encrypted files securely

## Security Notice

This app uses cutting-edge post-quantum cryptography to protect against future quantum computer attacks. Your data is encrypted with military-grade security.

## License

Private - All rights reserved
