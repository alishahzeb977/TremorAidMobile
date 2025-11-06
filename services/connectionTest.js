// Simple MongoDB connection test
require('dotenv').config({ path: '../.env' });
const { MongoClient } = require('mongodb');

// Load configuration from environment variables
const uri = process.env.MONGODB_URI || 'mongodb+srv://shahzeb:shahzeb@cluster0.vmqwa8t.mongodb.net/tremoraiddb?retryWrites=true&w=majority&appName=Cluster0';
const dbName = process.env.DB_NAME || 'tremoraiddb';

async function testConnection() {
  console.log('🔄 Attempting to connect to MongoDB...');
  console.log('URI:', uri);
  
  let client;
  
  try {
    // Create a new MongoClient
    client = new MongoClient(uri);
    
    // Connect to MongoDB
    await client.connect();
    console.log('✅ Successfully connected to MongoDB!');
    
    // Test database access
    const db = client.db(dbName);
    console.log(`✅ Connected to database: ${dbName}`);
    
    // Test a simple operation - list collections
    const collections = await db.listCollections().toArray();
    console.log('📁 Existing collections:', collections.map(c => c.name));
    
    // Test inserting a document
    const testCollection = db.collection('connectionTest');
    const testDoc = {
      message: 'Connection test successful!',
      timestamp: new Date(),
      app: 'TremorAid'
    };
    
    const result = await testCollection.insertOne(testDoc);
    console.log('📝 Test document inserted with ID:', result.insertedId);
    
    // Clean up - delete the test document
    await testCollection.deleteOne({ _id: result.insertedId });
    console.log('🗑️ Test document cleaned up');
    
  } catch (error) {
    console.error('❌ Connection failed!');
    console.error('Error details:', error.message);
    
    if (error.message.includes('ECONNREFUSED')) {
      console.log('\n💡 Troubleshooting tips:');
      console.log('1. Make sure MongoDB is running locally (if using local connection)');
      console.log('2. Check if MongoDB service is started');
      console.log('3. Verify the connection URI is correct');
    }
    
  } finally {
    // Close connection
    if (client) {
      await client.close();
      console.log('🔒 Connection closed');
    }
  }
}

// Run the test
if (require.main === module) {
  testConnection()
    .then(() => {
      console.log('\n✅ Connection test completed!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n❌ Connection test failed:', error);
      process.exit(1);
    });
}

module.exports = { testConnection };