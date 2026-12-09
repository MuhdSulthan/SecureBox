import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Dimensions,
  Image,
  ScrollView,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import Video from 'react-native-video';
import {StorageService} from '../services/StorageService';

const {width, height} = Dimensions.get('window');

const MediaViewer = ({visible, fileId, onClose}) => {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (visible && fileId) {
      loadFile();
    }
  }, [visible, fileId]);

  const loadFile = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await StorageService.retrieveFile(fileId);
      
      if (result.success) {
        setFile({
          content: result.content,
          metadata: result.metadata
        });
      } else {
        setError(result.error || 'Failed to load file');
      }
    } catch (error) {
      console.error('Failed to load file:', error);
      setError('Failed to load file');
    } finally {
      setLoading(false);
    }
  };

  const handleShare = () => {
    Alert.alert(
      'Share File',
      'This would export the decrypted file for sharing',
      [
        {text: 'Cancel', style: 'cancel'},
        {text: 'Share', onPress: () => {
          // In a real app, you would save the decrypted file to a temporary location
          // and use the Share API to share it
          Alert.alert('Info', 'Share functionality would be implemented here');
        }}
      ]
    );
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete File',
      'Are you sure you want to delete this file?',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const result = await StorageService.deleteFile(fileId);
            if (result.success) {
              Alert.alert('Success', 'File deleted');
              onClose();
            } else {
              Alert.alert('Error', 'Failed to delete file');
            }
          }
        }
      ]
    );
  };

  const renderContent = () => {
    if (loading) {
      return (
        <View style={styles.centerContainer}>
          <Icon name="hourglass-empty" size={48} color="#666" />
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.centerContainer}>
          <Icon name="error" size={48} color="#ff4444" />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      );
    }

    if (!file) {
      return null;
    }

    const {metadata} = file;

    // Image viewer
    if (metadata.mimeType.startsWith('image/')) {
      return (
        <ScrollView
          style={styles.imageContainer}
          maximumZoomScale={3}
          minimumZoomScale={1}
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}>
          <Image
            source={{uri: `data:${metadata.mimeType};base64,${file.content}`}}
            style={styles.image}
            resizeMode="contain"
          />
        </ScrollView>
      );
    }

    // Video viewer
    if (metadata.mimeType.startsWith('video/')) {
      return (
        <View style={styles.videoContainer}>
          <Video
            source={{uri: `data:${metadata.mimeType};base64,${file.content}`}}
            style={styles.video}
            controls={true}
            resizeMode="contain"
            paused={false}
          />
        </View>
      );
    }

    // Text viewer
    if (metadata.mimeType.startsWith('text/')) {
      const textContent = Buffer.from(file.content, 'base64').toString('utf8');
      return (
        <ScrollView style={styles.textContainer}>
          <Text style={styles.textContent}>{textContent}</Text>
        </ScrollView>
      );
    }

    // Document viewer (placeholder)
    return (
      <View style={styles.centerContainer}>
        <Icon name="description" size={64} color="#007AFF" />
        <Text style={styles.documentTitle}>{metadata.fileName}</Text>
        <Text style={styles.documentInfo}>
          {metadata.mimeType} • {formatFileSize(metadata.size)}
        </Text>
        <Text style={styles.documentNote}>
          Document preview not available
        </Text>
      </View>
    );
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (!visible) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType="slide"
      onRequestClose={onClose}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.headerButton} onPress={onClose}>
            <Icon name="close" size={24} color="#ffffff" />
          </TouchableOpacity>
          
          <View style={styles.headerInfo}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {file?.metadata?.fileName || 'Loading...'}
            </Text>
            {file && (
              <Text style={styles.headerSubtitle}>
                {formatFileSize(file.metadata.size)} • {new Date(file.metadata.timestamp).toLocaleDateString()}
              </Text>
            )}
          </View>

          <View style={styles.headerActions}>
            <TouchableOpacity style={styles.headerButton} onPress={handleShare}>
              <Icon name="share" size={24} color="#ffffff" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.headerButton} onPress={handleDelete}>
              <Icon name="delete" size={24} color="#ff4444" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Content */}
        <View style={styles.content}>
          {renderContent()}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 50,
    paddingBottom: 16,
    backgroundColor: '#1a1a1a',
  },
  headerButton: {
    padding: 8,
  },
  headerInfo: {
    flex: 1,
    marginHorizontal: 16,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
  },
  content: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
    marginTop: 16,
  },
  errorText: {
    fontSize: 16,
    color: '#ff4444',
    marginTop: 16,
    textAlign: 'center',
  },
  imageContainer: {
    flex: 1,
  },
  image: {
    width: width,
    height: height - 120,
  },
  videoContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  video: {
    width: width,
    height: 300,
  },
  textContainer: {
    flex: 1,
    padding: 20,
  },
  textContent: {
    fontSize: 14,
    color: '#ffffff',
    lineHeight: 20,
  },
  documentTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
    marginTop: 16,
    textAlign: 'center',
  },
  documentInfo: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
    textAlign: 'center',
  },
  documentNote: {
    fontSize: 12,
    color: '#666',
    marginTop: 16,
    textAlign: 'center',
    fontStyle: 'italic',
  },
});

export default MediaViewer;
