import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Cache keys
const EARTHQUAKE_CACHE_KEY = 'EARTHQUAKE_DATA_CACHE';
const EARTHQUAKE_CACHE_TIMESTAMP_KEY = 'EARTHQUAKE_DATA_CACHE_TIMESTAMP';

// Cache validity duration (in milliseconds)
const CACHE_VALID_DURATION = 24 * 60 * 60 * 1000; // 24 hours

// USGS Earthquake API endpoint
const USGS_API_URL = 'https://earthquake.usgs.gov/fdsnws/event/1/query';

/**
 * Fetch earthquake data for Pakistan from the last 30 days
 * @param {boolean} forceRefresh - Whether to force a refresh from API
 * @returns {Promise<Array>} - Array of earthquake data objects
 */
export const getAllEarthquakes = async (forceRefresh = false) => {
  try {
    // Check if we should use cached data
    if (!forceRefresh) {
      const cachedData = await getCachedEarthquakeData();
      if (cachedData) {
        console.log('Using cached earthquake data');
        return cachedData;
      }
    }

    // Calculate date 30 days ago
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const startDate = thirtyDaysAgo.toISOString().split('T')[0];
    
    // Current date
    const endDate = new Date().toISOString().split('T')[0];
    
    console.log(`Fetching earthquake data from ${startDate} to ${endDate}`);
    
    // Make the API request
    const response = await axios.get(USGS_API_URL, {
      params: {
        format: 'geojson',
        starttime: startDate,
        endtime: endDate,
        minmagnitude: 2.0, // Show earthquakes with magnitude 2.0+
        // Pakistan bounding box (approximate)
        minlatitude: 23.7,
        maxlatitude: 37.1,
        minlongitude: 60.9,
        maxlongitude: 77.1,
        // limit: 100
      }
    });
    
    // Transform the data to match our app's format
    const earthquakes = response.data.features.map(quake => ({
      id: quake.id,
      title: quake.properties.title,
      location: {
        latitude: quake.geometry.coordinates[1],
        longitude: quake.geometry.coordinates[0]
      },
      magnitude: quake.properties.mag,
      time: quake.properties.time,
      depth: quake.geometry.coordinates[2], // in km
      place: quake.properties.place,
      // Generate a color based on magnitude for our map markers
      color: getEarthquakeMarkerColor(quake.properties.mag),
    }));
    
    // Cache the data
    await cacheEarthquakeData(earthquakes);
    
    return earthquakes;
  } catch (error) {
    console.error('Error fetching earthquake data:', error);
    
    // Try to get cached data as fallback
    const cachedData = await getCachedEarthquakeData();
    if (cachedData) {
      console.log('Fallback to cached earthquake data due to error');
      return cachedData;
    }
    
    // If no cached data, return empty array
    return [];
  }
};

/**
 * Cache earthquake data in AsyncStorage
 * @param {Array} data - Earthquake data to cache
 */
const cacheEarthquakeData = async (data) => {
  try {
    // Save the data
    await AsyncStorage.setItem(EARTHQUAKE_CACHE_KEY, JSON.stringify(data));
    
    // Save current timestamp
    await AsyncStorage.setItem(
      EARTHQUAKE_CACHE_TIMESTAMP_KEY, 
      JSON.stringify(new Date().getTime())
    );
    
    console.log('Earthquake data cached successfully');
  } catch (error) {
    console.error('Error caching earthquake data:', error);
  }
};

/**
 * Get cached earthquake data if it's still valid
 * @returns {Promise<Array|null>} - Cached data or null if invalid/nonexistent
 */
const getCachedEarthquakeData = async () => {
  try {
    // Get timestamp first to check validity
    const timestampStr = await AsyncStorage.getItem(EARTHQUAKE_CACHE_TIMESTAMP_KEY);
    
    if (!timestampStr) {
      console.log('No cached timestamp found');
      return null;
    }
    
    const timestamp = JSON.parse(timestampStr);
    const now = new Date().getTime();
    
    // Check if cache is still valid
    if (now - timestamp > CACHE_VALID_DURATION) {
      console.log('Cached earthquake data expired');
      return null;
    }
    
    // Get the cached data
    const cachedDataStr = await AsyncStorage.getItem(EARTHQUAKE_CACHE_KEY);
    
    if (!cachedDataStr) {
      console.log('No cached earthquake data found');
      return null;
    }
    
    return JSON.parse(cachedDataStr);
  } catch (error) {
    console.error('Error retrieving cached earthquake data:', error);
    return null;
  }
};

/**
 * Get color based on earthquake magnitude
 * @param {number} magnitude - Earthquake magnitude
 * @returns {string} - Color hex code
 */
export const getEarthquakeMarkerColor = (magnitude) => {
  if (magnitude >= 6.0) return '#C62828'; // Deep red
  if (magnitude >= 5.0) return '#F44336'; // Red
  if (magnitude >= 4.0) return '#FF5722'; // Deep orange
  if (magnitude >= 3.0) return '#FF9800'; // Orange
  return '#FFC107'; // Amber for smaller quakes
};