from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import joblib
import pandas as pd
import httpx
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

# Allow CORS with more specific settings
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
    expose_headers=["*"]
)

# Load the trained model
try:
    model_data = joblib.load("aftershock_prediction_model.pkl")
    print("Model data loaded successfully")
    print(f"Model data type: {type(model_data)}")
    print(f"Model data keys: {model_data.keys() if isinstance(model_data, dict) else 'Not a dict'}")
    
    # If it's a dictionary, try to find the actual model
    if isinstance(model_data, dict):
        # Common keys where the model might be stored
        possible_keys = ['model', 'classifier', 'estimator', 'trained_model', 'best_model']
        model = None
        
        for key in possible_keys:
            if key in model_data:
                model = model_data[key]
                print(f"Found model in key: {key}")
                break
        
        if model is None:
            # If no common key found, print all keys and their types
            print("Available keys and their types:")
            for key, value in model_data.items():
                print(f"  {key}: {type(value)}")
            # Try the first value that looks like a model
            for key, value in model_data.items():
                if hasattr(value, 'predict_proba'):
                    model = value
                    print(f"Using model from key: {key}")
                    break
    else:
        model = model_data
    
    if model is None:
        raise ValueError("Could not find a valid model in the pickle file")
        
    print(f"Final model type: {type(model)}")
    print(f"Model has predict_proba: {hasattr(model, 'predict_proba')}")
    print(f"Model expects {model.n_features_in_} features")
    
    # Print additional info from the model_data dictionary
    if isinstance(model_data, dict):
        if 'feature_columns' in model_data:
            print(f"Feature columns: {model_data['feature_columns']}")
        if 'magType_columns' in model_data:
            print(f"MagType columns: {model_data['magType_columns']}")
        if 'data_info' in model_data:
            print(f"Data info: {model_data['data_info']}")
    
except Exception as e:
    print(f"Error loading model: {e}")
    raise e

class Earthquake(BaseModel):
    magnitude: float
    depth: float
    longitude: float
    latitude: float
    mag_type: str

class EarthquakeBatch(BaseModel):
    earthquakes: list[Earthquake]

import numpy as np
from datetime import datetime

def create_features(earthquake: Earthquake):
    """Create the full 24-feature vector expected by the model"""
    
    # Basic features
    mag = earthquake.magnitude
    depth = earthquake.depth
    latitude = earthquake.latitude
    longitude = earthquake.longitude
    
    # Engineered features (matching training data)
    mag_squared = mag ** 2
    depth_log = np.log(max(depth, 0.1))  # Avoid log(0)
    mag_depth_ratio = mag / max(depth, 0.1)  # Avoid division by 0
    
    # Time features (using current time as approximation)
    now = datetime.now()
    hour = now.hour
    day_of_week = now.weekday()
    month = now.month
    year = now.year
    
    # Recent activity features (using defaults for simplicity)
    recent_activity_30d = 0  # Would need historical data
    recent_avg_mag_30d = mag  # Approximation
    recent_max_mag_30d = mag  # Approximation
    
    # Location features
    lat_abs = abs(latitude)
    distance_from_equator = lat_abs
    
    # One-hot encoded magnitude types
    magtype_columns = model_data['magType_columns']
    magtype_features = [0] * len(magtype_columns)
    
    # Map the magnitude type to the correct column
    mag_type_lower = earthquake.mag_type.lower()
    for i, col in enumerate(magtype_columns):
        if mag_type_lower in col.lower():
            magtype_features[i] = 1
            break
    
    # Combine all features in the correct order
    features = [
        mag, depth, latitude, longitude, mag_squared, depth_log, mag_depth_ratio,
        hour, day_of_week, month, year, recent_activity_30d, recent_avg_mag_30d,
        recent_max_mag_30d, lat_abs, distance_from_equator
    ] + magtype_features
    
    return features

def get_mag_type_numeric(mag_type):
    # This function is no longer needed since we use one-hot encoding
    mag_type_encoding = {
        "ml": 1,
        "mb": 2,
        "mw": 3,
        "md": 4,
        "unknown": 0
    }
    return mag_type_encoding.get(mag_type.lower(), 0)

