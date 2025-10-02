import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, TextInput, Button, Card, Title, Chip, useTheme, IconButton } from 'react-native-paper';
import { StatusBar } from 'expo-status-bar';
import { useNavigation } from '@react-navigation/native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

const EditDistributionPointScreen = ({ route }) => {
  const { distributionPoint } = route.params;
  const theme = useTheme();
  const navigation = useNavigation();
  
  const [name, setName] = useState(distributionPoint.name);
  const [status, setStatus] = useState(distributionPoint.status);
  const [scheduledHours, setScheduledHours] = useState(distributionPoint.scheduledHours);
  const [suppliesAvailable, setSuppliesAvailable] = useState([...distributionPoint.suppliesAvailable]);
  const [newSupply, setNewSupply] = useState('');
  const [location, setLocation] = useState({
    latitude: distributionPoint.location.latitude,
    longitude: distributionPoint.location.longitude
  });
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  const validateForm = () => {
    const newErrors = {};
    
    if (!name.trim()) {
      newErrors.name = 'Name is required';
    }
    
    if (!status.trim()) {
      newErrors.status = 'Status is required';
    }
    
    if (!scheduledHours.trim()) {
      newErrors.scheduledHours = 'Scheduled hours are required';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleAddSupply = () => {
    if (newSupply.trim() && !suppliesAvailable.includes(newSupply.trim())) {
      setSuppliesAvailable([...suppliesAvailable, newSupply.trim()]);
      setNewSupply('');
    }
  };

  const handleRemoveSupply = (index) => {
    const newSupplies = [...suppliesAvailable];
    newSupplies.splice(index, 1);
    setSuppliesAvailable(newSupplies);
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      // Create updated distribution point object
      const updatedDistributionPoint = {
        ...distributionPoint,
        name,
        status,
        scheduledHours,
        suppliesAvailable,
        location
      };
      
      console.log('Updated distribution point:', updatedDistributionPoint);
      
      // Navigate back to the map with the updated distribution point
      navigation.navigate('Map', { updatedDistributionPoint });
    } catch (error) {
      console.error('Error updating distribution point:', error);
      alert('Failed to update distribution point. Please try again.');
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
            title="Edit Distribution Point" 
            left={(props) => (
              <View style={[props, styles.iconContainer, { backgroundColor: '#2196F3' }]}>
                <MaterialCommunityIcons name="package-variant" size={24} color="white" />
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
              label="Distribution Point Name"
              value={name}
              onChangeText={setName}
              style={styles.input}
              mode="outlined"
              error={!!errors.name}
            />
            {errors.name ? <Text style={styles.errorText}>{errors.name}</Text> : null}
            
            <TextInput
              label="Status"
              value={status}
              onChangeText={setStatus}
              style={styles.input}
              mode="outlined"
              error={!!errors.status}
              placeholder="Open, Limited Supplies, Closed"
            />
            {errors.status ? <Text style={styles.errorText}>{errors.status}</Text> : null}
            
            <TextInput
              label="Scheduled Hours"
              value={scheduledHours}
              onChangeText={setScheduledHours}
              style={styles.input}
              mode="outlined"
              error={!!errors.scheduledHours}
              placeholder="e.g. 9:00 AM - 5:00 PM"
            />
            {errors.scheduledHours ? <Text style={styles.errorText}>{errors.scheduledHours}</Text> : null}
            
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
            
            <Title style={styles.sectionTitle}>Available Supplies</Title>
            <View style={styles.suppliesContainer}>
              {suppliesAvailable.map((supply, index) => (
                <Chip 
                  key={index} 
                  style={styles.chip}
                  onClose={() => handleRemoveSupply(index)}
                  mode="outlined"
                >
                  {supply}
                </Chip>
              ))}
            </View>
            
            <View style={styles.rowContainer}>
              <TextInput
                label="New Supply"
                value={newSupply}
                onChangeText={setNewSupply}
                style={[styles.input, { flex: 1, marginRight: 8 }]}
                mode="outlined"
                placeholder="e.g. Water, Food, Medicine"
              />
              <Button 
                mode="contained" 
                onPress={handleAddSupply}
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
  suppliesContainer: {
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

export default EditDistributionPointScreen;