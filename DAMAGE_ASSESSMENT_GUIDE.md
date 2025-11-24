# 🚀 Damage Assessment Integration Guide

## Overview

Your FastAPI server now has a complete **two-stage damage assessment pipeline**:
1. **YOLO** detects damaged regions (cracks, spalling, structural damage)
2. **EfficientNet** classifies overall severity with uncertainty detection
3. **PDF Report Generation** creates comprehensive assessment reports

---

## 📦 Installation

### 1. Install Python Dependencies

```bash
cd server
pip install -r requirements.txt
```

**Dependencies installed:**
- `ultralytics` - YOLO model
- `tensorflow` - EfficientNet model
- `pillow` - Image processing
- `reportlab` - PDF generation
- `matplotlib` - Charts for reports
- `python-multipart` - File upload support

### 2. Verify Model Files

Ensure these files exist in `server/`:
- ✅ `yolo_structures_best.pt` (YOLO weights)
- ✅ `best_efficientnet_severity.keras` (EfficientNet weights)
- ✅ `severity_classifier_wrapper.py` (Production wrapper)
- ✅ `aftershock_prediction_model.pkl` (Aftershock model)

---

## 🚀 Running the Server

### Start Server

```bash
cd server
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### Test Connection

```bash
# Test server is running
curl http://192.168.137.238:8000/ping/

# Test with interactive docs
# Visit: http://192.168.137.238:8000/docs
```

---

## 🎯 API Endpoints

### 1. **Assess Damage** (Single Image)

**Endpoint:** `POST /assess-damage/`

**Usage:**
```bash
curl -X POST "http://192.168.137.238:8000/assess-damage/" \
  -F "file=@building.jpg" \
  -F "building_id=BLD_001"
```

**Returns:**
- YOLO detections (bounding boxes, damage types)
- Severity classification (with uncertainty detection)
- Risk assessment (score, level, color)

### 2. **Generate PDF Report**

**Endpoint:** `POST /assess-and-report/`

**Usage:**
```bash
curl -X POST "http://192.168.137.238:8000/assess-and-report/" \
  -F "file=@building.jpg" \
  -F "building_id=BLD_001" \
  --output damage_report.pdf
```

**Returns:** Complete PDF report

### 3. **Batch Assessment**

**Endpoint:** `POST /assess-damage-batch/`

**Usage:**
```bash
curl -X POST "http://192.168.137.238:8000/assess-damage-batch/" \
  -F "files=@building1.jpg" \
  -F "files=@building2.jpg" \
  -F "files=@building3.jpg"
```

---

## 📱 Frontend Integration

### React Native Service

A complete service file has been created: `services/damageAssessmentService.js`

### Example Usage

```javascript
import { assessDamage, assessAndGenerateReport } from './services/damageAssessmentService';

// Assess damage
const result = await assessDamage(imageFile, 'BLD_001');

if (result.success) {
  console.log('Risk Level:', result.data.risk_assessment.risk_level);
  console.log('Severity:', result.data.severity_assessment.predicted_label);
  console.log('Detections:', result.data.yolo_detections.total_regions);
}

// Generate PDF report
const pdfResult = await assessAndGenerateReport(imageFile, 'BLD_001');
if (pdfResult.success) {
  // Download or share the PDF
  downloadBlob(pdfResult.blob, pdfResult.filename);
}
```

### Integrated into SubmitBuildingScreen

The AI damage assessment has been integrated into: `screens/Reports/SubmitBuildingScreen.js`

**Features:**
- Image picker (gallery/camera) - 5-10 images required
- AI damage assessment with loading states
- Results modal with detailed information
- PDF report generation and sharing
- Risk level visualization with colors
- Batch assessment for multiple images

---

## 🧪 Testing

### 1. Test with Sample Image

```bash
# From the server directory
curl -X POST "http://192.168.137.238:8000/assess-damage/" \
  -F "file=@test_image.jpg" \
  | python -m json.tool
```

### 2. Test PDF Generation

```bash
curl -X POST "http://192.168.137.238:8000/assess-and-report/" \
  -F "file=@test_image.jpg" \
  --output test_report.pdf

# Open the PDF
start test_report.pdf  # Windows
```

### 3. Check Interactive Docs

Visit: `http://192.168.137.238:8000/docs`

Try the endpoints directly from the Swagger UI!

---

## 🎨 Understanding the Results

### Severity Classes

