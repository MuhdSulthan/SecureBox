import RNFS from 'react-native-fs';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {PQCService} from './PQCService';

/**
 * Secure Storage Service
 * Handles encrypted file storage and management
 */
class StorageServiceClass {
  constructor() {
    this.vaultPath = '';
    this.metadataPath = '';
    this.isInitialized = false;
  }

  /**
   * Initialize the storage service
   */
  async initialize() {
    try {
      // Create secure vault directory
      this.vaultPath = `${RNFS.DocumentDirectoryPath}/SecureVault`;
      this.metadataPath = `${this.vaultPath}/metadata.json`;
      
      // Ensure vault directory exists
      const vaultExists = await RNFS.exists(this.vaultPath);
      if (!vaultExists) {
        await RNFS.mkdir(this.vaultPath);
      }

      this.isInitialized = true;
      console.log('Storage Service initialized');
    } catch (error) {
      console.error('Storage service initialization failed:', error);
      throw error;
    }
  }

  /**
   * Store a file (encrypted or raw)
   */
  async storeFile(fileUri, fileName, mimeType, category = 'general', encrypt = true) {
    try {
      if (!this.isInitialized) {
        throw new Error('Storage service not initialized');
      }

      const fileId = Date.now().toString() + '_' + Math.random().toString(36).substr(2, 9);
      let filePath;
      let finalSize = 0;
      let fileMetadataContent = null;
      let originalSize = 0;

      if (encrypt) {
        // Legacy flow: read entirely into RAM as base64, then encrypt (SLOW)
        const fileContent = await RNFS.readFile(fileUri, 'base64');
        originalSize = fileContent.length;
        const encryptedFile = await PQCService.encryptFile(fileContent, fileName, mimeType);
        
        // Override the generated ID so we know what to save
        encryptedFile.id = fileId;
        
        filePath = `${this.vaultPath}/${fileId}.enc`;
        const encryptedString = JSON.stringify(encryptedFile.content);
        await RNFS.writeFile(filePath, encryptedString, 'utf8');
        
        finalSize = encryptedString.length;
        fileMetadataContent = encryptedFile.metadata;
      } else {
        // Fast flow: direct file copy, bypass RAM
        filePath = `${this.vaultPath}/${fileId}.raw`;
        await RNFS.copyFile(fileUri, filePath);
        
        // Get the real file size instantly
        const stat = await RNFS.stat(filePath);
        originalSize = stat.size;
        finalSize = stat.size;
      }

      // Update metadata
      const fileMetadata = {
        id: fileId,
        fileName,
        mimeType,
        category,
        encrypted: encrypt,
        size: originalSize,
        encryptedSize: finalSize,
        createdAt: Date.now(),
        filePath,
        metadata: fileMetadataContent
      };

      await this.updateMetadata(fileMetadata);
      
      return {
        success: true,
        fileId: fileId,
        metadata: fileMetadata
      };
    } catch (error) {
      console.error('File storage failed:', error);
      return {success: false, error: error.message};
    }
  }

  /**
   * Retrieve a file (decrypting if necessary)
   */
  async retrieveFile(fileId) {
    try {
      const metadata = await this.getFileMetadata(fileId);
      if (!metadata) {
        throw new Error('File not found');
      }

      if (metadata.encrypted === false) {
        // It's a raw unencrypted file. Just return the valid local device URI!
        return {
          success: true,
          content: null,
          isRawUri: true,
          uri: `file://${metadata.filePath}`,
          metadata: metadata
        };
      }

      // It's encrypted. Read into RAM and decrypt.
      const encryptedContent = await RNFS.readFile(metadata.filePath, 'utf8');
      const encryptedFile = {
        id: fileId,
        content: JSON.parse(encryptedContent),
        metadata: metadata.metadata
      };

      // Decrypt the file
      const decryptedFile = await PQCService.decryptFile(encryptedFile);
      
      return {
        success: true,
        content: decryptedFile.content,
        isRawUri: false,
        metadata: decryptedFile.metadata || metadata
      };
    } catch (error) {
      console.error('File retrieval failed:', error);
      return {success: false, error: error.message};
    }
  }

  /**
   * Delete a file
   */
  async deleteFile(fileId) {
    try {
      const metadata = await this.getFileMetadata(fileId);
      if (!metadata) {
        throw new Error('File not found');
      }

      // Delete the encrypted file
      await RNFS.unlink(metadata.filePath);
      
      // Remove from metadata
      await this.removeFromMetadata(fileId);
      
      return {success: true};
    } catch (error) {
      console.error('File deletion failed:', error);
      return {success: false, error: error.message};
    }
  }

  /**
   * List all files
   */
  async listFiles(category = null) {
    try {
      const allMetadata = await this.getAllMetadata();
      let files = Object.values(allMetadata);
      
      if (category) {
        files = files.filter(file => file.category === category);
      }

      // Sort by creation date (newest first)
      files.sort((a, b) => b.createdAt - a.createdAt);
      
      return {success: true, files};
    } catch (error) {
      console.error('File listing failed:', error);
      return {success: false, error: error.message, files: []};
    }
  }

  /**
   * Get file categories with counts
   */
  async getCategories() {
    try {
      const allMetadata = await this.getAllMetadata();
      const files = Object.values(allMetadata);
      
      const categories = {
        all: files.length,
        photos: 0,
        videos: 0,
        documents: 0,
        general: 0
      };

      files.forEach(file => {
        if (file.mimeType.startsWith('image/')) {
          categories.photos++;
        } else if (file.mimeType.startsWith('video/')) {
          categories.videos++;
        } else if (file.mimeType.includes('pdf') || 
                   file.mimeType.includes('document') ||
                   file.mimeType.includes('text')) {
          categories.documents++;
        } else {
          categories.general++;
        }
      });

      return categories;
    } catch (error) {
      console.error('Failed to get categories:', error);
      return {all: 0, photos: 0, videos: 0, documents: 0, general: 0};
    }
  }

