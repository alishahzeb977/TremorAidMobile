import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, TextInput, Button, Card, Title, Chip, useTheme, IconButton } from 'react-native-paper';
import { StatusBar } from 'expo-status-bar';
import { useNavigation } from '@react-navigation/native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

const EditMedicalTeamScreen = ({ route }) => {
  const { medicalTeam } = route.params;
  const theme = useTheme();
  const navigation = useNavigation();
  
  const [name, setName] = useState(medicalTeam.name);
  const [personnel, setPersonnel] = useState(medicalTeam.personnel.toString());
  const [status, setStatus] = useState(medicalTeam.status);
  const [specialties, setSpecialties] = useState([...medicalTeam.specialties]);
  const [newSpecialty, setNewSpecialty] = useState('');
  const [location, setLocation] = useState({
    latitude: medicalTeam.location.latitude,
    longitude: medicalTeam.location.longitude
  });
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  const validateForm = () => {
    const newErrors = {};
    
    if (!name.trim()) {
      newErrors.name = 'Name is required';
    }
    
    if (!personnel.trim() || isNaN(Number(personnel)) || Number(personnel) <= 0) {
      newErrors.personnel = 'Personnel must be a positive number';
    }
    
    if (!status.trim()) {
      newErrors.status = 'Status is required';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleAddSpecialty = () => {
    if (newSpecialty.trim() && !specialties.includes(newSpecialty.trim())) {
      setSpecialties([...specialties, newSpecialty.trim()]);
      setNewSpecialty('');
    }
  };

  const handleRemoveSpecialty = (index) => {
    const newSpecialties = [...specialties];
    newSpecialties.splice(index, 1);
    setSpecialties(newSpecialties);
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      // Create updated medical team object
      const updatedMedicalTeam = {
        ...medicalTeam,
        name,
        personnel: Number(personnel),
        status,
        specialties,
        location
      };
      
      console.log('Updated medical team:', updatedMedicalTeam);
      
      // Navigate back to the map with the updated medical team
      navigation.navigate('Map', { updatedMedicalTeam });
    } catch (error) {
      console.error('Error updating medical team:', error);
      alert('Failed to update medical team. Please try again.');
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
            title="Edit Medical Team" 
            left={(props) => (
              <View style={[props, styles.iconContainer, { backgroundColor: '#9C27B0' }]}>
                <MaterialCommunityIcons name="medical-bag" size={24} color="white" />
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
              label="Medical Team Name"
              value={name}
              onChangeText={setName}
              style={styles.input}
              mode="outlined"
              error={!!errors.name}
            />
            {errors.name ? <Text style={styles.errorText}>{errors.name}</Text> : null}
            
            <TextInput
              label="Personnel Count"
              value={personnel}
              onChangeText={setPersonnel}
              style={styles.input}
              mode="outlined"
              keyboardType="numeric"
              error={!!errors.personnel}
            />
            {errors.personnel ? <Text style={styles.errorText}>{errors.personnel}</Text> : null}
            
            <TextInput
              label="Status"
              value={status}
              onChangeText={setStatus}
              style={styles.input}
              mode="outlined"
              error={!!errors.status}
              placeholder="Active, Deployed, Standby"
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
            
            <Title style={styles.sectionTitle}>Specialties</Title>
            <View style={styles.specialtiesContainer}>
              {specialties.map((specialty, index) => (
                <Chip 
                  key={index} 
                  style={styles.chip}
                  onClose={() => handleRemoveSpecialty(index)}
                  mode="outlined"
                >
                  {specialty}
                </Chip>
              ))}
            </View>
            
            <View style={styles.rowContainer}>
              <TextInput
                label="New Specialty"
                value={newSpecialty}
                onChangeText={setNewSpecialty}
                style={[styles.input, { flex: 1, marginRight: 8 }]}
                mode="outlined"
                placeholder="e.g. Emergency, Surgery, Pediatric"
              />
              <Button 
                mode="contained" 
                onPress={handleAddSpecialty}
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
  specialtiesContainer: {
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

export default EditMedicalTeamScreen;