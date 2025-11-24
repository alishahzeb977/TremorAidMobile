// Quick test script to verify relief centers endpoint
const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://shahzeb:shahzeb@cluster0.vmqwa8t.mongodb.net/tremoraiddb?retryWrites=true&w=majority&appName=Cluster0';

async function testReliefCenters() {
  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('✅ Connected to MongoDB');

    const db = mongoose.connection.db;
    const reliefCentersCollection = db.collection('reliefcenters');

    console.log('\n📍 Fetching relief centers...');
    const centers = await reliefCentersCollection.find({status: 'active'}).toArray();
    
    console.log(`\n✅ Found ${centers.length} active relief centers`);
    
    if (centers.length > 0) {
      console.log('\n📦 First relief center:');
      console.log(JSON.stringify(centers[0], null, 2));
      
      console.log('\n📍 Location structure:');
      console.log(JSON.stringify(centers[0].location, null, 2));
      
      console.log('\n📦 Inventory structure:');
      console.log(JSON.stringify(centers[0].inventory, null, 2));
    } else {
      console.log('\n⚠️ No active relief centers found in database');
      console.log('Checking all relief centers (including inactive)...');
      const allCenters = await reliefCentersCollection.find({}).toArray();
      console.log(`Found ${allCenters.length} total relief centers`);
      if (allCenters.length > 0) {
        console.log('First center:', JSON.stringify(allCenters[0], null, 2));
      }
    }

    await mongoose.connection.close();
    console.log('\n✅ Test complete');
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

testReliefCenters();
