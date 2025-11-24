const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const ResourceRequest = require('../models/ResourceRequest');
const NotificationService = require('../services/notificationService');

// @route   POST /api/resource-requests
// @desc    Create a new resource request (Reporter only)
// @access  Private
router.post('/', async (req, res) => {
  try {
    const {
      userId,
      userName,
      userEmail,
      contactPhone,
      location, // { latitude, longitude, address }
      items, // [{ category, itemName, quantity, unit }]
      urgency,
      description,
      affectedPeople
    } = req.body;

    console.log('📝 Creating new resource request with data:', {
      userName, userEmail, location, urgency, affectedPeople, itemsCount: items?.length
    });

    // Validate required fields
    if (!userId || !userName || !userEmail || !contactPhone) {
      return res.status(400).json({
        success: false,
        message: 'Missing required user information'
      });
    }

    if (!location || !location.latitude || !location.longitude || !location.address) {
      return res.status(400).json({
        success: false,
        message: 'Missing required location information'
      });
    }

    if (!items || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one item must be requested'
      });
    }

    if (!urgency || !affectedPeople) {
      return res.status(400).json({
        success: false,
        message: 'Missing urgency level or affected people count'
      });
    }

    // Create new resource request
    const resourceRequest = new ResourceRequest({
      userId,
      userName: userName.trim(),
      userEmail: userEmail.trim(),
      contactPhone: contactPhone.trim(),
      location: {
        latitude: location.latitude,
        longitude: location.longitude,
        address: location.address.trim()
      },
      items: items.map(item => ({
        category: item.category,
        itemName: item.itemName,
        quantity: parseInt(item.quantity),
        unit: item.unit
      })),
      urgency,
      description: (description || '').trim(),
      affectedPeople: parseInt(affectedPeople),
      status: 'pending',
      // Legacy fields for backward compatibility
      requesterEmail: userEmail,
      requesterRole: 'Reporter',
      requesterId: userId
    });

    await resourceRequest.save();

    // TODO: Implement automatic routing to nearest relief center (10km radius)
    // For now, return basic success response
    console.log('✅ Resource request created:', resourceRequest.requestId);

    res.status(201).json({
      success: true,
      message: 'Resource request created successfully',
      data: {
        requestId: resourceRequest.requestId,
        id: resourceRequest._id,
        status: resourceRequest.status,
        createdAt: resourceRequest.createdAt,
        // Include assignment info if automatically assigned
        assignedReliefCenter: resourceRequest.assignedReliefCenter || null,
        escalatedToSuperAdmin: resourceRequest.escalatedToSuperAdmin || false
      }
    });

  } catch (error) {
    console.error('❌ Error creating resource request:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create resource request',
      error: error.message
    });
  }
});

// @route   GET /api/resource-requests/user/:email
// @desc    Get all resource requests by a specific user
// @access  Private
router.get('/user/:email', async (req, res) => {
  try {
    const { email } = req.params;
    const { status, limit = 50, offset = 0 } = req.query;

    const query = {
      userEmail: email, // Updated to use new field name
      isDeleted: false
    };

    if (status) {
      query.status = status;
    }

    const requests = await ResourceRequest.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(offset));

    const totalCount = await ResourceRequest.countDocuments(query);

    res.json({
      success: true,
      data: requests,
      pagination: {
        total: totalCount,
        limit: parseInt(limit),
        offset: parseInt(offset),
        hasMore: (parseInt(offset) + parseInt(limit)) < totalCount
      }
    });

  } catch (error) {
    console.error('❌ Error fetching reporter requests:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch requests',
      error: error.message
    });
  }
});

// @route   GET /api/resource-requests
// @desc    Get all resource requests for admin review
// @access  Private (Admin only)
router.get('/', async (req, res) => {
  try {
    const { status, urgency, limit = 50, offset = 0 } = req.query;

    const query = { isDeleted: false };

    if (status) query.status = status;
    if (urgency) query.urgency = urgency;

    const requests = await ResourceRequest.find(query)
      .sort({ urgency: -1, createdAt: -1 }) // High urgency first, then by date
      .limit(parseInt(limit))
      .skip(parseInt(offset));

    const totalCount = await ResourceRequest.countDocuments(query);
    const pendingCount = await ResourceRequest.countDocuments({ 
      status: 'pending', 
      isDeleted: false 
    });

    res.json({
      success: true,
      data: requests,
      stats: {
        total: totalCount,
        pending: pendingCount
      },
      pagination: {
        total: totalCount,
        limit: parseInt(limit),
        offset: parseInt(offset),
        hasMore: (parseInt(offset) + parseInt(limit)) < totalCount
      }
    });

  } catch (error) {
    console.error('❌ Error fetching admin requests:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch requests',
      error: error.message
    });
  }
});

