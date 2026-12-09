# Building SecureBox

This guide covers setting up secrets/configuration locally and building debug and release binaries for Android and iOS.

## Prerequisites

- **Node.js**: `>= 16` (see `package.json`)
- **Android**: JDK (configured for Gradle / Kotlin JVM target 21 in `android/app/build.gradle`), Android SDK, and Android Studio or `adb`
- **iOS** (macOS only): Xcode and CocoaPods (`pod`)

## 1. Local Configuration & Secrets Setup

Before building, create your local untracked configuration files from the provided templates:

1. **API Configuration**
   ```bash
   cp src/config.example.js src/config.js
   ```
   Open `src/config.js` and replace `YOUR_ACCESS_KEY_HERE` with your `api.exchangerate.host` API key.

2. **Android Release Keystore (for release builds)**
   Generate a release keystore if you do not already have one:
   ```bash
   keytool -genkeypair -v -storetype PKCS12 -keystore android/app/my-release-key.keystore -alias my-key-alias -keyalg RSA -keysize 2048 -validity 10000
   ```
   Then copy the properties template and fill in your credentials:
   ```bash
   cp android/keystore.properties.example android/keystore.properties
   ```
   Update `android/keystore.properties` with your `storeFile`, `storePassword`, `keyAlias`, and `keyPassword`.

> **Note:** `src/config.js`, `android/keystore.properties`, and `*.keystore` (except `debug.keystore`) are ignored by Git.

## 2. Install Dependencies

```bash
npm install
```

For iOS:
```bash
cd ios && pod install && cd ..
```

## 3. Debug Builds (Development)

Start Metro bundler:
```bash
npm start
```

Run on Android:
```bash
npm run android
```

Run on iOS:
```bash
npm run ios
```

## 4. Release Builds

### Android APK
```bash
cd android
./gradlew assembleRelease
```
On Windows PowerShell:
```powershell
cd android
.\gradlew.bat assembleRelease
```
Output APKs are generated under `android/app/build/outputs/apk/release/` (gitignored).

### Android App Bundle (AAB for Google Play)
```bash
cd android
./gradlew bundleRelease
```
On Windows PowerShell:
```powershell
cd android
.\gradlew.bat bundleRelease
```
Output AABs are generated under `android/app/build/outputs/bundle/release/` (gitignored).

### iOS (macOS)
1. Open the workspace in Xcode (`ios/SecureBox.xcworkspace`).
2. Select **Any iOS Device (arm64)** as the target.
3. Choose **Product > Archive** to build and export the `.ipa` (gitignored).
