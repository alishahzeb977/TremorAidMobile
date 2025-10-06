// Test file to demonstrate MongoDB operations for TremorAid
const {
  connectMongoDB,
  closeMongoDB,
  insertDocument,
  findDocuments,
  findDocument,
  updateDocument,
  deleteDocument,
  countDocuments
} = require('./mongodb');

async function testMongoOperations() {
  try {
    // Connect to MongoDB
    await connectMongoDB();
    console.log('Starting MongoDB test operations...');

    // Test 1: Insert a user
    console.log('\n--- Testing User Operations ---');
    const newUser = {
      email: 'test@example.com',
      name: 'John Doe',
      role: 'user',
      isReporter: false,
      createdAt: new Date(),
      profile: {
        phone: '+1234567890',
        address: 'Test Address',
        emergencyContact: 'Jane Doe'
      }
    };
    
    const userResult = await insertDocument('users', newUser);
    console.log('User inserted:', userResult.insertedId);

    // Test 2: Insert a damage report
    console.log('\n--- Testing Damage Report Operations ---');
    const damageReport = {
      reporterId: userResult.insertedId,
      location: {
        latitude: 37.7749,
        longitude: -122.4194,
        address: '123 Main St, San Francisco, CA'
      },
      damageLevel: 'moderate',
      description: 'Building has cracks in the walls and broken windows',
      photos: ['photo1.jpg', 'photo2.jpg'],
      status: 'pending',
      createdAt: new Date(),
      buildingType: 'residential'
    };
    
    const reportResult = await insertDocument('damageReports', damageReport);
    console.log('Damage report inserted:', reportResult.insertedId);

    // Test 3: Insert a resource request
    console.log('\n--- Testing Resource Request Operations ---');
    const resourceRequest = {
      requesterId: userResult.insertedId,
      resourceType: 'medical',
      urgency: 'high',
      description: 'Need medical supplies for injured people',
      location: {
        latitude: 37.7749,
        longitude: -122.4194,
        address: '123 Main St, San Francisco, CA'
      },
      status: 'open',
      createdAt: new Date(),
      contactInfo: {
        phone: '+1234567890',
        email: 'test@example.com'
      }
    };
    
    const requestResult = await insertDocument('resourceRequests', resourceRequest);
    console.log('Resource request inserted:', requestResult.insertedId);

    // Test 4: Find operations
    console.log('\n--- Testing Find Operations ---');
    
    // Find all users
    const allUsers = await findDocuments('users');
    console.log(`Found ${allUsers.length} users`);
    
    // Find user by email
    const foundUser = await findDocument('users', { email: 'test@example.com' });
    console.log('Found user by email:', foundUser?.name);
    
    // Find pending damage reports
    const pendingReports = await findDocuments('damageReports', { status: 'pending' });
    console.log(`Found ${pendingReports.length} pending damage reports`);

    // Test 5: Update operations
    console.log('\n--- Testing Update Operations ---');
    
    // Update damage report status
    const updateResult = await updateDocument(
      'damageReports',
      { _id: reportResult.insertedId },
      { status: 'reviewed', reviewedAt: new Date() }
    );
    console.log('Update result:', updateResult.modifiedCount);

    // Test 6: Count operations
    console.log('\n--- Testing Count Operations ---');
    
    const userCount = await countDocuments('users');
    const reportCount = await countDocuments('damageReports');
    const requestCount = await countDocuments('resourceRequests');
    
    console.log(`Total users: ${userCount}`);
    console.log(`Total damage reports: ${reportCount}`);
    console.log(`Total resource requests: ${requestCount}`);

    // Test 7: Delete operations (cleanup)
    console.log('\n--- Testing Delete Operations (Cleanup) ---');
    
    await deleteDocument('users', { _id: userResult.insertedId });
    await deleteDocument('damageReports', { _id: reportResult.insertedId });
    await deleteDocument('resourceRequests', { _id: requestResult.insertedId });
    
    console.log('Test data cleaned up successfully');

  } catch (error) {
    console.error('Test failed:', error);
  } finally {
    // Close connection
    await closeMongoDB();
    console.log('\nTest completed!');
  }
}

// Run the test if this file is executed directly
if (require.main === module) {
  testMongoOperations();
}

module.exports = { testMongoOperations };