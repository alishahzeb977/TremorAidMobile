const mongoose = require('mongoose');

const ResourceRequestSchema = new mongoose.Schema({
  // Basic Information
  requestId: {
    type: String,
    unique: true,
    required: true,
    default: () => 'req_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9)
  },
  
  // User Information (Reporter)
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  userName: {
    type: String,
    required: true,
    trim: true
  },
  userEmail: {
    type: String,
    required: true,
    trim: true
  },
  contactPhone: {
    type: String,
    required: true,
    trim: true
  },
  
  // Location Information
  location: {
    latitude: {
      type: Number,
      required: true
    },
    longitude: {
      type: Number,
      required: true
    },
    address: {
      type: String,
      required: true,
      trim: true
    }
  },
  
  // Requested Items with Categories
  items: [{
    category: {
      type: String,
      required: true,
      enum: ['shelter', 'medical', 'logistics', 'food'],
      trim: true
    },
    itemName: {
      type: String,
      required: true,
      trim: true
    },
    quantity: {
      type: Number,
      required: true,
      min: 1
    },
    unit: {
      type: String,
      required: true,
      trim: true
    }
  }],
  
  // Priority and Scale
  urgency: {
    type: String,
    required: true,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium'
  },
  description: {
    type: String,
    required: false,
    trim: true,
    maxLength: 500,
    default: ''
  },
  affectedPeople: {
    type: Number,
    required: true,
    min: 1,
    max: 100000
  },
  
  // Status Management
  status: {
    type: String,
    required: true,
    enum: ['pending', 'assigned', 'approved', 'in_progress', 'fulfilled', 'rejected', 'cancelled'],
    default: 'pending'
  },
  
  // Relief Center Assignment
  assignedReliefCenter: {
    centerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ReliefCenter',
      required: false
    },
    centerName: {
      type: String,
      required: false
    },
    distance: {
      type: Number, // in kilometers
      required: false
    },
    assignedAt: {
      type: Date,
      required: false
    }
  },
  
  // Routing History (for tracking which centers reviewed/rejected)
  routingHistory: [{
    centerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ReliefCenter',
      required: true
    },
    centerName: {
      type: String,
      required: true
    },
    action: {
      type: String,
      enum: ['assigned', 'approved', 'rejected'],
      required: true
    },
    reason: {
      type: String,
      trim: true
    },
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],
  
  // Escalation to Super Admin
  escalatedToSuperAdmin: {
    type: Boolean,
    default: false
  },
  escalationReason: {
    type: String,
    trim: true
  },
  escalatedAt: {
    type: Date,
    required: false
  },
  
  // Legacy fields for backward compatibility
  requesterId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false
  },
  requesterEmail: {
    type: String,
    required: false,
    trim: true
  },
  requesterRole: {
    type: String,
    required: false,
    enum: ['Reporter', 'Admin', 'User'],
    default: 'Reporter'
  },
  
  // Admin Response
  assignedTo: {
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false
    },
    adminName: {
      type: String,
      required: false
    },
    assignedAt: {
      type: Date,
      required: false
    }
  },
  
  adminNotes: {
    type: String,
    trim: true,
    maxLength: 1000,
    default: ''
  },
  
  adminResponse: {
    message: {
      type: String,
      trim: true,
      maxLength: 500
    },
    responseDate: {
      type: Date,
      required: false
    },
    estimatedCompletion: {
      type: Date,
      required: false
    }
  },
  
  // Progress Tracking
  timeline: [{
    action: {
      type: String,
      required: true,
      enum: ['created', 'reviewed', 'approved', 'rejected', 'in_progress', 'completed', 'cancelled', 'updated']
    },
    message: {
      type: String,
      required: true
    },
    timestamp: {
      type: Date,
      default: Date.now
    },
    performedBy: {
      userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: false
      },
      userName: {
        type: String,
        required: false
      },
      userRole: {
        type: String,
        required: false
      }
    }
  }],
  
  // Additional Metadata
  metadata: {
    emergencyLevel: {
      type: Number,
      min: 1,
      max: 5,
      default: 3
    },
    category: {
      type: String,
      enum: ['earthquake_response', 'flood_relief', 'general_emergency', 'disaster_recovery'],
      default: 'earthquake_response'
    },
    tags: [{
      type: String,
      trim: true
    }]
  },
  
  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  
  // Soft Delete
  isDeleted: {
    type: Boolean,
    default: false
  },
  deletedAt: {
    type: Date,
    required: false
  }
}, {
  timestamps: true,
  collection: 'resourceRequests'
});

// Indexes for better performance
ResourceRequestSchema.index({ requesterId: 1, status: 1 });
ResourceRequestSchema.index({ status: 1, urgency: -1, createdAt: -1 });
ResourceRequestSchema.index({ type: 1, location: 1 });
ResourceRequestSchema.index({ requesterEmail: 1 });
ResourceRequestSchema.index({ 'assignedTo.adminId': 1 });
ResourceRequestSchema.index({ isDeleted: 1, createdAt: -1 });

// Pre-save middleware to update timestamps
ResourceRequestSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Virtual for formatted date
ResourceRequestSchema.virtual('formattedCreatedAt').get(function() {
  return this.createdAt.toLocaleDateString();
});

// Virtual for request age in days
ResourceRequestSchema.virtual('requestAge').get(function() {
  const now = new Date();
  const diffTime = Math.abs(now - this.createdAt);
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

// Static method to get pending requests count
ResourceRequestSchema.statics.getPendingCount = function() {
  return this.countDocuments({ status: 'pending', isDeleted: false });
};

// Static method to get requests by status
ResourceRequestSchema.statics.getByStatus = function(status) {
  return this.find({ status: status, isDeleted: false })
             .populate('requesterId', 'name email')
             .populate('assignedTo.adminId', 'name email')
             .sort({ createdAt: -1 });
};

// Instance method to add timeline entry
ResourceRequestSchema.methods.addTimelineEntry = function(action, message, performedBy) {
  this.timeline.push({
    action: action,
    message: message,
    timestamp: new Date(),
    performedBy: performedBy
  });
  return this.save();
};

// Instance method to update status with timeline
ResourceRequestSchema.methods.updateStatus = function(newStatus, message, performedBy) {
  this.status = newStatus;
  this.addTimelineEntry(newStatus, message, performedBy);
  return this.save();
};

module.exports = mongoose.model('ResourceRequest', ResourceRequestSchema);