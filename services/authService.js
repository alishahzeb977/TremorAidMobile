// User Authentication Service for TremorAid
require('dotenv').config({ path: '../.env' });
const bcrypt = require('bcryptjs');
const { MongoClient } = require('mongodb');
const NotificationService = require('./notificationService');

// MongoDB connection details
const uri = process.env.MONGODB_URI || 'mongodb+srv://shahzeb:shahzeb@cluster0.vmqwa8t.mongodb.net/tremoraiddb?retryWrites=true&w=majority&appName=Cluster0';
const dbName = process.env.DB_NAME || 'tremoraiddb';

class AuthService {
  constructor() {
    this.client = null;
    this.db = null;
  }

  async init() {
    if (!this.db) {
      try {
        console.log('🔄 Connecting to MongoDB...');
        this.client = new MongoClient(uri);
        await this.client.connect();
        this.db = this.client.db(dbName);
        console.log('✅ Connected to MongoDB');
      } catch (error) {
        console.error('❌ MongoDB connection failed:', error.message);
        throw new Error('Database connection failed');
      }
    }
    return this.db;
  }

  async close() {
    if (this.client) {
      await this.client.close();
      this.client = null;
      this.db = null;
    }
  }

  // User Registration
  async registerUser(userData) {
    try {
      console.log('📝 Starting user registration...');
      await this.init();
      
      if (!this.db) {
        throw new Error('Database connection not available');
      }
      
      const usersCollection = this.db.collection('users');
      console.log('✅ Got users collection');

      const { 
        email, 
        password, 
        fullName, 
        phone, 
        userType = 'citizen',
        // Reporter specific fields
        idProofDetails,
        purpose,
        experience,
        idProofFile
      } = userData;

      // Check if user already exists
      const existingUser = await usersCollection.findOne({ email: email.toLowerCase() });
      if (existingUser) {
        throw new Error('User already exists with this email');
      }

      // Hash password
      const saltRounds = 12;
      const hashedPassword = await bcrypt.hash(password, saltRounds);

      // Create user document
      const newUser = {
        email: email.toLowerCase(),
        password: hashedPassword,
        fullName,
        phone,
        userType, // 'citizen', 'reporter', 'admin'
        createdAt: new Date(),
        updatedAt: new Date(),
        isActive: true,
        lastLogin: null,
        profileComplete: false,
        // Additional fields for TremorAid
        location: null,
        emergencyContact: null,
        reporterStatus: userType === 'reporter' ? 'pending' : null, // pending, approved, rejected
        notifications: {
          earthquake: true,
          reports: true,
          requests: true
        },
        // Reporter specific data
        ...(userType === 'reporter' && {
          reporterInfo: {
            idProofDetails: idProofDetails || null,
            purpose: purpose || null,
            experience: experience || null,
            idProofDocument: idProofFile ? {
              fileName: idProofFile.fileName,
              fileType: idProofFile.fileType,
              fileSize: idProofFile.fileSize,
              source: idProofFile.source,
              uploadedAt: new Date(idProofFile.uploadedAt),
              
              // Cloudinary storage (replaces base64)
              cloudinary: {
                publicId: idProofFile.cloudinary.publicId,
                secureUrl: idProofFile.cloudinary.secureUrl,
                url: idProofFile.cloudinary.url,
                format: idProofFile.cloudinary.format,
                width: idProofFile.cloudinary.width,
                height: idProofFile.cloudinary.height,
                bytes: idProofFile.cloudinary.bytes,
                signature: idProofFile.cloudinary.signature,
                uploadedAt: new Date(idProofFile.cloudinary.uploadedAt)
              },
              
              // Document status
              verified: idProofFile.verified || false,
              status: idProofFile.status || 'uploaded'
            } : null,
            applicationDate: new Date(),
            reviewStatus: 'pending', // pending, under_review, approved, rejected
            reviewNotes: null,
            reviewedBy: null,
            reviewedAt: null
          }
        })
      };

      const result = await usersCollection.insertOne(newUser);
      
      // Return user without password
      const { password: _, ...userWithoutPassword } = newUser;
      userWithoutPassword._id = result.insertedId;

      // Send notification to admin if this is a reporter registration
      if (userType === 'reporter') {
        try {
          console.log('📧 Sending notification to admin for new reporter...');
          console.log('👤 Reporter data being sent:', {
            fullName: userWithoutPassword.fullName,
            email: userWithoutPassword.email,
            createdAt: userWithoutPassword.createdAt
          });
          const notificationService = new NotificationService();
          const notificationResult = await notificationService.notifyAdminNewReporter(userWithoutPassword);
          
          if (notificationResult.success) {
            console.log('✅ Admin notification sent successfully');
          } else {
            console.log('⚠️ Admin notification failed:', notificationResult.error);
          }
          
          await notificationService.close();
        } catch (notificationError) {
          console.error('❌ Error sending admin notification:', notificationError);
          // Don't fail registration if notification fails
        }
      }

      console.log('✅ User registered successfully:', email);
      return {
        success: true,
        message: 'User registered successfully',
        user: userWithoutPassword
      };

    } catch (error) {
      console.error('❌ Registration error:', error.message);
      return {
        success: false,
        message: error.message || 'Registration failed'
      };
    }
  }

