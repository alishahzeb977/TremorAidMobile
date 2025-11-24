# TremorAid FastAPI Server

A comprehensive FastAPI server providing:
1. **Aftershock Prediction** - Machine learning model for earthquake aftershock probability
2. **Damage Assessment Pipeline** - Two-stage AI pipeline with YOLO + EfficientNet
3. **PDF Report Generation** - Automated comprehensive damage assessment reports

## 🚀 Quick Start

### Installation

```bash
cd server
pip install -r requirements.txt
```

### Run Server

```bash
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

The server will start at `http://localhost:8000`

### API Documentation

Visit `http://localhost:8000/docs` for interactive Swagger UI documentation.

---

## 📡 API Endpoints

### 🌍 Aftershock Prediction

#### `POST /predict/`
Predict aftershock probability for a single earthquake.

**Request Body:**
```json
{
  "magnitude": 5.5,
  "depth": 10.0,
  "latitude": 30.5,
  "longitude": 70.2,
  "mag_type": "mb"
}
```

**Response:**
```json
{
  "aftershock_probability": 0.65,
  "risk_level": "Medium"
}
```

#### `POST /predict-batch/`
Batch prediction for multiple earthquakes.

**Request Body:**
```json
{
  "earthquakes": [
    {
      "magnitude": 5.5,
      "depth": 10.0,
      "latitude": 30.5,
      "longitude": 70.2,
      "mag_type": "mb"
    }
  ]
}
```

---

### 🏗️ Damage Assessment Pipeline

#### `POST /assess-damage/`
Two-stage damage assessment: YOLO detection + EfficientNet severity classification.

**Request:**
- `file`: Image file (multipart/form-data)
- `building_id`: Optional building identifier

**Response:**
```json
{
  "status": "success",
  "building_id": "BLD_20241123_143022",
  "assessment_date": "2024-11-23T14:30:22",
  "image_path": "temp_uploads/upload_20241123_143022.jpg",
  "annotated_image_path": "temp_uploads/upload_20241123_143022_annotated.jpg",
  "yolo_detections": {
    "total_regions": 3,
    "detections": [
      {
        "bbox": [120.5, 80.3, 250.7, 180.2],
        "confidence": 0.85,
        "damage_type": "crack",
        "class_id": 0
      }
    ]
  },
  "severity_assessment": {
    "predicted_class": 2,
    "predicted_label": "Moderate",
    "confidence": 78.5,
    "is_uncertain": false,
    "entropy": 0.85,
    "all_probabilities": [0.05, 0.10, 0.78, 0.05, 0.02],
    "top_3_predictions": [
      [2, "Moderate", 78.5],
      [1, "Minor", 10.0],
      [3, "Severe", 5.0]
    ],
    "recommendation": "🟠 Moderate damage. Schedule inspection."
  },
  "risk_assessment": {
    "risk_score": 2.95,
    "risk_level": "MODERATE",
    "color": "#fbc02d",
    "severity_weight": 2,
    "detection_count": 3
  }
}
```

#### `POST /assess-damage-batch/`
Batch damage assessment for multiple images.

**Request:**
- `files`: Multiple image files (multipart/form-data)

---

### 📄 PDF Report Generation

#### `POST /generate-report/`
Generate comprehensive PDF report from assessment data.

**Request Body:**
Complete assessment result object from `/assess-damage/`

**Response:**
PDF file download

#### `POST /assess-and-report/`
**Complete workflow in one call**: Assess damage + generate PDF report.

**Request:**
- `file`: Image file (multipart/form-data)
- `building_id`: Optional building identifier

**Response:**
PDF file download

---

### 🖼️ Image Download

#### `GET /download-annotated/{filename}`
Download annotated image with bounding boxes.

---

### 🔧 Utility Endpoints

#### `GET /ping/`
Test server connectivity.

**Response:**
```json
{
  "status": "ok",
  "message": "Server is running"
}
```

#### `GET /test-model/`
Test aftershock prediction model.

#### `GET /fetch-earthquakes/`
Fetch real earthquake data from USGS API.

---

## 🧠 Models

### 1. Aftershock Prediction Model
- **Type:** Scikit-learn classifier
- **File:** `aftershock_prediction_model.pkl`
- **Features:** 24 features including magnitude, depth, location, time, and engineered features
- **Output:** Probability of aftershock occurrence (0-1)

### 2. YOLO Damage Detection
- **Type:** YOLOv8
- **File:** `yolo_structures_best.pt`
- **Purpose:** Detect and localize damaged regions (cracks, spalling, structural damage)
- **Output:** Bounding boxes with damage type and confidence scores

### 3. EfficientNet Severity Classifier
- **Type:** EfficientNet-B0 (Keras)
- **File:** `best_efficientnet_severity.keras`
- **Wrapper:** `SeverityClassifierProduction` with uncertainty detection
- **Classes:** No Damage, Minor, Moderate, Severe, Critical
- **Features:**
  - 70% confidence threshold
  - Entropy-based uncertainty detection (threshold: 1.2)
  - Flags ambiguous cases for manual review

