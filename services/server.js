// Authentication API Server for TremorAid
require('dotenv').config({ path: '../.env' });
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const authService = require('./authService');

// Import cloudinary (now properly installed)
const { v2: cloudinary } = require('cloudinary');

const app = express();
const PORT = process.env.PORT || 3000;

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || 'dfxxnld2y',
  api_key: process.env.CLOUDINARY_API_KEY || '412962544155148',
  api_secret: process.env.CLOUDINARY_API_SECRET || '_whjT5sbsyB0SjNsAGGVCN5hlMk'
});

console.log('✅ Cloudinary configured with cloud name:', process.env.CLOUDINARY_CLOUD_NAME || 'dfxxnld2y');

// MongoDB connection with Mongoose
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://shahzeb:shahzeb@cluster0.vmqwa8t.mongodb.net/tremoraiddb?retryWrites=true&w=majority&appName=Cluster0';

mongoose.connect(MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => {
  console.log('✅ Connected to MongoDB via Mongoose');
})
.catch((error) => {
  console.error('❌ MongoDB connection failed:', error.message);
});

// Middleware
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'TremorAid API Server is running',
    cloudinary: {
      configured: !!cloudinary,
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME || 'dfxxnld2y'
    },
    timestamp: new Date().toISOString()
  });
});

// Authentication Routes

