// Basic MongoDB connection setup using the official driver
require('dotenv').config({ path: '../.env' });
const { MongoClient } = require('mongodb');

const uri = process.env.MONGODB_URI || 'mongodb+srv://shahzeb:shahzeb@cluster0.vmqwa8t.mongodb.net/tremoraiddb?retryWrites=true&w=majority&appName=Cluster0';
const dbName = process.env.DB_NAME || 'tremoraiddb';

let client;
let db;

async function connectMongoDB() {
  if (!client) {
    client = new MongoClient(uri, { useNewUrlParser: true, useUnifiedTopology: true });
    await client.connect();
    db = client.db(dbName);
    console.log('Connected to MongoDB');
  }
  return db;
}

async function closeMongoDB() {
  if (client) {
    await client.close();
    client = null;
    db = null;
    console.log('MongoDB connection closed');
  }
}

// Get database instance
function getDB() {
  if (!db) {
    throw new Error('Database not connected. Call connectMongoDB() first.');
  }
  return db;
}

// Generic function to insert a document into a collection
async function insertDocument(collectionName, document) {
  try {
    const database = getDB();
    const collection = database.collection(collectionName);
    const result = await collection.insertOne(document);
    console.log(`Document inserted with id: ${result.insertedId}`);
    return result;
  } catch (error) {
    console.error('Error inserting document:', error);
    throw error;
  }
}

// Generic function to find documents in a collection
async function findDocuments(collectionName, query = {}, options = {}) {
  try {
    const database = getDB();
    const collection = database.collection(collectionName);
    const documents = await collection.find(query, options).toArray();
    return documents;
  } catch (error) {
    console.error('Error finding documents:', error);
    throw error;
  }
}

// Generic function to find a single document
async function findDocument(collectionName, query) {
  try {
    const database = getDB();
    const collection = database.collection(collectionName);
    const document = await collection.findOne(query);
    return document;
  } catch (error) {
    console.error('Error finding document:', error);
    throw error;
  }
}

// Generic function to update a document
async function updateDocument(collectionName, query, update, options = {}) {
  try {
    const database = getDB();
    const collection = database.collection(collectionName);
    const result = await collection.updateOne(query, { $set: update }, options);
    console.log(`${result.matchedCount} document(s) matched, ${result.modifiedCount} document(s) updated`);
    return result;
  } catch (error) {
    console.error('Error updating document:', error);
    throw error;
  }
}

// Generic function to delete a document
async function deleteDocument(collectionName, query) {
  try {
    const database = getDB();
    const collection = database.collection(collectionName);
    const result = await collection.deleteOne(query);
    console.log(`${result.deletedCount} document(s) deleted`);
    return result;
  } catch (error) {
    console.error('Error deleting document:', error);
    throw error;
  }
}

// Function to count documents in a collection
async function countDocuments(collectionName, query = {}) {
  try {
    const database = getDB();
    const collection = database.collection(collectionName);
    const count = await collection.countDocuments(query);
    return count;
  } catch (error) {
    console.error('Error counting documents:', error);
    throw error;
  }
}

module.exports = {
  connectMongoDB,
  closeMongoDB,
  getDB,
  insertDocument,
  findDocuments,
  findDocument,
  updateDocument,
  deleteDocument,
  countDocuments,
};
