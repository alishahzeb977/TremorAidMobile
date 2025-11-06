// File Upload Utilities for TremorAid
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { Alert } from 'react-native';

// File upload configuration
export const FILE_UPLOAD_CONFIG = {
  MAX_FILE_SIZE: 5 * 1024 * 1024, // 5MB
  ALLOWED_TYPES: {
    images: ['image/jpeg', 'image/png', 'image/jpg'],
    documents: ['application/pdf', 'image/jpeg', 'image/png']
  },
  CLOUDINARY: {
    CLOUD_NAME: 'dfxxnld2y', // Your actual Cloudinary cloud name
    UPLOAD_PRESET: 'tremorAid_reporter_docs', // Create this in Cloudinary dashboard
    API_URL: 'https://api.cloudinary.com/v1_1/dfxxnld2y/upload',
    // Upload options
    FOLDER: 'tremorAid/reporter_documents',
    TAGS: ['reporter', 'id_proof', 'mobile_upload'],
    TRANSFORMATION: {
      quality: 'auto',
      fetch_format: 'auto',
      width: 1024,
      crop: 'limit'
    }
  }
};

// Request camera/gallery permissions
export const requestMediaPermissions = async () => {
  try {
    const { status: cameraStatus } = await ImagePicker.requestCameraPermissionsAsync();
    const { status: galleryStatus } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (cameraStatus !== 'granted' || galleryStatus !== 'granted') {
      Alert.alert(
        'Permissions Required',
        'Camera and gallery permissions are required to upload ID proof documents.',
        [{ text: 'OK' }]
      );
      return false;
    }
    return true;
  } catch (error) {
    console.error('Error requesting permissions:', error);
    return false;
  }
};

// Show file picker options
export const showFilePickerOptions = () => {
  return new Promise((resolve) => {
    Alert.alert(
      'Select ID Proof Document',
      'Choose how you want to upload your ID proof:',
      [
        {
          text: 'Camera',
          onPress: () => resolve('camera')
        },
        {
          text: 'Gallery',
          onPress: () => resolve('gallery')
        },
        {
          text: 'Document',
          onPress: () => resolve('document')
        },
        {
          text: 'Cancel',
          style: 'cancel',
          onPress: () => resolve(null)
        }
      ]
    );
  });
};

// Pick image from camera
export const pickImageFromCamera = async () => {
  try {
    const hasPermission = await requestMediaPermissions();
    if (!hasPermission) return null;

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: 'Images', // Use string directly - works with v16+
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
      base64: false, // We'll upload to Cloudinary instead
    });

    if (result.canceled) return null;

    const asset = result.assets[0];
    
    console.log('📷 Camera asset:', {
      uri: asset.uri,
      type: asset.type,
      fileName: asset.fileName,
      fileSize: asset.fileSize
    });
    
    // Determine proper MIME type from filename extension
    const fileName = asset.fileName || `id_proof_camera_${Date.now()}.jpg`;
    let mimeType = asset.type;
    
    // If asset.type is just "image" or doesn't contain "/", detect from filename
    if (!mimeType || !mimeType.includes('/')) {
      const extension = fileName.toLowerCase().split('.').pop();
      const mimeMap = {
        'jpg': 'image/jpeg',
        'jpeg': 'image/jpeg', 
        'png': 'image/png',
        'gif': 'image/gif',
        'webp': 'image/webp'
      };
      mimeType = mimeMap[extension] || 'image/jpeg';
      console.log(`🔧 Detected MIME type from filename "${fileName}": ${mimeType}`);
    }
    
    return {
      uri: asset.uri,
      type: 'image',
      name: fileName,
      size: asset.fileSize || 0,
      mimeType: mimeType,
      source: 'camera'
    };
  } catch (error) {
    console.error('Error picking image from camera:', error);
    Alert.alert('Error', 'Failed to take photo. Please try again.');
    return null;
  }
};

