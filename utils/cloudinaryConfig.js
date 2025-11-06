// Cloudinary Configuration and Setup Guide for TremorAid
// This file contains the setup instructions and configuration for Cloudinary integration

/*
CLOUDINARY SETUP INSTRUCTIONS:

1. Create a free Cloudinary account at https://cloudinary.com/
2. Get your credentials from the Dashboard:
   - Cloud Name
   - API Key
   - API Secret

3. Create an upload preset:
   - Go to Settings > Upload presets
   - Create new preset named "reporter_docs"
   - Set mode to "unsigned" for client-side uploads
   - Configure allowed formats: jpg, png, pdf
   - Set maximum file size to 5MB
   - Enable folder organization: "tremorAid/reporter_documents"

4. Environment Variables:
   Add these to your .env file:
   CLOUDINARY_CLOUD_NAME=your_cloud_name
   CLOUDINARY_API_KEY=your_api_key  
   CLOUDINARY_API_SECRET=your_api_secret

5. Security Settings:
   - Enable auto-moderation for uploaded images
   - Set up webhook notifications for upload completion
   - Configure access control for sensitive documents
*/

// Cloudinary Configuration Object
export const CLOUDINARY_CONFIG = {
  // Replace with your actual Cloudinary cloud name
  CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME || 'your_cloud_name',
  
  // Upload presets for different file types
  UPLOAD_PRESETS: {
    ID_DOCUMENTS: 'reporter_docs',
    DAMAGE_REPORTS: 'damage_reports',
    PROFILE_IMAGES: 'profile_images'
  },

  // API URLs
  UPLOAD_URL: 'https://api.cloudinary.com/v1_1/{cloud_name}/upload',
  
  // File constraints
  CONSTRAINTS: {
    MAX_FILE_SIZE: 5 * 1024 * 1024, // 5MB
    ALLOWED_FORMATS: ['jpg', 'jpeg', 'png', 'pdf'],
    MAX_IMAGE_WIDTH: 2048,
    MAX_IMAGE_HEIGHT: 2048,
    QUALITY: 'auto',
    FETCH_FORMAT: 'auto'
  },

  // Folder structure
  FOLDERS: {
    ID_DOCUMENTS: 'tremorAid/reporter_documents',
    DAMAGE_REPORTS: 'tremorAid/damage_reports',
    PROFILE_IMAGES: 'tremorAid/profiles'
  },

  // Transformation presets
  TRANSFORMATIONS: {
    // For ID documents - optimize while maintaining readability
    ID_DOCUMENT: [
      { quality: 'auto' },
      { fetch_format: 'auto' },
      { width: 1024, crop: 'limit' }
    ],
    
    // For profile images
    PROFILE_THUMB: [
      { width: 150, height: 150, crop: 'thumb', gravity: 'face' },
      { quality: 'auto' },
      { fetch_format: 'auto' }
    ],
    
    // For damage report images
    DAMAGE_REPORT: [
      { quality: 'auto' },
      { fetch_format: 'auto' },
      { width: 800, crop: 'limit' }
    ]
  }
};

