// User service for TremorAid - handles all user-related database operations
const {
  insertDocument,
  findDocument,
  findDocuments,
  updateDocument,
  deleteDocument,
  countDocuments
} = require('./mongodb');

const COLLECTION_NAME = 'users';

class UserService {
  // Create a new user
  static async createUser(userData) {
    try {
      const user = {
        ...userData,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      const result = await insertDocument(COLLECTION_NAME, user);
      return {
        success: true,
        userId: result.insertedId,
        message: 'User created successfully'
      };
    } catch (error) {
      console.error('Error creating user:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Find user by email
  static async findUserByEmail(email) {
    try {
      const user = await findDocument(COLLECTION_NAME, { email });
      return user;
    } catch (error) {
      console.error('Error finding user by email:', error);
      throw error;
    }
  }

  // Find user by ID
  static async findUserById(userId) {
    try {
      const { ObjectId } = require('mongodb');
      const user = await findDocument(COLLECTION_NAME, { _id: new ObjectId(userId) });
      return user;
    } catch (error) {
      console.error('Error finding user by ID:', error);
      throw error;
    }
  }

  // Update user profile
  static async updateUser(userId, updateData) {
    try {
      const { ObjectId } = require('mongodb');
      const updates = {
        ...updateData,
        updatedAt: new Date()
      };
      
      const result = await updateDocument(
        COLLECTION_NAME,
        { _id: new ObjectId(userId) },
        updates
      );
      
      return {
        success: result.modifiedCount > 0,
        message: result.modifiedCount > 0 ? 'User updated successfully' : 'No changes made'
      };
    } catch (error) {
      console.error('Error updating user:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Update user password
  static async updatePassword(userId, hashedPassword) {
    try {
      const { ObjectId } = require('mongodb');
      const result = await updateDocument(
        COLLECTION_NAME,
        { _id: new ObjectId(userId) },
        { 
          password: hashedPassword,
          updatedAt: new Date(),
          passwordChangedAt: new Date()
        }
      );
      
      return {
        success: result.modifiedCount > 0,
        message: 'Password updated successfully'
      };
    } catch (error) {
      console.error('Error updating password:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Get all users (admin function)
  static async getAllUsers(limit = 50, skip = 0) {
    try {
      const users = await findDocuments(
        COLLECTION_NAME,
        {},
        { 
          limit,
          skip,
          projection: { password: 0 } // Exclude password from results
        }
      );
      return users;
    } catch (error) {
      console.error('Error getting all users:', error);
      throw error;
    }
  }

  // Get users by role
  static async getUsersByRole(role) {
    try {
      const users = await findDocuments(
        COLLECTION_NAME,
        { role },
        { projection: { password: 0 } }
      );
      return users;
    } catch (error) {
      console.error('Error getting users by role:', error);
      throw error;
    }
  }

  // Get reporter applications (pending approval)
  static async getReporterApplications() {
    try {
      const applications = await findDocuments(
        COLLECTION_NAME,
        { 
          reporterApplication: { $exists: true },
          'reporterApplication.status': 'pending'
        },
        { projection: { password: 0 } }
      );
      return applications;
    } catch (error) {
      console.error('Error getting reporter applications:', error);
      throw error;
    }
  }

  // Approve/reject reporter application
  static async updateReporterStatus(userId, status, reviewedBy) {
    try {
      const { ObjectId } = require('mongodb');
      const updates = {
        'reporterApplication.status': status,
        'reporterApplication.reviewedBy': reviewedBy,
        'reporterApplication.reviewedAt': new Date(),
        updatedAt: new Date()
      };
      
      // If approved, also set isReporter to true
      if (status === 'approved') {
        updates.isReporter = true;
      }
      
      const result = await updateDocument(
        COLLECTION_NAME,
        { _id: new ObjectId(userId) },
        updates
      );
      
      return {
        success: result.modifiedCount > 0,
        message: `Reporter application ${status} successfully`
      };
    } catch (error) {
      console.error('Error updating reporter status:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Delete user account
  static async deleteUser(userId) {
    try {
      const { ObjectId } = require('mongodb');
      const result = await deleteDocument(COLLECTION_NAME, { _id: new ObjectId(userId) });
      
      return {
        success: result.deletedCount > 0,
        message: result.deletedCount > 0 ? 'User deleted successfully' : 'User not found'
      };
    } catch (error) {
      console.error('Error deleting user:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Get user statistics
  static async getUserStats() {
    try {
      const totalUsers = await countDocuments(COLLECTION_NAME);
      const totalReporters = await countDocuments(COLLECTION_NAME, { isReporter: true });
      const pendingApplications = await countDocuments(COLLECTION_NAME, { 
        'reporterApplication.status': 'pending' 
      });
      
      return {
        totalUsers,
        totalReporters,
        pendingApplications,
        regularUsers: totalUsers - totalReporters
      };
    } catch (error) {
      console.error('Error getting user statistics:', error);
      throw error;
    }
  }
}

module.exports = UserService;