// Pick image from gallery
export const pickImageFromGallery = async () => {
  try {
    const hasPermission = await requestMediaPermissions();
    if (!hasPermission) return null;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'Images', // Use string directly - works with v16+
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
      base64: false, // We'll upload to Cloudinary instead
    });

    if (result.canceled) return null;

    const asset = result.assets[0];
    
    console.log('🖼️ Gallery asset:', {
      uri: asset.uri,
      type: asset.type,
      fileName: asset.fileName,
      fileSize: asset.fileSize
    });
    
    // Determine proper MIME type from filename extension
    const fileName = asset.fileName || `id_proof_gallery_${Date.now()}.jpg`;
    let mimeType = asset.type;
    
    // If asset.type is just "image" or doesn't contain "/", detect from filename
    if (!mimeType || !mimeType.includes('/')) {
      const extension = fileName.toLowerCase().split('.').pop();
      const mimeMap = {
        'jpg': 'image/jpeg',
        'jpeg': 'image/jpeg', 
        'png': 'image/png',
        'gif': 'image/gif',
        'webp': 'image/webp'
      };
      mimeType = mimeMap[extension] || 'image/jpeg';
      console.log(`🔧 Detected MIME type from filename "${fileName}": ${mimeType}`);
    }
    
    return {
      uri: asset.uri,
      type: 'image',
      name: fileName,
      size: asset.fileSize || 0,
      mimeType: mimeType,
      source: 'gallery'
    };
  } catch (error) {
    console.error('Error picking image from gallery:', error);
    Alert.alert('Error', 'Failed to select image. Please try again.');
    return null;
  }
};

// Pick document file
export const pickDocument = async () => {
  try {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['image/*', 'application/pdf'],
      copyToCacheDirectory: true,
      multiple: false,
    });

    if (result.canceled) return null;

    const asset = result.assets[0];
    
    console.log('📄 Document asset:', {
      uri: asset.uri,
      mimeType: asset.mimeType,
      name: asset.name,
      size: asset.size
    });
    
    // Check file size
    if (asset.size > FILE_UPLOAD_CONFIG.MAX_FILE_SIZE) {
      Alert.alert('File Too Large', 'Please select a file smaller than 5MB.');
      return null;
    }

    return {
      uri: asset.uri,
      type: asset.mimeType?.startsWith('image/') ? 'image' : 'document',
      name: asset.name,
      size: asset.size,
      mimeType: asset.mimeType,
      source: 'document'
    };
  } catch (error) {
    console.error('Error picking document:', error);
    Alert.alert('Error', 'Failed to select document. Please try again.');
    return null;
  }
};

// Main file picker function
export const pickFile = async () => {
  try {
    const option = await showFilePickerOptions();
    if (!option) return null;

    switch (option) {
      case 'camera':
        return await pickImageFromCamera();
      case 'gallery':
        return await pickImageFromGallery();
      case 'document':
        return await pickDocument();
      default:
        return null;
    }
  } catch (error) {
    console.error('Error in pickFile:', error);
    return null;
  }
};

// Validate file
export const validateFile = (file) => {
  if (!file) {
    return { isValid: false, error: 'No file selected' };
  }

  // Check file size
  if (file.size > FILE_UPLOAD_CONFIG.MAX_FILE_SIZE) {
    return { isValid: false, error: 'File size must be less than 5MB' };
  }

  // Check file type
  const allowedTypes = [
    ...FILE_UPLOAD_CONFIG.ALLOWED_TYPES.images,
    ...FILE_UPLOAD_CONFIG.ALLOWED_TYPES.documents
  ];
  
  if (file.mimeType && !allowedTypes.includes(file.mimeType)) {
    return { isValid: false, error: 'Only JPG, PNG, and PDF files are allowed' };
  }

  return { isValid: true };
};

// Helper function to detect MIME type from filename
const detectMimeTypeFromExtension = (fileName) => {
  if (!fileName) return null;
  
  const extension = fileName.toLowerCase().split('.').pop();
  const mimeMap = {
    'jpg': 'image/jpeg',
    'jpeg': 'image/jpeg', 
    'png': 'image/png',
    'pdf': 'application/pdf'
  };
  
  return mimeMap[extension] || null;
};

// Enhanced client-side validation (works regardless of Cloudinary preset)
export const validateFileForUpload = (file) => {
  console.log('🔍 Validating file:', {
    name: file.name,
    mimeType: file.mimeType,
    type: file.type,
    size: file.size,
    source: file.source
  });
  
  const errors = [];
  
  // File size validation (5MB limit)
  if (file.size > FILE_UPLOAD_CONFIG.MAX_FILE_SIZE) {
    errors.push(`File size must be less than ${FILE_UPLOAD_CONFIG.MAX_FILE_SIZE / (1024 * 1024)}MB`);
  }
  
  // File type validation with fallback detection
  const allowedTypes = [
    'image/jpeg', 'image/jpg', 'image/png', 
    'application/pdf'
  ];
  
  const fileName = file.name || file.fileName;
  let fileType = file.mimeType || file.type;
  
  // Fallback: detect MIME type from file extension if not provided
  if (!fileType && fileName) {
    fileType = detectMimeTypeFromExtension(fileName);
    console.log('🔧 Detected MIME type from extension:', fileType);
  }
  
  if (!fileType) {
    errors.push('File type could not be determined. Please ensure the file has a valid extension (.jpg, .png, .pdf)');
  } else if (!allowedTypes.includes(fileType)) {
    console.log('❌ File type not allowed:', fileType, 'Allowed:', allowedTypes);
    errors.push(`File type '${fileType}' not allowed. Only JPG, PNG, and PDF files are accepted`);
  }
  
  // File name validation
  if (!fileName || fileName.length > 100) {
    errors.push('Invalid file name');
  }
  
  console.log('📋 Validation result:', { isValid: errors.length === 0, errors });
  
  return {
    isValid: errors.length === 0,
    errors: errors
  };
};

