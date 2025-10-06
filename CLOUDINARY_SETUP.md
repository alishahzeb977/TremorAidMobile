# 🚀 Cloudinary Setup Guide for TremorAid

## 📋 Complete Setup Instructions

### Step 1: Create Cloudinary Account
1. Go to [https://cloudinary.com/](https://cloudinary.com/)
2. Click "Sign Up for Free"
3. Create your account (free tier includes 25GB storage + 25GB bandwidth)
4. Verify your email address

### Step 2: Get Your Credentials
1. After login, go to your **Dashboard**
2. Copy these values:
   - **Cloud Name** (e.g., `tremorAid-app`)
   - **API Key** (e.g., `123456789012345`)
   - **API Secret** (keep this secret!)

### Step 3: Update Environment Variables
Open your `.env` file and update these values:
```env
CLOUDINARY_CLOUD_NAME=your_actual_cloud_name
CLOUDINARY_API_KEY=your_actual_api_key  
CLOUDINARY_API_SECRET=your_actual_api_secret
```

### Step 4: Create Upload Preset
1. In Cloudinary Dashboard, go to **Settings** → **Upload**
2. Scroll down to **Upload presets**
3. Click **Add upload preset**
4. Configure:
   - **Preset name**: `tremorAid_reporter_docs`
   - **Signing Mode**: **Unsigned** (for client-side uploads)
   - **Folder**: `tremorAid/reporter_documents`
   - **Allowed formats**: `jpg,png,pdf`
   - **Max file size**: `5000000` (5MB)
   - **Auto tagging**: `reporter,id_proof,mobile_upload`
5. Click **Save**

### Step 5: Security Settings (Recommended)
1. Go to **Settings** → **Security**
2. Enable **Auto-moderation**: **WebPurify** (detects inappropriate content)
3. Set **Allowed fetch domains**: Add your domain if needed
4. Configure **Upload restrictions**:
   - Max image file size: 5MB
   - Max video file size: 10MB
   - Allowed formats: jpg, png, pdf

## 🗄️ New Database Schema (No More Base64!)

### Before (Base64 Storage):
```javascript
// ❌ OLD - Storing large base64 strings in MongoDB
{
  fileData: {
    base64: "data:image/jpeg;base64,/9j/4AAQ..." // HUGE STRING!
    storedAt: "2025-10-02T08:30:00.000Z"
  },
  cloudinaryUrl: null
}
```

### After (Cloudinary URLs):
```javascript
// ✅ NEW - Storing lightweight references to Cloudinary
{
  idProofDocument: {
    fileName: "drivers_license.jpg",
    fileType: "image/jpeg",
    fileSize: 245760,
    source: "camera",
    uploadedAt: "2025-10-02T08:30:00.000Z",
    
    // Cloudinary references (lightweight)
    cloudinary: {
      publicId: "tremorAid/reporter_documents/abc123def456",
      secureUrl: "https://res.cloudinary.com/tremorAid-app/image/upload/v123456/tremorAid/reporter_documents/abc123def456.jpg",
      url: "http://res.cloudinary.com/tremorAid-app/image/upload/v123456/tremorAid/reporter_documents/abc123def456.jpg",
      format: "jpg",
      width: 1024,
      height: 768,
      bytes: 245760,
      signature: "abc123...",
      uploadedAt: "2025-10-02T08:30:15.000Z"
    },
    
    verified: false,
    status: "uploaded"
  }
}
```

## 📊 Benefits Comparison

| Aspect | Base64 in MongoDB | Cloudinary URLs |
|--------|------------------|-----------------|
| **Document Size** | 5MB → 7MB+ | 5MB → 500 bytes |
| **Database Size** | Grows rapidly | Stays small |
| **Query Speed** | Slows down | Fast |
| **Memory Usage** | High | Low |
| **CDN Delivery** | None | Global CDN |
| **Image Optimization** | None | Automatic |
| **Backup Size** | Huge | Small |
| **Scalability** | Limited | Unlimited |

## 🔧 Implementation Status

### ✅ Completed:
- File picker integration (camera, gallery, documents)
- Cloudinary upload utilities
- Enhanced validation with file type/size checks
- New database schema (no base64)
- Error handling and user feedback
- Security and permission management

### 🎯 How It Works Now:

1. **User selects file** → File picker opens
2. **File validation** → Check type, size, format
3. **Upload to Cloudinary** → Secure cloud storage
4. **Get Cloudinary URL** → Reference for database
5. **Store in MongoDB** → Only URL + metadata (not file data)
6. **Registration complete** → All data lightweight and fast

## 🧪 Testing Your Setup

### Test 1: Configuration Check
```javascript
import { validateCloudinaryConfig } from '../utils/fileUploadUtils';

const configCheck = validateCloudinaryConfig();
if (configCheck.isValid) {
  console.log('✅ Cloudinary properly configured');
} else {
  console.log('❌ Issues:', configCheck.issues);
}
```

### Test 2: Upload a Test File
1. Register as Reporter
2. Try uploading different file types:
   - JPG image (should work)
   - PNG image (should work)  
   - PDF document (should work)
   - Large file >5MB (should be rejected)
3. Check MongoDB - should see Cloudinary URLs, not base64

### Test 3: View Uploaded Files
Visit your Cloudinary Dashboard → Media Library
- Should see uploaded files in `tremorAid/reporter_documents/` folder
- Files should have tags: `reporter`, `id_proof`, `mobile_upload`

## 🔒 Security Features

### Client-Side Security:
- File type validation
- File size limits  
- Permission checks
- Input sanitization

### Cloudinary Security:
- Unsigned uploads (safe for mobile)
- Automatic moderation
- Secure HTTPS URLs
- Access control via signatures

### Database Security:
- No sensitive file data stored
- References only (URLs)
- Fast queries and backups
- Scalable storage

## 🚀 Next Steps

Your TremorAid app now has:
1. **Professional file management** with Cloudinary
2. **Optimized database** without base64 bloat
3. **Fast performance** with CDN delivery
4. **Scalable architecture** for growth
5. **Security best practices** implemented

Ready to test the new system! 🎉