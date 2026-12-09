import AsyncStorage from '@react-native-async-storage/async-storage';
import Keychain from 'react-native-keychain';
import ReactNativeBiometrics from 'react-native-biometrics';
import CryptoJS from 'crypto-js';
import {PQCService} from './PQCService';

/**
 * Authentication Service
 * Handles user authentication, biometrics, and secure credential storage
 */
class AuthServiceClass {
  constructor() {
    this.isAuthenticated = false;
    this.biometrics = new ReactNativeBiometrics();
    this.sessionTimeout = 5 * 60 * 1000; // 5 minutes
    this.lastActivity = Date.now();
  }

  /**
   * Initialize the authentication service
   */
  async initialize() {
    try {
      // Check biometric availability
      const {available, biometryType} = await this.biometrics.isSensorAvailable();
      this.biometricAvailable = available;
      this.biometricType = biometryType;
      
      console.log('Auth Service initialized');
      console.log('Biometrics available:', available, biometryType);
    } catch (error) {
      console.error('Auth service initialization failed:', error);
    }
  }

  /**
   * Check if user is already authenticated
   */
  async checkAuthStatus() {
    try {
      const lastAuth = await AsyncStorage.getItem('lastAuthentication');
      if (lastAuth) {
        const timeDiff = Date.now() - parseInt(lastAuth);
        if (timeDiff < this.sessionTimeout) {
          // WE MUST HYDRATE THE KEYS FROM KEYCHAIN IF WE RESTORE SESSION!
          const credentials = await Keychain.getInternetCredentials('SecureBoxAuth');
          if (credentials) {
            const authData = JSON.parse(credentials.password);
            PQCService.keyPair = authData.keyPair;
            PQCService.sessionKey = authData.keyPair.seed;
            this.isAuthenticated = true;
            return true;
          }
        }
      }
      return false;
    } catch (error) {
      console.error('Failed to check auth status:', error);
      return false;
    }
  }

  /**
   * Set up initial authentication (first time setup)
   */
  async setupAuthentication(password, enableBiometrics = false) {
    try {
      // Generate salt for password hashing
      const salt = await PQCService.generateSalt();
      
      // Derive key from password
      const passwordHash = await PQCService.deriveKeyFromPassword(password, salt);
      
      // Generate PQC key pair
      const keyPair = await PQCService.generateKeyPair();
      
      // Store authentication data
      const authData = {
        passwordHash,
        salt,
        keyPair,
        setupDate: Date.now(),
        biometricsEnabled: enableBiometrics
      };

      // Store in secure keychain
      await Keychain.setInternetCredentials(
        'SecureBoxAuth',
        'user',
        JSON.stringify(authData)
      );

      // Set up biometrics if enabled
      if (enableBiometrics && this.biometricAvailable) {
        await this.setupBiometrics(passwordHash);
      }

      PQCService.keyPair = keyPair;
      PQCService.sessionKey = keyPair.seed;

      this.isAuthenticated = true;
      await this.updateLastActivity();
      
      return {success: true};
    } catch (error) {
      console.error('Authentication setup failed:', error);
      return {success: false, error: error.message};
    }
  }

  /**
   * Authenticate with password
   */
  async authenticateWithPassword(password) {
    try {
      // Get stored auth data
      const credentials = await Keychain.getInternetCredentials('SecureBoxAuth');
      if (!credentials) {
        return {success: false, error: 'No authentication data found'};
      }

      const authData = JSON.parse(credentials.password);
      
      // Verify password
      const passwordHash = await PQCService.deriveKeyFromPassword(password, authData.salt);
      
      if (passwordHash !== authData.passwordHash) {
        return {success: false, error: 'Invalid password'};
      }

      // Initialize PQC service with user's key pair and session key
      PQCService.keyPair = authData.keyPair;
      PQCService.sessionKey = authData.keyPair.seed;
      
      this.isAuthenticated = true;
      await this.updateLastActivity();
      
      return {success: true};
    } catch (error) {
      console.error('Password authentication failed:', error);
      return {success: false, error: error.message};
    }
  }

