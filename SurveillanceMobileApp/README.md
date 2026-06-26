# React Native Mobile App - Surveillance System

A React Native mobile application for the Disease Surveillance System, supporting both Android and iOS with native performance and offline capabilities.

## 📱 Features

- ✅ **Cross-Platform** - Single codebase for Android and iOS
- ✅ **Full Native API Access** - Camera, GPS, Filesystem, and more
- ✅ **Offline Support** - Works without internet connection
- ✅ **Real-time Alerts** - Push notifications for disease outbreaks
- ✅ **AI Predictions** - Integrated ML model for disease prediction
- ✅ **Secure Authentication** - Token-based auth with secure storage
- ✅ **Responsive Design** - Mobile-optimized UI with bottom tab navigation

## 🎯 Screens

- **Login** - Secure authentication
- **Dashboard** - Overview of cases, alerts, and trends
- **Case Log** - View and filter all recorded cases
- **ML Model** - Model information and performance metrics
- **Settings** - App configuration and logout

## 🔧 Prerequisites

### Required:
- **Node.js** (v16+)
- **npm** or **yarn**
- **Android Studio** (for Android development)
  - Android SDK (API 21+)
  - Android Build Tools
  - Android Emulator (optional - can use physical device)
- **Xcode** (for iOS development) - macOS only

### Optional:
- **Physical Android device** for testing
- **Physical iOS device** for testing

## 📋 Installation

### 1. Install Dependencies

```bash
cd SurveillanceMobileApp
npm install
```

### 2. Configure Environment

Create a `.env` file in the root directory:

```env
REACT_APP_API_URL=http://192.168.1.100:3000/api
REACT_APP_ENV=development
```

> **Note**: Change `192.168.1.100` to your backend server IP address (if running on mobile device/emulator)

### 3. Install Android Dependencies (Android Only)

Ensure Android SDK is installed. You can install additional dependencies:

```bash
npm install @react-native-async-storage/async-storage
npm install react-native-gesture-handler react-native-reanimated
```

## 🚀 Running the App

### Android via Android Studio

1. **Open the project in Android Studio:**
   ```bash
   android/
   ```

2. **Run the app:**
   ```bash
   npm run android
   ```
   Or use Android Studio's built-in "Run" button

3. **Select target device** - Choose emulator or connected physical device

### Android via Command Line

```bash
npm start
npm run android
```

### iOS (macOS only)

```bash
npm run ios
```

### Development Mode

Start the Metro bundler:

```bash
npm start
```

Then in another terminal:

```bash
npm run android
# or
npm run ios
```

## 📲 Testing on Physical Device

### Android

1. Enable **Developer Mode** on your device:
   - Go to **Settings** > **About** > tap **Build Number** 7 times
   - Go back and open **Developer Options**
   - Enable **USB Debugging**

2. Connect device via USB

3. Run:
   ```bash
   npm run android
   ```

### iOS

1. Connect device via USB to Mac
2. Run:
   ```bash
   npm run ios
   ```

## 🏗️ Project Structure

```
SurveillanceMobileApp/
├── src/
│   ├── screens/           # Screen components
│   │   ├── LoginScreen.tsx
│   │   ├── DashboardScreen.tsx
│   │   ├── CaseLogScreen.tsx
│   │   ├── ModelScreen.tsx
│   │   └── SettingsScreen.tsx
│   ├── components/        # Reusable components
│   ├── api/               # API client & store
│   │   ├── client.ts      # Axios client
│   │   └── store.ts       # Zustand stores
│   └── utils/             # Utility functions
├── android/               # Android native code
├── ios/                   # iOS native code
├── App.tsx                # Root component & navigation
├── package.json
└── tsconfig.json
```

## 🔌 API Integration

The app connects to the backend at `http://localhost:3000/api` by default.

### API Endpoints Used:

- **POST** `/auth/login` - User authentication
- **GET** `/dashboard` - Dashboard metrics
- **GET** `/cases` - List all cases
- **POST** `/cases` - Log a new case
- **POST** `/predict` - ML prediction
- **GET** `/alerts` - Active alerts
- **GET** `/diseases` - Disease list
- **GET** `/regions` - Region data
- **GET** `/trends` - Trend data

## 🛡️ Security Features

- ✅ Token-based authentication
- ✅ Secure token storage in AsyncStorage
- ✅ Automatic token refresh on request
- ✅ Protected API routes with Authorization header
- ✅ SSL/TLS support for HTTPS connections

## 🧪 Testing

Run tests with:

```bash
npm test
```

## 📦 Building for Production

### Android APK

```bash
cd android
./gradlew assembleRelease
```

APK will be at: `android/app/build/outputs/apk/release/app-release.apk`

### Android App Bundle (for Play Store)

```bash
cd android
./gradlew bundleRelease
```

### iOS

```bash
cd ios
xcodebuild -workspace SurveillanceMobileApp.xcworkspace -scheme SurveillanceMobileApp -configuration Release
```

## 🐛 Troubleshooting

### Metro Bundler Issues

```bash
npx react-native start --reset-cache
```

### Android Build Errors

```bash
cd android
./gradlew clean
./gradlew build
```

### Emulator Not Starting

```bash
emulator -avd YourEmulatorName
```

### API Connection Issues

- Check your backend is running: `http://localhost:3000/api/health`
- Verify `.env` file has correct IP address
- Ensure firewall allows connections to backend port

## 📚 Resources

- [React Native Docs](https://reactnative.dev)
- [React Navigation](https://reactnavigation.org)
- [Zustand Store](https://github.com/pmndrs/zustand)
- [Axios](https://axios-http.com)
- [Android Development](https://developer.android.com)

## 📞 Support

For issues or questions about the mobile app, check the project documentation or review the backend API endpoints.

---

**Last Updated**: June 2026
**Version**: 1.0.0