  /**
   * Search files by name
   */
  async searchFiles(query) {
    try {
      const allMetadata = await this.getAllMetadata();
      const files = Object.values(allMetadata);
      
      const searchResults = files.filter(file =>
        file.fileName.toLowerCase().includes(query.toLowerCase())
      );

      searchResults.sort((a, b) => b.createdAt - a.createdAt);
      
      return {success: true, files: searchResults};
    } catch (error) {
      console.error('File search failed:', error);
      return {success: false, error: error.message, files: []};
    }
  }

  /**
   * Get storage statistics
   */
  async getStorageStats() {
    try {
      const allMetadata = await this.getAllMetadata();
      const files = Object.values(allMetadata);
      
      let totalSize = 0;
      let totalEncryptedSize = 0;
      
      files.forEach(file => {
        totalSize += file.size || 0;
        totalEncryptedSize += file.encryptedSize || 0;
      });

      return {
        totalFiles: files.length,
        totalSize,
        totalEncryptedSize,
        compressionRatio: totalSize > 0 ? (totalEncryptedSize / totalSize) : 1
      };
    } catch (error) {
      console.error('Failed to get storage stats:', error);
      return {totalFiles: 0, totalSize: 0, totalEncryptedSize: 0, compressionRatio: 1};
    }
  }

  /**
   * Update metadata for a file
   */
  async updateMetadata(fileMetadata) {
    try {
      const allMetadata = await this.getAllMetadata();
      allMetadata[fileMetadata.id] = fileMetadata;
      
      // Encrypt metadata before storing
      const encryptedMetadata = await PQCService.encryptData(JSON.stringify(allMetadata));
      await RNFS.writeFile(this.metadataPath, JSON.stringify(encryptedMetadata), 'utf8');
    } catch (error) {
      console.error('Metadata update failed:', error);
      throw error;
    }
  }

  /**
   * Remove file from metadata
   */
  async removeFromMetadata(fileId) {
    try {
      const allMetadata = await this.getAllMetadata();
      delete allMetadata[fileId];
      
      // Encrypt metadata before storing
      const encryptedMetadata = await PQCService.encryptData(JSON.stringify(allMetadata));
      await RNFS.writeFile(this.metadataPath, JSON.stringify(encryptedMetadata), 'utf8');
    } catch (error) {
      console.error('Metadata removal failed:', error);
      throw error;
    }
  }

  /**
   * Get metadata for a specific file
   */
  async getFileMetadata(fileId) {
    try {
      const allMetadata = await this.getAllMetadata();
      return allMetadata[fileId] || null;
    } catch (error) {
      console.error('Failed to get file metadata:', error);
      return null;
    }
  }

  /**
   * Get all metadata
   */
  async getAllMetadata() {
    try {
      const metadataExists = await RNFS.exists(this.metadataPath);
      if (!metadataExists) {
        return {};
      }

      const encryptedMetadata = await RNFS.readFile(this.metadataPath, 'utf8');
      const decryptedMetadata = await PQCService.decryptData(JSON.parse(encryptedMetadata));
      
      return JSON.parse(decryptedMetadata);
    } catch (error) {
      console.error('Failed to get all metadata:', error);
      return {};
    }
  }

  /**
   * Export encrypted vault (for backup)
   */
  async exportVault() {
    try {
      const allMetadata = await this.getAllMetadata();
      const files = Object.values(allMetadata);
      
      const exportData = {
        version: '1.0',
        exportDate: Date.now(),
        files: []
      };

      for (const file of files) {
        const encryptedContent = await RNFS.readFile(file.filePath, 'utf8');
        exportData.files.push({
          metadata: file,
          content: encryptedContent
        });
      }

      return {
        success: true,
        data: JSON.stringify(exportData)
      };
    } catch (error) {
      console.error('Vault export failed:', error);
      return {success: false, error: error.message};
    }
  }

  /**
   * Import encrypted vault (from backup)
   */
  async importVault(importData) {
    try {
      const vaultData = JSON.parse(importData);
      
      for (const fileData of vaultData.files) {
        const filePath = `${this.vaultPath}/${fileData.metadata.id}.enc`;
        await RNFS.writeFile(filePath, fileData.content, 'utf8');
        
        // Update file path in metadata
        fileData.metadata.filePath = filePath;
        await this.updateMetadata(fileData.metadata);
      }

      return {success: true};
    } catch (error) {
      console.error('Vault import failed:', error);
      return {success: false, error: error.message};
    }
  }

  /**
   * Clear all vault data (emergency wipe)
   */
  async clearVault() {
    try {
      // Delete all files in vault directory
      const files = await RNFS.readDir(this.vaultPath);
      for (const file of files) {
        await RNFS.unlink(file.path);
      }

      // Recreate empty metadata
      const emptyMetadata = await PQCService.encryptData('{}');
      await RNFS.writeFile(this.metadataPath, JSON.stringify(emptyMetadata), 'utf8');
      
      return {success: true};
    } catch (error) {
      console.error('Vault clearing failed:', error);
      return {success: false, error: error.message};
    }
  }
}

export const StorageService = new StorageServiceClass();