  // Check if email exists
  async checkEmailExists(email) {
    try {
      await this.init();
      const usersCollection = this.db.collection('users');
      
      const user = await usersCollection.findOne({ email: email.toLowerCase().trim() });
      
      return {
        success: true,
        exists: !!user
      };
    } catch (error) {
      console.error('❌ Check email error:', error.message);
      return {
        success: false,
        message: error.message || 'Failed to check email availability'
      };
    }
  }

  // User Login
  async loginUser(email, password) {
    try {
      console.log('🔍 AuthService: Starting login for:', email);
      await this.init();
      const usersCollection = this.db.collection('users');

      // Find user by email
      console.log('🔍 AuthService: Searching for user in database...');
      const user = await usersCollection.findOne({ email: email.toLowerCase() });
      
      if (!user) {
        console.log('❌ AuthService: User not found');
        return {
          success: false,
          message: 'Invalid email or password'
        };
      }

      console.log('✅ AuthService: User found:', { email: user.email, userType: user.userType, isActive: user.isActive });

      // Check if user is active
      if (!user.isActive) {
        console.log('❌ AuthService: User account is deactivated');
        return {
          success: false,
          message: 'Account is deactivated. Please contact support.'
        };
      }

      // Verify password
      console.log('🔍 AuthService: Verifying password...');
      const isPasswordValid = await bcrypt.compare(password, user.password);
      
      if (!isPasswordValid) {
        console.log('❌ AuthService: Invalid password');
        return {
          success: false,
          message: 'Invalid email or password'
        };
      }

      console.log('✅ AuthService: Password verified successfully');

      // Update last login
      await usersCollection.updateOne(
        { _id: user._id },
        { 
          $set: { 
            lastLogin: new Date(),
            updatedAt: new Date()
          } 
        }
      );

      // Return user without password
      const { password: _, ...userWithoutPassword } = user;

      console.log('✅ User logged in successfully:', email);
      return {
        success: true,
        message: 'Login successful',
        user: userWithoutPassword
      };

    } catch (error) {
      console.error('❌ Login error:', error.message);
      return {
        success: false,
        message: 'Login failed'
      };
    }
  }

  // Get User Profile
  async getUserProfile(userId) {
    try {
      await this.init();
      const usersCollection = this.db.collection('users');

      const user = await usersCollection.findOne(
        { _id: userId },
        { projection: { password: 0 } } // Exclude password
      );

      if (!user) {
        return {
          success: false,
          message: 'User not found'
        };
      }

      return {
        success: true,
        user
      };

    } catch (error) {
      console.error('❌ Get profile error:', error.message);
      return {
        success: false,
        message: 'Failed to get user profile'
      };
    }
  }

  // Get User by ID
  async getUserById(userId) {
    try {
      await this.init();
      const usersCollection = this.db.collection('users');
      const { ObjectId } = require('mongodb');

      const user = await usersCollection.findOne(
        { _id: new ObjectId(userId) },
        { projection: { password: 0 } } // Exclude password
      );

      if (!user) {
        return {
          success: false,
          message: 'User not found'
        };
      }

      return {
        success: true,
        user
      };

    } catch (error) {
      console.error('❌ Get user by ID error:', error.message);
      return {
        success: false,
        message: 'Failed to get user'
      };
    }
  }

  // Update User Profile
  async updateUserProfile(userId, updateData) {
    try {
      await this.init();
      const usersCollection = this.db.collection('users');

      // Remove sensitive fields that shouldn't be updated directly
      const { password, email, _id, createdAt, ...allowedUpdates } = updateData;
      
      allowedUpdates.updatedAt = new Date();

      const result = await usersCollection.updateOne(
        { _id: userId },
        { $set: allowedUpdates }
      );

      if (result.matchedCount === 0) {
        return {
          success: false,
          message: 'User not found'
        };
      }

      console.log('✅ Profile updated for user:', userId);
      return {
        success: true,
        message: 'Profile updated successfully'
      };

    } catch (error) {
      console.error('❌ Update profile error:', error.message);
      return {
        success: false,
        message: 'Failed to update profile'
      };
    }
  }

