import AsyncStorage from '@react-native-async-storage/async-storage';
import {PQCService} from './PQCService';

/**
 * App Customization Service
 * Handles dynamic app name and icon changes for stealth mode
 */
class AppCustomizationServiceClass {
  constructor() {
    this.configKey = 'app_customization_config';
    this.defaultConfig = {
      displayName: 'Currency Converter',
      packageName: 'com.currencyconverter.app',
      iconName: 'currency-exchange',
      theme: 'light',
      stealthMode: true,
      disguisePin: '000000'
    };
  }

  /**
   * Get current app configuration
   */
  async getAppConfig() {
    try {
      const config = await AsyncStorage.getItem(this.configKey);
      if (!config) {
        return this.defaultConfig;
      }

      const parsed = JSON.parse(config);
      
      // If we encounter an old encrypted config payload, discard it and return default
      if (parsed && typeof parsed === 'object' && parsed.ciphertext) {
        return this.defaultConfig;
      }
      
      return parsed;
    } catch (error) {
      console.error('Failed to get app config:', error);
      return this.defaultConfig;
    }
  }

  /**
   * Update app configuration
   */
  async updateAppConfig(newConfig) {
    try {
      const currentConfig = await this.getAppConfig();
      const updatedConfig = {...currentConfig, ...newConfig};
      
      const encryptedConfig = await PQCService.encryptData(JSON.stringify(updatedConfig));
      await AsyncStorage.setItem(this.configKey, JSON.stringify(encryptedConfig));
      
      return {success: true, config: updatedConfig};
    } catch (error) {
      console.error('Failed to update app config:', error);
      return {success: false, error: error.message};
    }
  }

  /**
   * Update app display name
   */
  async updateAppName(newName) {
    try {
      if (!newName || newName.trim().length === 0) {
        throw new Error('App name cannot be empty');
      }

      const result = await this.updateAppConfig({
        displayName: newName.trim()
      });

      if (result.success) {
        // In a real implementation, you would update the app.json file
        // and trigger a rebuild or use a native module to change the app name
        await this.updateAppManifest(result.config);
      }

      return result;
    } catch (error) {
      console.error('Failed to update app name:', error);
      return {success: false, error: error.message};
    }
  }

  /**
   * Update app icon
   */
  async updateAppIcon(iconName) {
    try {
      const availableIcons = [
        'currency-exchange',
        'calculate',
        'wb-sunny',
        'note',
        'access-time',
        'settings',
        'folder',
        'camera'
      ];

      if (!availableIcons.includes(iconName)) {
        throw new Error('Invalid icon name');
      }

      const result = await this.updateAppConfig({
        iconName: iconName
      });

      if (result.success) {
        // In a real implementation, you would use react-native-change-icon
        // or a similar library to change the app icon dynamically
        await this.updateAppIcon_Native(iconName);
      }

      return result;
    } catch (error) {
      console.error('Failed to update app icon:', error);
      return {success: false, error: error.message};
    }
  }

  /**
   * Get current disguise PIN
   */
  async getDisguisePin() {
    try {
      const config = await this.getAppConfig();
      return config.disguisePin || '000000';
    } catch (error) {
      console.error('Failed to get disguise PIN:', error);
      return '000000';
    }
  }

  /**
   * Update disguise PIN
   */
  async updateDisguisePin(newPin) {
    try {
      if (!newPin || newPin.length !== 6 || !/^\d+$/.test(newPin)) {
        throw new Error('PIN must be exactly 6 digits');
      }

      const result = await this.updateAppConfig({
        disguisePin: newPin
      });

      return result;
    } catch (error) {
      console.error('Failed to update disguise PIN:', error);
      return {success: false, error: error.message};
    }
  }

  /**
   * Generate stealth app configurations
   */
  getStealthConfigurations() {
    return [
      {
        name: 'Currency Converter',
        icon: 'currency-exchange',
        description: 'Exchange rates and currency conversion'
      },
      {
        name: 'Calculator Pro',
        icon: 'calculate',
        description: 'Advanced scientific calculator'
      },
      {
        name: 'Weather Today',
        icon: 'wb-sunny',
        description: 'Weather forecasts and conditions'
      },
      {
        name: 'Quick Notes',
        icon: 'note',
        description: 'Simple note-taking app'
      },
      {
        name: 'World Clock',
        icon: 'access-time',
        description: 'Time zones and world clock'
      },
      {
        name: 'File Manager',
        icon: 'folder',
        description: 'Organize and manage files'
      },
      {
        name: 'Camera Tools',
        icon: 'camera',
        description: 'Photo editing and camera utilities'
      },
      {
        name: 'System Settings',
        icon: 'settings',
        description: 'Device configuration and settings'
      }
    ];
  }

  /**
   * Apply stealth configuration
   */
  async applyStealthConfig(configName) {
    try {
      const stealthConfigs = this.getStealthConfigurations();
      const selectedConfig = stealthConfigs.find(config => config.name === configName);
      
      if (!selectedConfig) {
        throw new Error('Stealth configuration not found');
      }

      const result = await this.updateAppConfig({
        displayName: selectedConfig.name,
        iconName: selectedConfig.icon,
        description: selectedConfig.description,
        stealthMode: true
      });

      return result;
    } catch (error) {
      console.error('Failed to apply stealth config:', error);
      return {success: false, error: error.message};
    }
  }

