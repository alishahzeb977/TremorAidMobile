import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {
  Text,
  TextInput,
  Button,
  Card,
  Title,
  Checkbox,
  Divider,
  HelperText,
} from 'react-native-paper';
import SafeScreenContainer from '../../components/SafeScreenContainer';

const CreateReliefCenterScreen = ({ navigation, route }) => {
  // Get location from map if passed
  const { latitude, longitude, address } = route.params || {};

  const [formData, setFormData] = useState({
    name: '',
    types: [],
    location: {
      latitude: latitude || '',
      longitude: longitude || '',
      address: address || '',
    },
    adminName: '',
    adminEmail: '',
    initialInventory: {
      shelter: {
        tents: '',
        blanketPacks: '',
        sleepingMats: '',
        lightingKits: '',
      },
      medical: {
        firstAidKits: '',
        traumaKits: '',
        medicationPacks: '',
        ivFluids: '',
      },
      logistics: {
        waterLiters: '',
        foodPacks: '',
        fuelLiters: '',
        transportVehicles: '',
        rescueToolsKit: '',
      },
    },
  });

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const theme = {
    colors: {
      primary: '#2170A5',
      accent: '#03dac4',
      background: '#f6f6f6',
      surface: '#ffffff',
      error: '#B00020',
    },
  };

  const updateFormData = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const updateLocation = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      location: { ...prev.location, [field]: value },
    }));
    if (errors[`location.${field}`]) {
      setErrors((prev) => ({ ...prev, [`location.${field}`]: '' }));
    }
  };

  const updateInventory = (category, item, value) => {
    setFormData((prev) => ({
      ...prev,
      initialInventory: {
        ...prev.initialInventory,
        [category]: {
          ...prev.initialInventory[category],
          [item]: value,
        },
      },
    }));
  };

  const toggleType = (type) => {
    setFormData((prev) => ({
      ...prev,
      types: prev.types.includes(type)
        ? prev.types.filter((t) => t !== type)
        : [...prev.types, type],
    }));
    if (errors.types) {
      setErrors((prev) => ({ ...prev, types: '' }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Relief center name is required';
    }

    if (formData.types.length === 0) {
      newErrors.types = 'Select at least one relief center type';
    }

    if (!formData.location.latitude || !formData.location.longitude) {
      newErrors.location = 'Location coordinates are required';
    }

    if (!formData.location.address.trim()) {
      newErrors['location.address'] = 'Address is required';
    }

    if (!formData.adminName.trim()) {
      newErrors.adminName = 'Admin name is required';
    }

    if (!formData.adminEmail.trim()) {
      newErrors.adminEmail = 'Admin email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.adminEmail)) {
      newErrors.adminEmail = 'Invalid email format';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      Alert.alert('Validation Error', 'Please fill in all required fields');
      return;
    }

    setLoading(true);

    try {
      // Convert inventory values to numbers
      const processedInventory = {};
      Object.keys(formData.initialInventory).forEach((category) => {
        processedInventory[category] = {};
        Object.keys(formData.initialInventory[category]).forEach((item) => {
          const value = formData.initialInventory[category][item];
          processedInventory[category][item] = value ? parseInt(value, 10) : 0;
        });
      });

      const requestData = {
        ...formData,
        location: {
          latitude: parseFloat(formData.location.latitude),
          longitude: parseFloat(formData.location.longitude),
          address: formData.location.address,
        },
        initialInventory: processedInventory,
      };

      const API_BASE_URL = 'http://192.168.18.42:3000';
      const response = await fetch(`${API_BASE_URL}/api/relief-centers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      });

      const result = await response.json();

      if (result.success) {
        Alert.alert(
          'Success',
          `Relief center created successfully!\n\nAdmin Credentials:\nEmail: ${result.adminCredentials.email}\nTemporary Password: ${result.adminCredentials.temporaryPassword}\n\nPlease share these credentials with the admin.`,
          [
            {
              text: 'OK',
              onPress: () => navigation.goBack(),
            },
          ]
        );
      } else {
        Alert.alert('Error', result.message || 'Failed to create relief center');
      }
    } catch (error) {
      console.error('Error creating relief center:', error);
      Alert.alert('Error', 'Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const openMapSelector = () => {
    // Navigate to map screen in "select location" mode
    navigation.navigate('Map', {
      selectLocationMode: true,
      onLocationSelected: (coords) => {
        setFormData((prev) => ({
          ...prev,
          location: {
            ...prev.location,
            latitude: coords.latitude.toString(),
            longitude: coords.longitude.toString(),
          },
        }));
      },
    });
  };

  return (
    <SafeScreenContainer>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <Card style={styles.card}>
            <Card.Content>
              <Title style={styles.sectionTitle}>Basic Information</Title>

              <TextInput
                label="Relief Center Name *"
                value={formData.name}
                onChangeText={(value) => updateFormData('name', value)}
                mode="outlined"
                style={styles.input}
                error={!!errors.name}
              />
              <HelperText type="error" visible={!!errors.name}>
                {errors.name}
              </HelperText>

              <Text style={styles.label}>Relief Center Types *</Text>
              <View style={styles.checkboxContainer}>
                <Checkbox.Item
                  label="Shelter"
                  status={formData.types.includes('shelter') ? 'checked' : 'unchecked'}
                  onPress={() => toggleType('shelter')}
                  color={theme.colors.primary}
                />
                <Checkbox.Item
                  label="Medical"
                  status={formData.types.includes('medical') ? 'checked' : 'unchecked'}
                  onPress={() => toggleType('medical')}
                  color={theme.colors.primary}
                />
                <Checkbox.Item
                  label="Logistics"
                  status={formData.types.includes('logistics') ? 'checked' : 'unchecked'}
                  onPress={() => toggleType('logistics')}
                  color={theme.colors.primary}
                />
              </View>
              <HelperText type="error" visible={!!errors.types}>
                {errors.types}
              </HelperText>

              <Divider style={styles.divider} />
              <Title style={styles.sectionTitle}>Location</Title>

              <Button
                mode="outlined"
                onPress={openMapSelector}
                style={styles.mapButton}
                icon="map-marker"
              >
                Select Location on Map
              </Button>

              <View style={styles.row}>
                <TextInput
                  label="Latitude *"
                  value={formData.location.latitude}
                  onChangeText={(value) => updateLocation('latitude', value)}
                  mode="outlined"
                  style={[styles.input, styles.halfInput]}
                  keyboardType="numeric"
                  error={!!errors.location}
                />
                <TextInput
                  label="Longitude *"
                  value={formData.location.longitude}
                  onChangeText={(value) => updateLocation('longitude', value)}
                  mode="outlined"
                  style={[styles.input, styles.halfInput]}
                  keyboardType="numeric"
                  error={!!errors.location}
                />
              </View>

              <TextInput
                label="Address *"
                value={formData.location.address}
                onChangeText={(value) => updateLocation('address', value)}
                mode="outlined"
                style={styles.input}
                multiline
                numberOfLines={2}
                error={!!errors['location.address']}
              />
              <HelperText type="error" visible={!!errors['location.address']}>
                {errors['location.address']}
              </HelperText>

              <Divider style={styles.divider} />
              <Title style={styles.sectionTitle}>Admin Details</Title>

              <TextInput
                label="Admin Full Name *"
                value={formData.adminName}
                onChangeText={(value) => updateFormData('adminName', value)}
                mode="outlined"
                style={styles.input}
                error={!!errors.adminName}
              />
              <HelperText type="error" visible={!!errors.adminName}>
                {errors.adminName}
              </HelperText>

              <TextInput
                label="Admin Email *"
                value={formData.adminEmail}
                onChangeText={(value) => updateFormData('adminEmail', value)}
                mode="outlined"
                style={styles.input}
                keyboardType="email-address"
                autoCapitalize="none"
                error={!!errors.adminEmail}
              />
              <HelperText type="error" visible={!!errors.adminEmail}>
                {errors.adminEmail}
              </HelperText>

              <HelperText type="info">
                A temporary password will be generated and sent to this email
              </HelperText>

              <Divider style={styles.divider} />
              <Title style={styles.sectionTitle}>Initial Inventory (Optional)</Title>

              {formData.types.includes('shelter') && (
                <>
                  <Text style={styles.categoryLabel}>Shelter Items</Text>
                  <View style={styles.row}>
                    <TextInput
                      label="Tents"
                      value={formData.initialInventory.shelter.tents}
                      onChangeText={(value) => updateInventory('shelter', 'tents', value)}
                      mode="outlined"
                      style={[styles.input, styles.halfInput]}
                      keyboardType="numeric"
                    />
                    <TextInput
                      label="Blanket Packs"
                      value={formData.initialInventory.shelter.blanketPacks}
                      onChangeText={(value) =>
                        updateInventory('shelter', 'blanketPacks', value)
                      }
                      mode="outlined"
                      style={[styles.input, styles.halfInput]}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={styles.row}>
                    <TextInput
                      label="Sleeping Mats"
                      value={formData.initialInventory.shelter.sleepingMats}
                      onChangeText={(value) =>
                        updateInventory('shelter', 'sleepingMats', value)
                      }
                      mode="outlined"
                      style={[styles.input, styles.halfInput]}
                      keyboardType="numeric"
                    />
                    <TextInput
                      label="Lighting Kits"
                      value={formData.initialInventory.shelter.lightingKits}
                      onChangeText={(value) =>
                        updateInventory('shelter', 'lightingKits', value)
                      }
                      mode="outlined"
                      style={[styles.input, styles.halfInput]}
                      keyboardType="numeric"
                    />
                  </View>
                </>
              )}

              {formData.types.includes('medical') && (
                <>
                  <Text style={styles.categoryLabel}>Medical Items</Text>
                  <View style={styles.row}>
                    <TextInput
                      label="First Aid Kits"
                      value={formData.initialInventory.medical.firstAidKits}
                      onChangeText={(value) =>
                        updateInventory('medical', 'firstAidKits', value)
                      }
                      mode="outlined"
                      style={[styles.input, styles.halfInput]}
                      keyboardType="numeric"
                    />
                    <TextInput
                      label="Trauma Kits"
                      value={formData.initialInventory.medical.traumaKits}
                      onChangeText={(value) => updateInventory('medical', 'traumaKits', value)}
                      mode="outlined"
                      style={[styles.input, styles.halfInput]}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={styles.row}>
                    <TextInput
                      label="Medication Packs"
                      value={formData.initialInventory.medical.medicationPacks}
                      onChangeText={(value) =>
                        updateInventory('medical', 'medicationPacks', value)
                      }
                      mode="outlined"
                      style={[styles.input, styles.halfInput]}
                      keyboardType="numeric"
                    />
                    <TextInput
                      label="IV Fluids"
                      value={formData.initialInventory.medical.ivFluids}
                      onChangeText={(value) => updateInventory('medical', 'ivFluids', value)}
                      mode="outlined"
                      style={[styles.input, styles.halfInput]}
                      keyboardType="numeric"
                    />
                  </View>
                </>
              )}

              {formData.types.includes('logistics') && (
                <>
                  <Text style={styles.categoryLabel}>Logistics Items</Text>
                  <View style={styles.row}>
                    <TextInput
                      label="Water (Liters)"
                      value={formData.initialInventory.logistics.waterLiters}
                      onChangeText={(value) =>
                        updateInventory('logistics', 'waterLiters', value)
                      }
                      mode="outlined"
                      style={[styles.input, styles.halfInput]}
                      keyboardType="numeric"
                    />
                    <TextInput
                      label="Food Packs"
                      value={formData.initialInventory.logistics.foodPacks}
                      onChangeText={(value) => updateInventory('logistics', 'foodPacks', value)}
                      mode="outlined"
                      style={[styles.input, styles.halfInput]}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={styles.row}>
                    <TextInput
                      label="Fuel (Liters)"
                      value={formData.initialInventory.logistics.fuelLiters}
                      onChangeText={(value) =>
                        updateInventory('logistics', 'fuelLiters', value)
                      }
                      mode="outlined"
                      style={[styles.input, styles.halfInput]}
                      keyboardType="numeric"
                    />
                    <TextInput
                      label="Transport Vehicles"
                      value={formData.initialInventory.logistics.transportVehicles}
                      onChangeText={(value) =>
                        updateInventory('logistics', 'transportVehicles', value)
                      }
                      mode="outlined"
                      style={[styles.input, styles.halfInput]}
                      keyboardType="numeric"
                    />
                  </View>
                  <TextInput
                    label="Rescue Tools Kit"
                    value={formData.initialInventory.logistics.rescueToolsKit}
                    onChangeText={(value) =>
                      updateInventory('logistics', 'rescueToolsKit', value)
                    }
                    mode="outlined"
                    style={styles.input}
                    keyboardType="numeric"
                  />
                </>
              )}

              <Button
                mode="contained"
                onPress={handleSubmit}
                loading={loading}
                disabled={loading}
                style={styles.submitButton}
                contentStyle={styles.buttonContent}
              >
                Create Relief Center
              </Button>
            </Card.Content>
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeScreenContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f6f6f6',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  card: {
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2170A5',
    marginBottom: 12,
  },
  input: {
    marginBottom: 8,
    backgroundColor: '#fff',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  halfInput: {
    flex: 1,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginTop: 8,
    marginBottom: 4,
  },
  checkboxContainer: {
    marginBottom: 8,
  },
  mapButton: {
    marginBottom: 16,
  },
  divider: {
    marginVertical: 16,
  },
  categoryLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#555',
    marginTop: 8,
    marginBottom: 8,
  },
  submitButton: {
    marginTop: 24,
    backgroundColor: '#2170A5',
  },
  buttonContent: {
    paddingVertical: 8,
  },
});

export default CreateReliefCenterScreen;
