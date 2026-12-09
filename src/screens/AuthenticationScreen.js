import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Dimensions,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {AuthService} from '../services/AuthService';

const {width, height} = Dimensions.get('window');

const AuthenticationScreen = ({onAuthentication, onBack}) => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSetup, setIsSetup] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [enableBiometrics, setEnableBiometrics] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);

  useEffect(() => {
    checkSetupStatus();
    initializeAuth();
  }, []);

  const checkSetupStatus = async () => {
    const setupStatus = await AuthService.isSetup();
    setIsSetup(setupStatus);
  };

  const initializeAuth = async () => {
    await AuthService.initialize();
    const authInfo = await AuthService.getAuthInfo();
    if (authInfo) {
      setBiometricAvailable(authInfo.biometricAvailable);
      setEnableBiometrics(authInfo.biometricsEnabled);
    }
  };

  const handleSetup = async () => {
    if (password.length < 8) {
      Alert.alert('Error', 'Password must be at least 8 characters long');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      const result = await AuthService.setupAuthentication(password, enableBiometrics);
      
      if (result.success) {
        Alert.alert('Success', 'Authentication setup complete!', [
          {text: 'OK', onPress: () => onAuthentication(true)}
        ]);
      } else {
        Alert.alert('Error', result.error || 'Setup failed');
      }
    } catch (error) {
      Alert.alert('Error', 'Setup failed: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    if (!password) {
      Alert.alert('Error', 'Please enter your password');
      return;
    }

    setLoading(true);
    try {
      const result = await AuthService.authenticateWithPassword(password);
      
      if (result.success) {
        onAuthentication(true);
      } else {
        Alert.alert('Error', result.error || 'Authentication failed');
      }
    } catch (error) {
      Alert.alert('Error', 'Authentication failed: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleBiometricAuth = async () => {
    setLoading(true);
    try {
      const result = await AuthService.authenticateWithBiometrics();
      
      if (result.success) {
        onAuthentication(true);
      } else {
        Alert.alert('Error', result.error || 'Biometric authentication failed');
      }
    } catch (error) {
      Alert.alert('Error', 'Biometric authentication failed: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = () => {
    Alert.alert(
      'Reset Authentication',
      'This will delete all stored data and reset the app. Are you sure?',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            const success = await AuthService.resetAuthentication();
            if (success) {
              setIsSetup(false);
              setPassword('');
              setConfirmPassword('');
              Alert.alert('Success', 'Authentication has been reset');
            } else {
              Alert.alert('Error', 'Failed to reset authentication');
            }
          }
        }
      ]
    );
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <StatusBar barStyle="light-content" backgroundColor="#1a1a1a" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Icon name="arrow-back" size={24} color="#ffffff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {isSetup ? 'Secure Access' : 'Setup Security'}
        </Text>
        <View style={styles.placeholder} />
      </View>

      <View style={styles.content}>
        {/* Logo/Icon */}
        <View style={styles.logoContainer}>
          <Image 
            source={require('../assets/logo.png')} 
            style={styles.logoImage} 
            resizeMode="contain" 
          />
          <Text style={styles.logoText}>SecureBox</Text>
          <Text style={styles.subtitle}>
            {isSetup ? 'Enter your password to continue' : 'Set up your secure vault'}
          </Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          {/* Password Input */}
          <View style={styles.inputContainer}>
            <Icon name="lock" size={20} color="#666" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder={isSetup ? "Password" : "Create Password"}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              placeholderTextColor="#999"
            />
            <TouchableOpacity
              style={styles.eyeButton}
              onPress={() => setShowPassword(!showPassword)}>
              <Icon 
                name={showPassword ? "visibility-off" : "visibility"} 
                size={20} 
                color="#666" 
              />
            </TouchableOpacity>
          </View>

          {/* Confirm Password (Setup only) */}
          {!isSetup && (
            <View style={styles.inputContainer}>
              <Icon name="lock-outline" size={20} color="#666" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Confirm Password"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showPassword}
                placeholderTextColor="#999"
              />
            </View>
          )}

          {/* Biometric Toggle (Setup only) */}
          {!isSetup && biometricAvailable && (
            <TouchableOpacity
              style={styles.biometricToggle}
              onPress={() => setEnableBiometrics(!enableBiometrics)}>
              <View style={styles.toggleLeft}>
                <Icon name="fingerprint" size={20} color="#007AFF" />
                <Text style={styles.toggleText}>Enable Biometric Authentication</Text>
              </View>
              <View style={[
                styles.toggleSwitch,
                enableBiometrics && styles.toggleSwitchActive
              ]}>
                <View style={[
                  styles.toggleKnob,
                  enableBiometrics && styles.toggleKnobActive
                ]} />
              </View>
            </TouchableOpacity>
          )}

          {/* Action Button */}
          <TouchableOpacity
            style={[styles.actionButton, loading && styles.actionButtonDisabled]}
            onPress={isSetup ? handleLogin : handleSetup}
            disabled={loading}>
            <Text style={styles.actionButtonText}>
              {loading ? 'Processing...' : (isSetup ? 'Unlock' : 'Setup')}
            </Text>
          </TouchableOpacity>

          {/* Biometric Login (Login only) */}
          {isSetup && biometricAvailable && enableBiometrics && (
            <TouchableOpacity
              style={styles.biometricButton}
              onPress={handleBiometricAuth}
              disabled={loading}>
              <Icon name="fingerprint" size={24} color="#007AFF" />
              <Text style={styles.biometricButtonText}>Use Biometric</Text>
            </TouchableOpacity>
          )}

          {/* Forgot Password (Login only) */}
          {isSetup && (
            <TouchableOpacity
              style={styles.forgotButton}
              onPress={handleForgotPassword}>
              <Text style={styles.forgotButtonText}>Forgot Password?</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Security Info */}
        <View style={styles.securityInfo}>
          <Icon name="info" size={16} color="#666" />
          <Text style={styles.securityText}>
            Your data is protected with Post-Quantum Cryptography
          </Text>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    justifyContent: 'center',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logoImage: {
    width: 100,
    height: 100,
    marginBottom: 16,
  },
  logoText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
  },
  form: {
    marginBottom: 40,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    paddingVertical: 16,
    fontSize: 16,
    color: '#ffffff',
  },
  eyeButton: {
    padding: 8,
  },
  biometricToggle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  toggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  toggleText: {
    fontSize: 16,
    color: '#ffffff',
    marginLeft: 12,
  },
  toggleSwitch: {
    width: 50,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#444',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  toggleSwitchActive: {
    backgroundColor: '#007AFF',
  },
  toggleKnob: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#ffffff',
  },
  toggleKnobActive: {
    alignSelf: 'flex-end',
  },
  actionButton: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  actionButtonDisabled: {
    backgroundColor: '#444',
  },
  actionButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  biometricButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    paddingVertical: 16,
    marginBottom: 16,
  },
  biometricButtonText: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  forgotButton: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  forgotButtonText: {
    color: '#666',
    fontSize: 14,
  },
  securityInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  securityText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 8,
    textAlign: 'center',
  },
});

export default AuthenticationScreen;
