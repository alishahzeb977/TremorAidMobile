// Resource Request service for TremorAid - handles all resource request-related database operations
const {
  insertDocument,
  findDocument,
  findDocuments,
  updateDocument,
  deleteDocument,
  countDocuments
} = require('./mongodb');

const COLLECTION_NAME = 'resourceRequests';

class ResourceRequestService {
  // Create a new resource request
  static async createRequest(requestData) {
    try {
      const request = {
        ...requestData,
        status: 'open',
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      const result = await insertDocument(COLLECTION_NAME, request);
      return {
        success: true,
        requestId: result.insertedId,
        message: 'Resource request created successfully'
      };
    } catch (error) {
      console.error('Error creating resource request:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Get request by ID
  static async getRequestById(requestId) {
    try {
      const { ObjectId } = require('mongodb');
      const request = await findDocument(COLLECTION_NAME, { _id: new ObjectId(requestId) });
      return request;
    } catch (error) {
      console.error('Error finding request by ID:', error);
      throw error;
    }
  }

  // Get requests by user
  static async getRequestsByUser(userId, limit = 20, skip = 0) {
    try {
      const { ObjectId } = require('mongodb');
      const requests = await findDocuments(
        COLLECTION_NAME,
        { requesterId: new ObjectId(userId) },
        { 
          limit,
          skip,
          sort: { createdAt: -1 }
        }
      );
      return requests;
    } catch (error) {
      console.error('Error getting requests by user:', error);
      throw error;
    }
  }

  // Get all requests with filtering
  static async getAllRequests(filters = {}, limit = 50, skip = 0) {
    try {
      const query = {};
      
      // Apply filters
      if (filters.status) {
        query.status = filters.status;
      }
      
      if (filters.resourceType) {
        query.resourceType = filters.resourceType;
      }
      
      if (filters.urgency) {
        query.urgency = filters.urgency;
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
      
      // Location-based filtering
      if (filters.location && filters.radius) {
        query['location.coordinates'] = {
          $near: {
            $geometry: {
              type: 'Point',
              coordinates: [filters.location.longitude, filters.location.latitude]
            },
            $maxDistance: filters.radius
          }
        };
      }
      
      const requests = await findDocuments(
        COLLECTION_NAME,
        query,
        { 
          limit,
          skip,
          sort: { createdAt: -1 }
        }
      );
      return requests;
    } catch (error) {
      console.error('Error getting all requests:', error);
      throw error;
    }
  }

  // Update request status
  static async updateRequestStatus(requestId, status, handlerId = null) {
    try {
      const { ObjectId } = require('mongodb');
      const updates = {
        status,
        updatedAt: new Date()
      };
      
      if (handlerId) {
        updates.handledBy = new ObjectId(handlerId);
        updates.handledAt = new Date();
      }
      
      if (status === 'completed') {
        updates.completedAt = new Date();
      }
      
      const result = await updateDocument(
        COLLECTION_NAME,
        { _id: new ObjectId(requestId) },
        updates
      );
      
      return {
        success: result.modifiedCount > 0,
        message: result.modifiedCount > 0 ? 'Request status updated successfully' : 'Request not found'
      };
    } catch (error) {
      console.error('Error updating request status:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Update request details
  static async updateRequest(requestId, updateData) {
    try {
      const { ObjectId } = require('mongodb');
      const updates = {
        ...updateData,
        updatedAt: new Date()
      };
      
      const result = await updateDocument(
        COLLECTION_NAME,
        { _id: new ObjectId(requestId) },
        updates
      );
      
      return {
        success: result.modifiedCount > 0,
        message: result.modifiedCount > 0 ? 'Request updated successfully' : 'No changes made'
      };
    } catch (error) {
      console.error('Error updating request:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Delete request
  static async deleteRequest(requestId) {
    try {
      const { ObjectId } = require('mongodb');
      const result = await deleteDocument(COLLECTION_NAME, { _id: new ObjectId(requestId) });
      
      return {
        success: result.deletedCount > 0,
        message: result.deletedCount > 0 ? 'Request deleted successfully' : 'Request not found'
      };
    } catch (error) {
      console.error('Error deleting request:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Get requests by status
  static async getRequestsByStatus(status) {
    try {
      const requests = await findDocuments(
        COLLECTION_NAME,
        { status },
        { sort: { createdAt: -1 } }
      );
      return requests;
    } catch (error) {
      console.error('Error getting requests by status:', error);
      throw error;
    }
  }

  // Get urgent requests
  static async getUrgentRequests() {
    try {
      const requests = await findDocuments(
        COLLECTION_NAME,
        {
          status: 'open',
          urgency: { $in: ['high', 'critical'] }
        },
        { 
          sort: { 
            urgency: -1, // Critical first, then high
            createdAt: 1   // Oldest first for same urgency
          } 
        }
      );
      return requests;
    } catch (error) {
      console.error('Error getting urgent requests:', error);
      throw error;
    }
  }

  // Get requests by resource type
  static async getRequestsByResourceType(resourceType) {
    try {
      const requests = await findDocuments(
        COLLECTION_NAME,
        { resourceType },
        { sort: { createdAt: -1 } }
      );
      return requests;
    } catch (error) {
      console.error('Error getting requests by resource type:', error);
      throw error;
    }
  }

  // Search requests
  static async searchRequests(searchQuery, limit = 20) {
    try {
      const query = {
        $or: [
          { 'location.address': { $regex: searchQuery, $options: 'i' } },
          { description: { $regex: searchQuery, $options: 'i' } },
          { resourceType: { $regex: searchQuery, $options: 'i' } }
        ]
      };
      
      const requests = await findDocuments(
        COLLECTION_NAME,
        query,
        { 
          limit,
          sort: { createdAt: -1 }
        }
      );
      return requests;
    } catch (error) {
      console.error('Error searching requests:', error);
      throw error;
    }
  }

  // Get request statistics
  static async getRequestStats(dateFilter = null) {
    try {
      let matchQuery = {};
      
      if (dateFilter) {
        matchQuery.createdAt = {
          $gte: new Date(dateFilter.from),
          $lte: new Date(dateFilter.to)
        };
      }
      
      const totalRequests = await countDocuments(COLLECTION_NAME, matchQuery);
      const openRequests = await countDocuments(COLLECTION_NAME, { ...matchQuery, status: 'open' });
      const inProgressRequests = await countDocuments(COLLECTION_NAME, { ...matchQuery, status: 'in_progress' });
      const completedRequests = await countDocuments(COLLECTION_NAME, { ...matchQuery, status: 'completed' });
      const urgentRequests = await countDocuments(COLLECTION_NAME, { ...matchQuery, urgency: { $in: ['high', 'critical'] } });
      
      // Get breakdown by resource type
      const medicalRequests = await countDocuments(COLLECTION_NAME, { ...matchQuery, resourceType: 'medical' });
      const foodRequests = await countDocuments(COLLECTION_NAME, { ...matchQuery, resourceType: 'food' });
      const shelterRequests = await countDocuments(COLLECTION_NAME, { ...matchQuery, resourceType: 'shelter' });
      const transportRequests = await countDocuments(COLLECTION_NAME, { ...matchQuery, resourceType: 'transport' });
      
      return {
        totalRequests,
        openRequests,
        inProgressRequests,
        completedRequests,
        urgentRequests,
        resourceTypeBreakdown: {
          medical: medicalRequests,
          food: foodRequests,
          shelter: shelterRequests,
          transport: transportRequests
        }
      };
    } catch (error) {
      console.error('Error getting request statistics:', error);
      throw error;
    }
  }

  // Get requests near location
  static async getRequestsNearLocation(latitude, longitude, radiusInMeters = 5000, limit = 20) {
    try {
      const requests = await findDocuments(
        COLLECTION_NAME,
        {
          'location.coordinates': {
            $near: {
              $geometry: {
                type: 'Point',
                coordinates: [longitude, latitude]
              },
              $maxDistance: radiusInMeters
            }
          },
          status: 'open'
        },
        { 
          limit,
          sort: { urgency: -1, createdAt: -1 }
        }
      );
      return requests;
    } catch (error) {
      console.error('Error getting requests near location:', error);
      throw error;
    }
  }

  // Assign request to handler
  static async assignRequest(requestId, handlerId) {
    try {
      const { ObjectId } = require('mongodb');
      const updates = {
        handledBy: new ObjectId(handlerId),
        status: 'in_progress',
        assignedAt: new Date(),
        updatedAt: new Date()
      };
      
      const result = await updateDocument(
        COLLECTION_NAME,
        { _id: new ObjectId(requestId) },
        updates
      );
      
      return {
        success: result.modifiedCount > 0,
        message: result.modifiedCount > 0 ? 'Request assigned successfully' : 'Request not found'
      };
    } catch (error) {
      console.error('Error assigning request:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

module.exports = ResourceRequestService;