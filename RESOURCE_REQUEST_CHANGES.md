# Resource Request Screen Updates

## Summary
Updated ResourceRequestScreen.js to use category-based resource selection matching the backend database structure.

## Changes Made

### 1. Imports Added
- `INVENTORY_CATEGORIES`, `INVENTORY_ITEMS`, `CATEGORY_CONFIG`, `getItemsByCategory`, `getItemUnit`, `URGENCY_LEVELS` from `../utils/inventoryConstants`
- `Checkbox` component from `react-native-paper`

### 2. State Changes
**Removed:**
- `requestType` (supplies/logistics/shelter/medical)
- `title` field
- `items` array with free-form name/quantity/unit

**Added:**
- `selectedCategories` (array of category keys)
- `selectedItems` (nested object: `{category: {itemId: {selected: true, quantity: number}}}`)

**Updated:**
- `requestData` now only contains: `description`, `location`, `urgency`, `affectedPeople`, `contactPhone`

### 3. Handler Functions
**Replaced:**
- `handleAddItem`, `updateItem`, `removeItem`

**With:**
- `toggleCategory(category)` - Add/remove entire category
- `toggleItem(category, itemId)` - Add/remove specific item
- `updateItemQuantity(category, itemId, quantity)` - Update quantity for selected item

### 4. Form UI
**Old Structure:**
- 4 request type buttons (supplies/logistics/shelter/medical)
- Single request title field
- Conditional items list (only for supplies type)

**New Structure:**
- **Step 1:** Category selection - 4 cards with icons and colors from `CATEGORY_CONFIG`
  - Shelter (tents, blanketPacks, sleepingMats, lightingKits)
  - Medical (firstAidKits, medicationPacks, ivFluids)
  - Logistics (generators, flashlights, batteries)
  - Food (waterLiters, foodPacks, readyMeals)
  
- **Step 2:** Item selection per category
  - Expandable sections for each selected category
  - Checkbox list of items from `getItemsByCategory()`
  - Quantity input (numeric) and unit display for selected items
  
- **Step 3:** Location & details (unchanged fields)
  - Location with GPS button
  - Description (multiline)
  - Affected people count
  - Contact phone
  
- **Step 4:** Urgency level (updated to use `URGENCY_LEVELS`)
  - LOW, MEDIUM, HIGH, CRITICAL with colors

### 5. Submit Function
**Updated `handleSubmitRequest`:**
- Validates that at least one category is selected
- Validates that at least one item is selected
- Validates location is provided
- Builds `items` array in backend format:
  ```javascript
  [{
    category: "shelter",
    itemName: "tents",
    quantity: 10,
    unit: "units"
  }]
  ```
- Creates payload matching backend `ResourceRequest` schema:
  ```javascript
  {
    userId, userName, userEmail, contactPhone,
    location: { latitude, longitude, address },
    items: [...],
    urgency, description, affectedPeople,
    status: 'pending'
  }
  ```
- Shows appropriate success messages:
  - Assignment to relief center (with name and distance)
  - Escalation to super admin (if no centers available)

### 6. Reset Function
- Clears `selectedCategories` array
- Clears `selectedItems` object
- Resets `requestData` fields

## Backend Compatibility
The updated form now submits data in the exact format expected by the backend:
- **POST /api/resource-requests**
- Items array with category, itemName, quantity, unit
- Location object with latitude, longitude, address
- Proper user identification fields

## Database Structure Match
All items match the Super Admin Inventory document (MongoDB _id: 6922fe1cf9dd8cc8d89e42dc):
- **Shelter:** 4 items (tents, blanketPacks, sleepingMats, lightingKits)
- **Medical:** 3 items (firstAidKits, medicationPacks, ivFluids)
- **Logistics:** 3 items (generators, flashlights, batteries)
- **Food:** 3 items (waterLiters, foodPacks, readyMeals)

## Testing Checklist
- [ ] Form displays 4 category cards correctly
- [ ] Category selection toggles work
- [ ] Item checkboxes appear for selected categories
- [ ] Quantity inputs update correctly
- [ ] GPS location button works
- [ ] Form validation prevents empty submissions
- [ ] Submit creates correct payload structure
- [ ] Success messages show assignment/escalation info
- [ ] Form resets after successful submission
- [ ] Request appears in history tab
