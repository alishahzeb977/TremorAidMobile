from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.responses import FileResponse
from pydantic import BaseModel
import joblib
import pandas as pd
import httpx
from fastapi.middleware.cors import CORSMiddleware
from ultralytics import YOLO
from severity_classifier_wrapper import SeverityClassifierProduction
import numpy as np
from datetime import datetime
from PIL import Image, ImageDraw, ImageFont
import io
import os
import shutil
from typing import List, Optional
import math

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

# Load YOLO model for damage detection
try:
    yolo_model = YOLO("yolo_structures_best.pt")
    print("✅ YOLO damage detection model loaded successfully")
    print(f"   Model type: {type(yolo_model)}")
except Exception as e:
    print(f"❌ Error loading YOLO model: {e}")
    raise e

# Load EfficientNet severity classifier with production wrapper
try:
    severity_classifier = SeverityClassifierProduction(
        model_path="best_efficientnet_severity.keras",
        confidence_threshold=0.70,  # 70% confidence threshold
        entropy_threshold=1.2       # Entropy-based uncertainty detection
    )
    print("✅ EfficientNet severity classifier loaded successfully")
    print(f"   Confidence threshold: 70%")
    print(f"   Classes: {severity_classifier.severity_names}")
except Exception as e:
    print(f"❌ Error loading severity classifier: {e}")
    raise e

# Create directories for temporary file storage
UPLOAD_DIR = "temp_uploads"
RESULT_DIR = "results"
os.makedirs(UPLOAD_DIR, exist_ok=True)
os.makedirs(RESULT_DIR, exist_ok=True)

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


# ==================== DAMAGE ASSESSMENT PIPELINE ====================

def calculate_risk_score(severity_class: int, detection_count: int) -> dict:
    """
    Calculate overall risk score based on severity and number of detections.
    
    Formula: risk_score = severity_weight × (1 + log₁₀(detection_count))
    """
    severity_weights = {
        0: 0,   # No damage
        1: 1,   # Minor
        2: 2,   # Moderate
        3: 3,   # Severe
        4: 4    # Critical/Destroyed
    }
    
    weight = severity_weights.get(severity_class, 0)
    
    # Add logarithmic scaling for multiple detections
    if detection_count > 0:
        risk_score = weight * (1 + math.log10(detection_count))
    else:
        risk_score = 0
    
    # Determine risk level
    if risk_score >= 8:
        risk_level = "CRITICAL"
        color = "#d32f2f"
    elif risk_score >= 5:
        risk_level = "HIGH"
        color = "#f57c00"
    elif risk_score >= 2:
        risk_level = "MODERATE"
        color = "#fbc02d"
    else:
        risk_level = "LOW"
        color = "#388e3c"
    
    return {
        "risk_score": round(risk_score, 2),
        "risk_level": risk_level,
        "color": color,
        "severity_weight": weight,
        "detection_count": detection_count
    }


def draw_detections_on_image(image_path: str, detections: list) -> str:
    """Draw bounding boxes and labels on the image."""
    img = Image.open(image_path)
    draw = ImageDraw.Draw(img)
    
    # Try to load a font, fallback to default
    try:
        font = ImageFont.truetype("arial.ttf", 20)
        small_font = ImageFont.truetype("arial.ttf", 16)
    except:
        font = ImageFont.load_default()
        small_font = ImageFont.load_default()
    
    colors = {
        "crack": "#ff0000",
        "spalling": "#ff6600",
        "damage": "#ff9900",
        "structural": "#cc0000"
    }
    
    for det in detections:
        x1, y1, x2, y2 = det['bbox']
        damage_type = det.get('damage_type', 'damage')
        confidence = det.get('confidence', 0)
        
        # Get color for damage type
        box_color = colors.get(damage_type.lower(), "#ff0000")
        
        # Draw bounding box
        draw.rectangle([x1, y1, x2, y2], outline=box_color, width=3)
        
        # Draw label background
        label = f"{damage_type}: {confidence:.2f}"
        bbox = draw.textbbox((x1, y1 - 25), label, font=small_font)
        draw.rectangle(bbox, fill=box_color)
        draw.text((x1, y1 - 25), label, fill="white", font=small_font)
    
    # Save annotated image
    annotated_path = image_path.replace(".jpg", "_annotated.jpg").replace(".png", "_annotated.png")
    img.save(annotated_path)
    return annotated_path