1. **No Damage** (0) - 🟢 Structure is intact
2. **Minor** (1) - 🟡 Small cracks, cosmetic damage
3. **Moderate** (2) - 🟠 Visible damage, inspection needed
4. **Severe** (3) - 🔴 Major damage, urgent action required
5. **Critical/Destroyed** (4) - 🔴 Complete failure, evacuate

### Risk Levels

**Formula:** `risk_score = severity_weight × (1 + log₁₀(detection_count))`

- **LOW** (< 2): No immediate action
- **MODERATE** (2-5): Schedule inspection
- **HIGH** (5-8): Urgent inspection
- **CRITICAL** (≥ 8): Immediate evacuation

### Uncertainty Detection

The production wrapper flags uncertain predictions when:
- Confidence < 70%
- High entropy (> 1.2) in probability distribution

These cases are marked for **manual review** to prevent incorrect assessments.

---

## 📄 PDF Report Contents

1. **Cover Page** - Building ID, date, risk level
2. **Executive Summary** - Key findings and recommendations
3. **Annotated Image** - Full image with bounding boxes
4. **Detection Details** - Table of all damaged regions
5. **Severity Analysis** - Probability distribution chart
6. **Risk Assessment Matrix** - Detailed risk breakdown
7. **Recommended Actions** - Prioritized action items

---

## 🔧 Configuration

### Adjust Confidence Thresholds

Edit in `server/main.py`:

```python
# EfficientNet confidence threshold
severity_classifier = SeverityClassifierProduction(
    model_path="best_efficientnet_severity.keras",
    confidence_threshold=0.70,  # 70% (adjust 0-1)
    entropy_threshold=1.2       # Uncertainty threshold
)

# YOLO detection threshold
yolo_results = yolo_model(file_path, conf=0.25)  # 25% (adjust 0-1)
```

### Update IP Address

After changing your network, run:

```powershell
.\update-all-ips.ps1 -oldIP "192.168.137.238" -newIP "YOUR_NEW_IP"
```

This updates all service files including `damageAssessmentService.js`.

---

## 📊 Performance Tips

### GPU Acceleration

For faster inference, ensure TensorFlow can use your GPU:

```bash
pip install tensorflow-gpu
```

### Batch Processing

For multiple images, use batch endpoints:
- Faster than individual requests
- Processes all images in parallel

### Caching

Consider caching assessment results in your database to avoid re-processing.

---

## 🐛 Common Issues

### Import Error: ultralytics

```bash
pip install --upgrade ultralytics
```

### Import Error: tensorflow

```bash
pip install --upgrade tensorflow
```

### PDF Generation Fails

```bash
pip install reportlab matplotlib
```

### File Upload Fails

Ensure `python-multipart` is installed:

```bash
pip install python-multipart
```

---

## 🌐 Production Deployment

### Recommended Setup

1. **Use Gunicorn:**
```bash
gunicorn main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
```

2. **Add NGINX reverse proxy** with HTTPS

3. **Use cloud storage** for images (AWS S3, Azure Blob)

4. **Add authentication** to secure endpoints

5. **Implement rate limiting** to prevent abuse

6. **Set up monitoring** (logs, error tracking)

---

## 📚 Next Steps

1. **Add Navigation** - Add the DamageAssessmentScreen to your app navigation
2. **Style Integration** - Match the screen design with your app theme
3. **Database Storage** - Save assessment results to MongoDB
4. **User Permissions** - Add role-based access control
5. **Notifications** - Alert users when assessments are complete
6. **History** - Show past assessments and reports

---

## 💡 Tips

- Test with various image qualities to understand model behavior
- Use batch processing for efficiency with multiple buildings
- Store assessment results in your database for tracking
- Share PDF reports directly from the app
- Add building metadata (location, age, type) for better context

---

## ✅ Checklist

- [ ] Server running on port 8000
- [ ] All model files present
- [ ] Dependencies installed
- [ ] Test endpoints working
- [ ] Frontend service file added
- [ ] IP addresses updated
- [ ] Example screen created
- [ ] PDF generation tested

---

## 📞 Support

For issues or questions:
1. Check server logs: Terminal running `uvicorn`
2. Test with Swagger UI: `http://192.168.137.238:8000/docs`
3. Review error messages in console
4. Verify model files exist and are valid

---

**You're all set! 🎉**

Your damage assessment pipeline is ready to use. Start by testing with the interactive API docs, then integrate into your React Native app using the provided service and screen examples.
