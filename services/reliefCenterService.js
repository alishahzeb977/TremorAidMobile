import API_CONFIG from '../config/api';

/**
 * Fetch all active relief centers from the database
 * @returns {Promise<Array>} Array of relief center objects
 */
export const getAllReliefCenters = async () => {
  try {
    console.log('🌐 Calling API:', `${API_CONFIG.BASE_URL}/api/relief-centers`);
    const response = await fetch(`${API_CONFIG.BASE_URL}/api/relief-centers`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    console.log('📡 Response status:', response.status);
    const data = await response.json();
    console.log('📦 Response data:', data);

    if (!response.ok) {
      throw new Error(data.message || 'Failed to fetch relief centers');
    }

    console.log(`✅ Relief centers service returning ${data.data?.length || 0} centers`);
    return data.data || [];
  } catch (error) {
    console.error('❌ Error in getAllReliefCenters:', error);
    throw error;
  }
};

/**
 * Fetch relief center details by ID
 * @param {string} centerId - Relief center ID
 * @returns {Promise<Object>} Relief center object
 */
export const getReliefCenterById = async (centerId) => {
  try {
    const response = await fetch(`${API_CONFIG.BASE_URL}/api/relief-centers/${centerId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to fetch relief center');
    }

    return data.data;
  } catch (error) {
    console.error('Error fetching relief center:', error);
    throw error;
  }
};
