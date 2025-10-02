import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, TextInput, Button, Card, Title, Chip, useTheme, IconButton } from 'react-native-paper';
import { StatusBar } from 'expo-status-bar';
import { useNavigation } from '@react-navigation/native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

const EditShelterScreen = ({ route }) => {
  const { shelter } = route.params;
  const theme = useTheme();
  const navigation = useNavigation();
  
  const [name, setName] = useState(shelter.name);
  const [capacity, setCapacity] = useState(shelter.capacity.toString());
  const [occupancy, setOccupancy] = useState(shelter.occupancy.toString());
  const [status, setStatus] = useState(shelter.status);
  const [amenities, setAmenities] = useState([...shelter.amenities]);
  const [newAmenity, setNewAmenity] = useState('');
  const [location, setLocation] = useState({
    latitude: shelter.location.latitude,
    longitude: shelter.location.longitude
  });
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  const validateForm = () => {
    const newErrors = {};
    
    if (!name.trim()) {
      newErrors.name = 'Name is required';
    }
    
    if (!capacity.trim() || isNaN(Number(capacity)) || Number(capacity) <= 0) {
      newErrors.capacity = 'Capacity must be a positive number';
    }
    
    if (!occupancy.trim() || isNaN(Number(occupancy)) || Number(occupancy) < 0) {
      newErrors.occupancy = 'Occupancy must be a non-negative number';
    } else if (Number(occupancy) > Number(capacity)) {
      newErrors.occupancy = 'Occupancy cannot exceed capacity';
    }
    
    if (!status.trim()) {
      newErrors.status = 'Status is required';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleAddAmenity = () => {
    if (newAmenity.trim() && !amenities.includes(newAmenity.trim())) {
      setAmenities([...amenities, newAmenity.trim()]);
      setNewAmenity('');
    }
  };

  const handleRemoveAmenity = (index) => {
    const newAmenities = [...amenities];
    newAmenities.splice(index, 1);
    setAmenities(newAmenities);
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      // Create updated shelter object
      const updatedShelter = {
        ...shelter,
        name,
        capacity: Number(capacity),
        occupancy: Number(occupancy),
        status,
        amenities,
        location
      };
      
      // For now, we'll just go back to the map screen with the updated shelter
      // In a real app, you'd save this to your backend
      console.log('Updated shelter:', updatedShelter);
      
      // Navigate back to the map with the updated shelter
      navigation.navigate('Map', { updatedShelter });
    } catch (error) {
      console.error('Error updating shelter:', error);
      alert('Failed to update shelter. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="auto" />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Card style={styles.card}>
          <Card.Title 
            title="Edit Shelter" 
            left={(props) => (
              <View style={[props, styles.iconContainer, { backgroundColor: '#4CAF50' }]}>
                <MaterialCommunityIcons name="home-roof" size={24} color="white" />
              </View>
            )}
            right={(props) => (
              <IconButton
                {...props}
                icon="close"
                onPress={() => navigation.goBack()}
              />
            )}
          />
          <Card.Content>
            <TextInput
              label="Shelter Name"
              value={name}
              onChangeText={setName}
              style={styles.input}
              mode="outlined"
              error={!!errors.name}
            />
            {errors.name ? <Text style={styles.errorText}>{errors.name}</Text> : null}
            
            <View style={styles.rowContainer}>
              <TextInput
                label="Capacity"
                value={capacity}
                onChangeText={setCapacity}
                style={[styles.input, { flex: 1, marginRight: 8 }]}
                mode="outlined"
                keyboardType="numeric"
                error={!!errors.capacity}
              />
              <TextInput
                label="Current Occupancy"
                value={occupancy}
                onChangeText={setOccupancy}
                style={[styles.input, { flex: 1 }]}
                mode="outlined"
                keyboardType="numeric"
                error={!!errors.occupancy}
              />
            </View>
            <View style={styles.rowContainer}>
              {errors.capacity ? <Text style={styles.errorText}>{errors.capacity}</Text> : null}
              {errors.occupancy ? <Text style={[styles.errorText, { marginLeft: 8 }]}>{errors.occupancy}</Text> : null}
            </View>
            
            <TextInput
              label="Status"
              value={status}
              onChangeText={setStatus}
              style={styles.input}
              mode="outlined"
              error={!!errors.status}
            />
            {errors.status ? <Text style={styles.errorText}>{errors.status}</Text> : null}
            
            <Title style={styles.sectionTitle}>Location</Title>
            <View style={styles.rowContainer}>
              <TextInput
                label="Latitude"
                value={location.latitude.toString()}
                onChangeText={(text) => setLocation({...location, latitude: parseFloat(text) || 0})}
                style={[styles.input, { flex: 1, marginRight: 8 }]}
                mode="outlined"
                keyboardType="numeric"
                disabled={true}
              />
              <TextInput
                label="Longitude"
                value={location.longitude.toString()}
                onChangeText={(text) => setLocation({...location, longitude: parseFloat(text) || 0})}
                style={[styles.input, { flex: 1 }]}
                mode="outlined"
                keyboardType="numeric"
                disabled={true}
              />
            </View>
            
            <Title style={styles.sectionTitle}>Amenities</Title>
            <View style={styles.amenitiesContainer}>
              {amenities.map((amenity, index) => (
                <Chip 
                  key={index} 
                  style={styles.chip}
                  onClose={() => handleRemoveAmenity(index)}
                  mode="outlined"
                >
                  {amenity}
                </Chip>
              ))}
            </View>
            
            <View style={styles.rowContainer}>
              <TextInput
                label="New Amenity"
                value={newAmenity}
                onChangeText={setNewAmenity}
                style={[styles.input, { flex: 1, marginRight: 8 }]}
                mode="outlined"
              />
              <Button 
                mode="contained" 
                onPress={handleAddAmenity}
                style={styles.addButton}
                buttonColor={theme.colors.primary}
              >
                Add
              </Button>
            </View>
          </Card.Content>
          <Card.Actions style={styles.actions}>
            <Button 
              mode="outlined" 
              onPress={() => navigation.goBack()}
              style={{ marginRight: 8 }}
            >
              Cancel
            </Button>
            <Button 
              mode="contained"
              buttonColor={theme.colors.primary}
              onPress={handleSubmit}
              loading={isSubmitting}
              disabled={isSubmitting}
            >
              Save Changes
            </Button>
          </Card.Actions>
        </Card>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollContent: {
    flexGrow: 1,
    padding: 16,
  },
  card: {
    marginBottom: 16,
    elevation: 4,
    borderRadius: 8,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    marginBottom: 12,
  },
  rowContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  sectionTitle: {
    fontSize: 16,
    marginTop: 8,
    marginBottom: 8,
  },
  errorText: {
    color: '#B00020',
    fontSize: 12,
    marginTop: -8,
    marginBottom: 8,
  },
  amenitiesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12,
  },
  chip: {
    margin: 4,
  },
  addButton: {
    alignSelf: 'center',
  },
  actions: {
    marginTop: 16,
    justifyContent: 'flex-end',
  },
});

export default EditShelterScreen;