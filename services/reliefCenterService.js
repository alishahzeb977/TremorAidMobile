import API_CONFIG from '../config/api';

/**
 * Fetch all active relief centers from the database
 * @returns {Promise<Array>} Array of relief center objects
 */
export const getAllReliefCenters = async () => {
  try {
    const response = await fetch(`${API_CONFIG.BASE_URL}/api/relief-centers`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to fetch relief centers');
    }

    return data.data || [];
  } catch (error) {
    console.error('Error fetching relief centers:', error);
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
