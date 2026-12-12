# 🏎️ AutoVault: Luxury Pre-Owned Car Ecosystem

AutoVault is a high-end platform for curated luxury and exotic used vehicles (Porsche, Ferrari, Mercedes-AMG, Aston Martin, Audi), built with a **Customer Mobile App**, a **Master Admin Panel**, and a **Realtime Signaling Backend**.

---

## 🌟 Key Features

### 1. 📱 Customer Mobile App (`customer-mobile`)
- **Luxury UI/UX**: Editorial dark aesthetic featuring obsidian `#07080A`, warm metallic gold `#D4AF37`, and brushed titanium accents.
- **Showcase & Spotlight**: Featured used supercars with 0-100 km/h, top speed, and horsepower telemetry.
- **Comprehensive Car Details**:
  - Full-screen high-resolution image gallery with thumbnail slider.
  - HD Walkaround Video player with sound and full-screen support.
  - Acoustic exhaust note profile and sound preview.
  - **150-Point Certified Pre-Purchase Inspection Card** (Engine & Transmission, Brakes, Electronics, Bodywork, Tires).
  - Financial EMI Calculator with customizable down-payment and tenure sliders.
  - Factory bespoke options, VIN, previous owners, and warranty dates.
- **1-on-1 Real-Time Video Calling**:
  - Connect instantly with the dealer/concierge via encrypted WebRTC.
  - Remote video stream of the showroom vehicle, local PIP camera, front/back camera switch, audio mute, and live in-call text chat.
  - Floating live vehicle spec HUD overlay during the call.
- **Push Notification Receiver**:
  - In-app iOS-style floating push alert banners whenever the admin broadcasts drops or price cuts.
  - Notification history center with direct deep-linking to the vehicle.
- **Personal Saved Garage & Bookings**:
  - Bookmark favorite cars and book private test drives.

### 2. 💻 Admin Management Suite (`admin-panel`)
- **Comprehensive Multi-Step Car Upload Wizard**:
  - **Step 1 (Core Info)**: Make, Model, Year, Variant, Price, Mileage, VIN, Location, Status (Available/Reserved/Sold), Spotlight toggle.
  - **Step 2 (Performance)**: Engine, Transmission, Drivetrain, Horsepower, Torque, 0-100 km/h, Top Speed, Exhaust sound note.
  - **Step 3 (150-Point Inspection)**: Overall score (0-100), individual component scores (Engine, Brakes, Electronics, Body, Tires), warranty terms.
  - **Step 4 (Media & Video)**: Multiple high-res image URLs, HD Walkaround Video stream link, bespoke feature tags.
- **Live 1-on-1 Video Consultation Studio**:
  - Answer incoming customer walkaround requests in real time via WebRTC.
  - In-call chat with client and instant vehicle telemetry cheat-sheet beside the video stage.
- **Push Notification Broadcast Station**:
  - Compose custom push notifications with instant presets (New Vehicle Drops, Price Adjustments, Video Tour Invites).
  - Live interactive iPhone lockscreen simulator showing how the notification renders.
- **VIP Leads & Inquiries CRM**:
  - Manage scheduled test drives, trade-ins, and video consultation bookings.

### 3. ⚡ Core Backend & Signaling Server (`backend`)
- Express REST API for cars, inquiries, and notifications.
- Socket.IO WebRTC signaling server (SDP offers, answers, ICE candidates, room routing).
- Real-time broadcast channel for push alerts.

---

## 🚀 Running the Platform

All services are installed and ready:

| Service | Port | URL | Description |
|---|---|---|---|
| **Admin Panel** | `3000` | [http://localhost:3000](http://localhost:3000) | Master Admin & Video Consultation Desk |
| **Customer Mobile App** | `3001` | [http://localhost:3001](http://localhost:3001) | Luxury Customer Mobile Web Preview |
| **Backend API** | `5001` | [http://localhost:5001](http://localhost:5001) | REST API & WebRTC Signaling |

### Start Commands
```bash
# Backend (Port 5001)
cd backend && npm start

# Admin Panel (Port 3000)
cd admin-panel && npm run dev

# Customer Mobile App (Port 3001)
cd customer-mobile && npm run web
```
