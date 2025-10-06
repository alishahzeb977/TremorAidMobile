// Damage Report service for TremorAid - handles all damage report-related database operations
const {
  insertDocument,
  findDocument,
  findDocuments,
  updateDocument,
  deleteDocument,
  countDocuments
} = require('./mongodb');

const COLLECTION_NAME = 'damageReports';

class DamageReportService {
  // Create a new damage report
  static async createReport(reportData) {
    try {
      const report = {
        ...reportData,
        status: 'pending',
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      const result = await insertDocument(COLLECTION_NAME, report);
      return {
        success: true,
        reportId: result.insertedId,
        message: 'Damage report created successfully'
      };
    } catch (error) {
      console.error('Error creating damage report:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Get report by ID
  static async getReportById(reportId) {
    try {
      const { ObjectId } = require('mongodb');
      const report = await findDocument(COLLECTION_NAME, { _id: new ObjectId(reportId) });
      return report;
    } catch (error) {
      console.error('Error finding report by ID:', error);
      throw error;
    }
  }

  // Get reports by user (reporter)
  static async getReportsByUser(userId, limit = 20, skip = 0) {
    try {
      const { ObjectId } = require('mongodb');
      const reports = await findDocuments(
        COLLECTION_NAME,
        { reporterId: new ObjectId(userId) },
        { 
          limit,
          skip,
          sort: { createdAt: -1 } // Most recent first
        }
      );
      return reports;
    } catch (error) {
      console.error('Error getting reports by user:', error);
      throw error;
    }
  }

  // Get all reports with filtering options
  static async getAllReports(filters = {}, limit = 50, skip = 0) {
    try {
      const query = {};
      
      // Apply filters
      if (filters.status) {
        query.status = filters.status;
      }
      
      if (filters.damageLevel) {
        query.damageLevel = filters.damageLevel;
      }
      
      if (filters.buildingType) {
        query.buildingType = filters.buildingType;
      }
      
      if (filters.dateFrom || filters.dateTo) {
        query.createdAt = {};
        if (filters.dateFrom) {
          query.createdAt.$gte = new Date(filters.dateFrom);
        }
        if (filters.dateTo) {
          query.createdAt.$lte = new Date(filters.dateTo);
        }
      }
      
      // Location-based filtering (within radius)
      if (filters.location && filters.radius) {
        query['location.coordinates'] = {
          $near: {
            $geometry: {
              type: 'Point',
              coordinates: [filters.location.longitude, filters.location.latitude]
            },
            $maxDistance: filters.radius // in meters
          }
        };
      }
      
      const reports = await findDocuments(
        COLLECTION_NAME,
        query,
        { 
          limit,
          skip,
          sort: { createdAt: -1 }
        }
      );
      return reports;
    } catch (error) {
      console.error('Error getting all reports:', error);
      throw error;
    }
  }

  // Update report status
  static async updateReportStatus(reportId, status, reviewerId = null) {
    try {
      const { ObjectId } = require('mongodb');
      const updates = {
        status,
        updatedAt: new Date()
      };
      
      if (reviewerId) {
        updates.reviewedBy = new ObjectId(reviewerId);
        updates.reviewedAt = new Date();
      }
      
      const result = await updateDocument(
        COLLECTION_NAME,
        { _id: new ObjectId(reportId) },
        updates
      );
      
      return {
        success: result.modifiedCount > 0,
        message: result.modifiedCount > 0 ? 'Report status updated successfully' : 'Report not found'
      };
    } catch (error) {
      console.error('Error updating report status:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Update report details
  static async updateReport(reportId, updateData) {
    try {
      const { ObjectId } = require('mongodb');
      const updates = {
        ...updateData,
        updatedAt: new Date()
      };
      
      const result = await updateDocument(
        COLLECTION_NAME,
        { _id: new ObjectId(reportId) },
        updates
      );
      
      return {
        success: result.modifiedCount > 0,
        message: result.modifiedCount > 0 ? 'Report updated successfully' : 'No changes made'
      };
    } catch (error) {
      console.error('Error updating report:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Delete report
  static async deleteReport(reportId) {
    try {
      const { ObjectId } = require('mongodb');
      const result = await deleteDocument(COLLECTION_NAME, { _id: new ObjectId(reportId) });
      
      return {
        success: result.deletedCount > 0,
        message: result.deletedCount > 0 ? 'Report deleted successfully' : 'Report not found'
      };
    } catch (error) {
      console.error('Error deleting report:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Get reports by status
  static async getReportsByStatus(status) {
    try {
      const reports = await findDocuments(
        COLLECTION_NAME,
        { status },
        { sort: { createdAt: -1 } }
      );
      return reports;
    } catch (error) {
      console.error('Error getting reports by status:', error);
      throw error;
    }
  }

  // Get reports requiring attention (pending + high damage level)
  static async getUrgentReports() {
    try {
      const reports = await findDocuments(
        COLLECTION_NAME,
        {
          status: 'pending',
          damageLevel: { $in: ['severe', 'critical'] }
        },
        { sort: { createdAt: -1 } }
      );
      return reports;
    } catch (error) {
      console.error('Error getting urgent reports:', error);
      throw error;
    }
  }

  // Get report statistics
  static async getReportStats(dateFilter = null) {
    try {
      let matchQuery = {};
      
      if (dateFilter) {
        matchQuery.createdAt = {
          $gte: new Date(dateFilter.from),
          $lte: new Date(dateFilter.to)
        };
      }
      
      const totalReports = await countDocuments(COLLECTION_NAME, matchQuery);
      const pendingReports = await countDocuments(COLLECTION_NAME, { ...matchQuery, status: 'pending' });
      const reviewedReports = await countDocuments(COLLECTION_NAME, { ...matchQuery, status: 'reviewed' });
      const severeDamage = await countDocuments(COLLECTION_NAME, { ...matchQuery, damageLevel: 'severe' });
      const criticalDamage = await countDocuments(COLLECTION_NAME, { ...matchQuery, damageLevel: 'critical' });
      
      return {
        totalReports,
        pendingReports,
        reviewedReports,
        severeDamage,
        criticalDamage,
        completedReports: reviewedReports
      };
    } catch (error) {
      console.error('Error getting report statistics:', error);
      throw error;
    }
  }

  // Search reports by location or description
  static async searchReports(searchQuery, limit = 20) {
    try {
      const query = {
        $or: [
          { 'location.address': { $regex: searchQuery, $options: 'i' } },
          { description: { $regex: searchQuery, $options: 'i' } },
          { buildingType: { $regex: searchQuery, $options: 'i' } }
        ]
      };
      
      const reports = await findDocuments(
        COLLECTION_NAME,
        query,
        { 
          limit,
          sort: { createdAt: -1 }
        }
      );
      return reports;
    } catch (error) {
      console.error('Error searching reports:', error);
      throw error;
    }
  }

  // Get draft reports by user
  static async getDraftReports(userId) {
    try {
      const { ObjectId } = require('mongodb');
      const reports = await findDocuments(
        COLLECTION_NAME,
        { 
          reporterId: new ObjectId(userId),
          status: 'draft'
        },
        { sort: { updatedAt: -1 } }
      );
      return reports;
    } catch (error) {
      console.error('Error getting draft reports:', error);
      throw error;
    }
  }
}

module.exports = DamageReportService;