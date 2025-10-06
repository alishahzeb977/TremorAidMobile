// Quick test script to verify server endpoints
const fetch = require('node-fetch');

async function testServer() {
  const testUrls = [
    'http://localhost:3000/api/health',
    'http://127.0.0.1:3000/api/health',
    'http://192.168.56.1:3000/api/health'
  ];

  console.log('🧪 Testing server endpoints...\n');

  for (const url of testUrls) {
    try {
      console.log(`🔗 Testing: ${url}`);
      const response = await fetch(url, { 
        method: 'GET',
        timeout: 3000 
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log(`✅ SUCCESS: ${url}`);
        console.log(`📊 Response:`, data);
        console.log(''); // Empty line
      } else {
        console.log(`❌ FAILED: ${url} - Status: ${response.status}`);
        console.log(''); // Empty line
      }
    } catch (error) {
      console.log(`❌ ERROR: ${url} - ${error.message}`);
      console.log(''); // Empty line
    }
  }

  // Test deletion endpoint with a fake publicId
  console.log('🗑️ Testing deletion endpoint...');
  try {
    const deleteUrl = 'http://localhost:3000/api/cloudinary/delete/test_public_id';
    const response = await fetch(deleteUrl, { 
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' }
    });
    
    const data = await response.json();
    console.log(`📤 Delete endpoint response (${response.status}):`, data);
  } catch (error) {
    console.log(`❌ Delete endpoint error:`, error.message);
  }
}

testServer();