@app.post("/assess-damage/")
async def assess_damage(file: UploadFile = File(...), building_id: Optional[str] = None):
    """
    Two-stage damage assessment pipeline:
    1. YOLO detects damaged regions
    2. EfficientNet classifies overall severity with uncertainty detection
    """
    try:
        print(f"📥 Received damage assessment request for: {file.filename}")
        
        # Save uploaded file
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        file_extension = os.path.splitext(file.filename)[1]
        saved_filename = f"upload_{timestamp}{file_extension}"
        file_path = os.path.join(UPLOAD_DIR, saved_filename)
        
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        
        print(f"💾 Saved to: {file_path}")
        
        # Stage 1: YOLO Damage Detection
        print("🔍 Stage 1: Running YOLO damage detection...")
        yolo_results = yolo_model(file_path, conf=0.25)
        
        detections = []
        for result in yolo_results:
            boxes = result.boxes
            for box in boxes:
                x1, y1, x2, y2 = box.xyxy[0].cpu().numpy()
                confidence = float(box.conf[0])
                class_id = int(box.cls[0])
                class_name = result.names[class_id]
                
                detections.append({
                    "bbox": [float(x1), float(y1), float(x2), float(y2)],
                    "confidence": confidence,
                    "damage_type": class_name,
                    "class_id": class_id
                })
        
        print(f"   ✅ Detected {len(detections)} damaged regions")
        
        # Stage 2: EfficientNet Severity Classification
        print("🎯 Stage 2: Running EfficientNet severity classification...")
        severity_result = severity_classifier.predict(file_path)
        
        print(f"   ✅ Severity: {severity_result['predicted_label']}")
        print(f"   Confidence: {severity_result['confidence']:.2f}%")
        print(f"   Uncertain: {severity_result['is_uncertain']}")
        
        # Calculate overall risk score
        risk_assessment = calculate_risk_score(
            severity_result['predicted_class'] if not severity_result['is_uncertain'] else 2,
            len(detections)
        )
        
        # Draw detections on image
        if detections:
            annotated_image_path = draw_detections_on_image(file_path, detections)
        else:
            annotated_image_path = file_path
        
        # Prepare response
        response = {
            "status": "success",
            "building_id": building_id or f"BLD_{timestamp}",
            "assessment_date": datetime.now().isoformat(),
            "image_path": file_path,
            "annotated_image_path": annotated_image_path,
            "yolo_detections": {
                "total_regions": len(detections),
                "detections": detections
            },
            "severity_assessment": {
                "predicted_class": severity_result['predicted_class'],
                "predicted_label": severity_result['predicted_label'],
                "confidence": severity_result['confidence'],
                "is_uncertain": severity_result['is_uncertain'],
                "entropy": severity_result['entropy'],
                "all_probabilities": severity_result['all_probabilities'],
                "top_3_predictions": severity_result['top_3'],
                "recommendation": severity_result['recommendation']
            },
            "risk_assessment": risk_assessment
        }
        
        print("✅ Assessment complete!")
        return response
        
    except Exception as e:
        print(f"❌ Error in damage assessment: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/assess-damage-batch/")
async def assess_damage_batch(files: List[UploadFile] = File(...)):
    """Batch damage assessment for multiple images."""
    try:
        print(f"📥 Received batch assessment request for {len(files)} images")
        
        results = []
        for idx, file in enumerate(files):
            print(f"\n[{idx+1}/{len(files)}] Processing: {file.filename}")
            
            # Process each image
            result = await assess_damage(file, building_id=f"BLD_{idx+1:03d}")
            results.append(result)
        
        print(f"\n✅ Batch assessment complete! Processed {len(results)} images")
        return {
            "status": "success",
            "total_images": len(results),
            "assessments": results
        }
        
    except Exception as e:
        print(f"❌ Error in batch assessment: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/download-annotated/{filename}")
async def download_annotated_image(filename: str):
    """Download annotated image with bounding boxes."""
    file_path = os.path.join(UPLOAD_DIR, filename)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(file_path, media_type="image/jpeg", filename=filename)


