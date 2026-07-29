# TremorAid

TremorAid is a disaster-response mobile application focused on earthquake monitoring, damage reporting, and relief coordination. The project combines a React Native (Expo) app with a Node.js API and a FastAPI AI service.

## What This Project Includes

- Mobile app for Citizens, Reporters, Admins, and Relief Center Admins
- Reporter workflows for manual damage submissions and resource requests
- Admin workflows for reporter approval, notifications, and request handling
- Relief center inventory and request operations
- Earthquake feed integration (USGS) with aftershock probability prediction
- AI-based building damage assessment and PDF report generation

## Architecture

This repository contains three runtime parts:

1. Expo mobile app (root folder)
2. Node.js + Express backend (`services/server.js`) on port `3000`
3. FastAPI AI server (`server/main.py`) on port `8000` by default

Core flow:

- App authenticates and interacts with Express APIs (`/api/auth`, `/api/resource-requests`, `/api/notifications`, `/api/relief-centers`)
- App fetches earthquakes from USGS and requests aftershock predictions from FastAPI
- App submits building images to AI endpoints for detection/classification/report generation

## Tech Stack

- Mobile: React Native `0.79`, Expo SDK `53`, React Navigation, React Native Paper
- Backend: Node.js, Express, MongoDB Atlas/Mongoose
- AI service: FastAPI, scikit-learn, TensorFlow/Keras, Ultralytics YOLO, ReportLab
- Storage and media: AsyncStorage, Cloudinary

## Known Development Caveats (Read Before Setup)

1. Hardcoded LAN IPs are present in multiple files.
2. AI calls use mixed ports in the app:
	 - `services/earthquakeService.js` uses `:8000`
	 - `services/damageAssessmentService.js` and parts of report UI use `:8001`
3. Some legacy/mock paths and comments still exist in `App.js` and docs from prior iterations.

If AI features fail while prediction works, align all AI endpoints to one running FastAPI port (`8000` or `8001`) consistently before deeper debugging.

## Prerequisites

- Node.js 18+ (recommended)
- npm
- Python 3.10+ (for FastAPI + AI stack)
- MongoDB Atlas connection string (or accessible MongoDB instance)
- Expo Go on phone, or Android Studio emulator

## Setup

### 1. Install JavaScript dependencies

From project root:

```powershell
npm install
```

### 2. Install Python dependencies

From project root:

```powershell
cd server
pip install -r requirements.txt
cd ..
```

For endpoint details and AI examples, see `server/README.md` and `DAMAGE_ASSESSMENT_GUIDE.md`.

### 3. Configure environment variables

Create/update `.env` in the root with at least:

```env
MONGODB_URI=your_mongodb_connection_string
DB_NAME=tremoraiddb
PORT=3000
NODE_ENV=development

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

JWT_SECRET=your_jwt_secret
BCRYPT_ROUNDS=12
```

Note: this repo currently contains fallback/default credentials in some backend files. For deployment, use only secure environment values and rotate any exposed credentials.

### 4. Update local IP references

This project currently uses hardcoded LAN IPs in several files.

Recommended (PowerShell):

```powershell
.\update-all-ips.ps1 -oldIP "<old_ip>" -newIP "<your_current_lan_ip>"
```

Manual hotspots to verify after replacement:

- `App.js`
- `config/api.js`
- `services/earthquakeService.js`
- `services/damageAssessmentService.js`
- Selected `screens/*` files with direct API constants

## Running the Full System (Windows)

Open 3 terminals from the project root.

### Terminal A: FastAPI AI service

```powershell
cd server
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### Terminal B: Node/Express API

```powershell
cd services
node server.js
```

### Terminal C: Expo app

```powershell
npx expo start
```

Then run on device/emulator from Expo.

Final verification after launch:

- Express health: `http://<your-ip>:3000/api/health`
- FastAPI ping: `http://<your-ip>:8000/ping/`
- FastAPI docs: `http://<your-ip>:8000/docs`

If you prefer the original quick-start checklist format, see `How to start the app.txt`.

## Main Features by Role

- Citizen:
	- Register/login, view map and aftershock probabilities, profile management
- Reporter:
	- Submit manual reports, manage drafts/submissions, create resource requests
- Admin:
	- Review reporter applications, manage users, notifications, request handling
- Relief Center Admin:
	- View assigned center dashboard, inventory, and relevant requests

## Important API Surface

Express (`services/server.js`):

- `GET /api/health`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/notifications/:userEmail`
- `GET /api/relief-centers`
- `GET /api/relief-centers/:centerId`
- `POST /api/resource-requests`
- `GET /api/resource-requests`
- `GET /api/resource-requests/user/:email`

FastAPI (`server/main.py`):

- `POST /predict/`
- `POST /predict-batch/`
- `POST /assess-damage/`
- `POST /assess-damage-batch/`
- `POST /generate-report/`
- `POST /assess-and-report/`
- `GET /download-annotated/{filename}`

## Repository Structure

```text
TremorAid/
|- App.js                        # Main app navigation and role-based tabs
|- config/api.js                 # API base URL config helper
|- screens/                      # UI screens by feature and role
|- services/server.js            # Express backend entry point
|- routes/resourceRequests.js    # Resource request API routes
|- models/ResourceRequest.js     # Resource request schema
|- server/main.py                # FastAPI AI/ML backend entry point
|- server/requirements.txt       # Python dependencies
|- update-all-ips.ps1            # Bulk IP replacement helper
|- update-ip.bat                 # IP helper notes
`- TEST_ACCOUNTS.md              # Test account details
```

## Test Accounts

See `TEST_ACCOUNTS.md` for current development credentials and role mapping.

## Troubleshooting

- App cannot connect to backend:
	- Confirm phone/emulator and machine are on same network
	- Verify IP replacement completed
	- Confirm `3000` and `8000/8001` services are running
- Login fails unexpectedly:
	- Check backend terminal logs from `services/server.js`
	- Verify user role mapping (`citizen`, `reporter`, `admin`, `reliefCenterAdmin`)
- AI calls fail:
	- Verify model files exist in `server/`
	- Verify FastAPI URL/port constants in app match running server
	- For AI endpoint behavior and payload examples, see `DAMAGE_ASSESSMENT_GUIDE.md`

For backend schema and request lifecycle details, see `BACKEND_UPDATES.md` and `IMPLEMENTATION_SUMMARY.md`.

## Notes for Production Hardening

- Remove hardcoded credentials and fallback secrets
- Move all API base URLs to centralized environment-based config
- Enforce auth/authorization guards on all private routes
- Add automated tests for auth, resource requests, and AI endpoint integration
