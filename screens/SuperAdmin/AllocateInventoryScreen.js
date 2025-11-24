import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Text, TextInput, Button, Card, Title, Divider } from 'react-native-paper';
import SafeScreenContainer from '../../components/SafeScreenContainer';

const AllocateInventoryScreen = ({ navigation, route }) => {
  const { centerId } = route.params;
  const [centerName, setCenterName] = useState('');
  const [centerTypes, setCenterTypes] = useState([]);
  const [loading, setLoading] = useState(false);

  const [inventory, setInventory] = useState({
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
  });

  const [notes, setNotes] = useState('');

  const theme = {
    colors: {
      primary: '#2170A5',
      background: '#f6f6f6',
    },
  };

  useEffect(() => {
    fetchCenterInfo();
  }, [centerId]);

  const fetchCenterInfo = async () => {
    try {
      const API_BASE_URL = 'http://192.168.18.42:3000';
      const response = await fetch(`${API_BASE_URL}/api/relief-centers/${centerId}`);
      const result = await response.json();

      if (result.success) {
        setCenterName(result.reliefCenter.name);
        setCenterTypes(result.reliefCenter.types);
      } else {
        // Mock data
        setCenterName('Central Relief Center');
        setCenterTypes(['shelter', 'medical', 'logistics']);
      }
    } catch (error) {
      console.error('Error fetching center info:', error);
    }
  };

  const updateInventory = (category, item, value) => {
    setInventory((prev) => ({
      ...prev,
      [category]: {
        ...prev[category],
        [item]: value,
      },
    }));
  };

  const handleSubmit = async () => {
    // Convert inventory to items array (only non-empty values)
    const items = [];
    Object.entries(inventory).forEach(([category, categoryItems]) => {
      Object.entries(categoryItems).forEach(([itemName, quantity]) => {
        if (quantity && parseInt(quantity, 10) > 0) {
          items.push({
            category,
            itemName,
            quantity: parseInt(quantity, 10),
            unit: category === 'logistics' && (itemName === 'waterLiters' || itemName === 'fuelLiters') 
              ? 'liters' 
              : 'units',
          });
        }
      });
    });

    if (items.length === 0) {
      Alert.alert('Error', 'Please add at least one item to allocate');
      return;
    }

    setLoading(true);

    try {
      const API_BASE_URL = 'http://192.168.18.42:3000';
      const response = await fetch(
        `${API_BASE_URL}/api/relief-centers/${centerId}/inventory`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ items, notes }),
        }
      );

      const result = await response.json();

      if (result.success) {
        Alert.alert('Success', 'Inventory allocated successfully', [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]);
      } else {
        Alert.alert('Error', result.message || 'Failed to allocate inventory');
      }
    } catch (error) {
      console.error('Error allocating inventory:', error);
      Alert.alert('Error', 'Network error. Please try again.');
    } finally {
      setLoading(false);
    }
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
              <Title style={styles.title}>Allocate Inventory</Title>
              <Text style={styles.subtitle}>To: {centerName}</Text>

              <Divider style={styles.divider} />

              {centerTypes.includes('shelter') && (
                <>
                  <Text style={styles.categoryTitle}>Shelter Items</Text>
                  <View style={styles.row}>
                    <TextInput
                      label="Tents"
                      value={inventory.shelter.tents}
                      onChangeText={(value) => updateInventory('shelter', 'tents', value)}
                      mode="outlined"
                      style={[styles.input, styles.halfInput]}
                      keyboardType="numeric"
                    />
                    <TextInput
                      label="Blanket Packs"
                      value={inventory.shelter.blanketPacks}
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
                      value={inventory.shelter.sleepingMats}
                      onChangeText={(value) =>
                        updateInventory('shelter', 'sleepingMats', value)
                      }
                      mode="outlined"
                      style={[styles.input, styles.halfInput]}
                      keyboardType="numeric"
                    />
                    <TextInput
                      label="Lighting Kits"
                      value={inventory.shelter.lightingKits}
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

              {centerTypes.includes('medical') && (
                <>
                  <Text style={styles.categoryTitle}>Medical Items</Text>
                  <View style={styles.row}>
                    <TextInput
                      label="First Aid Kits"
                      value={inventory.medical.firstAidKits}
                      onChangeText={(value) =>
                        updateInventory('medical', 'firstAidKits', value)
                      }
                      mode="outlined"
                      style={[styles.input, styles.halfInput]}
                      keyboardType="numeric"
                    />
                    <TextInput
                      label="Trauma Kits"
                      value={inventory.medical.traumaKits}
                      onChangeText={(value) =>
                        updateInventory('medical', 'traumaKits', value)
                      }
                      mode="outlined"
                      style={[styles.input, styles.halfInput]}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={styles.row}>
                    <TextInput
                      label="Medication Packs"
                      value={inventory.medical.medicationPacks}
                      onChangeText={(value) =>
                        updateInventory('medical', 'medicationPacks', value)
                      }
                      mode="outlined"
                      style={[styles.input, styles.halfInput]}
                      keyboardType="numeric"
                    />
                    <TextInput
                      label="IV Fluids"
                      value={inventory.medical.ivFluids}
                      onChangeText={(value) => updateInventory('medical', 'ivFluids', value)}
                      mode="outlined"
                      style={[styles.input, styles.halfInput]}
                      keyboardType="numeric"
                    />
                  </View>
                </>
              )}

              {centerTypes.includes('logistics') && (
                <>
                  <Text style={styles.categoryTitle}>Logistics Items</Text>
                  <View style={styles.row}>
                    <TextInput
                      label="Water (Liters)"
                      value={inventory.logistics.waterLiters}
                      onChangeText={(value) =>
                        updateInventory('logistics', 'waterLiters', value)
                      }
                      mode="outlined"
                      style={[styles.input, styles.halfInput]}
                      keyboardType="numeric"
                    />
                    <TextInput
                      label="Food Packs"
                      value={inventory.logistics.foodPacks}
                      onChangeText={(value) =>
                        updateInventory('logistics', 'foodPacks', value)
                      }
                      mode="outlined"
                      style={[styles.input, styles.halfInput]}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={styles.row}>
                    <TextInput
                      label="Fuel (Liters)"
                      value={inventory.logistics.fuelLiters}
                      onChangeText={(value) =>
                        updateInventory('logistics', 'fuelLiters', value)
                      }
                      mode="outlined"
                      style={[styles.input, styles.halfInput]}
                      keyboardType="numeric"
                    />
                    <TextInput
                      label="Transport Vehicles"
                      value={inventory.logistics.transportVehicles}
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
                    value={inventory.logistics.rescueToolsKit}
                    onChangeText={(value) =>
                      updateInventory('logistics', 'rescueToolsKit', value)
                    }
                    mode="outlined"
                    style={styles.input}
                    keyboardType="numeric"
                  />
                </>
              )}

              <Divider style={styles.divider} />

              <TextInput
                label="Notes (Optional)"
                value={notes}
                onChangeText={setNotes}
                mode="outlined"
                style={styles.input}
                multiline
                numberOfLines={3}
                placeholder="Add any notes about this allocation..."
              />

              <Button
                mode="contained"
                onPress={handleSubmit}
                loading={loading}
                disabled={loading}
                style={styles.submitButton}
                contentStyle={styles.buttonContent}
              >
                Allocate Inventory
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
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#2170A5',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginTop: 4,
  },
  divider: {
    marginVertical: 16,
  },
  categoryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginTop: 8,
    marginBottom: 12,
  },
  input: {
    marginBottom: 12,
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
  submitButton: {
    marginTop: 16,
    backgroundColor: '#2170A5',
  },
  buttonContent: {
    paddingVertical: 8,
  },
});

export default AllocateInventoryScreen;