@app.post("/predict/")
def predict(earthquake: Earthquake):
    try:
        print(f"Received prediction request: magnitude={earthquake.magnitude}, depth={earthquake.depth}, lat={earthquake.latitude}, lon={earthquake.longitude}, mag_type={earthquake.mag_type}")
        
        # Create the full feature vector
        features = create_features(earthquake)
        print(f"Created {len(features)} features: {features}")
        
        # Make prediction
        prediction = model.predict_proba([features])[0][1]
        print(f"Model prediction: {prediction}")
        
        risk_level = "Low"
        if prediction > 0.7:
            risk_level = "High"
        elif prediction > 0.4:
            risk_level = "Medium"

        result = {"aftershock_probability": prediction, "risk_level": risk_level}
        print(f"Returning result: {result}")
        return result
    except Exception as e:
        print(f"Error in predict endpoint: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/predict-batch/")
def predict_batch(batch: EarthquakeBatch):
    try:
        print(f"Received batch prediction request for {len(batch.earthquakes)} earthquakes")
        results = []
        for i, earthquake in enumerate(batch.earthquakes):
            print(f"Processing earthquake {i+1}: magnitude={earthquake.magnitude}, depth={earthquake.depth}")
            
            # Create the full feature vector
            features = create_features(earthquake)
            
            prediction = model.predict_proba([features])[0][1]
            
            risk_level = "Low"
            if prediction > 0.7:
                risk_level = "High"
            elif prediction > 0.4:
                risk_level = "Medium"

            results.append({
                "aftershock_probability": prediction, 
                "risk_level": risk_level
            })
        
        print(f"Batch prediction completed successfully for {len(results)} earthquakes")
        return {"predictions": results}
    except Exception as e:
        print(f"Error in predict_batch endpoint: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/ping/")
async def ping():
    """Simple endpoint to test connectivity"""
    return {"status": "ok", "message": "Server is running"}

@app.get("/test-model/")
async def test_model():
    """Test endpoint to check if model is working"""
    try:
        # Create a test earthquake object
        test_earthquake = Earthquake(
            magnitude=5.0,
            depth=10.0,
            longitude=70.0,
            latitude=30.0,
            mag_type='mb'
        )
        
        # Create features using our feature engineering function
        features = create_features(test_earthquake)
        print(f"Test features ({len(features)}): {features}")
        
        prediction = model.predict_proba([features])[0][1]
        return {
            "status": "ok", 
            "test_prediction": prediction,
            "feature_count": len(features),
            "expected_features": model.n_features_in_,
            "message": "Model is working correctly"
        }
    except Exception as e:
        return {
            "status": "error",
            "message": f"Model test failed: {str(e)}"
        }

@app.get("/fetch-earthquakes/")
async def fetch_earthquakes():
    USGS_API_URL = 'https://earthquake.usgs.gov/fdsnws/event/1/query'
    params = {
        'format': 'geojson',
        'starttime': '2024-01-01',
        'endtime': '2024-01-31',
        'minmagnitude': 2.0,
        'minlatitude': 23.7,
        'maxlatitude': 37.1,
        'minlongitude': 60.9,
        'maxlongitude': 77.1,
    }
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(USGS_API_URL, params=params)
        response.raise_for_status()
        data = response.json()
        
        earthquakes = []
        for feature in data['features']:
            properties = feature['properties']
            geometry = feature['geometry']
            earthquakes.append({
                "id": feature['id'],
                "magnitude": properties['mag'],
                "place": properties['place'],
                "time": properties['time'],
                "depth": geometry['coordinates'][2],
                "latitude": geometry['coordinates'][1],
                "longitude": geometry['coordinates'][0],
                "mag_type": properties['magType']
            })
        return earthquakes
    except httpx.HTTPStatusError as e:
        raise HTTPException(status_code=e.response.status_code, detail=f"Error fetching data from USGS: {e}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"An unexpected error occurred: {e}")