---

## 🏗️ Damage Assessment Pipeline

### Two-Stage Process

**Stage 1: YOLO Detection**
- Scans entire image for damaged regions
- Returns bounding boxes for each detection
- Classifies damage type (crack, spalling, etc.)

**Stage 2: EfficientNet Classification**
- Classifies overall building severity
- Uses production wrapper for uncertainty handling
- Returns confidence score and probability distribution

### Risk Score Calculation

```
risk_score = severity_weight × (1 + log₁₀(detection_count))
```

**Risk Levels:**
- **LOW** (< 2): No action required
- **MODERATE** (2-5): Schedule inspection
- **HIGH** (5-8): Urgent inspection needed
- **CRITICAL** (≥ 8): Immediate evacuation

---

## 📊 PDF Report Contents

The automatically generated PDF includes:

1. **Cover Page**
   - Building ID
   - Assessment date
   - Risk level (color-coded)

2. **Executive Summary**
   - Overall severity
   - Confidence score
   - Uncertainty status
   - Recommendation

3. **Annotated Image**
   - Full image with bounding boxes
   - All detected damage regions highlighted

4. **Detection Details**
   - Table of all detections
   - Damage type, confidence, location

5. **Severity Analysis**
   - Bar chart of probability distribution
   - Top 3 predictions
   - Entropy/uncertainty metrics

6. **Risk Assessment Matrix**
   - Risk score breakdown
   - Severity weight
   - Detection count

7. **Recommended Actions**
   - Prioritized action items based on risk level
   - Timeline for inspections
   - Safety recommendations

---

## 🔧 Configuration

### Model Paths
All models should be in the `server/` directory:
- `aftershock_prediction_model.pkl`
- `yolo_structures_best.pt`
- `best_efficientnet_severity.keras`

### Confidence Thresholds
Edit in `main.py`:
```python
severity_classifier = SeverityClassifierProduction(
    model_path="best_efficientnet_severity.keras",
    confidence_threshold=0.70,  # Adjust here (0-1)
    entropy_threshold=1.2       # Adjust here
)
```

### YOLO Detection Threshold
```python
yolo_results = yolo_model(file_path, conf=0.25)  # Adjust conf parameter
```

---

## 📁 Directory Structure

```
server/
├── main.py                              # FastAPI application
├── severity_classifier_wrapper.py       # Production wrapper for EfficientNet
├── requirements.txt                     # Python dependencies
├── README.md                           # This file
├── aftershock_prediction_model.pkl     # Aftershock model
├── yolo_structures_best.pt             # YOLO weights
├── best_efficientnet_severity.keras    # EfficientNet weights
├── temp_uploads/                       # Temporary image storage
└── results/                            # Generated PDFs and charts
```

---

## 🐛 Troubleshooting

### Import Errors
```bash
pip install --upgrade ultralytics tensorflow pillow reportlab matplotlib
```

### Model Not Found
Ensure model files are in the `server/` directory.

### PDF Generation Fails
Install reportlab:
```bash
pip install reportlab
```

### YOLO Errors
Update ultralytics:
```bash
pip install --upgrade ultralytics
```

---

## 🔄 Integration with Frontend

### Example Usage (React Native)

```javascript
import { assessDamage, downloadBlob } from './services/damageAssessmentService';

// Assess damage
const result = await assessDamage(imageFile, 'BLD_001');

if (result.success) {
  console.log('Risk Level:', result.data.risk_assessment.risk_level);
  console.log('Severity:', result.data.severity_assessment.predicted_label);
  
  // Generate PDF
  const pdfResult = await assessAndGenerateReport(imageFile, 'BLD_001');
  if (pdfResult.success) {
    downloadBlob(pdfResult.blob, pdfResult.filename);
  }
}
```

---

## 📈 Performance

- **Aftershock Prediction:** ~10ms per request
- **YOLO Detection:** ~100-200ms per image (CPU), ~30-50ms (GPU)
- **EfficientNet Classification:** ~50-100ms per image (CPU), ~20ms (GPU)
- **PDF Generation:** ~500-1000ms per report

---

## 🛡️ Production Deployment

### Recommended Setup

1. **Use Gunicorn with Uvicorn workers:**
```bash
gunicorn main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
```

2. **Enable HTTPS** with reverse proxy (Nginx)

3. **Add rate limiting** for API endpoints

4. **Implement authentication** for sensitive endpoints

5. **Use cloud storage** for uploaded images (AWS S3, Google Cloud Storage)

6. **Monitor with logging** (Sentry, CloudWatch)

---

## 📝 License

Part of the TremorAid project for earthquake damage assessment.

---

## 👥 Support

For issues or questions, contact the TremorAid development team.
