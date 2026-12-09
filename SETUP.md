# SecureBox Setup Guide

This guide will help you set up and run the SecureBox application on your development environment.

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v16 or higher)
- **React Native CLI** (`npm install -g react-native-cli`)
- **Android Studio** (for Android development)
- **Xcode** (for iOS development, macOS only)
- **Java Development Kit (JDK)** (v11 or higher)

## Installation Steps

### 1. Install Dependencies

```bash
cd SecureBox
npm install
```

### 2. iOS Setup (macOS only)

```bash
cd ios
pod install
cd ..
```

### 3. Android Setup

1. Open Android Studio
2. Open the `android` folder as a project
3. Let Android Studio download any missing SDK components
4. Create a virtual device or connect a physical device

### 4. Configure Environment

Create a `.env` file in the root directory:

```env
# API Keys (optional - for real currency conversion)
EXCHANGE_RATE_API_KEY=your_api_key_here

# App Configuration
APP_NAME=Currency Converter
APP_PACKAGE=com.securebox
```

## Running the Application

### Start Metro Bundler

```bash
npm start
```

### Run on Android

```bash
npm run android
```

### Run on iOS

```bash
npm run ios
```

## Building for Production

### Android Release Build

```bash
cd android
./gradlew assembleRelease
```

The APK will be generated at:
`android/app/build/outputs/apk/release/app-release.apk`

### iOS Release Build

1. Open `ios/SecureBox.xcworkspace` in Xcode
2. Select your device or simulator
3. Product → Archive
4. Follow the App Store submission process

## Security Features Configuration

### 1. Biometric Authentication

The app automatically detects available biometric authentication methods:
- **Android**: Fingerprint, Face unlock
- **iOS**: Touch ID, Face ID

### 2. Post-Quantum Cryptography

The app uses a hybrid approach:
- **Kyber-768** simulation for key encapsulation
- **AES-256-GCM** for symmetric encryption
- **PBKDF2** for password derivation

### 3. Stealth Mode

The app can disguise itself as different applications:
- Currency Converter (default)
- Calculator Pro
- Weather Today
- Quick Notes
- World Clock

## App Customization

### Changing App Icon

1. Replace icon files in:
   - `android/app/src/main/res/mipmap-*/`
   - `ios/SecureBox/Images.xcassets/AppIcon.appiconset/`

2. Update the app name in:
   - `android/app/src/main/res/values/strings.xml`
   - `ios/SecureBox/Info.plist`

### Adding New Stealth Configurations

1. Update `AppCustomizationService.js`
2. Add new activity aliases in `AndroidManifest.xml`
3. Create corresponding icon sets

## Security Best Practices

### For Development

1. **Never commit sensitive data** to version control
2. **Use environment variables** for API keys
3. **Test on real devices** for biometric features
4. **Enable ProGuard/R8** for Android release builds

### For Production

1. **Enable code obfuscation**
2. **Use certificate pinning** for network requests
3. **Implement root/jailbreak detection**
4. **Add anti-debugging measures**
5. **Use hardware security modules** when available

## Troubleshooting

### Common Issues

1. **Metro bundler not starting**
   ```bash
   npx react-native start --reset-cache
   ```

2. **Android build fails**
   ```bash
   cd android
   ./gradlew clean
   cd ..
   npm run android
   ```

3. **iOS build fails**
   ```bash
   cd ios
   pod deintegrate
   pod install
   cd ..
   npm run ios
   ```

4. **Biometric authentication not working**
   - Ensure device has biometric authentication set up
   - Check permissions in device settings
   - Test on a physical device (not simulator)

### Performance Optimization

1. **Enable Hermes** (Android)
   - Already configured in `android/app/build.gradle`

2. **Reduce bundle size**
   ```bash
   npx react-native bundle --platform android --dev false --entry-file index.js --bundle-output android/app/src/main/assets/index.android.bundle
   ```

3. **Optimize images**
   - Use WebP format for Android
   - Compress images before including in the app

## Security Testing

### Recommended Tools

1. **Static Analysis**
   - SonarQube
   - ESLint with security plugins
   - Semgrep

2. **Dynamic Analysis**
   - OWASP ZAP
   - Burp Suite
   - MobSF (Mobile Security Framework)

3. **Penetration Testing**
   - Test biometric bypass attempts
   - Analyze encrypted storage
   - Check for data leakage

## Deployment Checklist

- [ ] Remove debug logs and console statements
- [ ] Enable code obfuscation
- [ ] Test all security features
- [ ] Verify stealth mode functionality
- [ ] Test on multiple devices and OS versions
- [ ] Perform security audit
- [ ] Update app store metadata
- [ ] Prepare privacy policy and terms of service

## Support

For technical support or security questions:
- Check the troubleshooting section above
- Review the code documentation
- Test thoroughly on target devices

## License

This project is for educational and personal use only. Ensure compliance with local laws and regulations regarding encryption software.