// Check email availability
app.post('/api/auth/check-email', async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required'
      });
    }

    const result = await authService.checkEmailExists(email);
    
    res.json({
      success: true,
      available: !result.exists,
      message: result.exists ? 'Email is already registered' : 'Email is available'
    });
  } catch (error) {
    console.error('Check email error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Register new user
app.post('/api/auth/register', async (req, res) => {
  try {
    console.log('📝 Registration request:', req.body);
    
    const { 
      fullName, 
      email, 
      phone, 
      password, 
      userType, 
      idProofDetails,
      purpose,
      experience,
      idProofFile
    } = req.body;
    
    // Validate required fields
    if (!fullName || !email || !phone || !password || !userType) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }

    // Enhanced server-side validation
    const validationErrors = [];
    
    // Email validation
    const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
    if (!emailRegex.test(email.trim())) {
      validationErrors.push('Invalid email format');
    }
    
    // Password validation
    if (password.length < 8) {
      validationErrors.push('Password must be at least 8 characters long');
    }
    if (!/[a-z]/.test(password)) {
      validationErrors.push('Password must contain at least one lowercase letter');
    }
    if (!/[A-Z]/.test(password)) {
      validationErrors.push('Password must contain at least one uppercase letter');
    }
    if (!/\d/.test(password)) {
      validationErrors.push('Password must contain at least one number');
    }
    if (!/[@$!%*?&]/.test(password)) {
      validationErrors.push('Password must contain at least one special character');
    }
    
    // Full name validation
    const nameRegex = /^[a-zA-Z\s\-'.]+$/;
    if (!nameRegex.test(fullName.trim()) || fullName.trim().length < 2) {
      validationErrors.push('Invalid full name format');
    }
    
    if (validationErrors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: validationErrors
      });
    }

    // Additional validation for reporters
    if (userType === 'reporter') {
      if (!idProofDetails || !purpose || !experience) {
        validationErrors.push('All reporter fields are required');
      }
      if (!idProofFile) {
        validationErrors.push('ID proof document is required for reporters');
      }
    }
    
    if (validationErrors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Reporter validation failed',
        errors: validationErrors
      });
    }

    // Prepare user data with normalization
    const userData = {
      email: email.toLowerCase().trim(),
      password,
      fullName: fullName.trim(),
      phone: phone.trim(),
      userType,
      ...(userType === 'reporter' && {
        idProofDetails: idProofDetails?.trim(),
        purpose: purpose?.trim(),
        experience: experience?.trim(),
        idProofFile
      })
    };

    const result = await authService.registerUser(userData);
    
    if (result.success) {
      res.status(201).json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Login user
app.post('/api/auth/login', async (req, res) => {
  try {
    console.log('🔐 Login request for:', req.body.email);
    console.log('📥 Request body:', { email: req.body.email, userType: req.body.userType, hasPassword: !!req.body.password });
    
    const { email, password, userType } = req.body;
    
    if (!email || !password) {
      console.log('❌ Missing email or password');
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }

    const result = await authService.loginUser(email, password);
    console.log('📤 Login result:', { success: result.success, message: result.message, hasUser: !!result.user, userType: result.user?.userType });
    
    if (result.success) {
      // Optional: Check if user type matches requested type
      if (userType && result.user.userType !== userType) {
        console.log('❌ User type mismatch:', { expected: userType, actual: result.user.userType });
        return res.status(401).json({
          success: false,
          message: `This account is not registered as ${userType === 'citizen' ? 'User' : userType}`
        });
      }
      
      console.log('✅ Login successful for:', email);
      res.json(result);
    } else {
      console.log('❌ Login failed:', result.message);
      res.status(401).json(result);
    }
  } catch (error) {
    console.error('❌ Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get user profile
app.get('/api/auth/profile/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const result = await authService.getUserProfile(userId);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(404).json(result);
    }
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Update user profile
app.put('/api/auth/profile/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const result = await authService.updateUserProfile(userId, req.body);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Change password
app.post('/api/auth/change-password', async (req, res) => {
  try {
    const { userId, currentPassword, newPassword } = req.body;
    
    if (!userId || !currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }

    const result = await authService.changePassword(userId, currentPassword, newPassword);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Reset password
app.post('/api/auth/reset-password', async (req, res) => {
  try {
    const { email, newPassword } = req.body;
    
    if (!email || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Email and new password are required'
      });
    }

    const result = await authService.resetPassword(email, newPassword);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Delete account
app.delete('/api/auth/account/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const result = await authService.deleteAccount(userId);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error('Delete account error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Admin: Get all users
app.get('/api/admin/users', async (req, res) => {
  try {
    const { page = 1, limit = 10, userType } = req.query;
    const result = await authService.getAllUsers(parseInt(page), parseInt(limit), userType);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error('Get all users error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Simple health check for notifications system
app.get('/api/test-notifications', async (req, res) => {
  try {
    console.log('🧪 Testing notifications system...');
    const notificationService = new NotificationService();
    const result = await notificationService.init();
    await notificationService.close();
    
    res.json({
      success: true,
      message: 'Notifications system is working',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('❌ Notifications test failed:', error);
    res.status(500).json({
      success: false,
      message: 'Notifications system failed',
      error: error.message
    });
  }
});

// Delete file from Cloudinary
app.delete('/api/cloudinary/delete/:publicId', async (req, res) => {
  try {
    // Decode the publicId to handle URL encoding and folder structures
    const publicId = decodeURIComponent(req.params.publicId);
    
    if (!publicId) {
      return res.status(400).json({
        success: false,
        message: 'Public ID is required'
      });
    }

    console.log('🗑️ Server-side Cloudinary deletion request for:', publicId);
    console.log('📍 Raw request path:', req.path);
    console.log('🔧 Cloudinary config test:', {
      cloud_name: cloudinary.config().cloud_name,
      api_key: cloudinary.config().api_key ? 'SET' : 'NOT SET',
      api_secret: cloudinary.config().api_secret ? 'SET' : 'NOT SET'
    });

    // Attempt to delete from Cloudinary using server-side SDK
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: 'auto', // Handles images, videos, and raw files
      type: 'upload' // Specify upload type for regular uploads
    });

    console.log('🗑️ Cloudinary deletion result:', JSON.stringify(result, null, 2));

    if (result.result === 'ok') {
      res.json({
        success: true,
        message: 'File successfully deleted from Cloudinary',
        result: result
      });
    } else if (result.result === 'not found') {
      res.status(404).json({
        success: false,
        message: 'File not found in Cloudinary storage',
        result: result
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Failed to delete file from Cloudinary',
        result: result
      });
    }
  } catch (error) {
    console.error('❌ Server error deleting from Cloudinary:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error during file deletion',
      error: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// Import notification service
const NotificationService = require('./notificationService');

// Notification endpoints

// Get user notifications
app.get('/api/notifications/:userEmail', async (req, res) => {
  try {
    const { userEmail } = req.params;
    const { limit = 20, unreadOnly = false } = req.query;
    
    console.log('🔔 Getting notifications for:', userEmail);
    console.log('📊 Query params - limit:', limit, 'unreadOnly:', unreadOnly);
    
    if (!userEmail) {
      console.log('❌ No user email provided');
      return res.status(400).json({
        success: false,
        message: 'User email is required'
      });
    }

    console.log('🔧 Creating NotificationService...');
    const notificationService = new NotificationService();
    
    console.log('📡 Calling getUserNotifications...');
    const result = await notificationService.getUserNotifications(
      decodeURIComponent(userEmail), 
      parseInt(limit), 
      unreadOnly === 'true'
    );
    
    console.log('🔒 Closing NotificationService...');
    await notificationService.close();

    console.log('✅ Notifications result:', {
      success: result.success,
      count: result.notifications?.length || 0
    });

    if (result.success) {
      res.json(result);
    } else {
      console.log('❌ NotificationService returned error:', result.error);
      res.status(400).json(result);
    }
  } catch (error) {
    console.error('❌ Get notifications error:', error);
    console.error('❌ Stack trace:', error.stack);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});

// Get unread notification count
app.get('/api/notifications/:userEmail/unread-count', async (req, res) => {
  try {
    const { userEmail } = req.params;
    
    if (!userEmail) {
      return res.status(400).json({
        success: false,
        message: 'User email is required'
      });
    }

    const notificationService = new NotificationService();
    const result = await notificationService.getUnreadCount(decodeURIComponent(userEmail));
    await notificationService.close();

    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error('Get unread count error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Mark notification as read
app.put('/api/notifications/:notificationId/read', async (req, res) => {
  try {
    const { notificationId } = req.params;
    const { userEmail } = req.body;
    
    if (!notificationId || !userEmail) {
      return res.status(400).json({
        success: false,
        message: 'Notification ID and user email are required'
      });
    }

    const notificationService = new NotificationService();
    const result = await notificationService.markNotificationRead(notificationId, userEmail);
    await notificationService.close();

    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error('Mark notification read error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Admin: Send notification to reporter about status update
app.post('/api/admin/notify-reporter-status', async (req, res) => {
  try {
    const { reporterEmail, status, adminMessage } = req.body;
    
    if (!reporterEmail || !status) {
      return res.status(400).json({
        success: false,
        message: 'Reporter email and status are required'
      });
    }

    const notificationService = new NotificationService();
    const result = await notificationService.notifyReporterStatusUpdate(
      reporterEmail, 
      status, 
      adminMessage || ''
    );
    await notificationService.close();

    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error('Notify reporter status error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Admin: Get pending reporter applications
app.get('/api/admin/pending-reporters', async (req, res) => {
  try {
    const result = await authService.getAllUsers(1, 100, 'reporter');
    
    if (result.success) {
      // Filter only pending reporters
      const pendingReporters = result.users.filter(user => 
        user.reporterStatus === 'pending'
      );
      
      res.json({
        success: true,
        reporters: pendingReporters,
        count: pendingReporters.length
      });
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error('Get pending reporters error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});


// Admin: Update reporter status (approve/reject)
app.put('/api/admin/reporter-status', async (req, res) => {
  try {
    const { userId, reporterEmail, status, adminMessage, adminEmail } = req.body;
    
    if ((!userId && !reporterEmail) || !status) {
      return res.status(400).json({
        success: false,
        message: 'User ID or reporter email and status are required'
      });
    }

    // Valid status values
    const validStatuses = ['approved', 'rejected', 'pending'];
    if (!validStatuses.includes(status.toLowerCase())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be: approved, rejected, or pending'
      });
    }

    // Get user details first
    let targetEmail = reporterEmail;
    if (userId && !reporterEmail) {
      const userResult = await authService.getUserById(userId);
      if (userResult.success) {
        targetEmail = userResult.user.email;
      } else {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }
    }

    // Update the reporter's status in the database
    const updateResult = await authService.updateReporterStatus(targetEmail, status, adminMessage);
    
    if (updateResult.success) {
      // Send notification to the reporter
      const notificationService = new NotificationService();
      const notificationResult = await notificationService.notifyReporterStatusUpdate(
        targetEmail, 
        status, 
        adminMessage || ''
      );
      await notificationService.close();

      console.log('📧 Notification sent to reporter:', notificationResult.success);

      res.json({
        success: true,
        message: 'Reporter status updated successfully',
        notificationSent: notificationResult.success
      });
    } else {
      res.status(400).json(updateResult);
    }
  } catch (error) {
    console.error('Update reporter status error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// ======================== RELIEF CENTER ROUTES ========================

// @route   GET /api/relief-centers
// @desc    Get all active relief centers
// @access  Public
app.get('/api/relief-centers', async (req, res) => {
  try {
    console.log('🔍 Relief centers endpoint called');
    const db = mongoose.connection.db;
    const reliefCentersCollection = db.collection('reliefcenters');
    
    // Fetch all active relief centers
    const reliefCenters = await reliefCentersCollection.find({
      status: 'active'
    }).toArray();

    console.log(`📍 Found ${reliefCenters.length} active relief centers`);
    
    // Log first center for debugging
    if (reliefCenters.length > 0) {
      console.log('📍 Sample relief center:', JSON.stringify(reliefCenters[0], null, 2));
    }

    // Transform data for mobile app
    const transformedCenters = reliefCenters.map(center => {
      // Handle different location formats
      let latitude, longitude, address;
      
      if (center.location) {
        // Check if it's GeoJSON format (coordinates array)
        if (center.location.coordinates && Array.isArray(center.location.coordinates)) {
          longitude = center.location.coordinates[0];
          latitude = center.location.coordinates[1];
          address = center.location.address || center.location.name || 'Address not specified';
        }
        // Check if it's simple lat/lng format
        else if (center.location.latitude !== undefined && center.location.longitude !== undefined) {
          latitude = center.location.latitude;
          longitude = center.location.longitude;
          address = center.location.address || 'Address not specified';
        }
        // Check if it's lat/lng format
        else if (center.location.lat !== undefined && center.location.lng !== undefined) {
          latitude = center.location.lat;
          longitude = center.location.lng;
          address = center.location.address || 'Address not specified';
        }
        // Fallback: use any available address
        else {
          latitude = 33.6844; // Default to Islamabad
          longitude = 73.0479;
          address = center.location.address || center.location.name || 'Address not specified';
        }
      } else {
        // No location object at all
        latitude = 33.6844;
        longitude = 73.0479;
        address = 'Location not specified';
      }

      return {
        id: center._id.toString(),
        name: center.name,
        location: {
          latitude: latitude,
          longitude: longitude,
          address: address
        },
        types: center.types || [],
        adminName: center.adminName,
        adminEmail: center.adminEmail,
        adminId: center.adminId ? center.adminId.toString() : null,
        status: center.status,
        stats: {
          pendingRequests: center.stats?.pendingRequests || 0,
          approvedRequests: center.stats?.totalApproved || center.stats?.approvedRequests || 0,
          rejectedRequests: center.stats?.totalRejected || center.stats?.rejectedRequests || 0,
          totalRequestsHandled: center.stats?.totalRequestsHandled || 0
        },
        inventory: center.inventory || {},
        createdAt: center.createdAt,
        updatedAt: center.updatedAt
      };
    });

    console.log(`✅ Returning ${transformedCenters.length} relief centers`);

    res.json({
      success: true,
      data: transformedCenters,
      count: transformedCenters.length
    });

  } catch (error) {
    console.error('❌ Error fetching relief centers:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch relief centers',
      error: error.message
    });
  }
});

// @route   GET /api/relief-centers/:centerId
// @desc    Get specific relief center details
// @access  Public
app.get('/api/relief-centers/:centerId', async (req, res) => {
  try {
    const { centerId } = req.params;
    const db = mongoose.connection.db;
    const reliefCentersCollection = db.collection('reliefcenters');

    const ObjectId = mongoose.Types.ObjectId;
    const reliefCenter = await reliefCentersCollection.findOne({
      _id: new ObjectId(centerId)
    });

    if (!reliefCenter) {
      return res.status(404).json({
        success: false,
        message: 'Relief center not found'
      });
    }

    // Transform data for mobile app
    const transformedCenter = {
      id: reliefCenter._id.toString(),
      name: reliefCenter.name,
      location: {
        latitude: reliefCenter.location?.coordinates?.[1] || reliefCenter.location?.latitude,
        longitude: reliefCenter.location?.coordinates?.[0] || reliefCenter.location?.longitude,
        address: reliefCenter.location?.address || 'Address not specified'
      },
      types: reliefCenter.types || [],
      adminName: reliefCenter.adminName,
      adminEmail: reliefCenter.adminEmail,
      adminId: reliefCenter.adminId,
      status: reliefCenter.status,
      stats: reliefCenter.stats || {
        pendingRequests: 0,
        approvedRequests: 0,
        rejectedRequests: 0
      },
      inventory: reliefCenter.inventory || {},
      createdAt: reliefCenter.createdAt,
      updatedAt: reliefCenter.updatedAt
    };

    res.json({
      success: true,
      data: transformedCenter
    });

  } catch (error) {
    console.error('❌ Error fetching relief center:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch relief center',
      error: error.message
    });
  }
});

// ======================== RESOURCE REQUEST ROUTES ========================

// Import resource request routes
try {
  const resourceRequestRoutes = require('../routes/resourceRequests');
  app.use('/api/resource-requests', resourceRequestRoutes);
  console.log('✅ Resource request routes loaded successfully');
} catch (error) {
  console.error('❌ Failed to load resource request routes:', error.message);
}

// Start server on all interfaces (0.0.0.0) to allow mobile access
app.listen(PORT, '0.0.0.0', () => {
  // Get the actual local IP address
  const os = require('os');
  const networkInterfaces = os.networkInterfaces();
  let localIP = 'localhost';
  
  // Collect all non-internal IPv4 addresses with their interface names
  const addresses = [];
  for (const name of Object.keys(networkInterfaces)) {
    for (const net of networkInterfaces[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        addresses.push({ name, address: net.address });
      }
    }
  }
  
  // Prioritize WiFi and Ethernet, avoid VirtualBox (192.168.56.x) and VMware (192.168.99.x)
  const priorityOrder = ['Wi-Fi', 'WiFi', 'Ethernet', 'eth0', 'en0', 'wlan0'];
  
  // Try to find preferred network adapter
  for (const preferred of priorityOrder) {
    const found = addresses.find(addr => 
      addr.name.toLowerCase().includes(preferred.toLowerCase())
    );
    if (found) {
      localIP = found.address;
      break;
    }
  }
  
  // If no preferred adapter found, use any non-VirtualBox/VMware address
  if (localIP === 'localhost' && addresses.length > 0) {
    const filtered = addresses.find(addr => 
      !addr.address.startsWith('192.168.56.') && 
      !addr.address.startsWith('192.168.99.')
    );
    localIP = filtered ? filtered.address : addresses[0].address;
  }
  
  console.log(`🚀 TremorAid API Server running on port ${PORT}`);
  console.log(`📱 Health check: http://localhost:${PORT}/api/health`);
  console.log(`📱 Mobile access: http://${localIP}:${PORT}/api/health`);
  console.log(`🔒 Auth endpoints available at http://localhost:${PORT}/api/auth`);
  console.log(`🛠️ Resource requests: http://localhost:${PORT}/api/resource-requests`);
  console.log(`📱 For Android emulator: http://10.0.2.2:${PORT}/api/auth`);
  console.log(`📱 For your mobile device: http://${localIP}:${PORT}/api/auth`);
});

module.exports = app;