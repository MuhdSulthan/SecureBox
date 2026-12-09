import React, {useEffect, useState} from 'react';
import {NavigationContainer} from '@react-navigation/native';
import {createStackNavigator} from '@react-navigation/stack';
import {StatusBar, Alert} from 'react-native';
import SplashScreen from 'react-native-splash-screen';

// Screens
import CurrencyConverterScreen from './screens/CurrencyConverterScreen';
import AuthenticationScreen from './screens/AuthenticationScreen';
import SecureVaultScreen from './screens/SecureVaultScreen';
import SettingsScreen from './screens/SettingsScreen';

// Services
import {AuthService} from './services/AuthService';
import {PQCService} from './services/PQCService';
import {StorageService} from './services/StorageService';

const Stack = createStackNavigator();

const App = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isSecureMode, setIsSecureMode] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      // Initialize services
      await PQCService.initialize();
      await StorageService.initialize();
      
      // Check if user is already authenticated
      const authStatus = await AuthService.checkAuthStatus();
      setIsAuthenticated(authStatus);
      
      setIsInitialized(true);
      SplashScreen.hide();
    } catch (error) {
      console.error('App initialization failed:', error);
      Alert.alert('Error', 'Failed to initialize app');
    }
  };

  const handleSecretAccess = () => {
    setIsSecureMode(true);
  };

  const handleAuthentication = (success) => {
    setIsAuthenticated(success);
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setIsSecureMode(false);
  };

  if (!isInitialized) {
    return null; // Splash screen is showing
  }

  return (
    <NavigationContainer>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
        }}>
        
        {!isSecureMode ? (
          // Public currency converter interface
          <Stack.Screen name="CurrencyConverter">
            {props => (
              <CurrencyConverterScreen
                {...props}
                onSecretAccess={handleSecretAccess}
              />
            )}
          </Stack.Screen>
        ) : !isAuthenticated ? (
          // Authentication screen
          <Stack.Screen name="Authentication">
            {props => (
              <AuthenticationScreen
                {...props}
                onAuthentication={handleAuthentication}
                onBack={() => setIsSecureMode(false)}
              />
            )}
          </Stack.Screen>
        ) : (
          // Secure vault screens
          <>
            <Stack.Screen name="SecureVault">
              {props => (
                <SecureVaultScreen
                  {...props}
                  onLogout={handleLogout}
                />
              )}
            </Stack.Screen>
            <Stack.Screen name="Settings" component={SettingsScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default App;
