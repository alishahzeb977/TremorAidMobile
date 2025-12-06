import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Image, Alert } from 'react-native';
import { Text, Card, Title, Paragraph, Button, TextInput, Divider, Chip, List, ActivityIndicator, useTheme, Modal } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import * as Location from 'expo-location';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import { getStatusBarHeight } from '../components/StatusBarComponent';
import { getAllEarthquakes, getAftershockPrediction, getAftershockPredictionsForAll } from '../services/earthquakeService';

const AftershockProbabilityScreen = ({ navigation }) => {
  const theme = useTheme();
  const [location, setLocation] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [searchResults, setSearchResults] = useState(null);
  const [filterRisk, setFilterRisk] = useState(null); // 'High', 'Moderate', 'Low', or null (all)
  const [sharingPDF, setSharingPDF] = useState(false);
  
  // Real data states
  const [earthquakes, setEarthquakes] = useState([]);
  const [affectedAreas, setAffectedAreas] = useState([]);
  const [recentSeismicActivity, setRecentSeismicActivity] = useState([]);
  const [currentLocationRisk, setCurrentLocationRisk] = useState(null);
  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState(null);
  
  // Modal state for earthquake details
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [detailsModalVisible, setDetailsModalVisible] = useState(false);
  
  // Debounce reference for search
  const searchTimeoutRef = useRef(null);
  
  // Load real earthquake data
  const loadEarthquakeData = async () => {
    try {
      setDataLoading(true);
      setDataError(null);
      
      console.log('Loading earthquake data...');
      const earthquakeData = await getAllEarthquakes();
      
      if (earthquakeData && earthquakeData.length > 0) {
        console.log(`Loaded ${earthquakeData.length} earthquakes`);
        setEarthquakes(earthquakeData);
        
        // Get predictions for all earthquakes
        console.log('Getting aftershock predictions...');
        const earthquakesWithPredictions = await getAftershockPredictionsForAll(earthquakeData);
        setEarthquakes(earthquakesWithPredictions);

        // Process recent seismic activity (last 5 most recent earthquakes)
        const recentActivity = earthquakesWithPredictions
          .sort((a, b) => b.time - a.time) // Sort by time descending
          .slice(0, 5)
          .map(quake => ({
            id: quake.id,
            magnitude: quake.magnitude,
            depth: `${quake.depth.toFixed(1)} km`,
            location: quake.place || 'Unknown location',
            timestamp: new Date(quake.time).toLocaleString(),
            probability: quake.probability,
            risk_level: quake.risk_level
          }));
        
        setRecentSeismicActivity(recentActivity);
        
        // Process affected areas (group by general regions and calculate average risk)
        const regionGroups = {};
        earthquakesWithPredictions.forEach(quake => {
          const place = quake.place || 'Unknown';
          // Extract main location name (simplified)
          const mainLocation = place.split(',')[0] || place;
          
          if (!regionGroups[mainLocation]) {
            regionGroups[mainLocation] = {
              earthquakes: [],
              totalRisk: 0,
              highRiskCount: 0,
              lastActivity: 0
            };
          }
          
          regionGroups[mainLocation].earthquakes.push(quake);
          regionGroups[mainLocation].totalRisk += (quake.probability || 0);
          if (quake.risk_level === 'High') regionGroups[mainLocation].highRiskCount++;
          if (quake.time > regionGroups[mainLocation].lastActivity) {
            regionGroups[mainLocation].lastActivity = quake.time;
          }
        });
        
        // Convert to affected areas format
        const processedAreas = Object.entries(regionGroups)
          .map(([name, data], index) => {
            const avgRisk = data.totalRisk / data.earthquakes.length;
            let riskLevel = 'Low';
            if (avgRisk > 0.7 || data.highRiskCount > 0) riskLevel = 'High';
            else if (avgRisk > 0.4) riskLevel = 'Moderate';
            
            const lastActivityTime = data.lastActivity;
            const timeDiff = Date.now() - lastActivityTime;
            const hours = Math.floor(timeDiff / (1000 * 60 * 60));
            const lastActivity = hours < 1 ? 'Less than 1 hour ago' : 
                               hours < 24 ? `${hours} hours ago` : 
                               `${Math.floor(hours / 24)} days ago`;
            
            return {
              id: String(index + 1),
              name: name,
              riskLevel: riskLevel,
              lastActivity: lastActivity,
              latitude: data.earthquakes[0].location.latitude,
              longitude: data.earthquakes[0].location.longitude,
              earthquakeCount: data.earthquakes.length,
              averageRisk: avgRisk
            };
          })
          .sort((a, b) => b.averageRisk - a.averageRisk) // Sort by risk level
          .slice(0, 10); // Limit to top 10 areas
        
        setAffectedAreas(processedAreas);
        
        console.log('Data processing completed successfully');
      } else {
        console.log('No earthquake data available');
        setRecentSeismicActivity([]);
        setAffectedAreas([]);
      }
    } catch (error) {
      console.error('Error loading earthquake data:', error);
      setDataError('Failed to load earthquake data. Please try again.');
      // Set fallback empty data
      setRecentSeismicActivity([]);
      setAffectedAreas([]);
    } finally {
      setDataLoading(false);
    }
  };
  
  // Get user location and load earthquake data
  useEffect(() => {
    const initializeData = async () => {
      try {
        // Load earthquake data first and wait for it to complete
        await loadEarthquakeData();
        
        // Get user location
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          console.log('Permission to access location was denied');
          return;
        }

        let loc = await Location.getCurrentPositionAsync({});
        setLocation(loc.coords);
        
      } catch (error) {
        console.error('Error getting location:', error);
      }
    };
    
    initializeData();
  }, []);

  // Calculate location risk when both location and earthquakes with predictions are available
  useEffect(() => {
    if (location && earthquakes && earthquakes.length > 0 && !dataLoading) {
      console.log('Calculating location risk with loaded earthquake data...');
      calculateCurrentLocationRisk(location);
    }
  }, [location, earthquakes, dataLoading]);

  // Calculate risk for current location based on real nearby earthquakes
  const calculateCurrentLocationRisk = async (coords) => {
    try {
      console.log('Calculating current location risk based on real earthquake data...');
      
      if (!earthquakes || earthquakes.length === 0) {
        console.log('No earthquake data available for risk calculation');
        setCurrentLocationRisk({
          probability: 0.2,
          riskLevel: 'Low',
          lastUpdated: new Date().toLocaleString(),
          source: 'No earthquake data available'
        });
        return;
      }

      // Define base radius (in km) - you can adjust this value
      
      const searchRadius = 100; // 100km search radius
      
      console.log(`Searching for earthquakes within ${searchRadius}km of current location`);
      
      // Find earthquakes within the search radius
      const nearbyEarthquakes = earthquakes.filter(quake => {
        const distance = calculateDistance(
          coords.latitude, coords.longitude,
          quake.location.latitude, quake.location.longitude
        );
        return distance <= searchRadius;
      });

      console.log(`Found ${nearbyEarthquakes.length} earthquakes within radius`);

      if (nearbyEarthquakes.length === 0) {
        // No nearby earthquakes found
        setCurrentLocationRisk({
          probability: 0.1,
          riskLevel: 'Low',
          lastUpdated: new Date().toLocaleString(),
          source: `No earthquakes within ${searchRadius}km`
        });
        return;
      }

      // Find the closest earthquake with the highest risk/impact
      let selectedEarthquake = null;
      let highestImpact = 0;

      nearbyEarthquakes.forEach(quake => {
        const distance = calculateDistance(
          coords.latitude, coords.longitude,
          quake.location.latitude, quake.location.longitude
        );
        
        // Debug logging
        console.log(`Earthquake: ${quake.place}, Distance: ${distance.toFixed(1)}km, Magnitude: ${quake.magnitude}, Probability: ${quake.probability}, Risk: ${quake.risk_level}`);
        
        // Calculate impact score based on magnitude, probability, and inverse distance
        // Higher magnitude, higher probability, and closer distance = higher impact
        const distanceWeight = Math.max(0.1, 1 - (distance / searchRadius)); // Closer = higher weight
        const magnitudeWeight = quake.magnitude / 10; // Normalize magnitude
        const probabilityWeight = quake.probability || 0.3; // Use ML prediction if available
        
        const impact = (magnitudeWeight * probabilityWeight * distanceWeight);
        
        console.log(`  - Impact calculation: magnitude=${magnitudeWeight.toFixed(3)}, probability=${probabilityWeight.toFixed(3)}, distance=${distanceWeight.toFixed(3)}, impact=${impact.toFixed(3)}`);
        
        if (impact > highestImpact) {
          highestImpact = impact;
          selectedEarthquake = {
            ...quake,
            distance: distance,
            impact: impact
          };
        }
      });

      if (selectedEarthquake) {
        // Use the probability and risk level from the selected earthquake
        const earthquake = selectedEarthquake;
        let finalProbability = earthquake.probability || 0.3;
        let finalRiskLevel = earthquake.risk_level || 'Unknown';

        // If we don't have ML prediction for this earthquake, calculate based on nearby average
        if (!earthquake.probability || earthquake.risk_level === 'Unknown') {
          console.log('Using fallback calculation for earthquake without ML prediction');
          const avgProbability = nearbyEarthquakes
            .filter(q => q.probability)
            .reduce((sum, q) => sum + q.probability, 0) / 
            Math.max(1, nearbyEarthquakes.filter(q => q.probability).length);
          
          finalProbability = avgProbability || 0.3;
          
          // Apply distance decay factor - closer earthquakes have more impact
          const distanceFactor = Math.max(0.3, 1 - (earthquake.distance / searchRadius));
          finalProbability *= distanceFactor;
          
          // Determine risk level
          if (finalProbability > 0.7) finalRiskLevel = 'High';
          else if (finalProbability > 0.4) finalRiskLevel = 'Moderate';
          else finalRiskLevel = 'Low';
        }

        console.log(`Selected earthquake: ${earthquake.place} (${earthquake.distance.toFixed(1)}km away, magnitude ${earthquake.magnitude})`);
        console.log(`Risk level: ${finalRiskLevel}, Probability: ${(finalProbability * 100).toFixed(1)}%`);

        setCurrentLocationRisk({
          probability: finalProbability,
          riskLevel: finalRiskLevel,
          lastUpdated: new Date().toLocaleString(),
          source: `Based on ${earthquake.place} (${earthquake.distance.toFixed(1)}km away)`,
          sourceEarthquake: {
            location: earthquake.place,
            distance: earthquake.distance.toFixed(1),
            magnitude: earthquake.magnitude,
            time: new Date(earthquake.time).toLocaleDateString()
          }
        });
      } else {
        // Fallback to average of nearby earthquakes
        console.log('Using average calculation from nearby earthquakes');
        const nearbyRisk = calculateNearbyRisk(coords);
        setCurrentLocationRisk({
          ...nearbyRisk,
          source: `Average of ${nearbyEarthquakes.length} nearby earthquakes`
        });
      }

    } catch (error) {
      console.error('Error calculating current location risk:', error);
      // Set default moderate risk
      setCurrentLocationRisk({
        probability: 0.5,
        riskLevel: 'Moderate',
        lastUpdated: new Date().toLocaleString(),
        source: 'Error in calculation - using default'
      });
    }
  };

  // Calculate risk based on nearby earthquakes
  const calculateNearbyRisk = (coords) => {
    if (!earthquakes || earthquakes.length === 0) {
      return {
        probability: 0.3,
        riskLevel: 'Low',
        lastUpdated: new Date().toLocaleString()
      };
    }

    // Find earthquakes within 100km radius
    const nearbyQuakes = earthquakes.filter(quake => {
      const distance = calculateDistance(
        coords.latitude, coords.longitude,
        quake.location.latitude, quake.location.longitude
      );
      return distance <= 100; // 100km radius
    });

    if (nearbyQuakes.length === 0) {
      return {
        probability: 0.2,
        riskLevel: 'Low',
        lastUpdated: new Date().toLocaleString()
      };
    }

    // Calculate average probability from nearby earthquakes
    const avgProbability = nearbyQuakes.reduce((sum, quake) => 
      sum + (quake.probability || 0.3), 0) / nearbyQuakes.length;

    let riskLevel = 'Low';
    if (avgProbability > 0.7) riskLevel = 'High';
    else if (avgProbability > 0.4) riskLevel = 'Moderate';

    return {
      probability: avgProbability,
      riskLevel: riskLevel,
      lastUpdated: new Date().toLocaleString()
    };
  };

  // Calculate distance between two coordinates (Haversine formula)
  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c; // Distance in km
  };
  
  // Handle search for a location using real earthquake data
  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    
    setLoading(true);
    
    try {
      // Enhanced geocoding function with comprehensive Pakistani location database
      const geocodeLocation = async (locationName) => {
        try {
          console.log(`Geocoding location: ${locationName}`);
          const encodedLocation = encodeURIComponent(locationName);
          
          // Try Nominatim first with Pakistan-specific search
          try {
            const response = await fetch(
              `https://nominatim.openstreetmap.org/search?format=json&q=${encodedLocation}&limit=3&countrycodes=pk&addressdetails=1`,
              {
                headers: {
                  'User-Agent': 'TremorAid-App/1.0 (earthquake risk assessment app)',
                },
              }
            );
            
            if (response.ok) {
              const data = await response.json();
              
              if (data && data.length > 0) {
                // Find the best match based on location name
                const queryLower = locationName.toLowerCase().trim();
                
                for (const result of data) {
                  const displayName = result.display_name.toLowerCase();
                  const name = result.name ? result.name.toLowerCase() : '';
                  
                  // Check if this result is a good match
                  if (name.includes(queryLower) || queryLower.includes(name) || 
                      displayName.includes(queryLower)) {
                    const coords = {
                      latitude: parseFloat(result.lat),
                      longitude: parseFloat(result.lon)
                    };
                    console.log(`Geocoded "${locationName}" with Nominatim:`, coords);
                    console.log(`Matched result: ${result.display_name}`);
                    return coords;
                  }
                }
                
                // If no good match found, use the first result
                const result = data[0];
                const coords = {
                  latitude: parseFloat(result.lat),
                  longitude: parseFloat(result.lon)
                };
                console.log(`Using first Nominatim result for "${locationName}":`, coords);
                return coords;
              }
            } else {
              console.log(`Nominatim failed with status: ${response.status}`);
            }
          } catch (nominatimError) {
            console.log('Nominatim geocoding failed:', nominatimError.message);
          }
          
          // Comprehensive fallback location database for Pakistani locations
          const locationMap = {
            // Major cities
            'islamabad': { latitude: 33.6844, longitude: 73.0479 },
            'karachi': { latitude: 24.8607, longitude: 67.0011 },
            'lahore': { latitude: 31.5204, longitude: 74.3587 },
            'peshawar': { latitude: 34.0151, longitude: 71.5249 },
            'quetta': { latitude: 30.1798, longitude: 66.9750 },
            'rawalpindi': { latitude: 33.5651, longitude: 73.0169 },
            'faisalabad': { latitude: 31.4504, longitude: 73.1350 },
            'multan': { latitude: 30.1575, longitude: 71.5249 },
            'hyderabad': { latitude: 25.3960, longitude: 68.3578 },
            'gujranwala': { latitude: 32.1877, longitude: 74.1945 },
            
            // More cities
            'sialkot': { latitude: 32.4945, longitude: 74.5229 },
            'bahawalpur': { latitude: 29.4013, longitude: 71.6830 },
            'sargodha': { latitude: 32.0836, longitude: 72.6711 },
            'sukkur': { latitude: 27.7057, longitude: 68.8574 },
            'larkana': { latitude: 27.5590, longitude: 68.2123 },
            'sheikhupura': { latitude: 31.7167, longitude: 73.9667 },
            'jhang': { latitude: 31.2681, longitude: 72.3317 },
            'rahim yar khan': { latitude: 28.4212, longitude: 70.2989 },
            'gujrat': { latitude: 32.5740, longitude: 74.0728 },
            'kasur': { latitude: 31.1156, longitude: 74.4502 },
            'mardan': { latitude: 34.1958, longitude: 72.0408 },
            'mingora': { latitude: 34.7817, longitude: 72.3622 },
            'nawabshah': { latitude: 26.2442, longitude: 68.4100 },
            'chiniot': { latitude: 31.7200, longitude: 72.9800 },
            'kamoke': { latitude: 31.9740, longitude: 74.2198 },
            'sadiqabad': { latitude: 28.3089, longitude: 70.1261 },
            'burewala': { latitude: 30.1644, longitude: 72.6581 },
            'jacobabad': { latitude: 28.2820, longitude: 68.4375 },
            'muzaffargarh': { latitude: 30.0704, longitude: 71.1928 },
            'muridke': { latitude: 31.8000, longitude: 74.2597 },
            'pakpattan': { latitude: 30.3436, longitude: 73.3911 },
            'abbottabad': { latitude: 34.1463, longitude: 73.2112 },
            'turbat': { latitude: 25.9923, longitude: 63.0445 },
            'dadu': { latitude: 26.7290, longitude: 67.7790 },
            'khairpur': { latitude: 27.5295, longitude: 68.7590 },
            'kohat': { latitude: 33.5889, longitude: 71.4429 },
            'bannu': { latitude: 32.9889, longitude: 70.6011 },
            
            // Additional cities and towns
            'mirpur': { latitude: 33.1507, longitude: 73.7516 },
            'muzaffarabad': { latitude: 34.3720, longitude: 73.4713 },
            'gilgit': { latitude: 35.9200, longitude: 74.3100 },
            'skardu': { latitude: 35.2971, longitude: 75.6333 },
            'chitral': { latitude: 35.8518, longitude: 71.7865 },
            'swat': { latitude: 35.2227, longitude: 72.4258 },
            'attock': { latitude: 33.7676, longitude: 72.3562 },
            'jhelum': { latitude: 32.9425, longitude: 73.7257 },
            'chakwal': { latitude: 32.9328, longitude: 72.8630 },
            'mianwali': { latitude: 32.5837, longitude: 71.5249 },
            'bhakkar': { latitude: 31.6290, longitude: 71.0689 },
            'layyah': { latitude: 30.9691, longitude: 70.9428 },
            'toba tek singh': { latitude: 31.1448, longitude: 72.4851 },
            'okara': { latitude: 30.8081, longitude: 73.4534 },
            'sahiwal': { latitude: 30.6682, longitude: 73.1114 },
            'vehari': { latitude: 30.0324, longitude: 72.3496 },
            'pakpattan': { latitude: 30.3436, longitude: 73.3911 },
            'khanewal': { latitude: 30.3017, longitude: 71.9324 },
            'lodhran': { latitude: 29.5387, longitude: 71.6344 },
            'rajanpur': { latitude: 29.1044, longitude: 70.3301 },
            'dera ghazi khan': { latitude: 30.0561, longitude: 70.6403 },
            'bhawalnagar': { latitude: 29.9901, longitude: 73.2515 },
            'rahimyar khan': { latitude: 28.4212, longitude: 70.2989 },
            'mandi bahauddin': { latitude: 32.5861, longitude: 73.4917 },
            'hafizabad': { latitude: 32.0707, longitude: 73.6830 },
            'narowal': { latitude: 32.1023, longitude: 74.8729 },
            'gujranwala': { latitude: 32.1877, longitude: 74.1945 },
            'mandi bahauddin': { latitude: 32.5861, longitude: 73.4917 },
            
            // Sindh cities
            'thatta': { latitude: 24.7461, longitude: 67.9242 },
            'badin': { latitude: 24.6550, longitude: 68.8378 },
            'tando allahyar': { latitude: 25.4602, longitude: 68.7194 },
            'tando muhammad khan': { latitude: 25.1244, longitude: 68.5358 },
            'matiari': { latitude: 25.5975, longitude: 68.4469 },
            'jamshoro': { latitude: 25.4304, longitude: 68.2767 },
            'kotri': { latitude: 25.3669, longitude: 68.3056 },
            'shikarpur': { latitude: 27.9506, longitude: 68.6394 },
            'kashmore': { latitude: 28.4331, longitude: 69.5958 },
            'ghotki': { latitude: 28.0050, longitude: 69.3169 },
            'sukkur': { latitude: 27.7057, longitude: 68.8574 },
            'khairpur': { latitude: 27.5295, longitude: 68.7590 },
            'naushahro feroze': { latitude: 26.8208, longitude: 68.1278 },
            'sanghar': { latitude: 26.0486, longitude: 68.9486 },
            'mirpur khas': { latitude: 25.5178, longitude: 69.0142 },
            'umerkot': { latitude: 25.3549, longitude: 69.7378 },
            'tharparkar': { latitude: 24.8747, longitude: 70.2403 },
            
            // Balochistan cities
            'gwadar': { latitude: 25.1216, longitude: 62.3254 },
            'pasni': { latitude: 25.2631, longitude: 63.4711 },
            'ormara': { latitude: 25.2089, longitude: 64.6361 },
            'lasbela': { latitude: 25.2058, longitude: 66.1497 },
            'hub': { latitude: 25.0925, longitude: 66.6256 },
            'kalat': { latitude: 29.0297, longitude: 66.5897 },
            'mastung': { latitude: 29.7997, longitude: 66.8453 },
            'sibi': { latitude: 29.5430, longitude: 67.8769 },
            'dera bugti': { latitude: 29.0361, longitude: 69.1550 },
            'kohlu': { latitude: 29.8989, longitude: 69.2553 },
            'loralai': { latitude: 30.3704, longitude: 68.5958 },
            'ziarat': { latitude: 30.3819, longitude: 67.7261 },
            'pishin': { latitude: 30.5825, longitude: 66.9942 },
            'chaman': { latitude: 30.9236, longitude: 66.4506 },
            'zhob': { latitude: 31.3417, longitude: 69.4492 },
            'waziristan': { latitude: 32.7594, longitude: 69.4078 },
            
            // KPK cities and regions
            'dir': { latitude: 35.1983, longitude: 71.9478 },
            'chitral': { latitude: 35.8518, longitude: 71.7865 },
            'kuram': { latitude: 33.7694, longitude: 70.0822 },
            'parachinar': { latitude: 33.9006, longitude: 70.1000 },
            'waziristan': { latitude: 32.7594, longitude: 69.4078 },
            'miranshah': { latitude: 33.0042, longitude: 70.0650 },
            'wana': { latitude: 32.2997, longitude: 69.5708 },
            'lakki marwat': { latitude: 32.6078, longitude: 70.9133 },
            'karak': { latitude: 33.1142, longitude: 71.0944 },
            'hangu': { latitude: 33.5319, longitude: 71.0586 },
            'kurram': { latitude: 33.7694, longitude: 70.0822 },
            'orakzai': { latitude: 33.7500, longitude: 70.7500 },
            'khyber': { latitude: 34.0667, longitude: 71.1667 },
            'mohmand': { latitude: 34.2833, longitude: 71.4167 },
            'bajaur': { latitude: 34.5167, longitude: 71.0000 },
            
            // Alternative spellings and common variations
            'pindi': { latitude: 33.5651, longitude: 73.0169 }, // Rawalpindi
            'isb': { latitude: 33.6844, longitude: 73.0479 }, // Islamabad
            'khi': { latitude: 24.8607, longitude: 67.0011 }, // Karachi
            'lhr': { latitude: 31.5204, longitude: 74.3587 }, // Lahore
            'pesh': { latitude: 34.0151, longitude: 71.5249 }, // Peshawar
          };
          
          const queryLower = locationName.toLowerCase().trim();
          
          // Try exact match first
          if (locationMap[queryLower]) {
            console.log(`Found exact fallback match for: ${queryLower}`);
            return locationMap[queryLower];
          }
          
          // Try partial match with better scoring
          let bestMatch = null;
          let bestScore = 0;
          
          for (const [key, coords] of Object.entries(locationMap)) {
            let score = 0;
            
            // Exact substring match gets high score
            if (key.includes(queryLower)) {
              score = queryLower.length / key.length; // Longer matches get higher score
            } else if (queryLower.includes(key)) {
              score = key.length / queryLower.length;
            }
            
            // Check word boundary matches (e.g., "rahim" matches "rahim yar khan")
            const keyWords = key.split(' ');
            const queryWords = queryLower.split(' ');
            
            for (const queryWord of queryWords) {
              for (const keyWord of keyWords) {
                if (keyWord.startsWith(queryWord) && queryWord.length >= 3) {
                  score += 0.8;
                } else if (keyWord.includes(queryWord) && queryWord.length >= 3) {
                  score += 0.5;
                }
              }
            }
            
            if (score > bestScore) {
              bestScore = score;
              bestMatch = { key, coords };
            }
          }
          
          if (bestMatch && bestScore > 0.3) { // Minimum threshold for match quality
            console.log(`Found smart fallback match: ${queryLower} -> ${bestMatch.key} (score: ${bestScore.toFixed(2)})`);
            return bestMatch.coords;
          }
          
          console.log(`No geocoding results found for: ${locationName}`);
          return null;
          
        } catch (error) {
          console.error('Geocoding error:', error);
          return null;
        }
      };

      // Try to get coordinates for the search query
      let searchCoords = null;
      
      // First, try to parse if user entered coordinates directly (format: lat,lng or lat, lng)
      const coordPattern = /(-?\d+\.?\d*)\s*,\s*(-?\d+\.?\d*)/;
      const coordMatch = searchQuery.match(coordPattern);
      
      if (coordMatch) {
        searchCoords = {
          latitude: parseFloat(coordMatch[1]),
          longitude: parseFloat(coordMatch[2])
        };
        console.log(`Using parsed coordinates: ${searchCoords.latitude}, ${searchCoords.longitude}`);
      } else {
        // Try geocoding the location name
        searchCoords = await geocodeLocation(searchQuery);
        
        if (!searchCoords) {
          // If geocoding fails, show an error message with suggestions
          Alert.alert(
            'Location Not Found',
            `Could not find "${searchQuery}".\n\n• Check spelling (e.g., "Lahore", not "Lahor")\n• Use major city names (Islamabad, Karachi, Lahore)\n• Try English spelling if possible\n• Search for nearby major cities instead\n• Examples: "Islamabad", "Rawalpindi", "Multan"\n• Enter coordinates directly: "33.6844, 73.0479"`,
            [{ text: 'OK' }]
          );
          
          setSearchResults({
            location: searchQuery,
            coordinates: null,
            riskLevel: 'Unknown',
            nearbyEvents: 0,
            probabilityPercentage: 0,
            lastActivity: 'Unable to find location',
            recommendations: [
              'Location not found in our database',
              'Try a different spelling or nearby city',
              'Contact support if you believe this is an error'
            ],
            source: 'Location search failed',
            error: true
          });
          setLoading(false);
          return;
        }
      }
      
      console.log(`Calculating risk for searched location: ${searchQuery}`, searchCoords);
      
      if (!earthquakes || earthquakes.length === 0) {
        console.log('No earthquake data available for search location risk calculation');
        setSearchResults({
          location: searchQuery,
          coordinates: searchCoords,
          riskLevel: 'Low',
          nearbyEvents: 0,
          probabilityPercentage: 20,
          lastActivity: 'No earthquake data available',
          recommendations: generateRecommendations('Low'),
          source: 'No earthquake data available'
        });
        setLoading(false);
        return;
      }

      // Define base radius (same as current location calculation)
      
      const searchRadius = 100; // 100km search radius

      console.log(`Searching for earthquakes within ${searchRadius}km of searched location`);
      
      // Find earthquakes within the search radius
      const nearbyEarthquakes = earthquakes.filter(quake => {
        const distance = calculateDistance(
          searchCoords.latitude, searchCoords.longitude,
          quake.location.latitude, quake.location.longitude
        );
        return distance <= searchRadius;
      });

      console.log(`Found ${nearbyEarthquakes.length} earthquakes within radius for search location`);

      if (nearbyEarthquakes.length === 0) {
        // No nearby earthquakes found
        setSearchResults({
          location: searchQuery,
          coordinates: searchCoords,
          riskLevel: 'Low',
          nearbyEvents: 0,
          probabilityPercentage: 10,
          lastActivity: 'No recent activity',
          recommendations: generateRecommendations('Low'),
          source: `No earthquakes within ${searchRadius}km`,
          nearbyQuakes: []
        });
        setLoading(false);
        return;
      }

      // Find the earthquake with the highest impact (same logic as current location)
      let selectedEarthquake = null;
      let highestImpact = 0;

      nearbyEarthquakes.forEach(quake => {
        const distance = calculateDistance(
          searchCoords.latitude, searchCoords.longitude,
          quake.location.latitude, quake.location.longitude
        );
        
        // Debug logging for search
        console.log(`Search - Earthquake: ${quake.place}, Distance: ${distance.toFixed(1)}km, Magnitude: ${quake.magnitude}, Probability: ${quake.probability}, Risk: ${quake.risk_level}`);
        
        // Calculate impact score based on magnitude, probability, and inverse distance
        const distanceWeight = Math.max(0.1, 1 - (distance / searchRadius));
        const magnitudeWeight = quake.magnitude / 10;
        const probabilityWeight = quake.probability || 0.3;
        
        const impact = (magnitudeWeight * probabilityWeight * distanceWeight);
        
        console.log(`  - Search Impact: magnitude=${magnitudeWeight.toFixed(3)}, probability=${probabilityWeight.toFixed(3)}, distance=${distanceWeight.toFixed(3)}, impact=${impact.toFixed(3)}`);
        
        if (impact > highestImpact) {
          highestImpact = impact;
          selectedEarthquake = {
            ...quake,
            distance: distance,
            impact: impact
          };
        }
      });

      let finalProbability = 0.3;
      let finalRiskLevel = 'Low';
      let sourceInfo = '';
      let sourceEarthquake = null;

      if (selectedEarthquake) {
        // Use the probability and risk level from the selected earthquake
        const earthquake = selectedEarthquake;
        finalProbability = earthquake.probability || 0.3;
        finalRiskLevel = earthquake.risk_level || 'Unknown';

        // If we don't have ML prediction for this earthquake, calculate based on nearby average
        if (!earthquake.probability || earthquake.risk_level === 'Unknown') {
          console.log('Using fallback calculation for search location earthquake without ML prediction');
          const avgProbability = nearbyEarthquakes
            .filter(q => q.probability)
            .reduce((sum, q) => sum + q.probability, 0) / 
            Math.max(1, nearbyEarthquakes.filter(q => q.probability).length);
          
          finalProbability = avgProbability || 0.3;
          
          // Apply distance decay factor
          const distanceFactor = Math.max(0.3, 1 - (earthquake.distance / searchRadius));
          finalProbability *= distanceFactor;
          
          // Determine risk level
          if (finalProbability > 0.7) finalRiskLevel = 'High';
          else if (finalProbability > 0.4) finalRiskLevel = 'Moderate';
          else finalRiskLevel = 'Low';
        }

        sourceInfo = `Based on ${earthquake.place} (${earthquake.distance.toFixed(1)}km away)`;
        sourceEarthquake = {
          location: earthquake.place,
          distance: earthquake.distance.toFixed(1),
          magnitude: earthquake.magnitude,
          time: new Date(earthquake.time).toLocaleDateString(),
          coordinates: earthquake.location
        };

        console.log(`Selected earthquake for search: ${earthquake.place} (${earthquake.distance.toFixed(1)}km away, magnitude ${earthquake.magnitude})`);
        console.log(`Search location risk level: ${finalRiskLevel}, Probability: ${(finalProbability * 100).toFixed(1)}%`);
      } else {
        // Fallback to average of nearby earthquakes
        console.log('Using average calculation from nearby earthquakes for search location');
        const avgProbability = nearbyEarthquakes
          .filter(q => q.probability)
          .reduce((sum, q) => sum + q.probability, 0) / 
          Math.max(1, nearbyEarthquakes.filter(q => q.probability).length);
        
        finalProbability = avgProbability || 0.3;
        
        if (finalProbability > 0.7) finalRiskLevel = 'High';
        else if (finalProbability > 0.4) finalRiskLevel = 'Moderate';
        else finalRiskLevel = 'Low';

        sourceInfo = `Average of ${nearbyEarthquakes.length} nearby earthquakes`;
      }

      // Calculate last activity from nearby earthquakes
      const lastActivity = calculateLastActivity(nearbyEarthquakes);
      
      // Generate recommendations based on risk level
      const recommendations = generateRecommendations(finalRiskLevel);
      
      setSearchResults({
        location: searchQuery,
        coordinates: searchCoords,
        riskLevel: finalRiskLevel,
        nearbyEvents: nearbyEarthquakes.length,
        probabilityPercentage: Math.round(finalProbability * 100),
        lastActivity: lastActivity,
        recommendations: recommendations,
        nearbyQuakes: nearbyEarthquakes.slice(0, 3), // Show top 3 nearby earthquakes
        source: sourceInfo,
        sourceEarthquake: sourceEarthquake
      });

      // Show success message
      // Alert.alert(
      //   'Location Found',
      //   `Successfully found "${searchQuery}" and calculated earthquake risk. Risk level: ${finalRiskLevel} (${Math.round(finalProbability * 100)}%)`,
      //   [{ text: 'OK' }]
      // );

    } catch (error) {
      console.error('Error in search:', error);
      
      // Show user-friendly error message
      Alert.alert(
        'Search Error',
        'An error occurred while searching for the location. Please check your internet connection and try again.',
        [{ text: 'OK' }]
      );
      
      setSearchResults({
        location: searchQuery,
        coordinates: { latitude: 33.6844, longitude: 73.0479 },
        riskLevel: 'Unknown',
        nearbyEvents: 0,
        probabilityPercentage: 0,
        lastActivity: 'Unable to determine',
        recommendations: [
          'Search failed - please try again',
          'Check your internet connection',
          'Try searching for a different location'
        ],
        source: 'Error occurred during search',
        error: true
      });
    } finally {
      setLoading(false);
    }
  };

  // Generate recommendations based on risk level
  const generateRecommendations = (riskLevel) => {
    const baseRecommendations = [
      'Keep emergency supplies ready',
      'Know your evacuation routes',
      'Have a family emergency plan'
    ];
    
    switch (riskLevel) {
      case 'High':
        return [
          'Avoid damaged or unstable buildings',
          'Stay in open areas when possible',
          'Be prepared for immediate evacuation',
          ...baseRecommendations
        ];
      case 'Moderate':
        return [
          'Stay alert for unusual activity',
          'Check building safety regularly',
          ...baseRecommendations
        ];
      case 'Low':
        return [
          'Monitor local earthquake reports',
          ...baseRecommendations
        ];
      default:
        return baseRecommendations;
    }
  };

  // Calculate last activity from nearby earthquakes
  const calculateLastActivity = (nearbyQuakes) => {
    if (!nearbyQuakes || nearbyQuakes.length === 0) return 'No recent activity';
    
    const mostRecent = nearbyQuakes.reduce((latest, quake) => 
      quake.time > latest.time ? quake : latest
    );
    
    const timeDiff = Date.now() - mostRecent.time;
    const hours = Math.floor(timeDiff / (1000 * 60 * 60));
    
    if (hours < 1) return 'Less than 1 hour ago';
    if (hours < 24) return `${hours} hours ago`;
    return `${Math.floor(hours / 24)} days ago`;
  };
  
  const clearSearch = () => {
    setSearchQuery('');
    setSearchResults(null);
  };

  // PDF Generation and Sharing Functions
  const generatePredictionPDF = async (predictionData) => {
    try {
      const currentDate = new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      const riskColor = predictionData.riskLevel === 'High' ? '#d32f2f' : 
                       predictionData.riskLevel === 'Moderate' || predictionData.riskLevel === 'Medium' ? '#ff8c00' : 
                       '#388e3c';

      const htmlContent = `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <title>Earthquake Risk Assessment Report</title>
            <style>
              body {
                font-family: 'Helvetica Neue', Arial, sans-serif;
                margin: 0;
                padding: 20px;
                background-color: #f5f5f5;
                color: #333;
              }
              .container {
                max-width: 800px;
                margin: 0 auto;
                background-color: white;
                border-radius: 12px;
                box-shadow: 0 4px 20px rgba(0,0,0,0.1);
                overflow: hidden;
              }
              .header {
                background: linear-gradient(135deg, #1976d2, #1565c0);
                color: white;
                padding: 30px;
                text-align: center;
              }
              .header h1 {
                margin: 0;
                font-size: 28px;
                font-weight: 300;
                letter-spacing: 1px;
              }
              .header p {
                margin: 8px 0 0 0;
                opacity: 0.9;
                font-size: 16px;
              }
              .content {
                padding: 30px;
              }
              .location-info {
                background-color: #f8f9fa;
                border-radius: 8px;
                padding: 20px;
                margin-bottom: 25px;
                border-left: 4px solid #1976d2;
              }
              .location-name {
                font-size: 24px;
                font-weight: 600;
                margin-bottom: 8px;
                color: #1976d2;
              }
              .coordinates {
                color: #666;
                font-size: 14px;
                margin-bottom: 15px;
              }
              .risk-section {
                background-color: #fff;
                border: 2px solid ${riskColor};
                border-radius: 12px;
                padding: 25px;
                margin-bottom: 25px;
                text-align: center;
              }
              .risk-level {
                font-size: 32px;
                font-weight: bold;
                color: ${riskColor};
                margin-bottom: 10px;
                text-transform: uppercase;
                letter-spacing: 2px;
              }
              .risk-percentage {
                font-size: 48px;
                font-weight: 300;
                color: ${riskColor};
                margin-bottom: 15px;
              }
              .risk-bar {
                width: 100%;
                height: 20px;
                background-color: #e0e0e0;
                border-radius: 10px;
                overflow: hidden;
                margin-bottom: 20px;
              }
              .risk-fill {
                height: 100%;
                background-color: ${riskColor};
                width: ${predictionData.probabilityPercentage}%;
                border-radius: 10px;
                transition: width 0.3s ease;
              }
              .details-grid {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 20px;
                margin-bottom: 25px;
              }
              .detail-card {
                background-color: #f8f9fa;
                border-radius: 8px;
                padding: 20px;
                border: 1px solid #e9ecef;
              }
              .detail-title {
                font-size: 14px;
                font-weight: 600;
                color: #666;
                text-transform: uppercase;
                letter-spacing: 1px;
                margin-bottom: 8px;
              }
              .detail-value {
                font-size: 18px;
                font-weight: 500;
                color: #333;
              }
              .source-section {
                background-color: #e3f2fd;
                border-radius: 8px;
                padding: 20px;
                margin-bottom: 25px;
              }
              .source-title {
                font-size: 16px;
                font-weight: 600;
                color: #1976d2;
                margin-bottom: 10px;
              }
              .source-details {
                font-size: 14px;
                color: #555;
                line-height: 1.6;
              }
              .source-event {
                background-color: white;
                border-radius: 6px;
                padding: 15px;
                margin-top: 15px;
                border: 1px solid #bbdefb;
              }
              .recommendations {
                margin-bottom: 25px;
              }
              .recommendations h3 {
                font-size: 20px;
                font-weight: 600;
                color: #333;
                margin-bottom: 15px;
                padding-bottom: 8px;
                border-bottom: 2px solid #1976d2;
              }
              .recommendation-item {
                display: flex;
                align-items: flex-start;
                margin-bottom: 12px;
                padding: 10px;
                background-color: #f8f9fa;
                border-radius: 6px;
              }
              .recommendation-icon {
                color: #1976d2;
                margin-right: 12px;
                margin-top: 2px;
                font-weight: bold;
              }
              .recommendation-text {
                font-size: 14px;
                line-height: 1.5;
                color: #333;
              }
              .footer {
                background-color: #f8f9fa;
                padding: 20px;
                text-align: center;
                border-top: 1px solid #e9ecef;
              }
              .footer-text {
                font-size: 12px;
                color: #666;
                margin-bottom: 5px;
              }
              .app-name {
                font-weight: 600;
                color: #1976d2;
              }
              @media print {
                body { background-color: white; }
                .container { box-shadow: none; }
              }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>TremorAid</h1>
                <p>Earthquake Risk Assessment Report</p>
              </div>
              
              <div class="content">
                <div class="location-info">
                  <div class="location-name">${predictionData.location}</div>
                  ${predictionData.coordinates ? `
                    <div class="coordinates">
                      📍 ${predictionData.coordinates.latitude.toFixed(4)}°N, ${predictionData.coordinates.longitude.toFixed(4)}°E
                    </div>
                  ` : ''}
                  <div class="coordinates">
                    📅 Generated on ${currentDate}
                  </div>
                </div>

                <div class="risk-section">
                  <div class="risk-level">${predictionData.riskLevel} Risk</div>
                  <div class="risk-percentage">${predictionData.probabilityPercentage}%</div>
                  <div class="risk-bar">
                    <div class="risk-fill"></div>
                  </div>
                  <p style="margin: 0; color: #666; font-size: 14px;">
                    Aftershock Probability Based on ML Analysis
                  </p>
                </div>

                <div class="details-grid">
                  <div class="detail-card">
                    <div class="detail-title">Last Activity</div>
                    <div class="detail-value">${predictionData.lastActivity}</div>
                  </div>
                  <div class="detail-card">
                    <div class="detail-title">Nearby Events</div>
                    <div class="detail-value">${predictionData.nearbyEvents} earthquakes</div>
                  </div>
                </div>

                ${predictionData.source ? `
                  <div class="source-section">
                    <div class="source-title">🔍 Data Source</div>
                    <div class="source-details">${predictionData.source}</div>
                    
                    ${predictionData.sourceEarthquake ? `
                      <div class="source-event">
                        <strong>Primary Source Event:</strong><br>
                        📍 Location: ${predictionData.sourceEarthquake.location}<br>
                        📏 Distance: ${predictionData.sourceEarthquake.distance}km away<br>
                        ⚡ Magnitude: ${predictionData.sourceEarthquake.magnitude}<br>
                        🕐 Date: ${predictionData.sourceEarthquake.time}
                      </div>
                    ` : ''}
                  </div>
                ` : ''}

              </div>

              <div class="footer">
                <div class="footer-text">
                  Generated by <span class="app-name">TremorAid</span> - Earthquake Risk Assessment System
                </div>
                <div class="footer-text">
                  This report is based on real-time earthquake data and machine learning predictions
                </div>
                <div class="footer-text">
                  For emergency situations, contact local authorities immediately
                </div>
              </div>
            </div>
          </body>
        </html>
      `;

      return htmlContent;
    } catch (error) {
      console.error('Error generating PDF content:', error);
      throw error;
    }
  };

  const sharePredictionPDF = async (predictionData) => {
    try {
      if (!predictionData) {
        Alert.alert('Error', 'No prediction data available to share.');
        return;
      }

      setSharingPDF(true);

      // Generate HTML content
      const htmlContent = await generatePredictionPDF(predictionData);

      // Create PDF from HTML
      const { uri } = await Print.printToFileAsync({
        html: htmlContent,
        base64: false,
        width: 612,
        height: 792,
        margins: {
          left: 20,
          top: 20,
          right: 20,
          bottom: 20,
        },
      });

      // Generate filename with location and timestamp
      const timestamp = new Date().toISOString().slice(0, 10);
      const locationName = predictionData.location.replace(/[^a-zA-Z0-9]/g, '_');
      const filename = `TremorAid_Risk_Report_${locationName}_${timestamp}.pdf`;

      // Copy to documents directory with proper filename
      const documentDirectory = FileSystem.documentDirectory;
      const newPath = `${documentDirectory}${filename}`;
      
      await FileSystem.copyAsync({
        from: uri,
        to: newPath,
      });

      // Check if sharing is available
      const isAvailable = await Sharing.isAvailableAsync();
      
      if (isAvailable) {
        // Share the PDF
        await Sharing.shareAsync(newPath, {
          mimeType: 'application/pdf',
          dialogTitle: 'Share Earthquake Risk Report',
          UTI: 'com.adobe.pdf',
        });
      } else {
        Alert.alert(
          'PDF Generated',
          `Your earthquake risk report has been saved to: ${filename}`,
          [{ text: 'OK' }]
        );
      }

    } catch (error) {
      console.error('Error sharing PDF:', error);
      let errorMessage = 'Failed to generate or share the PDF report. Please try again.';
      
      if (error.message.includes('permission')) {
        errorMessage = 'Permission denied. Please allow file access to share PDFs.';
      } else if (error.message.includes('network')) {
        errorMessage = 'Network error. Please check your internet connection and try again.';
      } else if (error.message.includes('space')) {
        errorMessage = 'Not enough storage space to generate PDF. Please free up some space.';
      }
      
      Alert.alert(
        'Share Error',
        errorMessage,
        [{ text: 'OK' }]
      );
    } finally {
      setSharingPDF(false);
    }
  };

  // Debounced search function to avoid too many rapid API calls
  const debouncedSearch = (query) => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    
    searchTimeoutRef.current = setTimeout(() => {
      if (query.trim()) {
        handleSearch();
      }
    }, 1200); // 1200ms delay
  };

  // Clean up timeout on unmount
  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, []);
  
  const getRiskColor = (risk) => {
    const r = (risk || '').toLowerCase();
    switch (r) {
      case 'high': return theme.colors.error;
      case 'moderate':
      case 'medium': // accept ML label "Medium" as "Moderate"
        return '#FF8C00';
      case 'low': return theme.colors.success;
      default: return theme.colors.primary;
    }
  };

  // Get color based on earthquake magnitude
  const getMagnitudeColor = (magnitude) => {
    if (magnitude >= 6.0) return '#C62828'; // Deep red
    if (magnitude >= 5.0) return '#F44336'; // Red
    if (magnitude >= 4.0) return '#FF5722'; // Deep orange
    if (magnitude >= 3.0) return '#FF9800'; // Orange
    return '#FFC107'; // Amber for smaller quakes
  };
  
  const filteredAreas = filterRisk 
    ? affectedAreas.filter(area => area.riskLevel === filterRisk)
    : affectedAreas;

  // Refresh current location risk
  const refreshCurrentLocationRisk = async () => {
    if (location) {
      await calculateCurrentLocationRisk(location);
    }
  };

  return (
    <View style={{flex: 1}}>
      <ScrollView style={{flex: 1}} contentContainerStyle={styles.contentContainer}>
      
      {/* Loading indicator */}
      {dataLoading && (
        <Card style={styles.card}>
          <Card.Content>
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={theme.colors.primary} />
              <Text style={styles.loadingText}>Loading earthquake data...</Text>
            </View>
          </Card.Content>
        </Card>
      )}

      {/* Error display */}
      {dataError && (
        <Card style={styles.card}>
          <Card.Content>
            <View style={styles.errorContainer}>
              <MaterialCommunityIcons name="alert-circle" size={24} color={theme.colors.error} />
              <Text style={styles.errorText}>{dataError}</Text>
              <Button onPress={loadEarthquakeData} mode="outlined">
                Retry
              </Button>
            </View>
          </Card.Content>
        </Card>
      )}

      {/* Current Location Risk Card */}
      {location && currentLocationRisk && (
        <Card style={styles.card}>
          <Card.Content>
            <View style={styles.cardHeader}>
              <MaterialCommunityIcons name="map-marker-radius" size={24} color={theme.colors.primary} />
              <Title style={styles.cardHeaderText}>Your Location Risk</Title>
            </View>
            <View style={styles.riskIndicatorContainer}>
              <View style={styles.riskMeter}>
                <View style={[
                  styles.riskLevel, 
                  {
                    width: `${Math.round(currentLocationRisk.probability * 100)}%`, 
                    backgroundColor: getRiskColor(currentLocationRisk.riskLevel)
                  }
                ]} />
              </View>
              <Text style={styles.riskPercentage}>{Math.round(currentLocationRisk.probability * 100)}%</Text>
            </View>
            <Text style={[styles.riskText, {color: getRiskColor(currentLocationRisk.riskLevel)}]}>
              {currentLocationRisk.riskLevel} Risk
            </Text>
            <Paragraph style={styles.locationDetail}>
              {currentLocationRisk.source || 'Based on recent seismic activity and ML predictions'}
            </Paragraph>
            {currentLocationRisk.sourceEarthquake && (
              <View style={styles.sourceEarthquakeInfo}>
                <Text style={styles.sourceEarthquakeTitle}>Source Event:</Text>
                <Text style={styles.sourceEarthquakeDetail}>
                  📍 {currentLocationRisk.sourceEarthquake.location}
                </Text>
                <Text style={styles.sourceEarthquakeDetail}>
                  📏 {currentLocationRisk.sourceEarthquake.distance}km away
                </Text>
                <Text style={styles.sourceEarthquakeDetail}>
                  ⚡ Magnitude {currentLocationRisk.sourceEarthquake.magnitude}
                </Text>
                <Text style={styles.sourceEarthquakeDetail}>
                  🕐 {currentLocationRisk.sourceEarthquake.time}
                </Text>
              </View>
            )}
            <View style={styles.chipContainer}>
              <Chip icon="clock-outline" style={[styles.chip, {backgroundColor: theme.colors.background}]}>
                Last updated: {currentLocationRisk.lastUpdated}
              </Chip>
            </View>
          </Card.Content>
          <Card.Actions>
            <Button 
              icon="refresh" 
              onPress={refreshCurrentLocationRisk}
              loading={dataLoading}
            >
              Refresh
            </Button>
            <Button 
              icon="map" 
              onPress={() => navigation.navigate('Map')}
            >
              View on Map
            </Button>
            {/* <Button 
              icon="share-variant" 
              onPress={() => {
                if (currentLocationRisk) {
                  const locationData = {
                    location: 'Your Current Location',
                    coordinates: location,
                    riskLevel: currentLocationRisk.riskLevel,
                    probabilityPercentage: Math.round(currentLocationRisk.probability * 100),
                    lastActivity: 'Based on current location',
                    nearbyEvents: 0, // We could calculate this if needed
                    recommendations: generateRecommendations(currentLocationRisk.riskLevel),
                    source: currentLocationRisk.source,
                    sourceEarthquake: currentLocationRisk.sourceEarthquake
                  };
                  sharePredictionPDF(locationData);
                }
              }}
              mode="outlined"
              loading={sharingPDF}
              disabled={sharingPDF}
            >
              {sharingPDF ? 'Generating...' : 'Share PDF'}
            </Button> */}
          </Card.Actions>
        </Card>
      )}

      {/* Search Location Card */}
      <Card style={styles.card}>
        <Card.Content>
          <View style={styles.cardHeader}>
            <MaterialCommunityIcons name="magnify" size={24} color={theme.colors.primary} />
            <Title style={styles.cardHeaderText}>Check Location Risk</Title>
          </View>
          <TextInput
            label="Enter location name or coordinates"
            placeholder="e.g., Lahore or 31.5204, 74.3587"
            value={searchQuery}
            onChangeText={(text) => {
              setSearchQuery(text);
              // Clear previous results while typing
              if (searchResults && text.trim() !== searchResults.location) {
                setSearchResults(null);
              }
              // Remove auto-search while typing
            }}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
            right={<TextInput.Icon icon="map-search-outline" onPress={handleSearch} />}
            style={[styles.searchInput, {backgroundColor: theme.colors.background}]}
          />
          <Button 
            mode="contained" 
            onPress={handleSearch} 
            loading={loading}
            disabled={loading || !searchQuery.trim()}
            style={styles.searchButton}
          >
            Check Risk
          </Button>
        </Card.Content>
      </Card>

      {/* Search Results Card */}
      {searchResults && (
        <Card style={styles.card}>
          <Card.Content>
            <View style={styles.resultHeader}>
              <View>
                <Title>{searchResults.location}</Title>
                {searchResults.coordinates && (
                  <Text style={{color: theme.colors.placeholder}}>
                    {searchResults.coordinates.latitude.toFixed(4)}, {searchResults.coordinates.longitude.toFixed(4)}
                  </Text>
                )}
              </View>
              <TouchableOpacity onPress={clearSearch}>
                <MaterialCommunityIcons name="close-circle" size={24} color={theme.colors.placeholder} />
              </TouchableOpacity>
            </View>
            
            <View style={styles.riskIndicatorContainer}>
              <View style={styles.riskMeter}>
                <View 
                  style={[
                    styles.riskLevel, 
                    {
                      width: `${searchResults.probabilityPercentage}%`, 
                      backgroundColor: getRiskColor(searchResults.riskLevel)
                    }
                  ]} 
                />
              </View>
              <Text style={styles.riskPercentage}>{searchResults.probabilityPercentage}%</Text>
            </View>
            
            <Text style={[styles.riskText, {color: getRiskColor(searchResults.riskLevel)}]}>
              {searchResults.riskLevel} Risk
            </Text>
            
            {/* Source information */}
            {searchResults.source && (
              <Paragraph style={styles.locationDetail}>
                {searchResults.source}
              </Paragraph>
            )}

            {/* Source earthquake details */}
            {searchResults.sourceEarthquake && (
              <View style={styles.sourceEarthquakeInfo}>
                <Text style={styles.sourceEarthquakeTitle}>Source Event:</Text>
                <Text style={styles.sourceEarthquakeDetail}>
                  📍 {searchResults.sourceEarthquake.location}
                </Text>
                <Text style={styles.sourceEarthquakeDetail}>
                  📏 {searchResults.sourceEarthquake.distance}km away
                </Text>
                <Text style={styles.sourceEarthquakeDetail}>
                  ⚡ Magnitude {searchResults.sourceEarthquake.magnitude}
                </Text>
                <Text style={styles.sourceEarthquakeDetail}>
                  🕐 {searchResults.sourceEarthquake.time}
                </Text>
              </View>
            )}
            
            <View style={styles.detailsContainer}>
              <View style={styles.detailItem}>
                <MaterialCommunityIcons name="history" size={20} color={theme.colors.primary} />
                <Text style={styles.detailText}>Last Activity: {searchResults.lastActivity}</Text>
              </View>
              <View style={styles.detailItem}>
                <MaterialCommunityIcons name="pulse" size={20} color={theme.colors.primary} />
                <Text style={styles.detailText}>Nearby Events: {searchResults.nearbyEvents}</Text>
              </View>
            </View>
            
            <Divider style={styles.divider} />
            
            <Title style={styles.recommendationsTitle}>Recommendations</Title>
            {searchResults.recommendations.map((rec, index) => (
              <View key={index} style={styles.recommendationItem}>
                <MaterialCommunityIcons name="check-circle" size={16} color={theme.colors.primary} />
                <Text style={styles.recommendationText}>{rec}</Text>
              </View>
            ))}
          </Card.Content>
          <Card.Actions>
            <Button icon="map-marker" onPress={() => navigation.navigate('Map')}>
              View on Map
            </Button>
            <Button 
              icon="share-variant" 
              onPress={() => sharePredictionPDF(searchResults)}
              mode="contained"
              style={{marginLeft: 8}}
              loading={sharingPDF}
              disabled={sharingPDF}
            >
              {sharingPDF ? 'Generating...' : 'Share PDF'}
            </Button>
          </Card.Actions>
        </Card>
      )}

      {/* Affected Areas List */}
      {!dataLoading && (
        <Card style={styles.card}>
          <Card.Content>
            <View style={styles.cardHeader}>
              <MaterialCommunityIcons name="alert-circle-outline" size={24} color={theme.colors.primary} />
              <Title style={styles.cardHeaderText}>Aftershocks Risk Summary</Title>
            </View>
            
            <View style={styles.filterContainer}>
              <Text style={styles.filterLabel}>Filter by risk level:</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
                <Chip 
                  selected={filterRisk === null} 
                  onPress={() => setFilterRisk(null)}
                  style={styles.filterChip}
                >
                  All
                </Chip>
                <Chip 
                  selected={filterRisk === 'High'} 
                  onPress={() => setFilterRisk('High')}
                  style={styles.filterChip}
                  selectedColor={theme.colors.error}
                >
                  High
                </Chip>
                <Chip 
                  selected={filterRisk === 'Moderate'} 
                  onPress={() => setFilterRisk('Moderate')}
                  style={styles.filterChip}
                  selectedColor="#FF8C00"
                >
                  Moderate
                </Chip>
                <Chip 
                  selected={filterRisk === 'Low'} 
                  onPress={() => setFilterRisk('Low')}
                  style={styles.filterChip}
                  selectedColor={theme.colors.success}
                >
                  Low
                </Chip>
              </ScrollView>
            </View>
            
            {filteredAreas.length === 0 ? (
              <View style={styles.noDataContainer}>
                <MaterialCommunityIcons name="information-outline" size={48} color={theme.colors.placeholder} />
                <Text style={styles.noDataText}>No affected areas found</Text>
                <Text style={styles.noDataSubtext}>
                  {filterRisk ? `No areas with ${filterRisk} risk level` : 'No earthquake data available'}
                </Text>
              </View>
            ) : (
              filteredAreas.map((area) => (
                <List.Item
                  key={area.id}
                  title={area.name}
                  description={`Last activity: ${area.lastActivity} • ${area.earthquakeCount} events`}
                  left={props => (
                    <View style={[styles.riskIndicator, {backgroundColor: getRiskColor(area.riskLevel)}]} />
                  )}
                  right={props => (
                    <View style={styles.areaItemRight}>
                      <Text style={[styles.riskLevelText, {color: getRiskColor(area.riskLevel)}]}>
                        {area.riskLevel}
                      </Text>
                      <MaterialCommunityIcons name="chevron-right" size={24} color={theme.colors.placeholder} />
                    </View>
                  )}
                  onPress={() => {
                    // Show area details in modal
                    const areaDetails = {
                      id: area.id,
                      magnitude: 'N/A',
                      place: area.name,
                      time: area.lastActivity,
                      depth: 'Multiple events',
                      probability: area.averageRisk,
                      risk_level: area.riskLevel,
                      location: {
                        latitude: area.latitude,
                        longitude: area.longitude
                      },
                      earthquakeCount: area.earthquakeCount
                    };
                    setSelectedEvent(areaDetails);
                    setDetailsModalVisible(true);
                  }}
                  style={styles.areaItem}
                />
              ))
            )}
          </Card.Content>
          {filteredAreas.length > 0 && (
            <Card.Actions>
              <Button icon="refresh" onPress={loadEarthquakeData} loading={dataLoading}>
                Refresh Data
              </Button>
            </Card.Actions>
          )}
        </Card>
      )}

      {/* Recent Seismic Activity */}
      {!dataLoading && (
        <Card style={styles.card}>
          <Card.Content>
            <View style={styles.cardHeader}>
              <MaterialCommunityIcons name="pulse" size={24} color={theme.colors.primary} />
              <Title style={styles.cardHeaderText}>Recent Seismic Activity</Title>
            </View>
            
            {recentSeismicActivity.length === 0 ? (
              <View style={styles.noDataContainer}>
                <MaterialCommunityIcons name="information-outline" size={48} color={theme.colors.placeholder} />
                <Text style={styles.noDataText}>No recent seismic activity</Text>
                <Text style={styles.noDataSubtext}>No earthquakes recorded in the last 30 days</Text>
              </View>
            ) : (
              recentSeismicActivity.map((event) => (
                <List.Item
                  key={event.id}
                  title={`Magnitude ${event.magnitude}`}
                  description={`${event.location} • ${event.timestamp}`}
                  left={props => (
                    <View style={[
                      styles.magnitudeIndicator,
                      { backgroundColor: getMagnitudeColor(event.magnitude) }
                    ]}>
                      <Text style={styles.magnitudeText}>{event.magnitude}</Text>
                    </View>
                  )}
                  right={props => (
                    <View style={styles.eventRightInfo}>
                      <Text style={styles.depthText}>{event.depth}</Text>
                      {event.risk_level && (
                        <Text style={[
                          styles.riskLevelSmall, 
                          { color: getRiskColor(event.risk_level) }
                        ]}>
                          {event.risk_level}
                        </Text>
                      )}
                    </View>
                  )}
                  style={styles.seismicItem}
                  onPress={() => {
                    // Show earthquake details modal
                    const eventDetails = {
                      id: event.id,
                      magnitude: event.magnitude,
                      place: event.location,
                      time: event.timestamp,
                      depth: event.depth,
                      probability: event.probability,
                      risk_level: event.risk_level,
                      location: {
                        latitude: 0, // We don't have coordinates in recent activity
                        longitude: 0
                      }
                    };
                    setSelectedEvent(eventDetails);
                    setDetailsModalVisible(true);
                  }}
                />
              ))
            )}
          </Card.Content>
          {recentSeismicActivity.length > 0 && (
            <Card.Actions>
              <Button icon="map" onPress={() => navigation.navigate('Map')}>
                View on Map
              </Button>
            </Card.Actions>
          )}
        </Card>
      )}
    </ScrollView>

    {/* Earthquake Details Modal */}
    <Modal 
      visible={detailsModalVisible} 
      onDismiss={() => setDetailsModalVisible(false)}
      contentContainerStyle={styles.modalContent}
    >
      {selectedEvent && (
        <Card style={{backgroundColor: theme.colors.surface}}>
          <Card.Title 
            title={selectedEvent.earthquakeCount ? "Area Details" : "Earthquake Details"}
            subtitle={selectedEvent.place}
            left={(props) => <MaterialCommunityIcons name={selectedEvent.earthquakeCount ? "map-marker-radius" : "pulse"} size={24} color={theme.colors.primary} />}
            right={(props) => (
              <TouchableOpacity onPress={() => setDetailsModalVisible(false)}>
                <MaterialCommunityIcons name="close" size={24} color={theme.colors.onSurface} />
              </TouchableOpacity>
            )}
          />
          <Card.Content>
            <View style={styles.modalDetailRow}>
              <Text style={styles.modalLabel}>Location:</Text>
              <Text style={styles.modalValue}>{selectedEvent.place}</Text>
            </View>

            {selectedEvent.earthquakeCount ? (
              <>
                <View style={styles.modalDetailRow}>
                  <Text style={styles.modalLabel}>Number of Events:</Text>
                  <Text style={styles.modalValue}>{selectedEvent.earthquakeCount}</Text>
                </View>

                <View style={styles.modalDetailRow}>
                  <Text style={styles.modalLabel}>Last Activity:</Text>
                  <Text style={styles.modalValue}>{selectedEvent.time}</Text>
                </View>

                <View style={styles.modalDetailRow}>
                  <Text style={styles.modalLabel}>Average Risk Level:</Text>
                  <Text style={[styles.modalValue, { 
                    color: getRiskColor(selectedEvent.risk_level),
                    fontWeight: 'bold'
                  }]}>
                    {selectedEvent.risk_level}
                  </Text>
                </View>
              </>
            ) : (
              <>
                <View style={styles.modalDetailRow}>
                  <Text style={styles.modalLabel}>Magnitude:</Text>
                  <Text style={[styles.modalValue, { 
                    color: getMagnitudeColor(selectedEvent.magnitude),
                    fontWeight: 'bold'
                  }]}>
                    {selectedEvent.magnitude}
                  </Text>
                </View>

                <View style={styles.modalDetailRow}>
                  <Text style={styles.modalLabel}>Time:</Text>
                  <Text style={styles.modalValue}>{selectedEvent.time}</Text>
                </View>

                <View style={styles.modalDetailRow}>
                  <Text style={styles.modalLabel}>Depth:</Text>
                  <Text style={styles.modalValue}>{selectedEvent.depth}</Text>
                </View>
              </>
            )}

            {selectedEvent.probability !== undefined && (
              <>
                <Text style={styles.modalSectionTitle}>Aftershock Risk Assessment</Text>

                <View style={styles.modalDetailRow}>
                  <Text style={styles.modalLabel}>Aftershock Probability:</Text>
                  <Text style={[styles.modalValue, { 
                    color: getRiskColor(selectedEvent.risk_level),
                    fontWeight: 'bold'
                  }]}>
                    {(selectedEvent.probability * 100).toFixed(0)}% ({selectedEvent.risk_level})
                  </Text>
                </View>

                <View style={styles.riskIndicatorContainer}>
                  <View style={styles.riskMeter}>
                    <View style={[
                      styles.riskLevel, 
                      {
                        width: `${(selectedEvent.probability * 100).toFixed(0)}%`, 
                        backgroundColor: getRiskColor(selectedEvent.risk_level)
                      }
                    ]} />
                  </View>
                  <Text style={styles.riskPercentage}>{(selectedEvent.probability * 100).toFixed(0)}%</Text>
                </View>
              </>
            )}

            {selectedEvent.location.latitude !== 0 && selectedEvent.location.longitude !== 0 && (
              <View style={styles.modalDetailRow}>
                <Text style={styles.modalLabel}>Coordinates:</Text>
                <Text style={styles.modalValue}>
                  {selectedEvent.location.latitude.toFixed(4)}, {selectedEvent.location.longitude.toFixed(4)}
                </Text>
              </View>
            )}
          </Card.Content>
          <Card.Actions>
            <Button onPress={() => setDetailsModalVisible(false)} textColor={theme.colors.primary}>
              Close
            </Button>
            {selectedEvent.location.latitude !== 0 && selectedEvent.location.longitude !== 0 && (
              <Button 
                mode="contained" 
                onPress={() => {
                  setDetailsModalVisible(false);
                  navigation.navigate('Map', { selectedEvent: selectedEvent });
                }}
                buttonColor={theme.colors.primary}
                textColor={theme.colors.onPrimary}
              >
                View on Map
              </Button>
            )}
          </Card.Actions>
        </Card>
      )}
    </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  contentContainer: {
    padding: 16,
    paddingBottom: 30,
  },
  card: {
    marginBottom: 16,
    borderRadius: 8,
    elevation: 2,
    backgroundColor: 'white',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardHeaderText: {
    marginLeft: 8,
    fontSize: 18,
  },
  riskIndicatorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 12,
  },
  riskMeter: {
    flex: 1,
    height: 12,
    backgroundColor: '#E0E0E0',
    borderRadius: 6,
    overflow: 'hidden',
    marginRight: 10,
  },
  riskLevel: {
    height: '100%',
    borderRadius: 6,
  },
  riskPercentage: {
    fontWeight: 'bold',
    fontSize: 16,
    width: 48,
    textAlign: 'right',
  },
  riskText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  locationDetail: {
    marginBottom: 10,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
  },
  chip: {
    marginRight: 8,
    marginBottom: 8,
  },
  searchInput: {
    marginBottom: 16,
  },
  searchButton: {
    marginTop: 8,
    borderRadius: 4,
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  detailsContainer: {
    marginTop: 16,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  detailText: {
    marginLeft: 8,
  },
  divider: {
    marginVertical: 16,
  },
  recommendationsTitle: {
    fontSize: 16,
    marginBottom: 8,
  },
  recommendationItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  recommendationText: {
    marginLeft: 8,
    flex: 1,
  },
  filterContainer: {
    marginBottom: 16,
  },
  filterLabel: {
    marginBottom: 8,
    fontWeight: '500',
  },
  filterScroll: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  filterChip: {
    marginRight: 8,
    backgroundColor: '#f6f6f6',
  },
  areaItem: {
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
    paddingVertical: 4,
  },
  riskIndicator: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 8,
    alignSelf: 'center',
  },
  areaItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  riskLevelText: {
    fontWeight: 'bold',
    marginRight: 4,
  },
  seismicItem: {
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
    paddingVertical: 4,
  },
  magnitudeIndicator: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FF5722',
    justifyContent: 'center',
    alignItems: 'center',
  },
  magnitudeText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 12,
  },
  depthText: {
    alignSelf: 'center',
    color: '#757575',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  loadingText: {
    marginLeft: 12,
    fontSize: 16,
  },
  errorContainer: {
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    marginVertical: 12,
    textAlign: 'center',
    fontSize: 16,
  },
  noDataContainer: {
    alignItems: 'center',
    padding: 30,
  },
  noDataText: {
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 12,
    textAlign: 'center',
  },
  noDataSubtext: {
    fontSize: 14,
    color: '#757575',
    marginTop: 4,
    textAlign: 'center',
  },
  eventRightInfo: {
    alignItems: 'flex-end',
  },
  riskLevelSmall: {
    fontSize: 12,
    fontWeight: 'bold',
    marginTop: 2,
  },
  sourceEarthquakeInfo: {
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    padding: 12,
    marginTop: 12,
    marginBottom: 8,
  },
  sourceEarthquakeTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 6,
    color: '#333',
  },
  sourceEarthquakeDetail: {
    fontSize: 13,
    marginBottom: 3,
    color: '#555',
  },
  modalContent: {
    backgroundColor: 'white',
    padding: 0,
    margin: 20,
    borderRadius: 8,
    maxHeight: '80%',
  },
  modalDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  modalLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
    flex: 1,
  },
  modalValue: {
    fontSize: 14,
    color: '#333',
    flex: 2,
    textAlign: 'right',
  },
  modalSectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 16,
    marginBottom: 8,
  },
});

export default AftershockProbabilityScreen;