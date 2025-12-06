// API Configuration for TremorAid
import { Platform } from 'react-native';

// Get your computer's IP address
// On Windows: ipconfig
// On Mac/Linux: ifconfig
// Or use your Metro bundler URL (it usually shows the IP when you start expo)
const API_CONFIG = {
  BASE_URL: 'http://192.168.18.145:3000',
  ENDPOINTS: {
    REGISTER: '/api/auth/register',
    LOGIN: '/api/auth/login',
    PROFILE: '/api/auth/profile'
  }
};

export const getApiUrl = (endpoint) => {
  const url = `${API_CONFIG.BASE_URL}${endpoint}`;
  console.log('🌐 API Call:', url);
  return url;
};

export default API_CONFIG;
