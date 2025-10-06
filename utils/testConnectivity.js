// Quick test to check API connectivity
import { Platform } from 'react-native';

const testUrls = [
  'http://localhost:3000',
  'http://10.0.2.2:3000',  // Android emulator
  'http://192.168.56.1:3000', // Your computer's IP
];

export const testApiConnectivity = async () => {
  console.log('🧪 Testing API connectivity...');
  
  for (const url of testUrls) {
    try {
      console.log(`Testing: ${url}/api/health`);
      const response = await fetch(`${url}/api/health`, {
        method: 'GET',
        timeout: 5000,
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log(`✅ Success: ${url} - Response:`, data);
        return url; // Return the working URL
      } else {
        console.log(`❌ Failed: ${url} - Status: ${response.status}`);
      }
    } catch (error) {
      console.log(`❌ Error: ${url} - ${error.message}`);
    }
  }
  
  console.log('❌ No working API URL found');
  return null;
};

// Call this function when your app starts to find the right URL
export default testApiConnectivity;