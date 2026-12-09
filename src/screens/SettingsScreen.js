import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  TextInput,
  Switch,
  StatusBar,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {AuthService} from '../services/AuthService';
import {StorageService} from '../services/StorageService';
import {AppCustomizationService} from '../services/AppCustomizationService';

const SettingsScreen = ({navigation}) => {
  const [authInfo, setAuthInfo] = useState(null);
  const [storageStats, setStorageStats] = useState({});
  const [appSettings, setAppSettings] = useState({});
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [customAppName, setCustomAppName] = useState('');
  const [biometricsEnabled, setBiometricsEnabled] = useState(false);
  const [currentDisguisePin, setCurrentDisguisePin] = useState('');

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      // Load authentication info
      const auth = await AuthService.getAuthInfo();
      setAuthInfo(auth);
      setBiometricsEnabled(auth?.biometricsEnabled || false);

      // Load storage statistics
      const stats = await StorageService.getStorageStats();
      setStorageStats(stats);

      // Load app customization settings
      const appConfig = await AppCustomizationService.getAppConfig();
      setAppSettings(appConfig);
      setCustomAppName(appConfig.displayName || 'Currency Converter');
      
      const disguisePin = await AppCustomizationService.getDisguisePin();
      setCurrentDisguisePin(disguisePin);
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  };

  const handlePasswordChange = async () => {
    if (newPassword.length < 8) {
      Alert.alert('Error', 'Password must be at least 8 characters long');
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    try {
      const result = await AuthService.changePassword(currentPassword, newPassword);
      
      if (result.success) {
        Alert.alert('Success', 'Password changed successfully');
        setShowPasswordChange(false);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        Alert.alert('Error', result.error || 'Failed to change password');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to change password');
    }
  };

  const handleAppNameChange = async () => {
    try {
      const result = await AppCustomizationService.updateAppName(customAppName);
      
      if (result.success) {
        Alert.alert(
          'Success',
          'App name will be updated after restart',
          [
            {text: 'OK', onPress: () => loadSettings()}
          ]
        );
      } else {
        Alert.alert('Error', 'Failed to update app name');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update app name');
    }
  };

  const handleChangeDisguisePin = () => {
    Alert.prompt(
      'Change Disguise PIN',
      'Enter a new 6-digit PIN. This is used to enter the secure part of the app.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Update',
          onPress: async (text) => {
            if (text && text.length === 6 && /^\d+$/.test(text)) {
              const result = await AppCustomizationService.updateDisguisePin(text);
              if (result.success) {
                setCurrentDisguisePin(text);
                Alert.alert('Success', 'Disguise PIN updated successfully.');
              } else {
                Alert.alert('Error', 'Failed to update disguise PIN.');
              }
            } else {
              Alert.alert('Invalid PIN', 'PIN must be exactly 6 digits.');
            }
          }
        }
      ],
      'plain-text',
      ''
    );
  };

  const handleIconChange = async () => {
    const iconOptions = [
      {name: 'Currency Converter', icon: 'currency-exchange'},
      {name: 'Calculator', icon: 'calculate'},
      {name: 'Weather', icon: 'wb-sunny'},
      {name: 'Notes', icon: 'note'},
      {name: 'Clock', icon: 'access-time'},
    ];

    Alert.alert(
      'Choose App Icon',
      'Select a new app icon',
      iconOptions.map(option => ({
        text: option.name,
        onPress: async () => {
          const result = await AppCustomizationService.updateAppIcon(option.icon);
          if (result.success) {
            Alert.alert('Success', 'App icon will be updated after restart');
          } else {
            Alert.alert('Error', 'Failed to update app icon');
          }
        }
      })).concat([{text: 'Cancel', style: 'cancel'}])
    );
  };

  const handleExportVault = async () => {
    Alert.alert(
      'Export Vault',
      'This will create an encrypted backup of all your files. Keep it safe!',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Export',
          onPress: async () => {
            try {
              const result = await StorageService.exportVault();
              if (result.success) {
                // In a real app, you would save this to a file or share it
                Alert.alert('Success', 'Vault exported successfully');
              } else {
                Alert.alert('Error', 'Failed to export vault');
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to export vault');
            }
          }
        }
      ]
    );
  };

  const handleImportVault = async () => {
    Alert.alert(
      'Import Vault',
      'This will import files from an encrypted backup. Existing files will not be affected.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Import',
          onPress: () => {
            // In a real app, you would pick a file and import it
            Alert.alert('Info', 'File picker would open here');
          }
        }
      ]
    );
  };

  const handleClearVault = async () => {
    Alert.alert(
      'Clear Vault',
      'This will permanently delete ALL files in your vault. This action cannot be undone!',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Delete All',
          style: 'destructive',
          onPress: async () => {
            const result = await StorageService.clearVault();
            if (result.success) {
              Alert.alert('Success', 'Vault cleared successfully');
              loadSettings();
            } else {
              Alert.alert('Error', 'Failed to clear vault');
            }
          }
        }
      ]
    );
  };

  const handleResetApp = async () => {
    Alert.alert(
      'Reset App',
      'This will delete all data and reset the app to initial state. This action cannot be undone!',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            await AuthService.resetAuthentication();
            await StorageService.clearVault();
            await AppCustomizationService.resetCustomization();
            Alert.alert('Success', 'App has been reset');
          }
        }
      ]
    );
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const SettingSection = ({title, children}) => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );

  const SettingItem = ({icon, title, subtitle, onPress, rightComponent}) => (
    <TouchableOpacity style={styles.settingItem} onPress={onPress}>
      <View style={styles.settingLeft}>
        <Icon name={icon} size={24} color="#007AFF" style={styles.settingIcon} />
        <View style={styles.settingText}>
          <Text style={styles.settingTitle}>{title}</Text>
          {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
        </View>
      </View>
      {rightComponent || <Icon name="chevron-right" size={24} color="#666" />}
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1a1a1a" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation?.goBack()}>
          <Icon name="arrow-back" size={24} color="#ffffff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Security Settings */}
        <SettingSection title="Security">
          <SettingItem
            icon="lock"
            title="Change Password"
            subtitle="Update your vault password"
            onPress={() => setShowPasswordChange(true)}
          />
          
          <SettingItem
            icon="fingerprint"
            title="Biometric Authentication"
            subtitle={biometricsEnabled ? "Enabled" : "Disabled"}
            rightComponent={
              <Switch
                value={biometricsEnabled}
                onValueChange={setBiometricsEnabled}
                trackColor={{false: '#444', true: '#007AFF'}}
                thumbColor="#ffffff"
              />
            }
          />

          {authInfo && (
            <View style={styles.infoBox}>
              <Text style={styles.infoText}>
                Account created: {new Date(authInfo.setupDate).toLocaleDateString()}
              </Text>
              {authInfo.lastPasswordChange && (
                <Text style={styles.infoText}>
                  Password last changed: {new Date(authInfo.lastPasswordChange).toLocaleDateString()}
                </Text>
              )}
            </View>
          )}
        </SettingSection>

        {/* App Customization */}
        <SettingSection title="App Customization">
          <SettingItem
            icon="edit"
            title="App Name"
            subtitle={`Current: ${customAppName}`}
            onPress={() => {
              Alert.prompt(
                'Change App Name',
                'Enter new app name',
                [
                  {text: 'Cancel', style: 'cancel'},
                  {
                    text: 'Update',
                    onPress: (text) => {
                      if (text) {
                        setCustomAppName(text);
                        handleAppNameChange();
                      }
                    }
                  }
                ],
                'plain-text',
                customAppName
              );
            }}
          />
          
          <SettingItem
            icon="apps"
            title="App Icon"
            subtitle="Change the app icon"
            onPress={handleIconChange}
          />

          <SettingItem
            icon="dialpad"
            title="Disguise PIN"
            subtitle={`Current PIN: ${currentDisguisePin}`}
            onPress={handleChangeDisguisePin}
          />
        </SettingSection>

        {/* Storage Information */}
        <SettingSection title="Storage">
          <View style={styles.storageStats}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{storageStats.totalFiles || 0}</Text>
              <Text style={styles.statLabel}>Files</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>
                {formatFileSize(storageStats.totalSize || 0)}
              </Text>
              <Text style={styles.statLabel}>Total Size</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>
                {formatFileSize(storageStats.totalEncryptedSize || 0)}
              </Text>
              <Text style={styles.statLabel}>Encrypted Size</Text>
            </View>
          </View>
        </SettingSection>

        {/* Backup & Restore */}
        <SettingSection title="Backup & Restore">
          <SettingItem
            icon="backup"
            title="Export Vault"
            subtitle="Create encrypted backup"
            onPress={handleExportVault}
          />
          
          <SettingItem
            icon="restore"
            title="Import Vault"
            subtitle="Restore from backup"
            onPress={handleImportVault}
          />
        </SettingSection>

        {/* Danger Zone */}
        <SettingSection title="Danger Zone">
          <SettingItem
            icon="delete-sweep"
            title="Clear Vault"
            subtitle="Delete all files"
            onPress={handleClearVault}
          />
          
          <SettingItem
            icon="restore-page"
            title="Reset App"
            subtitle="Delete all data and settings"
            onPress={handleResetApp}
          />
        </SettingSection>

        {/* About */}
        <SettingSection title="About">
          <View style={styles.aboutBox}>
            <Text style={styles.aboutTitle}>SecureBox v1.0</Text>
            <Text style={styles.aboutText}>
              Secure file storage with Post-Quantum Cryptography
            </Text>
            <Text style={styles.aboutText}>
              Your files are protected with military-grade encryption
            </Text>
          </View>
        </SettingSection>
      </ScrollView>

      {/* Password Change Modal */}
      {showPasswordChange && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Change Password</Text>
            
            <TextInput
              style={styles.modalInput}
              placeholder="Current Password"
              value={currentPassword}
              onChangeText={setCurrentPassword}
              secureTextEntry
              placeholderTextColor="#999"
            />
            
            <TextInput
              style={styles.modalInput}
              placeholder="New Password"
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
              placeholderTextColor="#999"
            />
            
            <TextInput
              style={styles.modalInput}
              placeholder="Confirm New Password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              placeholderTextColor="#999"
            />
            
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalButton}
                onPress={() => setShowPasswordChange(false)}>
                <Text style={styles.modalButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonPrimary]}
                onPress={handlePasswordChange}>
                <Text style={styles.modalButtonTextPrimary}>Change</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
    </View>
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
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 16,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingIcon: {
    marginRight: 16,
  },
  settingText: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  settingSubtitle: {
    fontSize: 14,
    color: '#999',
    marginTop: 2,
  },
  infoBox: {
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 16,
    marginTop: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#999',
    marginBottom: 4,
  },
  storageStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 20,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  statLabel: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  aboutBox: {
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },
  aboutTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 8,
  },
  aboutText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginBottom: 4,
  },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#2a2a2a',
    borderRadius: 16,
    padding: 24,
    width: '90%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 24,
  },
  modalInput: {
    backgroundColor: '#3a3a3a',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#ffffff',
    marginBottom: 16,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 8,
    backgroundColor: '#3a3a3a',
  },
  modalButtonPrimary: {
    backgroundColor: '#007AFF',
  },
  modalButtonText: {
    fontSize: 16,
    color: '#999',
  },
  modalButtonTextPrimary: {
    fontSize: 16,
    color: '#ffffff',
    fontWeight: '600',
  },
});

export default SettingsScreen;