  // Change Password
  async changePassword(userId, currentPassword, newPassword) {
    try {
      await this.init();
      const usersCollection = this.db.collection('users');

      // Get user with password
      const user = await usersCollection.findOne({ _id: userId });
      if (!user) {
        return {
          success: false,
          message: 'User not found'
        };
      }

      // Verify current password
      const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
      if (!isCurrentPasswordValid) {
        return {
          success: false,
          message: 'Current password is incorrect'
        };
      }

      // Hash new password
      const saltRounds = 12;
      const hashedNewPassword = await bcrypt.hash(newPassword, saltRounds);

      // Update password
      await usersCollection.updateOne(
        { _id: userId },
        { 
          $set: { 
            password: hashedNewPassword,
            updatedAt: new Date()
          } 
        }
      );

      console.log('✅ Password changed for user:', userId);
      return {
        success: true,
        message: 'Password changed successfully'
      };

    } catch (error) {
      console.error('❌ Change password error:', error.message);
      return {
        success: false,
        message: 'Failed to change password'
      };
    }
  }

  // Reset Password (for forgot password)
  async resetPassword(email, newPassword) {
    try {
      await this.init();
      const usersCollection = this.db.collection('users');

      const user = await usersCollection.findOne({ email: email.toLowerCase() });
      if (!user) {
        return {
          success: false,
          message: 'User not found with this email'
        };
      }

      // Hash new password
      const saltRounds = 12;
      const hashedPassword = await bcrypt.hash(newPassword, saltRounds);

      // Update password
      await usersCollection.updateOne(
        { _id: user._id },
        { 
          $set: { 
            password: hashedPassword,
            updatedAt: new Date()
          } 
        }
      );

      console.log('✅ Password reset for user:', email);
      return {
        success: true,
        message: 'Password reset successfully'
      };

    } catch (error) {
      console.error('❌ Reset password error:', error.message);
      return {
        success: false,
        message: 'Failed to reset password'
      };
    }
  }

  // Delete Account
  async deleteAccount(userId) {
    try {
      await this.init();
      const usersCollection = this.db.collection('users');

      // Soft delete - just deactivate the account
      const result = await usersCollection.updateOne(
        { _id: userId },
        { 
          $set: { 
            isActive: false,
            deletedAt: new Date(),
            updatedAt: new Date()
          } 
        }
      );

      if (result.matchedCount === 0) {
        return {
          success: false,
          message: 'User not found'
        };
      }

      console.log('✅ Account deactivated for user:', userId);
      return {
        success: true,
        message: 'Account deactivated successfully'
      };

    } catch (error) {
      console.error('❌ Delete account error:', error.message);
      return {
        success: false,
        message: 'Failed to delete account'
      };
    }
  }

  // Get all users (for admin)
  async getAllUsers(page = 1, limit = 10, userType = null) {
    try {
      await this.init();
      const usersCollection = this.db.collection('users');

      const query = { isActive: true };
      if (userType) {
        query.userType = userType;
      }

      const skip = (page - 1) * limit;
      
      const users = await usersCollection
        .find(query, { projection: { password: 0 } })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .toArray();

      const total = await usersCollection.countDocuments(query);

      return {
        success: true,
        users,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      };

    } catch (error) {
      console.error('❌ Get all users error:', error.message);
      return {
        success: false,
        message: 'Failed to get users'
      };
    }
  }

  // Update reporter status (for admin actions)
  async updateReporterStatus(reporterEmail, status, adminMessage = '') {
    try {
      console.log('🔄 Updating reporter status:', reporterEmail, status);
      await this.init();
      const usersCollection = this.db.collection('users');
      
      const updateData = {
        reporterStatus: status.toLowerCase(),
        updatedAt: new Date()
      };

      // Add admin message if provided
      if (adminMessage.trim()) {
        updateData['reporterInfo.adminMessage'] = adminMessage.trim();
        updateData['reporterInfo.reviewedAt'] = new Date();
      }

      const result = await usersCollection.updateOne(
        { 
          email: reporterEmail.toLowerCase().trim(),
          userType: 'reporter'
        },
        { $set: updateData }
      );

      if (result.matchedCount === 0) {
        return {
          success: false,
          message: 'Reporter not found'
        };
      }

      if (result.modifiedCount === 0) {
        return {
          success: false,
          message: 'Status was already set to this value'
        };
      }

      console.log('✅ Reporter status updated successfully');
      return {
        success: true,
        message: 'Reporter status updated successfully'
      };

    } catch (error) {
      console.error('❌ Update reporter status error:', error.message);
      return {
        success: false,
        message: 'Failed to update reporter status'
      };
    }
  }
}

module.exports = new AuthService();