// @route   PUT /api/resource-requests/admin/respond/:requestId
// @desc    Admin responds to a resource request (approve/reject/update)
// @access  Private (Admin only)
router.put('/admin/respond/:requestId', async (req, res) => {
  try {
    const { requestId } = req.params;
    const {
      status,
      adminNotes,
      adminResponse,
      adminEmail,
      adminName,
      adminId
    } = req.body;

    if (!status || !adminEmail || !adminName) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: status, adminEmail, adminName'
      });
    }

    const request = await ResourceRequest.findOne({ 
      requestId: requestId,
      isDeleted: false 
    }).populate('requesterId', 'name email');

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Resource request not found'
      });
    }

    // Update request
    request.status = status;
    request.adminNotes = adminNotes || '';
    
    if (adminResponse) {
      request.adminResponse = {
        message: adminResponse.message,
        responseDate: new Date(),
        estimatedCompletion: adminResponse.estimatedCompletion || null
      };
    }

    // Assign admin if provided and adminId is a valid ObjectId
    if (adminId && mongoose.Types.ObjectId.isValid(adminId)) {
      request.assignedTo = {
        adminId: adminId,
        adminName: adminName,
        assignedAt: new Date()
      };
    } else if (adminName) {
      // If adminId is not a valid ObjectId, just store admin name
      request.assignedTo = {
        adminName: adminName,
        assignedAt: new Date()
      };
    }

    // Add timeline entry (skip for now to avoid ObjectId issues)
    // const timelineMessage = `Request ${status} by admin ${adminName}${adminNotes ? `: ${adminNotes}` : ''}`;
    // request.addTimelineEntry(status, timelineMessage, {
    //   userId: adminId,
    //   userName: adminName,
    //   userRole: 'Admin'
    // });

    await request.save();

    // Notify reporter about the response
    try {
      console.log('📤 Preparing to send notification:');
      console.log('  - Status:', status);
      console.log('  - Admin Notes:', adminNotes);
      console.log('  - Request ID:', request.requestId);
      console.log('  - Request Title:', request.title);
      
      const notificationService = new NotificationService();
      await notificationService.notifyReporterResourceResponse(request, status, adminNotes);
      console.log('✅ Reporter notification sent for resource request response');
    } catch (notificationError) {
      console.error('❌ Failed to send reporter notification:', notificationError);
      // Continue with request update even if notification fails
    }

    res.json({
      success: true,
      message: 'Resource request updated successfully',
      data: {
        requestId: request.requestId,
        status: request.status,
        updatedAt: request.updatedAt
      }
    });

  } catch (error) {
    console.error('❌ Error updating resource request:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update resource request',
      error: error.message
    });
  }
});

// @route   GET /api/resource-requests/:requestId
// @desc    Get specific resource request details
// @access  Private
router.get('/:requestId', async (req, res) => {
  try {
    const { requestId } = req.params;
    console.log('🔍 Looking for request with ID:', requestId);

    // Try to find by requestId first, then by _id as fallback
    let request = await ResourceRequest.findOne({ 
      requestId: requestId,
      isDeleted: false 
    });
    
    // If not found by requestId, try by _id (MongoDB ObjectId)
    if (!request) {
      console.log('❌ Not found by requestId, trying _id...');
      try {
        request = await ResourceRequest.findOne({ 
          _id: requestId,
          isDeleted: false 
        });
      } catch (idError) {
        console.log('❌ Also failed to find by _id:', idError.message);
      }
    }
    
    console.log('📦 Found request:', request ? 'YES' : 'NO');
    if (request) {
      console.log('✅ Request details:', {
        id: request._id,
        requestId: request.requestId,
        title: request.title,
        type: request.type
      });
    }

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Resource request not found'
      });
    }

    res.json({
      success: true,
      data: request
    });

  } catch (error) {
    console.error('❌ Error fetching resource request:', error);
    console.error('❌ Full error details:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch resource request',
      error: error.message,
      requestId: req.params.requestId
    });
  }
});

// @route   DELETE /api/resource-requests/:requestId
// @desc    Delete (soft delete) a resource request
// @access  Private
router.delete('/:requestId', async (req, res) => {
  try {
    const { requestId } = req.params;
    const { userEmail, userName, userRole } = req.body;

    const request = await ResourceRequest.findOne({ 
      requestId: requestId,
      isDeleted: false 
    });

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Resource request not found'
      });
    }

    // Soft delete
    request.isDeleted = true;
    request.deletedAt = new Date();
    
    // Add timeline entry
    request.addTimelineEntry('cancelled', `Request cancelled by ${userName}`, {
      userId: request.requesterId,
      userName: userName || 'Unknown',
      userRole: userRole || 'User'
    });

    await request.save();

    res.json({
      success: true,
      message: 'Resource request deleted successfully'
    });

  } catch (error) {
    console.error('❌ Error deleting resource request:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete resource request',
      error: error.message
    });
  }
});

module.exports = router;