// Push Notification Service for TremorAid
// Push Notification Service for TremorAid
require('dotenv').config({ path: '../.env' });
const { MongoClient } = require('mongodb');

// For production, you would use services like Firebase Cloud Messaging (FCM)
// For now, we'll create a system that stores notifications in the database
// and the client will poll for them or use websockets for real-time updates

const uri = process.env.MONGODB_URI || 'mongodb+srv://shahzeb:shahzeb@cluster0.vmqwa8t.mongodb.net/tremoraiddb?retryWrites=true&w=majority&appName=Cluster0';
const dbName = process.env.DB_NAME || 'tremoraiddb';

class NotificationService {
  constructor() {
    this.client = null;
    this.db = null;
  }

  async init() {
    if (!this.db) {
      try {
        console.log('🔄 Connecting to MongoDB for notifications...');
        this.client = new MongoClient(uri);
        await this.client.connect();
        this.db = this.client.db(dbName);
        console.log('✅ Connected to MongoDB for notifications');
      } catch (error) {
        console.error('❌ MongoDB connection failed for notifications:', error.message);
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

  // Create a notification
  async createNotification(notificationData) {
    try {
      await this.init();
      const notificationsCollection = this.db.collection('notifications');
      
      const notification = {
        ...notificationData,
        id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        createdAt: notificationData.createdAt || new Date(),
        isRead: false,
        isDelivered: false
      };
      
      const result = await notificationsCollection.insertOne(notification);
      console.log('📧 Notification created:', result.insertedId);
      
      return {
        success: true,
        notificationId: result.insertedId,
        notification: notification
      };
    } catch (error) {
      console.error('❌ Error creating notification:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Send notification to admin about new reporter application
  async notifyAdminNewReporter(reporterData) {
    const notification = {
      type: 'new_reporter_application',
      recipientType: 'admin',
      recipientEmail: 'alishahzeb977@gmail.com', // Our admin email
      title: 'New Reporter Application',
      body: `${reporterData.fullName} has applied to become a reporter`,
      data: {
        reporterEmail: reporterData.email,
        reporterName: reporterData.fullName,
        reporterPhone: reporterData.phone,
        applicationDate: reporterData.createdAt || new Date(),
        reporterId: reporterData._id || reporterData.email,
        userId: reporterData._id
      },
      priority: 'high',
      category: 'application',
      createdAt: reporterData.createdAt || new Date() // Use actual join date
    };
    
    return await this.createNotification(notification);
  }

  // Send notification to reporter about admin response
  async notifyReporterStatusUpdate(reporterEmail, status, adminMessage = '') {
    let title, body;
    
    switch (status.toLowerCase()) {
      case 'approved':
        title = 'Reporter Application Approved! 🎉';
        body = `Congratulations! Your reporter application has been approved. You now have access to reporter features.`;
        break;
      case 'rejected':
        title = 'Reporter Application Update';
        body = `Your reporter application has been reviewed. Please check the app for more details.`;
        break;
      case 'pending':
        title = 'Reporter Application Received';
        body = `Your reporter application is under review. We'll notify you once it's processed.`;
        break;
      default:
        title = 'Reporter Application Update';
        body = `There's an update on your reporter application. Please check the app.`;
    }

    const notification = {
      type: 'reporter_status_update',
      recipientType: 'reporter',
      recipientEmail: reporterEmail,
      title: title,
      body: body,
      data: {
        status: status,
        adminMessage: adminMessage,
        updateDate: new Date()
      },
      priority: status.toLowerCase() === 'approved' ? 'high' : 'normal',
      category: 'status_update'
    };
    
    return await this.createNotification(notification);
  }

  // Get notifications for a specific user
  async getUserNotifications(userEmail, limit = 20, unreadOnly = false) {
    try {
      await this.init();
      const notificationsCollection = this.db.collection('notifications');
      
      const query = { recipientEmail: userEmail };
      if (unreadOnly) {
        query.isRead = false;
      }
      
      const notifications = await notificationsCollection
        .find(query)
        .sort({ createdAt: -1 })
        .limit(limit)
        .toArray();
      
      return {
        success: true,
        notifications: notifications,
        count: notifications.length
      };
    } catch (error) {
      console.error('❌ Error getting user notifications:', error);
      return {
        success: false,
        error: error.message,
        notifications: []
      };
    }
  }

  // Mark notification as read
  async markNotificationRead(notificationId, userEmail) {
    try {
      await this.init();
      const notificationsCollection = this.db.collection('notifications');
      
      const result = await notificationsCollection.updateOne(
        { 
          _id: notificationId, 
          recipientEmail: userEmail 
        },
        { 
          $set: { 
            isRead: true, 
            readAt: new Date() 
          } 
        }
      );
      
      return {
        success: result.modifiedCount > 0,
        modified: result.modifiedCount
      };
    } catch (error) {
      console.error('❌ Error marking notification as read:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Get unread notification count
  async getUnreadCount(userEmail) {
    try {
      await this.init();
      const notificationsCollection = this.db.collection('notifications');
      
      const count = await notificationsCollection.countDocuments({
        recipientEmail: userEmail,
        isRead: false
      });
      
      return {
        success: true,
        count: count
      };
    } catch (error) {
      console.error('❌ Error getting unread count:', error);
      return {
        success: false,
        error: error.message,
        count: 0
      };
    }
  }

  // Delete old notifications (cleanup)
  async cleanupOldNotifications(daysOld = 30) {
    try {
      await this.init();
      const notificationsCollection = this.db.collection('notifications');
      
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysOld);
      
      const result = await notificationsCollection.deleteMany({
        createdAt: { $lt: cutoffDate },
        isRead: true
      });
      
      console.log(`🧹 Cleaned up ${result.deletedCount} old notifications`);
      return {
        success: true,
        deletedCount: result.deletedCount
      };
    } catch (error) {
      console.error('❌ Error cleaning up notifications:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // =================== RESOURCE REQUEST NOTIFICATIONS ===================

  // Notify admin about new resource request
  async notifyAdminNewResourceRequest(resourceRequest) {
    try {
      await this.init();
      
      // Get all admin users
      const usersCollection = this.db.collection('users');
      const admins = await usersCollection.find({ 
        role: 'Admin',
        isActive: { $ne: false }
      }).toArray();

      if (admins.length === 0) {
        console.log('⚠️ No active admins found to notify about resource request');
        return { success: true, notified: 0 };
      }

      const notifications = [];
      
      for (const admin of admins) {
        const notificationData = {
          type: 'resource_request_new',
          title: 'New Resource Request',
          message: `Reporter ${resourceRequest.contactPerson} has requested ${resourceRequest.type} resources in ${resourceRequest.location}`,
          data: {
            requestId: resourceRequest.requestId,
            requestType: resourceRequest.type,
            urgency: resourceRequest.urgency,
            location: resourceRequest.location,
            peopleAffected: resourceRequest.peopleAffected,
            requesterName: resourceRequest.contactPerson,
            requesterEmail: resourceRequest.requesterEmail,
            createdAt: resourceRequest.createdAt
          },
          recipientEmail: admin.email,
          recipientRole: 'Admin',
          senderEmail: resourceRequest.requesterEmail,
          senderRole: 'Reporter',
          priority: resourceRequest.urgency === 'high' || resourceRequest.urgency === 'critical' ? 'high' : 'normal',
          category: 'resource_management'
        };

        notifications.push(notificationData);
      }

      // Create all notifications
      const results = await Promise.all(
        notifications.map(notif => this.createNotification(notif))
      );

      const successCount = results.filter(result => result.success).length;
      
      console.log(`✅ Notified ${successCount}/${admins.length} admins about new resource request ${resourceRequest.requestId}`);
      
      return {
        success: true,
        notified: successCount,
        total: admins.length
      };

    } catch (error) {
      console.error('❌ Error notifying admins about resource request:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Notify reporter about admin response to their resource request
  async notifyReporterResourceResponse(resourceRequest, newStatus, adminNotes = '') {
    try {
      await this.init();
      
      console.log('🔔 Creating notification for resource request response:');
      console.log('  - Request:', resourceRequest?.requestId || resourceRequest?._id);
      console.log('  - New Status:', newStatus);
      console.log('  - Admin Notes:', adminNotes);

      let statusMessage = '';
      let notificationTitle = '';
      
      switch (newStatus) {
        case 'approved':
          statusMessage = 'Your resource request has been approved and is being processed.';
          notificationTitle = 'Resource Request Approved';
          break;
        case 'rejected':
          statusMessage = 'Your resource request has been reviewed and rejected.';
          notificationTitle = 'Resource Request Rejected';
          break;
        case 'in_progress':
          statusMessage = 'Your resource request is now in progress.';
          notificationTitle = 'Resource Request In Progress';
          break;
        case 'completed':
          statusMessage = 'Your resource request has been completed.';
          notificationTitle = 'Resource Request Completed';
          break;
        case 'reviewing':
          statusMessage = 'Your resource request is being reviewed by our team.';
          notificationTitle = 'Resource Request Under Review';
          break;
        default:
          statusMessage = `Your resource request status has been updated to ${newStatus}.`;
          notificationTitle = 'Resource Request Updated';
      }

      if (adminNotes) {
        statusMessage += ` Admin notes: ${adminNotes}`;
      }

      const notificationData = {
        type: 'resource_request_response',
        title: notificationTitle,
        body: statusMessage,
        message: statusMessage, // Keep both for compatibility
        data: {
          requestId: resourceRequest.requestId,
          requestTitle: resourceRequest.title,
          requestType: resourceRequest.type,
          newStatus: newStatus,
          adminNotes: adminNotes,
          adminMessage: adminNotes, // For compatibility with notification screen
          location: resourceRequest.location,
          urgency: resourceRequest.urgency,
          updatedAt: new Date().toISOString()
        },
        recipientEmail: resourceRequest.requesterEmail,
        recipientRole: 'Reporter',
        senderEmail: 'admin@tremorAid.com',
        senderRole: 'Admin',
        priority: ['approved', 'rejected', 'completed'].includes(newStatus) ? 'high' : 'normal',
        category: 'resource_management'
      };

      const result = await this.createNotification(notificationData);
      
      if (result.success) {
        console.log(`✅ Notified reporter ${resourceRequest.requesterEmail} about request ${resourceRequest.requestId} status: ${newStatus}`);
      }
      
      return result;

    } catch (error) {
      console.error('❌ Error notifying reporter about resource response:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Get resource request notifications for a user
  async getResourceRequestNotifications(userEmail, limit = 20, offset = 0) {
    try {
      await this.init();
      const notificationsCollection = this.db.collection('notifications');
      
      const notifications = await notificationsCollection.find({
        recipientEmail: userEmail,
        category: 'resource_management'
      })
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(offset)
      .toArray();

      return {
        success: true,
        notifications: notifications,
        count: notifications.length
      };

    } catch (error) {
      console.error('❌ Error fetching resource request notifications:', error);
      return {
        success: false,
        error: error.message,
        notifications: []
      };
    }
  }
}

module.exports = NotificationService;