# ==================== PDF REPORT GENERATION ====================

def generate_pdf_report(assessment_data: dict) -> str:
    """
    Generate a comprehensive PDF report for damage assessment.
    Supports both single and batch assessments.
    
    Args:
        assessment_data: Dictionary containing assessment results (single or batch)
        
    Returns:
        Path to generated PDF file
    """
    try:
        from reportlab.lib.pagesizes import letter
        from reportlab.lib import colors
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib.units import inch
        from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Image as RLImage, Table, TableStyle, PageBreak
        from reportlab.lib.enums import TA_CENTER, TA_LEFT
        
        # Handle batch or single assessment data
        assessments = assessment_data.get('assessments', [assessment_data])
        if not isinstance(assessments, list):
            assessments = [assessments]
        
        # Calculate aggregate statistics
        total_images = len(assessments)
        total_detections = sum(a.get('yolo_detections', {}).get('total_regions', 0) for a in assessments)
        max_risk_data = max(assessments, key=lambda a: a.get('risk_assessment', {}).get('risk_score', 0))
        
        # Create PDF filename
        building_id = assessment_data.get('building_id', 'UNKNOWN')
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        pdf_filename = f"damage_report_{building_id}_{timestamp}.pdf"
        pdf_path = os.path.join(RESULT_DIR, pdf_filename)
        
        # Create PDF document
        doc = SimpleDocTemplate(pdf_path, pagesize=letter,
                                rightMargin=50, leftMargin=50,
                                topMargin=50, bottomMargin=30)
        
        # Container for PDF elements
        story = []
        styles = getSampleStyleSheet()
        
        # Custom styles
        title_style = ParagraphStyle(
            'CustomTitle',
            parent=styles['Heading1'],
            fontSize=22,
            textColor=colors.HexColor('#1a237e'),
            spaceAfter=20,
            alignment=TA_CENTER
        )
        
        heading_style = ParagraphStyle(
            'CustomHeading',
            parent=styles['Heading2'],
            fontSize=14,
            textColor=colors.HexColor('#283593'),
            spaceAfter=10,
            spaceBefore=12
        )
        
        # ==== HEADER / TITLE ====
        story.append(Spacer(1, 0.5*inch))
        story.append(Paragraph("AI DAMAGE ASSESSMENT REPORT", title_style))
        story.append(Spacer(1, 0.3*inch))
        
        # Summary info table
        max_risk_level = max_risk_data.get('risk_assessment', {}).get('risk_level', 'UNKNOWN')
        max_risk_score = max_risk_data.get('risk_assessment', {}).get('risk_score', 0)
        max_risk_color = max_risk_data.get('risk_assessment', {}).get('color', '#388e3c')
        
        summary_info = [
            ['Building ID:', building_id],
            ['Assessment Date:', datetime.now().strftime('%Y-%m-%d %H:%M:%S')],
            ['Total Images Analyzed:', str(total_images)],
            ['Total Damage Regions:', str(total_detections)],
            ['Highest Risk Level:', max_risk_level],
            ['Highest Risk Score:', f"{max_risk_score}/10"]
        ]
        
        info_table = Table(summary_info, colWidths=[2.2*inch, 4*inch])
        info_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#e3f2fd')),
            ('TEXTCOLOR', (0, 0), (-1, -1), colors.black),
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, -1), 11),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 10),
            ('TOPPADDING', (0, 0), (-1, -1), 10),
            ('GRID', (0, 0), (-1, -1), 1, colors.grey)
        ]))
        
        story.append(info_table)
        story.append(Spacer(1, 0.3*inch))
        
        # ==== ALL IMAGES WITH BOUNDING BOXES ====
        story.append(Paragraph("Annotated Images with Detected Damage", heading_style))
        story.append(Spacer(1, 0.15*inch))
        
        for img_idx, img_data in enumerate(assessments, 1):
            # Image header
            risk_level = img_data.get('risk_assessment', {}).get('risk_level', 'UNKNOWN')
            risk_score = img_data.get('risk_assessment', {}).get('risk_score', 0)
            severity = img_data.get('severity_assessment', {}).get('predicted_label', 'N/A')
            detections = img_data.get('yolo_detections', {}).get('total_regions', 0)
            
            img_header = f"<b>Image {img_idx}:</b> Risk={risk_level} ({risk_score:.1f}/10) | Severity={severity} | Detections={detections}"
            story.append(Paragraph(img_header, styles['Normal']))
            story.append(Spacer(1, 0.1*inch))
            
            # Add annotated image
            annotated_img_path = img_data.get('annotated_image_path')
            image_added = False
            
            if annotated_img_path and os.path.exists(annotated_img_path):
                try:
                    img = RLImage(annotated_img_path, width=6.5*inch, height=4.5*inch)
                    story.append(img)
                    image_added = True
                except Exception as img_error:
                    print(f"⚠️ Failed to add image {img_idx}: {str(img_error)}")
            
            if not image_added:
                # Create a placeholder text when image is not available
                placeholder_text = f"[Annotated image not available - {detections} damage region(s) detected]"
                story.append(Paragraph(placeholder_text, styles['Italic']))
            
            story.append(Spacer(1, 0.25*inch))
        
        story.append(PageBreak())
        
        # ==== DETAILED DETECTION LIST FOR ALL IMAGES ====
        story.append(Paragraph("Detailed Detection List (All Images)", heading_style))
        story.append(Spacer(1, 0.15*inch))
        
        detection_counter = 1
        for img_idx, img_data in enumerate(assessments, 1):
            detections_list = img_data.get('yolo_detections', {}).get('detections', [])
            
            if detections_list:
                # Image subheading
                story.append(Paragraph(f"<b>Image {img_idx} Detections:</b>", styles['Normal']))
                story.append(Spacer(1, 0.1*inch))
                
                detection_data = [['#', 'Damage Type', 'Confidence', 'Location (x1, y1, x2, y2)']]
                
                for det in detections_list:
                    bbox = det.get('bbox', [0, 0, 0, 0])
                    bbox_str = f"({bbox[0]:.0f}, {bbox[1]:.0f}, {bbox[2]:.0f}, {bbox[3]:.0f})"
                    detection_data.append([
                        str(detection_counter),
                        det.get('damage_type', 'Unknown'),
                        f"{det.get('confidence', 0):.2f}",
                        bbox_str
                    ])
                    detection_counter += 1
                
                detection_table = Table(detection_data, colWidths=[0.4*inch, 1.8*inch, 1*inch, 3.8*inch])
                detection_table.setStyle(TableStyle([
                    ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#1976d2')),
                    ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
                    ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
                    ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                    ('FONTSIZE', (0, 0), (-1, 0), 10),
                    ('BOTTOMPADDING', (0, 0), (-1, 0), 8),
                    ('TOPPADDING', (0, 0), (-1, 0), 8),
                    ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
                    ('GRID', (0, 0), (-1, -1), 1, colors.black),
                    ('FONTSIZE', (0, 1), (-1, -1), 9),
                    ('BOTTOMPADDING', (0, 1), (-1, -1), 6),
                    ('TOPPADDING', (0, 1), (-1, -1), 6)
                ]))
                
                story.append(detection_table)
                story.append(Spacer(1, 0.2*inch))
        
        if detection_counter == 1:
            story.append(Paragraph("No damage detections found in any image.", styles['Normal']))
        
        story.append(Spacer(1, 0.2*inch))
        story.append(PageBreak())
        
        # ==== RECOMMENDED ACTIONS ====
        story.append(Paragraph("Recommended Actions", heading_style))
        story.append(Spacer(1, 0.15*inch))
        
        # Generate action items based on highest risk level
        actions = []
        if max_risk_level == "CRITICAL":
            actions = [
                "1. Immediate evacuation and cordoning off the area",
                "2. Emergency structural engineering assessment within 24 hours",
                "3. Implement temporary support structures if safe to do so",
                "4. Notify local authorities and emergency services",
                "5. Document all damage with additional photos and measurements"
            ]
        elif max_risk_level == "HIGH":
            actions = [
                "1. Restrict access to the building until professional assessment",
                "2. Schedule structural engineering inspection within 48-72 hours",
                "3. Monitor for any changes or additional damage",
                "4. Prepare preliminary repair cost estimates",
                "5. Contact insurance provider with this report"
            ]
        elif max_risk_level == "MODERATE":
            actions = [
                "1. Schedule professional inspection within 1-2 weeks",
                "2. Monitor damaged areas for progression",
                "3. Document changes with periodic photos",
                "4. Obtain repair quotes from licensed contractors",
                "5. Consider temporary protective measures (tarps, barriers)"
            ]
        else:
            actions = [
                "1. Continue regular monitoring and maintenance",
                "2. Address minor issues before they escalate",
                "3. Keep photographic records for future reference",
                "4. Schedule routine inspection in 6-12 months",
                "5. Maintain good drainage and weatherproofing"
            ]
        
        for action in actions:
            story.append(Paragraph(action, styles['Normal']))
            story.append(Spacer(1, 0.08*inch))
        
        # ==== FOOTER ====
        story.append(Spacer(1, 0.4*inch))
        footer_style = ParagraphStyle(
            'Footer',
            parent=styles['Normal'],
            fontSize=9,
            textColor=colors.grey,
            alignment=TA_CENTER
        )
        footer_text = f"""
        This report was automatically generated by TremorAid.<br/>
        Generated: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')} | Report ID: {building_id}_{timestamp}<br/>
        Total Images: {total_images} | Total Detections: {total_detections}
        """
        story.append(Paragraph(footer_text, footer_style))
        
        # Build PDF
        doc.build(story)
        
        print(f"✅ PDF report generated: {pdf_path}")
        return pdf_path
        
    except Exception as e:
        import traceback
        print(f"❌ Error generating PDF report: {str(e)}")
        print(f"❌ Traceback: {traceback.format_exc()}")
        raise e
        print(f"❌ Error generating PDF report: {str(e)}")
        import traceback
        traceback.print_exc()
        return None