  /**
   * Authenticate with biometrics
   */
  async authenticateWithBiometrics() {
    try {
      if (!this.biometricAvailable) {
        return {success: false, error: 'Biometrics not available'};
      }

      const result = await this.biometrics.simplePrompt({
        promptMessage: 'Authenticate to access SecureBox',
        fallbackPromptMessage: 'Use password instead'
      });

      if (result.success) {
        // Get stored auth data
        const credentials = await Keychain.getInternetCredentials('SecureBoxAuth');
        if (credentials) {
          const authData = JSON.parse(credentials.password);
          PQCService.keyPair = authData.keyPair;
          PQCService.sessionKey = authData.keyPair.seed;
          
          this.isAuthenticated = true;
          await this.updateLastActivity();
          
          return {success: true};
        }
      }

      return {success: false, error: 'Biometric authentication failed'};
    } catch (error) {
      console.error('Biometric authentication failed:', error);
      return {success: false, error: error.message};
    }
  }

  /**
   * Set up biometric authentication
   */
  async setupBiometrics(passwordHash) {
    try {
      if (!this.biometricAvailable) {
        throw new Error('Biometrics not available');
      }

      // Create biometric key
      const {publicKey} = await this.biometrics.createKeys();
      
      // Store biometric data
      await AsyncStorage.setItem('biometricPublicKey', publicKey);
      
      return true;
    } catch (error) {
      console.error('Biometric setup failed:', error);
      throw error;
    }
  }

  /**
   * Check if authentication is set up
   */
  async isSetup() {
    try {
      const credentials = await Keychain.getInternetCredentials('SecureBoxAuth');
      return !!credentials;
    } catch (error) {
      return false;
    }
  }

  /**
   * Update last activity timestamp
   */
  async updateLastActivity() {
    this.lastActivity = Date.now();
    await AsyncStorage.setItem('lastAuthentication', this.lastActivity.toString());
  }

  /**
   * Check if session is still valid
   */
  isSessionValid() {
    const timeDiff = Date.now() - this.lastActivity;
    return timeDiff < this.sessionTimeout;
  }

  /**
   * Logout user
   */
  async logout() {
    try {
      this.isAuthenticated = false;
      await AsyncStorage.removeItem('lastAuthentication');
      
      // Clear PQC service session
      PQCService.sessionKey = null;
      
      return true;
    } catch (error) {
      console.error('Logout failed:', error);
      return false;
    }
  }

  /**
   * Change password
   */
  async changePassword(currentPassword, newPassword) {
    try {
      // Verify current password first
      const authResult = await this.authenticateWithPassword(currentPassword);
      if (!authResult.success) {
        return {success: false, error: 'Current password is incorrect'};
      }

      // Get current auth data
      const credentials = await Keychain.getInternetCredentials('SecureBoxAuth');
      const authData = JSON.parse(credentials.password);

      // Generate new salt and hash
      const newSalt = await PQCService.generateSalt();
      const newPasswordHash = await PQCService.deriveKeyFromPassword(newPassword, newSalt);

      // Update auth data
      authData.passwordHash = newPasswordHash;
      authData.salt = newSalt;
      authData.lastPasswordChange = Date.now();

      // Store updated data
      await Keychain.setInternetCredentials(
        'SecureBoxAuth',
        'user',
        JSON.stringify(authData)
      );

      return {success: true};
    } catch (error) {
      console.error('Password change failed:', error);
      return {success: false, error: error.message};
    }
  }

  /**
   * Reset authentication (emergency reset)
   */
  async resetAuthentication() {
    try {
      await Keychain.resetInternetCredentials('SecureBoxAuth');
      await AsyncStorage.multiRemove([
        'lastAuthentication',
        'biometricPublicKey'
      ]);

      this.isAuthenticated = false;
      return true;
    } catch (error) {
      console.error('Authentication reset failed:', error);
      return false;
    }
  }

  /**
   * Get authentication info
   */
  async getAuthInfo() {
    try {
      const credentials = await Keychain.getInternetCredentials('SecureBoxAuth');
      if (credentials) {
        const authData = JSON.parse(credentials.password);
        return {
          setupDate: authData.setupDate,
          biometricsEnabled: authData.biometricsEnabled,
          biometricAvailable: this.biometricAvailable,
          biometricType: this.biometricType,
          lastPasswordChange: authData.lastPasswordChange
        };
      }
      return null;
    } catch (error) {
      console.error('Failed to get auth info:', error);
      return null;
    }
  }
}

export const AuthService = new AuthServiceClass();
