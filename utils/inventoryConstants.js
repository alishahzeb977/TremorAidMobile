// Inventory Constants - Matches Backend Database Structure
// Updated: 2025-11-24

export const INVENTORY_CATEGORIES = {
  SHELTER: 'shelter',
  MEDICAL: 'medical',
  LOGISTICS: 'logistics',
  FOOD: 'food',
};

export const INVENTORY_ITEMS = {
  // Shelter Category (4 items)
  shelter: {
    tents: { id: 'tents', label: 'Tents', unit: 'units', icon: 'tent' },
    blanketPacks: { id: 'blanketPacks', label: 'Blanket Packs', unit: 'packs', icon: 'bag-suitcase' },
    sleepingMats: { id: 'sleepingMats', label: 'Sleeping Mats', unit: 'units', icon: 'bed' },
    lightingKits: { id: 'lightingKits', label: 'Lighting Kits', unit: 'kits', icon: 'lightbulb' },
  },
  
  // Medical Category (3 items)
  medical: {
    firstAidKits: { id: 'firstAidKits', label: 'First Aid Kits', unit: 'kits', icon: 'medical-bag' },
    medicationPacks: { id: 'medicationPacks', label: 'Medication Packs', unit: 'packs', icon: 'pill' },
    ivFluids: { id: 'ivFluids', label: 'IV Fluids', unit: 'units', icon: 'water' },
  },
  
  // Logistics Category (3 items)
  logistics: {
    generators: { id: 'generators', label: 'Generators', unit: 'units', icon: 'engine' },
    flashlights: { id: 'flashlights', label: 'Flashlights', unit: 'units', icon: 'flashlight' },
    batteries: { id: 'batteries', label: 'Batteries', unit: 'packs', icon: 'battery' },
  },
  
  // Food Category (3 items)
  food: {
    waterLiters: { id: 'waterLiters', label: 'Water', unit: 'liters', icon: 'water' },
    foodPacks: { id: 'foodPacks', label: 'Food Packs', unit: 'packs', icon: 'food' },
    readyMeals: { id: 'readyMeals', label: 'Ready Meals', unit: 'meals', icon: 'food-variant' },
  },
};

// Category metadata
export const CATEGORY_CONFIG = {
  [INVENTORY_CATEGORIES.SHELTER]: {
    name: 'Shelter',
    icon: 'home-roof',
    color: '#2196F3',
    bgColor: '#E3F2FD',
    description: 'Temporary housing and shelter supplies',
  },
  [INVENTORY_CATEGORIES.MEDICAL]: {
    name: 'Medical',
    icon: 'medical-bag',
    color: '#F44336',
    bgColor: '#FFEBEE',
    description: 'Medical supplies and equipment',
  },
  [INVENTORY_CATEGORIES.LOGISTICS]: {
    name: 'Logistics',
    icon: 'flash',
    color: '#FF9800',
    bgColor: '#FFF3E0',
    description: 'Power and lighting equipment',
  },
  [INVENTORY_CATEGORIES.FOOD]: {
    name: 'Food & Water',
    icon: 'food-apple',
    color: '#4CAF50',
    bgColor: '#E8F5E9',
    description: 'Food supplies and drinking water',
  },
};

// Get all items as flat array
export const getAllItems = () => {
  const allItems = [];
  Object.keys(INVENTORY_ITEMS).forEach(category => {
    Object.values(INVENTORY_ITEMS[category]).forEach(item => {
      allItems.push({
        ...item,
        category,
      });
    });
  });
  return allItems;
};

// Get items by category
export const getItemsByCategory = (category) => {
  return Object.values(INVENTORY_ITEMS[category] || {});
};

// Get item display name
export const getItemDisplayName = (itemId) => {
  for (const category in INVENTORY_ITEMS) {
    if (INVENTORY_ITEMS[category][itemId]) {
      return INVENTORY_ITEMS[category][itemId].label;
    }
  }
  return itemId;
};

// Get item unit
export const getItemUnit = (itemId) => {
  for (const category in INVENTORY_ITEMS) {
    if (INVENTORY_ITEMS[category][itemId]) {
      return INVENTORY_ITEMS[category][itemId].unit;
    }
  }
  return 'units';
};

// Urgency levels
export const URGENCY_LEVELS = {
  LOW: { value: 'low', label: 'Low', color: '#4CAF50', icon: 'information' },
  MEDIUM: { value: 'medium', label: 'Medium', color: '#FF9800', icon: 'alert' },
  HIGH: { value: 'high', label: 'High', color: '#F44336', icon: 'alert-circle' },
  CRITICAL: { value: 'critical', label: 'Critical', color: '#B71C1C', icon: 'alert-octagon' },
};
