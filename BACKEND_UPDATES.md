# Backend Updates for Resource Request System

## Overview
Updated the ResourceRequest model and routes to match the new category-based inventory structure and relief center routing system.

## Files Modified

### 1. models/ResourceRequest.js
**Schema Changes:**

**Removed Fields:**
- `title` (String)
- `type` (enum: supplies/logistics/shelter/medical)
- `location` (String)
- `coordinates` (object with lat/lng)
- `peopleAffected` (Number)
- `contactPerson` (String)
- `contactEmail` (String)
- `items[].name` (String)
- `items[].priority` (enum)

**Added/Updated Fields:**
```javascript
// User Information
userId: ObjectId (required) - Reference to User document
userName: String (required) - Reporter's full name
userEmail: String (required) - Reporter's email
contactPhone: String (required) - Reporter's contact number

// Location (restructured as nested object)
location: {
  latitude: Number (required)
  longitude: Number (required)
  address: String (required)
}

// Items (restructured with categories)
items: [{
  category: String (required) - enum: ['shelter', 'medical', 'logistics', 'food']
  itemName: String (required) - Specific item ID
  quantity: Number (required, min: 1)
  unit: String (required) - e.g., "units", "liters", "packs"
}]

// Updated field name
affectedPeople: Number (required, min: 1, max: 100000) - Was: peopleAffected

// Relief Center Assignment (NEW)
assignedReliefCenter: {
  centerId: ObjectId - Reference to ReliefCenter
  centerName: String
  distance: Number - Distance in kilometers
  assignedAt: Date
}

// Routing History (NEW)
routingHistory: [{
  centerId: ObjectId (required)
  centerName: String (required)
  action: String (required) - enum: ['assigned', 'approved', 'rejected']
  reason: String
  timestamp: Date (default: now)
}]

// Escalation to Super Admin (NEW)
escalatedToSuperAdmin: Boolean (default: false)
escalationReason: String
escalatedAt: Date

// Status enum updated
status: enum: ['pending', 'assigned', 'approved', 'in_progress', 'fulfilled', 'rejected', 'cancelled']
// Old values: ['pending', 'reviewing', 'approved', 'in_progress', 'completed', 'rejected', 'cancelled']
```

**Backward Compatibility:**
- Kept `requesterId`, `requesterEmail`, `requesterRole` as legacy fields
- These are populated from new fields for compatibility with existing code

### 2. routes/resourceRequests.js
**POST /api/resource-requests - Updated**

**Old Request Body:**
```javascript
{
  title: String,
  description: String,
  type: String, // supplies/logistics/shelter/medical
  location: String,
  coordinates: { latitude, longitude },
  urgency: String,
  peopleAffected: Number,
  contactPerson: String,
  contactPhone: String,
  contactEmail: String,
  items: [{ name, quantity, unit, priority }]
}
```

**New Request Body:**
```javascript
{
  userId: String,
  userName: String,
  userEmail: String,
  contactPhone: String,
  location: {
    latitude: Number,
    longitude: Number,
    address: String
  },
  items: [{
    category: String, // shelter/medical/logistics/food
    itemName: String, // tents, firstAidKits, etc.
    quantity: Number,
    unit: String
  }],
  urgency: String, // low/medium/high/critical
  description: String (optional),
  affectedPeople: Number
}
```

**Response:**
```javascript
{
  success: true,
  message: "Resource request created successfully",
  data: {
    requestId: "req_1234567890_abc123",
    id: "MongoDB ObjectId",
    status: "pending",
    createdAt: "2024-01-15T10:30:00.000Z",
    assignedReliefCenter: { // If auto-assigned
      centerId: "ObjectId",
      centerName: "City Relief Center",
      distance: 3.5
    } || null,
    escalatedToSuperAdmin: false // true if no centers available
  }
}
```

**GET /api/resource-requests/user/:email - Updated**
- Query parameter: `userEmail` instead of `requesterEmail`
- Populates `userId` instead of `requesterId`
- Populates `assignedReliefCenter.centerId` instead of `assignedTo.adminId`

**GET /api/resource-requests - Updated**
- Removed `type` filter (no longer exists)
- Populates `userId` and `assignedReliefCenter.centerId`

## Database Migration Notes

### For Existing Data:
If you have existing resource requests in the database, they will have the old schema. Options:

1. **Clean Slate (Recommended for Development):**
   ```javascript
   // In MongoDB shell or Node.js
   db.resourceRequests.deleteMany({});
   ```

2. **Migration Script (For Production):**
   Create a migration script to transform old documents:
   ```javascript
   // This would need to be run once
   db.resourceRequests.find({}).forEach(doc => {
     if (!doc.userId && doc.requesterId) {
       // Map old fields to new structure
       db.resourceRequests.updateOne(
         { _id: doc._id },
         {
           $set: {
             userId: doc.requesterId,
             userName: doc.contactPerson,
             userEmail: doc.requesterEmail,
             affectedPeople: doc.peopleAffected,
             location: {
               latitude: doc.coordinates?.latitude || 0,
               longitude: doc.coordinates?.longitude || 0,
               address: doc.location
             },
             items: doc.items.map(item => ({
               category: doc.type, // Map old type to category
               itemName: item.name,
               quantity: item.quantity,
               unit: item.unit
             }))
           },
           $unset: {
             title: "",
             type: "",
             peopleAffected: "",
             contactPerson: "",
             coordinates: ""
           }
         }
       );
     }
   });
   ```

