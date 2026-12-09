# SecureBox Quick Start Guide

## 🚀 Ready to Run!

Your SecureBox installation is complete! Here's how to get started:

### 1. Update Dependencies (Recommended)
```bash
npm install
npm audit fix
```

### 2. Start the Development Server
```bash
npm start
```

### 3. Run on Android
```bash
npm run android
```

### 4. Run on iOS (macOS only)
```bash
npm run ios
```

## 📱 How to Use SecureBox

### First Launch
1. **Currency Converter Interface**: The app opens as a normal currency converter
2. **Secret Access**: Tap the title "Currency Converter" **7 times quickly**
3. **Setup Security**: Create your password and enable biometrics (if available)
4. **Start Storing Files**: Add photos, videos, and documents securely

### Daily Usage
1. **Open App**: Looks like a currency converter to anyone watching
2. **Secret Gesture**: 7 quick taps on the title
3. **Authenticate**: Use your password or biometrics
4. **Access Files**: View, add, or manage your encrypted files

## 🔒 Security Features Active

- ✅ **AES-256-GCM Encryption**: Military-grade file encryption
- ✅ **PBKDF2 Key Derivation**: 100,000 iterations for password security
- ✅ **Secure Storage**: Hardware-backed keychain integration
- ✅ **Stealth Mode**: Perfect currency converter disguise
- ✅ **Session Management**: Auto-logout after 5 minutes of inactivity

## 🛠️ Troubleshooting

### Metro Bundler Issues
```bash
npx react-native start --reset-cache
```

### Build Issues
```bash
# Clean and rebuild
cd android
./gradlew clean
cd ..
npm run android
```

### File Permissions (Android)
- Grant camera and storage permissions when prompted
- These are required for secure file storage

## 📁 File Management

### Supported File Types
- **Photos**: JPG, PNG, GIF, WebP
- **Videos**: MP4, MOV, AVI (basic support)
- **Documents**: PDF, TXT, DOC (metadata only)
- **General**: Any file type (encrypted storage)

### File Categories
- **Photos**: Image files automatically categorized
- **Videos**: Video files automatically categorized  
- **Documents**: Text and document files
- **General**: All other file types

## 🔐 Security Best Practices

1. **Strong Password**: Use 8+ characters with mixed case, numbers, symbols
2. **Regular Backups**: Export vault periodically (encrypted)
3. **Keep Updated**: Install app updates for security patches
4. **Device Security**: Use device lock screen and encryption
5. **Discrete Usage**: Remember it's disguised as a currency converter!

## 🎯 Testing the App

### Basic Test Flow
1. Launch app → Currency converter appears
2. Try converting some currencies (works normally)
3. Tap title 7 times → Secret access prompt
4. Set up authentication → Create password
5. Add a test photo → Verify encryption works
6. Logout and re-authenticate → Test security
7. Search and categorize files → Test file management

### Advanced Features
- Change app name in Settings → Stealth customization
- Export/import vault → Backup functionality
- File viewer → Media playback and document preview

## 🚨 Important Notes

- **First Time Setup**: The initial setup creates your encryption keys
- **Password Recovery**: No password recovery - keep it safe!
- **Data Security**: All files are encrypted locally on your device
- **Stealth Mode**: App appears as "Currency Converter" to others
- **Performance**: Large files may take time to encrypt/decrypt

## 📞 Need Help?

- Check `SETUP.md` for detailed installation instructions
- Review `SECURITY.md` for security architecture details
- Ensure all permissions are granted for full functionality

---

**🎉 Enjoy your secure, invisible file storage!** 

Remember: To anyone watching, you're just using a currency converter app! 😉