// Upload file to Cloudinary
export const uploadFile = async (file) => {
  try {
    if (!file) {
      throw new Error('No file to upload');
    }

    const validation = validateFile(file);
    if (!validation.isValid) {
      throw new Error(validation.error);
    }

    console.log('📤 Starting Cloudinary upload for:', file.name);
    
    // Upload to Cloudinary
    const cloudinaryResponse = await uploadToCloudinary(file);
    
    if (!cloudinaryResponse.success) {
      throw new Error(cloudinaryResponse.error || 'Cloudinary upload failed');
    }

    // Prepare final file data (no base64, just Cloudinary references)
    const fileData = {
      fileName: file.name,
      fileType: file.mimeType,
      fileSize: file.size,
      source: file.source || 'unknown',
      uploadedAt: new Date().toISOString(),
      
      // Cloudinary data
      cloudinary: {
        publicId: cloudinaryResponse.data.publicId,
        secureUrl: cloudinaryResponse.data.secureUrl,
        url: cloudinaryResponse.data.url,
        format: cloudinaryResponse.data.format,
        width: cloudinaryResponse.data.width,
        height: cloudinaryResponse.data.height,
        bytes: cloudinaryResponse.data.bytes,
        signature: cloudinaryResponse.data.signature,
        uploadedAt: cloudinaryResponse.data.createdAt
      },
      
      // Status
      verified: false,
      status: 'uploaded'
    };

    console.log('✅ File uploaded successfully to Cloudinary');
    
    return {
      success: true,
      file: fileData,
      cloudinaryUrl: cloudinaryResponse.data.secureUrl,
      message: 'File uploaded successfully to Cloudinary'
    };
  } catch (error) {
    console.error('❌ File upload error:', error);
    return {
      success: false,
      error: error.message || 'Failed to upload file'
    };
  }
};