// Enhanced Cloudinary Upload Function
export const uploadToCloudinary = async (file, options = {}) => {
  try {
    const {
      uploadPreset = CLOUDINARY_CONFIG.UPLOAD_PRESETS.ID_DOCUMENTS,
      folder = CLOUDINARY_CONFIG.FOLDERS.ID_DOCUMENTS,
      transformation = CLOUDINARY_CONFIG.TRANSFORMATIONS.ID_DOCUMENT
    } = options;

    // Validate file before upload
    if (!file) {
      throw new Error('No file provided for upload');
    }

    if (file.size > CLOUDINARY_CONFIG.CONSTRAINTS.MAX_FILE_SIZE) {
      throw new Error('File size exceeds 5MB limit');
    }

    const formData = new FormData();
    
    // File data
    formData.append('file', {
      uri: file.uri,
      type: file.mimeType,
      name: file.name,
    });
    
    // Cloudinary parameters
    formData.append('upload_preset', uploadPreset);
    formData.append('folder', folder);
    
    // Add transformation if specified
    if (transformation && transformation.length > 0) {
      formData.append('transformation', JSON.stringify(transformation));
    }
    
    // Add tags for better organization
    formData.append('tags', 'tremorAid,reporter_document,mobile_upload');
    
    // Add context for metadata
    formData.append('context', `uploaded_by=mobile_app|upload_date=${new Date().toISOString()}`);

    const uploadUrl = CLOUDINARY_CONFIG.UPLOAD_URL.replace(
      '{cloud_name}', 
      CLOUDINARY_CONFIG.CLOUD_NAME
    );

    console.log('📤 Uploading to Cloudinary...', {
      fileName: file.name,
      fileSize: file.size,
      uploadPreset,
      folder
    });

    const response = await fetch(uploadUrl, {
      method: 'POST',
      body: formData,
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('Cloudinary upload failed:', errorData);
      throw new Error(`Upload failed: ${response.status} ${response.statusText}`);
    }

    const result = await response.json();
    
    console.log('✅ Cloudinary upload successful:', {
      publicId: result.public_id,
      secureUrl: result.secure_url,
      format: result.format,
      bytes: result.bytes
    });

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
        createdAt: result.created_at,
        resourceType: result.resource_type,
        etag: result.etag,
        signature: result.signature,
        // Custom metadata
        uploadMetadata: {
          originalName: file.name,
          uploadedAt: new Date().toISOString(),
          uploadSource: 'mobile_app'
        }
      }
    };

  } catch (error) {
    console.error('❌ Cloudinary upload error:', error);
    return {
      success: false,
      error: error.message || 'Upload failed'
    };
  }
};

// Delete file from Cloudinary
export const deleteFromCloudinary = async (publicId) => {
  try {
    // This requires server-side implementation with API secret
    console.warn('Delete operation requires server-side implementation');
    return {
      success: false,
      error: 'Delete operation must be implemented on server-side'
    };
  } catch (error) {
    console.error('❌ Cloudinary delete error:', error);
    return {
      success: false,
      error: error.message || 'Delete failed'
    };
  }
};

// Generate Cloudinary URL with transformations
export const generateCloudinaryUrl = (publicId, transformations = []) => {
  if (!publicId || !CLOUDINARY_CONFIG.CLOUD_NAME) {
    return null;
  }

  let transformationString = '';
  if (transformations.length > 0) {
    transformationString = transformations
      .map(t => Object.entries(t).map(([key, value]) => `${key}_${value}`).join(','))
      .join('/') + '/';
  }

  return `https://res.cloudinary.com/${CLOUDINARY_CONFIG.CLOUD_NAME}/image/upload/${transformationString}${publicId}`;
};

// Validate Cloudinary configuration
export const validateCloudinaryConfig = () => {
  const issues = [];
  
  if (!CLOUDINARY_CONFIG.CLOUD_NAME || CLOUDINARY_CONFIG.CLOUD_NAME === 'your_cloud_name') {
    issues.push('Cloudinary cloud name not configured');
  }
  
  return {
    isValid: issues.length === 0,
    issues
  };
};

// Example usage:
/*
// In your component:
import { uploadToCloudinary, CLOUDINARY_CONFIG } from '../utils/cloudinaryConfig';

const handleFileUpload = async (file) => {
  const result = await uploadToCloudinary(file, {
    uploadPreset: CLOUDINARY_CONFIG.UPLOAD_PRESETS.ID_DOCUMENTS,
    folder: CLOUDINARY_CONFIG.FOLDERS.ID_DOCUMENTS
  });
  
  if (result.success) {
    console.log('File uploaded:', result.data.secureUrl);
    // Save the secure URL to your database
  } else {
    console.error('Upload failed:', result.error);
  }
};
*/