  /**
   * Reset to default configuration
   */
  async resetCustomization() {
    try {
      await AsyncStorage.removeItem(this.configKey);
      await this.updateAppManifest(this.defaultConfig);
      
      return {success: true};
    } catch (error) {
      console.error('Failed to reset customization:', error);
      return {success: false, error: error.message};
    }
  }

  /**
   * Update app manifest (app.json)
   * In a real implementation, this would modify the app.json file
   */
  async updateAppManifest(config) {
    try {
      // This is a placeholder for updating the app.json file
      // In a real React Native app, you would need to:
      // 1. Update app.json with new displayName
      // 2. Update android/app/src/main/res/values/strings.xml
      // 3. Update ios/SecureBox/Info.plist
      // 4. Rebuild the app or use a native module for dynamic changes
      
      console.log('App manifest would be updated with:', config);
      
      // For demonstration, we'll just log the changes
      return {success: true};
    } catch (error) {
      console.error('Failed to update app manifest:', error);
      throw error;
    }
  }

  /**
   * Update app icon using native module
   * In a real implementation, this would use react-native-change-icon
   */
  async updateAppIcon_Native(iconName) {
    try {
      // This is a placeholder for native icon changing
      // In a real React Native app, you would use:
      // import ChangeIcon from 'react-native-change-icon';
      // await ChangeIcon.changeIcon(iconName);
      
      console.log('App icon would be changed to:', iconName);
      
      return {success: true};
    } catch (error) {
      console.error('Failed to update app icon natively:', error);
      throw error;
    }
  }

  /**
   * Get current app appearance for the currency converter
   */
  async getCurrencyConverterAppearance() {
    try {
      const config = await this.getAppConfig();
      
      return {
        title: config.displayName,
        subtitle: config.description || 'Real-time exchange rates',
        primaryColor: this.getThemeColor(config.iconName),
        iconName: config.iconName
      };
    } catch (error) {
      console.error('Failed to get currency converter appearance:', error);
      return {
        title: 'Currency Converter',
        subtitle: 'Real-time exchange rates',
        primaryColor: '#007AFF',
        iconName: 'currency-exchange'
      };
    }
  }

  /**
   * Get theme color based on icon
   */
  getThemeColor(iconName) {
    const colorMap = {
      'currency-exchange': '#007AFF',
      'calculate': '#FF9500',
      'wb-sunny': '#FFCC02',
      'note': '#34C759',
      'access-time': '#5856D6',
      'settings': '#8E8E93',
      'folder': '#FF6482',
      'camera': '#00C7BE'
    };

    return colorMap[iconName] || '#007AFF';
  }

  /**
   * Check if app is in stealth mode
   */
  async isStealthMode() {
    try {
      const config = await this.getAppConfig();
      return config.stealthMode || false;
    } catch (error) {
      return true; // Default to stealth mode for security
    }
  }

  /**
   * Toggle stealth mode
   */
  async toggleStealthMode() {
    try {
      const config = await this.getAppConfig();
      const newStealthMode = !config.stealthMode;
      
      const result = await this.updateAppConfig({
        stealthMode: newStealthMode
      });

      return {success: result.success, stealthMode: newStealthMode};
    } catch (error) {
      console.error('Failed to toggle stealth mode:', error);
      return {success: false, error: error.message};
    }
  }

  /**
   * Get app security level based on configuration
   */
  async getSecurityLevel() {
    try {
      const config = await this.getAppConfig();
      
      let securityScore = 0;
      
      // Base security for encryption
      securityScore += 40;
      
      // Stealth mode bonus
      if (config.stealthMode) {
        securityScore += 30;
      }
      
      // Custom name bonus (not default)
      if (config.displayName !== this.defaultConfig.displayName) {
        securityScore += 15;
      }
      
      // Custom icon bonus
      if (config.iconName !== this.defaultConfig.iconName) {
        securityScore += 15;
      }

      return {
        score: Math.min(securityScore, 100),
        level: this.getSecurityLevelName(securityScore),
        recommendations: this.getSecurityRecommendations(config)
      };
    } catch (error) {
      console.error('Failed to get security level:', error);
      return {score: 40, level: 'Basic', recommendations: []};
    }
  }

  /**
   * Get security level name
   */
  getSecurityLevelName(score) {
    if (score >= 90) return 'Maximum';
    if (score >= 70) return 'High';
    if (score >= 50) return 'Medium';
    return 'Basic';
  }

  /**
   * Get security recommendations
   */
  getSecurityRecommendations(config) {
    const recommendations = [];

    if (!config.stealthMode) {
      recommendations.push('Enable stealth mode for better disguise');
    }

    if (config.displayName === this.defaultConfig.displayName) {
      recommendations.push('Change app name to something less obvious');
    }

    if (config.iconName === this.defaultConfig.iconName) {
      recommendations.push('Change app icon to blend in better');
    }

    return recommendations;
  }
}

export const AppCustomizationService = new AppCustomizationServiceClass();
