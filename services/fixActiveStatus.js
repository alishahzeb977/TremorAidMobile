// Script to fix isActive field for all users
require('dotenv').config({ path: '../.env' });
const { MongoClient } = require('mongodb');

const uri = process.env.MONGODB_URI || 'mongodb+srv://shahzeb:shahzeb@cluster0.vmqwa8t.mongodb.net/tremoraiddb?retryWrites=true&w=majority&appName=Cluster0';
const dbName = process.env.DB_NAME || 'tremoraiddb';

async function fixActiveStatus() {
  const client = new MongoClient(uri);
  
  try {
    console.log('🔄 Connecting to MongoDB...');
    await client.connect();
    const db = client.db(dbName);
    const usersCollection = db.collection('users');

    // Find users where isActive is undefined or null
    const usersWithoutActive = await usersCollection.find({
      $or: [
        { isActive: { $exists: false } },
        { isActive: null },
        { isActive: undefined }
      ]
    }).toArray();

    console.log(`\n📊 Found ${usersWithoutActive.length} users without isActive field`);

    if (usersWithoutActive.length > 0) {
      console.log('\nUpdating users:');
      usersWithoutActive.forEach(user => {
        console.log(`  - ${user.email} (${user.userType})`);
      });

      // Update all users to have isActive: true
      const result = await usersCollection.updateMany(
        {
          $or: [
            { isActive: { $exists: false } },
            { isActive: null },
            { isActive: undefined }
          ]
        },
        {
          $set: {
            isActive: true,
            updatedAt: new Date()
          }
        }
      );

      console.log(`\n✅ Updated ${result.modifiedCount} users`);
    } else {
      console.log('✅ All users already have isActive field set');
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await client.close();
  }
}

fixActiveStatus();
