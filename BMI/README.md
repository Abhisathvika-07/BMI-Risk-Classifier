# HealthRisk AI – BMI & Cardiometabolic Risk Classifier

A responsive full-stack healthcare dashboard that calculates BMI, classifies BMI categories for WHO and Asian standards, assesses cardiometabolic risk, stores patient records in Firebase Firestore, and displays history with search and export features.

## Project Structure

- `index.html` — Single-page frontend with dashboard, calculator, history, about, and contact sections.
- `index.css` — Responsive glassmorphism UI and animations.
- `index.js` — Frontend validation, BMI logic, chart rendering, history management, and API integration.
- `backend/server.js` — Express server with security middleware and route registration.
- `backend/controllers` — BMI and history controllers.
- `backend/routes` — API route definitions.
- `backend/services/firebaseService.js` — Firestore CRUD logic.
- `backend/config/firebase.js` — Firebase admin initialization.
- `backend/middleware/errorHandler.js` — Unified API error handling.
- `.env.example` — Environment variables sample.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create a `.env` file in the project root and add your Firebase credentials:
   ```bash
   PORT=5000
   CORS_ORIGIN=http://localhost:5500
   FIREBASE_PROJECT_ID=your-project-id
   FIREBASE_CLIENT_EMAIL=your-client-email
   FIREBASE_PRIVATE_KEY="your-private-key"
   FIRESTORE_COLLECTION=patients
   ```

3. Start the backend API:
   ```bash
   npm run start
   ```

4. Open `index.html` in a browser or host it with Firebase Hosting.

## API Endpoints

- `POST /api/bmi/calculate`
- `GET /api/history`
- `GET /api/history/:id`
- `PUT /api/history/:id`
- `DELETE /api/history/:id`

## Notes

- This application provides educational guidance only and is not a substitute for professional medical advice.
- Update Firebase credentials with a secure service account or environment-backed authentication for production.
