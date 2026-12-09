import React, {useState, useEffect, useCallback} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Alert,
  Dimensions,
  StatusBar,
  RefreshControl,
  TextInput,
  Modal,
  Image,
  ScrollView,
  Platform,
  PermissionsAndroid,
} from 'react-native';
import { decode as atob } from 'base-64';
import Icon from 'react-native-vector-icons/MaterialIcons';
import DocumentPicker from 'react-native-document-picker';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import RNFS from 'react-native-fs';
import Video from 'react-native-video';
import {StorageService} from '../services/StorageService';
import {AuthService} from '../services/AuthService';

const {width, height} = Dimensions.get('window');

const SecureVaultScreen = ({onLogout, navigation}) => {
  const [files, setFiles] = useState([]);
  const [categories, setCategories] = useState({});
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [viewingFile, setViewingFile] = useState(null);
  const [storageStats, setStorageStats] = useState({});

  useEffect(() => {
    loadVaultData();
  }, [selectedCategory]);

  const loadVaultData = async () => {
    setLoading(true);
    try {
      // Load files based on selected category
      const filesResult = selectedCategory === 'all' 
        ? await StorageService.listFiles()
        : await StorageService.listFiles(getCategoryFilter(selectedCategory));
      
      if (filesResult.success) {
        setFiles(filesResult.files);
      }

      // Load categories with counts
      const categoriesData = await StorageService.getCategories();
      setCategories(categoriesData);

      // Load storage statistics
      const stats = await StorageService.getStorageStats();
      setStorageStats(stats);
    } catch (error) {
      console.error('Failed to load vault data:', error);
      Alert.alert('Error', 'Failed to load vault data');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadVaultData();
    setRefreshing(false);
  }, [selectedCategory]);

  const getCategoryFilter = (category) => {
    switch (category) {
      case 'photos': return 'photos';
      case 'videos': return 'videos';
      case 'documents': return 'documents';
      default: return null;
    }
  };

  const handleSearch = async (query) => {
    setSearchQuery(query);
    if (query.trim()) {
      const searchResult = await StorageService.searchFiles(query);
      if (searchResult.success) {
        setFiles(searchResult.files);
      }
    } else {
      loadVaultData();
    }
  };

  const handleAddFile = () => {
    setShowAddModal(true);
  };

  const handlePickDocument = async () => {
    try {
      const result = await DocumentPicker.pickSingle({
        type: [DocumentPicker.types.allFiles],
      });

      await storeSelectedFile(result);
    } catch (error) {
      if (!DocumentPicker.isCancel(error)) {
        Alert.alert('Error', 'Failed to pick document');
      }
    } finally {
      setShowAddModal(false);
    }
  };

  const handlePickImage = () => {
    const options = {
      mediaType: 'photo',
      includeBase64: false,
      maxHeight: 2000,
      maxWidth: 2000,
    };

    launchImageLibrary(options, async (response) => {
      if (response.didCancel || response.error) {
        setShowAddModal(false);
        return;
      }

      if (response.assets && response.assets[0]) {
        await storeSelectedFile(response.assets[0]);
      }
      setShowAddModal(false);
    });
  };

  const handleTakePhoto = () => {
    const options = {
      mediaType: 'photo',
      includeBase64: false,
      maxHeight: 2000,
      maxWidth: 2000,
    };

    launchCamera(options, async (response) => {
      if (response.didCancel || response.error) {
        setShowAddModal(false);
        return;
      }

      if (response.assets && response.assets[0]) {
        await storeSelectedFile(response.assets[0]);
      }
      setShowAddModal(false);
    });
  };

  const storeSelectedFile = async (file) => {
    try {
      Alert.alert(
        'Storage Method',
        'How would you like to store this file?\n\n🔐 Encrypt (Slower, Max Security)\n⚡ Hide Only (Instant, No Lag)',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: '⚡ Hide Only', onPress: () => processFileStorage(file, false) },
          { text: '🔐 Encrypt', onPress: () => processFileStorage(file, true) }
        ]
      );
    } catch (error) {
      console.error('Failed to trigger storage prompt:', error);
    }
  };

  const processFileStorage = async (file, encrypt) => {
    try {
      setLoading(true);
      
      // Determine category based on MIME type
      let category = 'general';
      if (file.type?.startsWith('image/')) {
        category = 'photos';
      } else if (file.type?.startsWith('video/')) {
        category = 'videos';
      } else if (file.type?.includes('pdf') || 
                 file.type?.includes('document') ||
                 file.type?.includes('text')) {
        category = 'documents';
      }

      // Instead of reading the whole file into RAM, pass the URI directly to the new optimized StorageService
      const result = await StorageService.storeFile(
        file.uri,
        file.name || file.fileName || 'Unknown',
        file.type || 'application/octet-stream',
        category,
        encrypt
      );

      if (result.success) {
        Alert.alert('Success', encrypt ? 'File encrypted securely' : 'File hidden in vault instantly');
        loadVaultData();
      } else {
        Alert.alert('Error', result.error || 'Failed to store file');
      }
    } catch (error) {
      console.error('File storage failed:', error);
      Alert.alert('Error', 'Failed to store file');
    } finally {
      setLoading(false);
    }
  };

  const requestStoragePermission = async () => {
    if (Platform.OS !== 'android') return true;
    
    // For Android 13+ (API 33), WRITE_EXTERNAL_STORAGE is deprecated for Downloads directory
    if (Platform.Version >= 33) {
      return true; 
    }

    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
        {
          title: 'Storage Permission',
          message: 'SecureBox needs access to storage to export files.',
          buttonNeutral: 'Ask Me Later',
          buttonNegative: 'Cancel',
          buttonPositive: 'OK',
        },
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch (err) {
      console.warn(err);
      return false;
    }
  };

  const handleExportFile = async (fileToExport) => {
    try {
      setLoading(true);

      const hasPermission = await requestStoragePermission();
      if (!hasPermission) {
        Alert.alert('Permission Denied', 'Storage permission is required to export files.');
        return;
      }

      const destPath = `${RNFS.DownloadDirectoryPath}/${fileToExport.fileName}`;
      
      if (fileToExport.isRawUri) {
        // Unencrypted fast export
        await RNFS.copyFile(fileToExport.uri, destPath);
      } else {
        // Encrypted base64 export
        await RNFS.writeFile(destPath, fileToExport.content, 'base64');
      }
      
      // Notify Android MediaStore to scan the new file so it appears in other apps natively
      if (Platform.OS === 'android') {
        try {
          await RNFS.scanFile(destPath);
        } catch (scanErr) {
          console.log('Scan file error:', scanErr);
        }
      }

      Alert.alert('Export Successful', `File saved to Downloads folder:\n${fileToExport.fileName}`);
    } catch (error) {
      console.error('Export failed:', error);
      Alert.alert('Export Failed', 'Unable to save file to device.');
    } finally {
      setLoading(false);
    }
  };

  const handleFilePress = async (file) => {
    try {
      setLoading(true);
      const result = await StorageService.retrieveFile(file.id);
      
      if (result.success) {
        setViewingFile({ 
          ...result.metadata, 
          content: result.content,
          isRawUri: result.isRawUri,
          uri: result.uri 
        });
      } else {
        Alert.alert('Error', 'Failed to open file');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to open file');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteFile = (file) => {
    Alert.alert(
      'Delete File',
      `Are you sure you want to delete "${file.fileName}"?`,
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const result = await StorageService.deleteFile(file.id);
            if (result.success) {
              Alert.alert('Success', 'File deleted');
              loadVaultData();
            } else {
              Alert.alert('Error', 'Failed to delete file');
            }
          }
        }
      ]
    );
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Logout',
          onPress: async () => {
            await AuthService.logout();
            onLogout();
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

  const getFileIcon = (mimeType) => {
    if (mimeType.startsWith('image/')) return 'image';
    if (mimeType.startsWith('video/')) return 'videocam';
    if (mimeType.includes('pdf')) return 'picture-as-pdf';
    if (mimeType.includes('document')) return 'description';
    if (mimeType.includes('text')) return 'text-snippet';
    return 'insert-drive-file';
  };

  const renderFileItem = ({item}) => (
    <TouchableOpacity
      style={styles.fileItem}
      onPress={() => handleFilePress(item)}>
      <View style={styles.fileIcon}>
        <Icon name={getFileIcon(item.mimeType)} size={24} color="#007AFF" />
        {item.encrypted !== false && (
          <View style={styles.encryptionBadge}>
            <Icon name="lock" size={12} color="#10b981" />
          </View>
        )}
      </View>
      <View style={styles.fileInfo}>
        <Text style={styles.fileName} numberOfLines={1}>
          {item.fileName}
        </Text>
        <Text style={styles.fileDetails}>
          {formatFileSize(item.size)} • {new Date(item.createdAt).toLocaleDateString()}
        </Text>
      </View>
      <TouchableOpacity
        style={styles.deleteButton}
        onPress={() => handleDeleteFile(item)}>
        <Icon name="delete" size={20} color="#ff4444" />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  const renderGridItem = ({item}) => {
    const isImage = item.mimeType.startsWith('image/');
    const isVideo = item.mimeType.startsWith('video/');
    
    return (
      <TouchableOpacity
        style={styles.gridItem}
        onPress={() => handleFilePress(item)}
        onLongPress={() => handleDeleteFile(item)}>
        {item.encrypted === false && isImage ? (
          <Image
            source={{ uri: `file://${item.filePath}` }}
            style={styles.gridThumbnail}
          />
        ) : (
          <View style={[styles.gridThumbnail, styles.gridPlaceholder]}>
            <Icon name={getFileIcon(item.mimeType)} size={32} color="#444" />
          </View>
        )}
        
        {isVideo && (
          <View style={styles.gridVideoOverlay}>
            <Icon name="play-circle-outline" size={32} color="#fff" />
          </View>
        )}
        
        {item.encrypted !== false && (
          <View style={styles.gridLockBadge}>
            <Icon name="lock" size={14} color="#10b981" />
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const renderCategoryTab = (category, label, count) => (
    <TouchableOpacity
      key={category}
      style={[
        styles.categoryTab,
        selectedCategory === category && styles.categoryTabActive
      ]}
      onPress={() => setSelectedCategory(category)}>
      <Text style={[
        styles.categoryTabText,
        selectedCategory === category && styles.categoryTabTextActive
      ]}>
        {label} ({count || 0})
      </Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1a1a1a" />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Secure Vault</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={() => navigation?.navigate('Settings')}>
            <Icon name="settings" size={24} color="#ffffff" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={handleLogout}>
            <Icon name="logout" size={24} color="#ffffff" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Icon name="search" size={20} color="#666" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search files..."
          value={searchQuery}
          onChangeText={handleSearch}
          placeholderTextColor="#999"
        />
      </View>

      {/* Category Tabs */}
      <View style={styles.categoryTabs}>
        {renderCategoryTab('all', 'All', categories.all)}
        {renderCategoryTab('photos', 'Photos', categories.photos)}
        {renderCategoryTab('videos', 'Videos', categories.videos)}
        {renderCategoryTab('documents', 'Docs', categories.documents)}
      </View>

      {/* Storage Stats */}
      <View style={styles.statsContainer}>
        <Text style={styles.statsText}>
          {storageStats.totalFiles} files • {formatFileSize(storageStats.totalSize)}
        </Text>
      </View>

      {/* File List / Grid */}
      <FlatList
        key={selectedCategory === 'photos' || selectedCategory === 'videos' ? 'grid' : 'list'}
        data={files}
        renderItem={selectedCategory === 'photos' || selectedCategory === 'videos' ? renderGridItem : renderFileItem}
        keyExtractor={(item) => item.id}
        numColumns={selectedCategory === 'photos' || selectedCategory === 'videos' ? 3 : 1}
        style={styles.fileList}
        contentContainerStyle={files.length === 0 ? { flex: 1 } : { paddingBottom: 100 }}
        columnWrapperStyle={selectedCategory === 'photos' || selectedCategory === 'videos' ? styles.gridRow : null}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="folder-open" size={48} color="#666" />
            <Text style={styles.emptyText}>No files found</Text>
            <Text style={styles.emptySubtext}>
              Tap the + button to add your first file
            </Text>
          </View>
        }
      />

      {/* File Viewer Modal */}
      {viewingFile && (
        <Modal visible={!!viewingFile} transparent animationType="fade" onRequestClose={() => setViewingFile(null)}>
          <View style={styles.viewerOverlay}>
            <View style={styles.viewerHeader}>
              <TouchableOpacity onPress={() => setViewingFile(null)} style={styles.viewerCloseButton}>
                <Icon name="close" size={28} color="#fff" />
              </TouchableOpacity>
              <Text style={styles.viewerTitle} numberOfLines={1}>{viewingFile.fileName}</Text>
              <TouchableOpacity onPress={() => handleExportFile(viewingFile)} style={styles.viewerExportButton}>
                <Icon name="file-download" size={28} color="#fff" />
              </TouchableOpacity>
            </View>
            <View style={styles.viewerContent}>
              {viewingFile.mimeType.startsWith('image/') ? (
                <Image
                  source={{ uri: viewingFile.isRawUri ? viewingFile.uri : `data:${viewingFile.mimeType};base64,${viewingFile.content}` }}
                  style={styles.viewerImage}
                  resizeMode="contain"
                />
              ) : viewingFile.mimeType.startsWith('video/') && viewingFile.isRawUri ? (
                <Video 
                  source={{ uri: viewingFile.uri }}
                  style={styles.viewerImage}
                  controls={true}
                  resizeMode="contain"
                  onError={(e) => console.log('Video Playback Error:', e)}
                />
              ) : viewingFile.mimeType.startsWith('text/') || viewingFile.mimeType.includes('json') ? (
                <ScrollView style={styles.viewerTextScroll}>
                  <Text style={styles.viewerText}>
                    {(() => {
                      if (viewingFile.isRawUri) return 'Preview of unencrypted text files is currently unsupported. Please export to view.';
                      try {
                        return atob(viewingFile.content);
                      } catch {
                        return 'Unable to decode text content.';
                      }
                    })()}
                  </Text>
                </ScrollView>
              ) : (
                <View style={styles.viewerUnsupported}>
                  <Icon name="insert-drive-file" size={64} color="#666" style={{ marginBottom: 16 }} />
                  <Text style={styles.viewerUnsupportedText}>Preview not supported for {viewingFile.mimeType}</Text>
                  <Text style={styles.viewerUnsupportedSubtext}>
                    {viewingFile.isRawUri && viewingFile.mimeType.startsWith('video/') 
                      ? 'Encrypted video preview is unsupported. Use "Hide Only" to enable playback.' 
                      : 'Use the download button in the top right to securely export this file to your device\'s Downloads folder.'}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </Modal>
      )}

      {/* Add Button */}
      <TouchableOpacity style={styles.addButton} onPress={handleAddFile}>
        <Icon name="add" size={24} color="#ffffff" />
      </TouchableOpacity>

      {/* Add File Modal */}
      <Modal
        visible={showAddModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAddModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Add File</Text>
            
            <TouchableOpacity
              style={styles.modalOption}
              onPress={handleTakePhoto}>
              <Icon name="camera-alt" size={24} color="#007AFF" />
              <Text style={styles.modalOptionText}>Take Photo</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.modalOption}
              onPress={handlePickImage}>
              <Icon name="photo-library" size={24} color="#007AFF" />
              <Text style={styles.modalOptionText}>Choose Photo</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.modalOption}
              onPress={handlePickDocument}>
              <Icon name="insert-drive-file" size={24} color="#007AFF" />
              <Text style={styles.modalOptionText}>Choose Document</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.modalCancel}
              onPress={() => setShowAddModal(false)}>
              <Text style={styles.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  headerActions: {
    flexDirection: 'row',
  },
  headerButton: {
    padding: 8,
    marginLeft: 8,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    marginHorizontal: 20,
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
    color: '#ffffff',
  },
  categoryTabs: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  categoryTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#2a2a2a',
    marginRight: 12,
  },
  categoryTabActive: {
    backgroundColor: '#007AFF',
  },
  categoryTabText: {
    fontSize: 14,
    color: '#999',
  },
  categoryTabTextActive: {
    color: '#ffffff',
  },
  statsContainer: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  statsText: {
    fontSize: 14,
    color: '#666',
  },
  fileList: {
    flex: 1,
  },
  gridRow: {
    justifyContent: 'flex-start',
    paddingHorizontal: 10,
  },
  gridItem: {
    width: (width - 40) / 3,
    height: (width - 40) / 3,
    margin: 3,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#2a2a2a',
    position: 'relative',
  },
  gridThumbnail: {
    width: '100%',
    height: '100%',
  },
  gridPlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#2a2a2a',
  },
  gridVideoOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  gridLockBadge: {
    position: 'absolute',
    top: 5,
    right: 5,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fileItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  fileIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#3a3a3a',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    position: 'relative',
  },
  encryptionBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    padding: 1,
  },
  fileInfo: {
    flex: 1,
  },
  fileName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 4,
  },
  fileDetails: {
    fontSize: 12,
    color: '#999',
  },
  deleteButton: {
    padding: 8,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
  addButton: {
    position: 'absolute',
    bottom: 30,
    right: 30,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#2a2a2a',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 20,
    paddingBottom: 40,
    paddingHorizontal: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 24,
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    backgroundColor: '#3a3a3a',
    borderRadius: 12,
    marginBottom: 12,
  },
  modalOptionText: {
    fontSize: 16,
    color: '#ffffff',
    marginLeft: 16,
  },
  modalCancel: {
    alignItems: 'center',
    paddingVertical: 16,
    marginTop: 8,
  },
  modalCancelText: {
    fontSize: 16,
    color: '#666',
  },
  viewerOverlay: {
    flex: 1,
    backgroundColor: '#000000',
  },
  viewerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    backgroundColor: 'rgba(0,0,0,0.8)',
    zIndex: 10,
  },
  viewerCloseButton: { padding: 8 },
  viewerExportButton: { padding: 8 },
  viewerTitle: {
    flex: 1,
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    paddingHorizontal: 16,
  },
  viewerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  viewerImage: {
    width: '100%',
    height: '100%',
  },
  viewerTextScroll: {
    flex: 1,
    width: '100%',
    padding: 20,
  },
  viewerText: {
    color: '#fff',
    fontSize: 16,
    lineHeight: 24,
  },
  viewerUnsupported: {
    alignItems: 'center',
    padding: 30,
  },
  viewerUnsupportedText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  viewerUnsupportedSubtext: {
    color: '#999',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default SecureVaultScreen;