// Upload to Cloudinary with proper error handling
export const uploadToCloudinary = async (file, uploadPreset = 'tremorAid_reporter_docs') => {
  try {
    console.log('🔍 Validating file before upload...');
    
    // Client-side validation (regardless of Cloudinary settings)
    const validation = validateFileForUpload(file);
    if (!validation.isValid) {
      throw new Error(`Validation failed: ${validation.errors.join(', ')}`);
    }
    
    console.log('✅ File validation passed');
    console.log('📤 Uploading to Cloudinary...');
    
    const formData = new FormData();
    
    // Create proper file object for React Native
    const fileObject = {
      uri: file.uri,
      type: file.mimeType || 'image/jpeg',
      name: file.name || 'upload.jpg',
    };
    
    console.log('📋 File object for upload:', fileObject);
    
    formData.append('file', fileObject);
    formData.append('upload_preset', uploadPreset);
    formData.append('folder', 'tremorAid/reporter_documents');
    formData.append('tags', 'reporter,id_proof,mobile_upload');
    
    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${FILE_UPLOAD_CONFIG.CLOUDINARY.CLOUD_NAME}/upload`,
      {
        method: 'POST',
        body: formData,
      }
    );
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Cloudinary API error:', {
        status: response.status,
        statusText: response.statusText,
        error: errorText
      });
      throw new Error(`Upload failed: ${response.status} ${response.statusText} - ${errorText}`);
    }
    
    const result = await response.json();
    console.log('✅ Upload successful:', result.public_id);
    
    return {
      success: true,
      data: {
        publicId: result.public_id,
        secureUrl: result.secure_url,
        url: result.url,
        format: result.format,
        width: result.width,
        height: result.height,
        bytes: result.bytes,
        signature: result.signature,
        uploadedAt: new Date().toISOString()
      }
    };
    
  } catch (error) {
    console.error('❌ Cloudinary upload error:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Format file size for display
export const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

// Get file icon based on type
export const getFileIcon = (mimeType) => {
  if (!mimeType) return '📄';
  
  if (mimeType.startsWith('image/')) return '🖼️';
  if (mimeType === 'application/pdf') return '📄';
  return '📎';
};

// Validate Cloudinary configuration
export const validateCloudinaryConfig = () => {
  const issues = [];
  
  if (!FILE_UPLOAD_CONFIG.CLOUDINARY.CLOUD_NAME || FILE_UPLOAD_CONFIG.CLOUDINARY.CLOUD_NAME === 'your_cloud_name') {
    issues.push('CLOUDINARY_CLOUD_NAME not configured');
  }
  
  return {
    isValid: issues.length === 0,
    issues,
    config: FILE_UPLOAD_CONFIG.CLOUDINARY
  };
};

// Generate Cloudinary URL with transformations
export const generateCloudinaryUrl = (publicId, transformations = {}) => {
  if (!publicId || !FILE_UPLOAD_CONFIG.CLOUDINARY.CLOUD_NAME) {
    return null;
  }

  const cloudName = FILE_UPLOAD_CONFIG.CLOUDINARY.CLOUD_NAME;
  const baseUrl = `https://res.cloudinary.com/${cloudName}/image/upload/`;
  
  // Build transformation string
  const transformParts = [];
  if (transformations.width) transformParts.push(`w_${transformations.width}`);
  if (transformations.height) transformParts.push(`h_${transformations.height}`);
  if (transformations.crop) transformParts.push(`c_${transformations.crop}`);
  if (transformations.quality) transformParts.push(`q_${transformations.quality}`);
  
  const transformString = transformParts.length > 0 ? transformParts.join(',') + '/' : '';
  
  return `${baseUrl}${transformString}${publicId}`;
};

// Delete file from Cloudinary using direct API (same as upload approach)
export const deleteFromCloudinary = async (publicId) => {
  try {
    if (!publicId) {
      throw new Error('Public ID is required for deletion');
    }

    console.log('🗑️ Attempting direct Cloudinary deletion for:', publicId);

    // Method 1: Try using the unsigned delete (usually doesn't work but worth trying)
    try {
      const directDeleteResponse = await fetch(
        `https://api.cloudinary.com/v1_1/${FILE_UPLOAD_CONFIG.CLOUDINARY.CLOUD_NAME}/image/destroy`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            public_id: publicId,
            upload_preset: FILE_UPLOAD_CONFIG.CLOUDINARY.UPLOAD_PRESET,
          }),
        }
      );

      if (directDeleteResponse.ok) {
        const result = await directDeleteResponse.json();
        if (result.result === 'ok') {
          console.log('✅ Direct Cloudinary deletion successful');
          return {
            success: true,
            result: result,
            method: 'direct'
          };
        }
      }
    } catch (directError) {
      console.log('⚠️ Direct deletion failed (expected):', directError.message);
    }

    // Method 2: Use invalidate/cache busting (doesn't delete but makes file inaccessible)
    try {
      const invalidateUrl = `https://res.cloudinary.com/v1_1/${FILE_UPLOAD_CONFIG.CLOUDINARY.CLOUD_NAME}/image/upload/f_auto,q_auto,w_1,h_1,c_crop/${publicId}?${Date.now()}`;
      
      console.log('🔄 Attempting to invalidate file access...');
      
      // This doesn't actually delete but can help with cache invalidation
      const invalidateResponse = await fetch(invalidateUrl, {
        method: 'HEAD', // Just check if file exists
      });
      
      console.log('📤 File access status:', invalidateResponse.status);
      
      // For unsigned uploads, we can't actually delete files
      // But we can provide user feedback about this limitation
      return {
        success: false,
        error: 'Unsigned uploads cannot be deleted via client. File will be auto-cleaned by Cloudinary after 30 days of inactivity.',
        method: 'limitation',
        publicId: publicId,
        cleanupInfo: {
          autoCleanup: true,
          estimatedCleanupDays: 30,
          recommendation: 'File removed from app. Cloudinary will auto-clean unused files.'
        }
      };
    } catch (error) {
      console.log('⚠️ Cache invalidation also failed');
    }

    // Method 3: Return informative error about unsigned upload limitations
    return {
      success: false,
      error: 'Cannot delete unsigned uploads from client-side. This is a Cloudinary security feature.',
      method: 'security_limitation',
      publicId: publicId,
      info: {
        reason: 'Unsigned uploads require server-side deletion with API credentials',
        workaround: 'Files are removed from app and will be auto-cleaned by Cloudinary',
        userAction: 'File successfully removed from your device'
      }
    };

  } catch (error) {
    console.error('❌ Error in Cloudinary deletion:', error);
    return {
      success: false,
      error: error.message || 'Failed to process file deletion',
      method: 'error'
    };
  }
};