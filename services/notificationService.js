// Push Notification Service for TremorAid
require('dotenv').config();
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
}

module.exports = NotificationService;