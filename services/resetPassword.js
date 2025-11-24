// Quick script to reset user passwords for testing
require('dotenv').config({ path: '../.env' });
const bcrypt = require('bcryptjs');
const { MongoClient } = require('mongodb');

const uri = process.env.MONGODB_URI || 'mongodb+srv://shahzeb:shahzeb@cluster0.vmqwa8t.mongodb.net/tremoraiddb?retryWrites=true&w=majority&appName=Cluster0';
const dbName = process.env.DB_NAME || 'tremoraiddb';

async function resetUserPassword(email, newPassword) {
  const client = new MongoClient(uri);
  
  try {
    console.log('🔄 Connecting to MongoDB...');
    await client.connect();
    const db = client.db(dbName);
    const usersCollection = db.collection('users');

    // Find user
    const user = await usersCollection.findOne({ email: email.toLowerCase() });
    if (!user) {
      console.log('❌ User not found:', email);
      return;
    }

    console.log('✅ User found:', {
      email: user.email,
      userType: user.userType,
      isActive: user.isActive
    });

    // Hash new password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(newPassword, saltRounds);

    // Update password and activate account
    await usersCollection.updateOne(
      { email: email.toLowerCase() },
      { 
        $set: { 
          password: hashedPassword,
          isActive: true,
          updatedAt: new Date()
        } 
      }
    );

    console.log('✅ Password reset successfully for:', email);
    console.log('📝 New password:', newPassword);

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await client.close();
  }
}

async function listUsers() {
  const client = new MongoClient(uri);
  
  try {
    console.log('🔄 Connecting to MongoDB...');
    await client.connect();
    const db = client.db(dbName);
    const usersCollection = db.collection('users');

    const users = await usersCollection.find({}).project({
      email: 1,
      fullName: 1,
      userType: 1,
      isActive: 1,
      reporterStatus: 1
    }).toArray();

    console.log('\n📋 Users in database:');
    console.log('═══════════════════════════════════════════════════════════════');
    users.forEach(user => {
      console.log(`Email: ${user.email}`);
      console.log(`Name: ${user.fullName}`);
      console.log(`Type: ${user.userType}`);
      console.log(`Active: ${user.isActive}`);
      if (user.reporterStatus) console.log(`Reporter Status: ${user.reporterStatus}`);
      console.log('───────────────────────────────────────────────────────────────');
    });

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await client.close();
  }
}

// Main execution
const args = process.argv.slice(2);

if (args[0] === 'list') {
  listUsers();
} else if (args[0] === 'reset' && args[1] && args[2]) {
  const email = args[1];
  const password = args[2];
  resetUserPassword(email, password);
} else {
  console.log('Usage:');
  console.log('  node resetPassword.js list                          - List all users');
  console.log('  node resetPassword.js reset <email> <password>      - Reset password for user');
  console.log('\nExamples:');
  console.log('  node resetPassword.js list');
  console.log('  node resetPassword.js reset jamshed123@gmail.com password123');
}