## Routing Logic (TODO - To Be Implemented)

The POST endpoint currently creates requests but doesn't automatically assign them to relief centers. Here's the planned logic:

1. **On Request Creation:**
   - Calculate distance to all active relief centers
   - Find centers within 10km radius
   - Sort by distance (nearest first)
   - Assign to nearest center with available capacity
   - Add entry to `routingHistory`

2. **On Center Rejection:**
   - Mark action in `routingHistory`
   - Find next nearest center
   - Reassign request
   - Update `assignedReliefCenter`

3. **If All Centers Reject or None Available:**
   - Set `escalatedToSuperAdmin: true`
   - Set `escalationReason`
   - Notify super admin

**Pseudo-code for routing:**
```javascript
async function assignToReliefCenter(request) {
  const requestLat = request.location.latitude;
  const requestLng = request.location.longitude;
  
  // Find all active relief centers
  const centers = await ReliefCenter.find({ status: 'active' });
  
  // Calculate distances
  const centersWithDistance = centers.map(center => ({
    ...center.toObject(),
    distance: calculateDistance(
      requestLat, requestLng,
      center.location.latitude, center.location.longitude
    )
  }));
  
  // Filter within 10km and sort by distance
  const nearCenters = centersWithDistance
    .filter(c => c.distance <= 10)
    .sort((a, b) => a.distance - b.distance);
  
  if (nearCenters.length === 0) {
    // Escalate to super admin
    request.escalatedToSuperAdmin = true;
    request.escalationReason = 'No relief centers available within 10km radius';
    request.escalatedAt = new Date();
    await request.save();
    return null;
  }
  
  // Assign to first (nearest) center
  const assignedCenter = nearCenters[0];
  request.assignedReliefCenter = {
    centerId: assignedCenter._id,
    centerName: assignedCenter.name,
    distance: assignedCenter.distance,
    assignedAt: new Date()
  };
  request.status = 'assigned';
  request.routingHistory.push({
    centerId: assignedCenter._id,
    centerName: assignedCenter.name,
    action: 'assigned',
    timestamp: new Date()
  });
  
  await request.save();
  return assignedCenter;
}
```

## Testing Checklist

### Mobile App Testing:
- [ ] Open ResourceRequestScreen
- [ ] Select multiple categories (e.g., Shelter + Medical)
- [ ] Select items from each category
- [ ] Enter quantities for each item
- [ ] Fill in location (use GPS button)
- [ ] Fill in description, affected people, contact phone
- [ ] Set urgency level
- [ ] Submit request
- [ ] Verify success message
- [ ] Check request appears in history tab
- [ ] Verify all data is displayed correctly

### Backend Testing:
```bash
# Test POST request
curl -X POST http://192.168.18.42:3000/api/resource-requests \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "507f1f77bcf86cd799439011",
    "userName": "John Doe",
    "userEmail": "john@example.com",
    "contactPhone": "+92 300 1234567",
    "location": {
      "latitude": 33.6844,
      "longitude": 73.0479,
      "address": "Islamabad, Pakistan"
    },
    "items": [
      {
        "category": "shelter",
        "itemName": "tents",
        "quantity": 10,
        "unit": "units"
      },
      {
        "category": "medical",
        "itemName": "firstAidKits",
        "quantity": 20,
        "unit": "kits"
      },
      {
        "category": "food",
        "itemName": "waterLiters",
        "quantity": 500,
        "unit": "liters"
      }
    ],
    "urgency": "high",
    "description": "Urgent relief needed after earthquake",
    "affectedPeople": 150
  }'

# Test GET user requests
curl http://192.168.18.42:3000/api/resource-requests/user/john@example.com

# Test GET all requests (admin)
curl http://192.168.18.42:3000/api/resource-requests?status=pending
```

### Database Verification:
```javascript
// Check document structure in MongoDB
db.resourceRequests.findOne({}).pretty()

// Should show:
// - userId, userName, userEmail, contactPhone
// - location: { latitude, longitude, address }
// - items: [{ category, itemName, quantity, unit }]
// - urgency, description, affectedPeople
// - status, assignedReliefCenter (if assigned), routingHistory
```

## Integration with Web App

The web admin portal should display requests with:
- **Category-based item lists** (not free-form text)
- **Map showing request location** (using location.latitude/longitude)
- **Reporter contact info** (userName, userEmail, contactPhone)
- **Affected people count** (affectedPeople field)
- **Assignment status** (assignedReliefCenter.centerName or "Escalated to Super Admin")

## Next Steps

1. **Implement Automatic Routing:**
   - Add `ReliefCenter` model if not exists
   - Create distance calculation utility
   - Add routing logic to POST endpoint
   - Add endpoint for center rejection/approval

2. **Update Web Admin UI:**
   - Display category-based items
   - Show assignment info
   - Add approve/reject actions for relief center admins

3. **Add Notifications:**
   - Notify relief center admin when request assigned
   - Notify reporter when request approved/rejected
   - Notify super admin when request escalated

4. **Add Validation:**
   - Validate item names against INVENTORY_ITEMS
   - Validate categories against INVENTORY_CATEGORIES
   - Check quantity limits based on available inventory