@app.post("/generate-report/")
async def generate_report(assessment_data: dict):
    """
    Generate a PDF report from assessment data.
    
    Args:
        assessment_data: Complete assessment result from /assess-damage/ endpoint
        
    Returns:
        PDF file for download
    """
    try:
        print("📄 Generating PDF report...")
        print(f"📊 Received assessment data keys: {list(assessment_data.keys())}")
        
        # Log structure for debugging
        if 'assessments' in assessment_data:
            print(f"📸 Number of assessments: {len(assessment_data['assessments'])}")
        elif 'yolo_detections' in assessment_data:
            print("📸 Single assessment data (no 'assessments' key)")
        else:
            print("⚠️ Unexpected data structure")
        
        pdf_path = generate_pdf_report(assessment_data)
        
        if pdf_path and os.path.exists(pdf_path):
            print(f"✅ Report generated successfully: {pdf_path}")
            return FileResponse(
                pdf_path,
                media_type="application/pdf",
                filename=os.path.basename(pdf_path)
            )
        else:
            raise HTTPException(status_code=500, detail="Failed to generate PDF report")
            
    except Exception as e:
        import traceback
        print(f"❌ Error in report generation endpoint: {str(e)}")
        print(f"❌ Full traceback:")
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/assess-and-report/")
async def assess_and_report(file: UploadFile = File(...), building_id: Optional[str] = None):
    """
    Complete workflow: Assess damage and generate PDF report in one call.
    
    This is a convenience endpoint that combines:
    1. Damage assessment (/assess-damage/)
    2. PDF report generation (/generate-report/)
    
    Returns the PDF report directly.
    """
    try:
        print("🚀 Starting complete assessment + report workflow...")
        
        # Step 1: Perform damage assessment
        assessment_result = await assess_damage(file, building_id)
        
        # Step 2: Generate PDF report
        pdf_path = generate_pdf_report(assessment_result)
        
        if pdf_path and os.path.exists(pdf_path):
            print("✅ Complete workflow finished successfully!")
            return FileResponse(
                pdf_path,
                media_type="application/pdf",
                filename=os.path.basename(pdf_path)
            )
        else:
            # Return assessment data even if PDF fails
            return {
                "status": "partial_success",
                "message": "Assessment completed but PDF generation failed",
                "assessment": assessment_result
            }
            
    except Exception as e:
        print(f"❌ Error in complete workflow: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))
