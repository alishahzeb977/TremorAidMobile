const { MongoClient } = require('mongodb');
require('dotenv').config();

async function debugTest() {
    const client = new MongoClient(process.env.MONGODB_URI);
    
    try {
        console.log('Connecting to MongoDB...');
        await client.connect();
        console.log('✅ Connected to MongoDB Atlas');
        
        const db = client.db('tremoraiddb');
        const collection = db.collection('test');
        
        console.log('Inserting document...');
        const result = await collection.insertOne({
            message: 'Hello from TremorAid',
            timestamp: new Date(),
            type: 'test'
        });
        
        console.log('✅ Document inserted with ID:', result.insertedId);
        
        // Wait a moment and then verify the document was inserted
        console.log('Verifying insertion...');
        const found = await collection.findOne({ _id: result.insertedId });
        console.log('Found document:', found);
        
        // Count total documents
        const count = await collection.countDocuments();
        console.log('Total documents in collection:', count);
        
    } catch (error) {
        console.error('❌ Error:', error);
    } finally {
        await client.close();
        console.log('Connection closed');
    }
}

debugTest();