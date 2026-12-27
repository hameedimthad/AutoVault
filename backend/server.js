const path = require('path');
const fs = require('fs');
try {
  const dotenv = require('dotenv');
  dotenv.config({ path: path.join(__dirname, '..', '.env') });
  dotenv.config({ path: path.join(__dirname, '.env') });
} catch {}

const express = require('express');
const http = require('http');
const https = require('https');
const { Server } = require('socket.io');

// Fallback fetch polyfill for older Node.js (<18) environments (e.g. shared cPanel)
if (typeof globalThis.fetch === 'undefined') {
  globalThis.fetch = (url, options = {}) => new Promise((resolve, reject) => {
    const parsedUrl = new URL(url);
    const mod = parsedUrl.protocol === 'https:' ? https : http;
    const req = mod.request(parsedUrl, {
      method: options.method || 'GET',
      headers: options.headers || {}
    }, (res) => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        const textBody = Buffer.concat(chunks).toString('utf8');
        resolve({
          ok: res.statusCode >= 200 && res.statusCode < 300,
          status: res.statusCode,
          headers: res.headers,
          text: async () => textBody,
          json: async () => JSON.parse(textBody)
        });
      });
    });
    req.on('error', reject);
    if (options.body) req.write(options.body);
    req.end();
  });
}
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const { dataDir, uploadsDir } = require('./storageConfig');
const db = require('./database');
const {
  getGatewayConfig,
  updateGatewayConfig,
  sendSMS,
  sendWhatsApp,
  sendGmailEmail,
  normalizeIndianPhone
} = require('./services/notificationGatewayService');

const app = express();
app.set('trust proxy', 1);
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE']
  }
});

app.use(cors());
app.use('/api', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});
app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ limit: '100mb', extended: true }));
app.use('/uploads', express.static(uploadsDir));

// File Upload Endpoint (for direct camera recording & device media uploads)
app.post('/api/upload', (req, res) => {
  const { fileName, fileData, fileType } = req.body;
  if (!fileData) {
    return res.status(400).json({ success: false, message: 'No file data received' });
  }

  try {
    const base64Data = fileData.replace(/^data:[a-zA-Z0-9\/\-_]+;base64,/, '');
    const ext = path.extname(fileName || '') || (fileType?.includes('video') ? '.mp4' : '.jpg');
    const safeFileName = `media-${Date.now()}-${uuidv4().slice(0, 8)}${ext}`;
    const filePath = path.join(uploadsDir, safeFileName);

    fs.writeFileSync(filePath, Buffer.from(base64Data, 'base64'));
    const host = req.get('host') || 'localhost:5001';
    const protocol = req.protocol || 'http';
    const fileUrl = `${protocol}://${host}/uploads/${safeFileName}`;

    res.json({
      success: true,
      url: fileUrl,
      fileName: safeFileName,
      size: fs.statSync(filePath).size
    });
  } catch (err) {
    console.error('File write error:', err);
    res.status(500).json({ success: false, message: 'Failed to write file' });
  }
});

// In-Memory Database of Luxury AutoVault Showrooms across India
let showrooms = [
  {
    id: "showroom-001",
    name: "AutoVault Mumbai - BKC Flagship Pavilion",
    city: "Mumbai",
    state: "Maharashtra",
    address: "G-Block, Bandra Kurla Complex (BKC), Mumbai 400051",
    latitude: 19.0657,
    longitude: 72.8687,
    googleMapsUrl: "https://maps.google.com/?q=19.0657,72.8687",
    phone: "+91 22 6980 4000",
    manager: "Alexander Drake",
    email: "bkc@autovault.in",
    workingHours: "10:00 AM - 08:30 PM (Mon - Sun)",
    dayWiseHours: {
      monday: { open: "10:00 AM", close: "08:30 PM", isOpen: true },
      tuesday: { open: "10:00 AM", close: "08:30 PM", isOpen: true },
      wednesday: { open: "10:00 AM", close: "08:30 PM", isOpen: true },
      thursday: { open: "10:00 AM", close: "08:30 PM", isOpen: true },
      friday: { open: "10:00 AM", close: "09:00 PM", isOpen: true },
      saturday: { open: "10:00 AM", close: "09:00 PM", isOpen: true },
      sunday: { open: "11:00 AM", close: "07:00 PM", isOpen: true }
    },
    holidays: [
      { id: "h-1", date: "2026-11-25", name: "Flagship Inventory Restock", isClosed: true }
    ],
    image: "https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=1200&q=80",
    totalCapacity: 12
  },
  {
    id: "showroom-002",
    name: "AutoVault Delhi NCR - The Aerocity Grand Vault",
    city: "New Delhi",
    state: "Delhi NCR",
    address: "Worldmark 2, Asset 8, Aerocity, New Delhi 110037",
    latitude: 28.5502,
    longitude: 77.1200,
    googleMapsUrl: "https://maps.google.com/?q=28.5502,77.1200",
    phone: "+91 11 4980 7000",
    manager: "Vikram Singhania",
    email: "aerocity@autovault.in",
    workingHours: "10:00 AM - 09:00 PM (Mon - Sun)",
    dayWiseHours: {
      monday: { open: "10:00 AM", close: "09:00 PM", isOpen: true },
      tuesday: { open: "10:00 AM", close: "09:00 PM", isOpen: true },
      wednesday: { open: "10:00 AM", close: "09:00 PM", isOpen: true },
      thursday: { open: "10:00 AM", close: "09:00 PM", isOpen: true },
      friday: { open: "10:00 AM", close: "09:30 PM", isOpen: true },
      saturday: { open: "10:00 AM", close: "09:30 PM", isOpen: true },
      sunday: { open: "11:00 AM", close: "08:00 PM", isOpen: true }
    },
    holidays: [],
    image: "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=1200&q=80",
    totalCapacity: 16
  },
  {
    id: "showroom-003",
    name: "AutoVault Bengaluru - UB City Heritage Lounge",
    city: "Bengaluru",
    state: "Karnataka",
    address: "Vittal Mallya Road, UB City, Bengaluru 560001",
    latitude: 12.9716,
    longitude: 77.5960,
    googleMapsUrl: "https://maps.google.com/?q=12.9716,77.5960",
    phone: "+91 80 4123 9000",
    manager: "Rajesh Menon",
    email: "bengaluru@autovault.in",
    workingHours: "10:30 AM - 08:00 PM (Tue - Sun)",
    dayWiseHours: {
      monday: { open: "Closed", close: "Closed", isOpen: false },
      tuesday: { open: "10:30 AM", close: "08:00 PM", isOpen: true },
      wednesday: { open: "10:30 AM", close: "08:00 PM", isOpen: true },
      thursday: { open: "10:30 AM", close: "08:00 PM", isOpen: true },
      friday: { open: "10:30 AM", close: "08:30 PM", isOpen: true },
      saturday: { open: "10:30 AM", close: "08:30 PM", isOpen: true },
      sunday: { open: "11:00 AM", close: "07:00 PM", isOpen: true }
    },
    holidays: [
      { id: "h-2", date: "2026-12-01", name: "VIP Track Experience Day", isClosed: true }
    ],
    image: "https://images.unsplash.com/photo-1508974239320-0a029497e820?auto=format&fit=crop&w=1200&q=80",
    totalCapacity: 10
  },
  {
    id: "showroom-004",
    name: "AutoVault Hyderabad - Jubilee Hills Bespoke Gallery",
    city: "Hyderabad",
    state: "Telangana",
    address: "Road No. 36, Jubilee Hills, Hyderabad 500033",
    latitude: 17.4319,
    longitude: 78.4073,
    googleMapsUrl: "https://maps.google.com/?q=17.4319,78.4073",
    phone: "+91 40 2355 8000",
    manager: "Siddharth Rao",
    email: "hyderabad@autovault.in",
    workingHours: "10:00 AM - 08:30 PM (Mon - Sun)",
    dayWiseHours: {
      monday: { open: "10:00 AM", close: "08:30 PM", isOpen: true },
      tuesday: { open: "10:00 AM", close: "08:30 PM", isOpen: true },
      wednesday: { open: "10:00 AM", close: "08:30 PM", isOpen: true },
      thursday: { open: "10:00 AM", close: "08:30 PM", isOpen: true },
      friday: { open: "10:00 AM", close: "09:00 PM", isOpen: true },
      saturday: { open: "10:00 AM", close: "09:00 PM", isOpen: true },
      sunday: { open: "11:00 AM", close: "07:30 PM", isOpen: true }
    },
    holidays: [],
    image: "https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&w=1200&q=80",
    totalCapacity: 8
  }
];

// In-Memory Database with realistic premium cars in INR (₹):
// Included fields:
// - showroomId & showroomName (Showroom tagging)
// - highlightPills (Customizable telemetry pills e.g. POWER, 0-100, SCORE, RANGE)
// - enableVideoCalling (per-car toggle by admin)
// - numberOfOwners
// - manufacturedMonthYear
// - registrationState
// - registrationMonthYear
let cars = [
  {
    id: "car-001",
    make: "Porsche",
    model: "911 GT3 (992)",
    year: 2023,
    variant: "Clubsport Touring Package",
    price: 24800000, // ₹2.48 Cr
    currency: "INR",
    mileage: 4200,
    mileageUnit: "km",
    location: "AutoVault Mumbai - BKC Flagship Pavilion",
    showroomId: "showroom-001",
    showroomName: "AutoVault Mumbai - BKC Flagship Pavilion",
    status: "Available",
    featured: true,
    enableVideoCalling: true, // 1-on-1 Video Calling ENABLED
    bodyType: "Coupe",
    highlightPills: [
      { label: "POWER", value: "502 HP" },
      { label: "0-100", value: "3.2s" },
      { label: "SCORE", value: "99/100" }
    ],
    condition: "Certified Pre-Owned (Mint)",
    exteriorColor: "Shark Blue",
    interiorColor: "Black Leather & Alcantara with Guards Red Stitching",
    vin: "WP0AC2A98NS268421",
    previousOwners: 1,
    numberOfOwners: "1st Owner (Single Owner)",
    manufacturedMonthYear: "March 2023",
    registrationState: "Maharashtra (MH-01 Mumbai)",
    registrationMonthYear: "May 2023",
    transmission: "7-Speed Dual-Clutch PDK",
    drivetrain: "Rear-Wheel Drive (RWD)",
    fuelType: "Petrol (98+ Octane Speed)",
    engine: "4.0L Naturally Aspirated Boxer-6",
    horsepower: 502,
    torque: "470 Nm @ 6,100 rpm",
    acceleration: "3.2s (0-100 km/h)",
    topSpeed: "318 km/h",
    warranty: "Porsche Factory Warranty through October 2027",
    inspectionScore: 99,
    inspectionSummary: "Flawless condition, zero track wear, full front PPF wrap installed from day one.",
    inspectionDetails: {
      engineAndTransmission: "100/100 (OEM diagnostics clean)",
      brakesAndSuspension: "98/100 (PCCB carbon ceramic brakes 95% life)",
      interiorElectronics: "100/100 (All telemetry & PCM tested)",
      bodyAndChassis: "99/100 (Paint depth verified uniform, no repaints)",
      tires: "Michelin Pilot Sport Cup 2 (85% tread depth)"
    },
    images: [
      "https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1611821064430-0d40291d0f0b?auto=format&fit=crop&w=1200&q=80"
    ],
    videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
    exhaustAudioNote: "Naturally aspirated 9,000 RPM flat-six scream with active valve sport exhaust.",
    features: [
      "Porsche Ceramic Composite Brakes (PCCB)",
      "Front Axle Lift System with Memory",
      "Full Carbon Fiber Bucket Seats",
      "Chrono Package with Lap Trigger Prep",
      "LED Matrix Headlights in Black with PDLS+",
      "BOSE Surround Sound System",
      "Full Body XPEL Ultimate Plus Paint Protection Film"
    ],
    createdAt: new Date().toISOString()
  },
  {
    id: "car-002",
    make: "Ferrari",
    model: "F8 Tributo",
    year: 2022,
    variant: "Spider Edition",
    price: 36500000, // ₹3.65 Cr
    currency: "INR",
    mileage: 6800,
    mileageUnit: "km",
    location: "AutoVault Delhi NCR - The Aerocity Grand Vault",
    showroomId: "showroom-002",
    showroomName: "AutoVault Delhi NCR - The Aerocity Grand Vault",
    status: "Available",
    featured: true,
    enableVideoCalling: true, // 1-on-1 Video Calling ENABLED
    bodyType: "Convertible",
    highlightPills: [
      { label: "POWER", value: "710 HP" },
      { label: "0-100", value: "2.9s" },
      { label: "TOP SPEED", value: "340 km/h" }
    ],
    condition: "Ferrari Power Approved Certified",
    exteriorColor: "Rosso Corsa",
    interiorColor: "Crema & Nero Dual-Tone Leather with Rosso Cavallino",
    vin: "ZFF92LFA8N0259114",
    previousOwners: 1,
    numberOfOwners: "1st Owner",
    manufacturedMonthYear: "January 2022",
    registrationState: "Delhi (DL-01 Central)",
    registrationMonthYear: "April 2022",
    transmission: "7-Speed F1 Dual-Clutch",
    drivetrain: "Rear-Wheel Drive (RWD)",
    fuelType: "Petrol",
    engine: "3.9L Twin-Turbocharged 90° V8",
    horsepower: 710,
    torque: "770 Nm @ 3,250 rpm",
    acceleration: "2.9s (0-100 km/h)",
    topSpeed: "340 km/h",
    warranty: "Ferrari Genuine 7-Year Maintenance through 2029",
    inspectionScore: 98,
    inspectionSummary: "Pristine Ferrari official service history with all seasonal checkups done on schedule.",
    inspectionDetails: {
      engineAndTransmission: "99/100 (Full Ferrari DEIS report available)",
      brakesAndSuspension: "98/100 (Carbon ceramic rotors in peak condition)",
      interiorElectronics: "98/100 (Touch controls & passenger display verified)",
      bodyAndChassis: "97/100 (Minor underbody diffuser scrape repaired with OEM carbon)",
      tires: "Pirelli P-Zero Corsa (80% remaining)"
    },
    images: [
      "https://images.unsplash.com/photo-1592198084033-aade902d1aae?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1583121274602-3e2820c69888?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=1200&q=80"
    ],
    videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
    exhaustAudioNote: "Exotic flat-plane crank twin-turbo V8 with frequency-tuned Inconel manifolds.",
    features: [
      "Carbon Fiber Driver Zone + LEDs Steering Wheel",
      "Passenger Display Screen",
      "Carbon Fiber Front Air Vents & Side Air Splitter",
      "Titanium Exhaust Pipes",
      "Scuderia Ferrari Shields on Fenders",
      "Front and Rear Parking Sensors with Surround Cameras",
      "Suspension Lifter"
    ],
    createdAt: new Date().toISOString()
  },
  {
    id: "car-003",
    make: "Mercedes-AMG",
    model: "G 63",
    year: 2023,
    variant: "Magno Hero Edition 4x4²",
    price: 21900000, // ₹2.19 Cr
    currency: "INR",
    mileage: 11400,
    mileageUnit: "km",
    location: "AutoVault Bengaluru - UB City Heritage Lounge",
    showroomId: "showroom-003",
    showroomName: "AutoVault Bengaluru - UB City Heritage Lounge",
    status: "Available",
    featured: true,
    enableVideoCalling: true, // 1-on-1 Video Calling ENABLED
    bodyType: "SUV",
    highlightPills: [
      { label: "TORQUE", value: "850 Nm" },
      { label: "POWER", value: "577 HP" },
      { label: "SCORE", value: "97/100" }
    ],
    condition: "Mercedes-Benz Star Certified",
    exteriorColor: "G Manufaktur Night Black Magno (Matte)",
    interiorColor: "Exclusive Bengal Red / Black Nappa Leather",
    vin: "W1NYH8GB6PF418290",
    previousOwners: 1,
    numberOfOwners: "1st Owner",
    manufacturedMonthYear: "May 2023",
    registrationState: "Karnataka (KA-01 Bangalore)",
    registrationMonthYear: "August 2023",
    transmission: "AMG SPEEDSHIFT TCT 9G",
    drivetrain: "AMG Performance 4MATIC All-Wheel Drive",
    fuelType: "Petrol",
    engine: "4.0L Handcrafted AMG Bi-Turbo V8",
    horsepower: 577,
    torque: "850 Nm @ 2,500 rpm",
    acceleration: "4.5s (0-100 km/h)",
    topSpeed: "240 km/h",
    warranty: "Mercedes-Benz Factory Certified until 2027",
    inspectionScore: 97,
    inspectionSummary: "City-driven luxury cruiser, complete factory matte paint preserved with ceramic coating.",
    inspectionDetails: {
      engineAndTransmission: "98/100 (Zero oil seepage, perfect boost pressure)",
      brakesAndSuspension: "97/100 (AMG Ride Control suspension tested)",
      interiorElectronics: "97/100 (Dual 12.3-inch displays & 64-color ambient light flawless)",
      bodyAndChassis: "97/100 (All 3 differential locks verified operational)",
      tires: "22-inch Forged Cross-Spoke (78% tread)"
    },
    images: [
      "https://images.unsplash.com/photo-1520031441872-265e4ff70366?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1563720223523-491ff04651de?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1200&q=80"
    ],
    videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
    exhaustAudioNote: "Signature AMG deep side-pipe V8 rumble with active pops on downshifts.",
    features: [
      "AMG Night Package Plus with Black Bullbar",
      "Burmester High-End 3D Surround Sound System",
      "Massaging & Ventilated Dynamic Multicontour Seats",
      "Carbon Fiber Engine Cover & Trim Inlays",
      "AMG Track Pace Telemetry",
      "Side-Exit AMG Sport Exhaust in Black Chrome"
    ],
    createdAt: new Date().toISOString()
  },
  {
    id: "car-004",
    make: "Aston Martin",
    model: "DB11 V8",
    year: 2021,
    variant: "Shadow Edition Coupe",
    price: 16800000, // ₹1.68 Cr
    currency: "INR",
    mileage: 14800,
    mileageUnit: "km",
    location: "AutoVault Mumbai - BKC Flagship Pavilion",
    showroomId: "showroom-001",
    showroomName: "AutoVault Mumbai - BKC Flagship Pavilion",
    status: "Available",
    featured: false,
    enableVideoCalling: false, // 1-on-1 Video Calling DISABLED by admin for this car
    bodyType: "Coupe",
    highlightPills: [
      { label: "POWER", value: "503 HP" },
      { label: "V8 SOUND", value: "Twin-Turbo" },
      { label: "LUXURY", value: "Handcrafted" }
    ],
    condition: "Timeless Aston Martin Certified",
    exteriorColor: "Hyper Red Metallic",
    interiorColor: "Obsidian Black Brogue Perforated Leather",
    vin: "SCFRMBAY7MGL01834",
    previousOwners: 2,
    numberOfOwners: "2nd Owner",
    manufacturedMonthYear: "November 2020",
    registrationState: "Maharashtra (MH-02 Mumbai West)",
    registrationMonthYear: "February 2021",
    transmission: "8-Speed ZF Automatic with Paddle Shift",
    drivetrain: "Rear-Wheel Drive (RWD)",
    fuelType: "Petrol",
    engine: "4.0L Twin-Turbo AMG-Derived V8",
    horsepower: 503,
    torque: "675 Nm @ 2,000 rpm",
    acceleration: "4.0s (0-100 km/h)",
    topSpeed: "301 km/h",
    warranty: "Aston Martin Extended Warranty available",
    inspectionScore: 96,
    inspectionSummary: "Grand tourer in museum-grade aesthetic condition with freshly serviced fluids.",
    inspectionDetails: {
      engineAndTransmission: "97/100 (Smooth shift map, clear diagnostics)",
      brakesAndSuspension: "95/100 (Pads replaced 1,000 km ago)",
      interiorElectronics: "96/100 (Infotainment & 360 camera calibrated)",
      bodyAndChassis: "97/100 (All aluminum clamshell hood alignments flush)",
      tires: "Bridgestone Potenza S007 (82% tread)"
    },
    images: [
      "https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1605559424843-9e4c228bf1c2?auto=format&fit=crop&w=1200&q=80"
    ],
    videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
    exhaustAudioNote: "Bespoke British grand tourer baritone with vocal overrun crackles.",
    features: [
      "Bang & Olufsen BeoSound 1000W Audio",
      "Celestial Perforation Interior Pattern",
      "20-inch 10-Spoke Directional Gloss Black Wheels",
      "Gloss Black Exterior Upper & Lower Body Pack",
      "Heated & Ventilated Front Seats"
    ],
    createdAt: new Date().toISOString()
  },
  {
    id: "car-005",
    make: "Audi",
    model: "RS6 Avant",
    year: 2023,
    variant: "Performance Carbon Vorsprung",
    price: 15400000, // ₹1.54 Cr
    currency: "INR",
    mileage: 8200,
    mileageUnit: "km",
    location: "AutoVault Delhi NCR - The Aerocity Grand Vault",
    showroomId: "showroom-002",
    showroomName: "AutoVault Delhi NCR - The Aerocity Grand Vault",
    status: "Available",
    featured: false,
    enableVideoCalling: true, // 1-on-1 Video Calling ENABLED
    bodyType: "Estate / Avant",
    highlightPills: [
      { label: "POWER", value: "591 HP" },
      { label: "0-100", value: "3.6s" },
      { label: "QUATTRO", value: "AWD Sport" }
    ],
    condition: "Audi Approved :plus Certified",
    exteriorColor: "Nardo Grey",
    interiorColor: "Valcona Leather in Black with Mercato Blue Honeycomb Stitching",
    vin: "WAUZZZF27PN038419",
    previousOwners: 1,
    numberOfOwners: "1st Owner",
    manufacturedMonthYear: "April 2023",
    registrationState: "Haryana (HR-26 Gurugram)",
    registrationMonthYear: "July 2023",
    transmission: "8-Speed Tiptronic with Sport Differential",
    drivetrain: "quattro Permanent All-Wheel Drive",
    fuelType: "Petrol Mild-Hybrid",
    engine: "4.0L Bi-Turbo V8 MHEV",
    horsepower: 621,
    torque: "850 Nm @ 2,300 rpm",
    acceleration: "3.4s (0-100 km/h)",
    topSpeed: "305 km/h",
    warranty: "Full Audi Factory Warranty through 2027",
    inspectionScore: 98,
    inspectionSummary: "Ultra-fast estate with rare Performance trim and factory RS dynamic pack plus.",
    inspectionDetails: {
      engineAndTransmission: "99/100 (Dyno tested within 1% of rated output)",
      brakesAndSuspension: "98/100 (Dynamic Ride Control dampers tested)",
      interiorElectronics: "98/100 (Audi Virtual Cockpit Plus & HUD functional)",
      bodyAndChassis: "98/100 (Full ceramic pro coating)",
      tires: "Continental SportContact 7 (88% tread)"
    },
    images: [
      "https://images.unsplash.com/photo-1603584173870-7f23fdae1b7a?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=1200&q=80"
    ],
    videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
    exhaustAudioNote: "Brawny twin-turbo V8 with factory RS Sport exhaust acoustic flaps.",
    features: [
      "RS Dynamic Package Plus with Ceramic Brakes",
      "HD Matrix LED Headlights with Audi Laser Light",
      "All-Wheel Steering & Quattro Sport Differential",
      "Bang & Olufsen Advanced Sound System with 3D Sound",
      "Panoramic Glass Sunroof",
      "Carbon Fiber Mirror Caps & Front Spoiler"
    ],
    createdAt: new Date().toISOString()
  }
];

// Inquiries, Service Bookings & Trade Requests File Persistence (Prevents dummy data respawning on restart)
const INQUIRIES_FILE = path.join(dataDir, 'inquiries.json');
const SERVICE_BOOKINGS_FILE = path.join(dataDir, 'service_bookings.json');
const TRADE_REQUESTS_FILE = path.join(dataDir, 'trade_requests.json');

const loadJsonSafe = (filePath, fallback = []) => {
  try {
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, 'utf8');
      const parsed = JSON.parse(content);
      return Array.isArray(parsed) ? parsed : fallback;
    }
  } catch (e) {
    console.error('Error reading JSON file:', filePath, e);
  }
  return fallback;
};

const saveJsonSafe = (fileNameOrPath, data) => {
  const filePath = fileNameOrPath.includes(path.sep) 
    ? fileNameOrPath 
    : path.join(dataDir, fileNameOrPath);
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
  } catch (e) {
    console.error('Error writing JSON file:', filePath, e);
  }

  // Sync to SQLite database
  try {
    const base = path.basename(filePath);
    if (base === 'chat_messages.json') {
      db.clearChatMessages();
      for (const m of data) db.saveChatMessage(m);
    } else if (base === 'trade_requests.json') {
      db.saveAllTradeRequests(data);
    } else if (base === 'service_bookings.json') {
      for (const b of data) db.saveServiceBooking(b);
    } else if (base === 'inquiries.json') {
      for (const inq of data) db.saveInquiry(inq);
    } else if (base === 'cars.json') {
      db.saveAllCars(data);
    } else if (base === 'showrooms.json') {
      db.saveAllShowrooms(data);
    } else if (base === 'services.json') {
      db.saveAllServices(data);
    }
  } catch (dbErr) {
    console.error('Error syncing to SQLite db:', dbErr);
  }
};

// Inquiries / Bookings / Video Requests (Loaded from SQLite database)
let inquiries = db.getInquiries();

// Push Notifications (Persisted to SQLite across restarts)
const DEFAULT_NOTIFICATIONS = [
  {
    id: "notif-1",
    title: "⚡ Exclusive New Arrival: 2023 Porsche 911 GT3 (992)",
    body: "Shark Blue with Clubsport Touring pack just added to Mumbai showroom. Only 4,200 km. Offered at ₹2.48 Crore.",
    type: "NEW_ARRIVAL",
    targetCarId: "car-001",
    category: "Showroom Fleet",
    sentAt: new Date(Date.now() - 3600000 * 24).toISOString(),
    read: false
  },
  {
    id: "notif-2",
    title: "🎥 Live Video Walkaround Available",
    body: "You can now book an appointment-based 1-on-1 HD video inspection directly with an AutoVault Master Concierge.",
    type: "FEATURE_ANNOUNCEMENT",
    targetCarId: null,
    category: "Concierge Services",
    sentAt: new Date(Date.now() - 3600000 * 48).toISOString(),
    read: true
  }
];

const notificationsSeeded = db.getSetting('notificationsSeeded', false);
let storedNotifications = db.getSetting('notificationsHistory', null);
let notifications = Array.isArray(storedNotifications)
  ? storedNotifications
  : (!notificationsSeeded ? [...DEFAULT_NOTIFICATIONS] : []);
if (!notificationsSeeded && !Array.isArray(storedNotifications)) {
  db.setSetting('notificationsHistory', notifications);
  db.setSetting('notificationsSeeded', true);
}

function saveNotificationsHistory() {
  try {
    db.setSetting('notificationsHistory', notifications.slice(0, 300));
    db.setSetting('notificationsSeeded', true);
  } catch (err) {
    console.error('[DB] Failed to persist notifications:', err);
  }
}

function recordAndEmitNotification(notif) {
  notifications.unshift(notif);
  saveNotificationsHistory();
  io.emit('push-notification', notif);
}

let activeCalls = {};
let liveSessions = {};

// Multi-Desk Concierge Team Roster with Credentials & Direct Login Links
const DESKS_FILE = path.join(dataDir, 'desks.json');
const BAYS_FILE = path.join(dataDir, 'service_bays.json');
const SLOT_CONFIG_FILE = path.join(dataDir, 'service_slot_config.json');
const TEST_DRIVE_SLOTS_FILE = path.join(dataDir, 'test_drive_slots.json');
const NOTIFICATION_BATCHES_FILE = path.join(dataDir, 'notification_batches.json');
const PAGES_FILE = path.join(dataDir, 'pages.json');

const DEFAULT_PAGES = [
  {
    slug: 'about-us',
    title: 'About AutoVault',
    subtitle: "India's Foremost Curated Luxury & Exotic Automotive Pavilion",
    content: `Founded with a singular vision, AutoVault (Recarz) redefines luxury automobile acquisition, bespoke ownership, and verified consignment across India.

### Curation & 200-Point Inspection Standards
Every vehicle featured in our fleet undergoes an uncompromising 200-point physical inspection conducted by certified master technicians. From rare naturally aspirated V10 and V12 supercars to bespoke grand tourers and flagship luxury SUVs, each unit represents verified mechanical excellence.

### Modern Flagship Pavilions
AutoVault operates three experiential destination hubs:
- **Mumbai Flagship**: G-Block, Bandra Kurla Complex (BKC), Mumbai
- **Delhi NCR Pavilion**: Golf Course Road, DLF Phase 5, Gurugram
- **Bengaluru Gallery**: Lavelle Road, Shanthala Nagar, Bengaluru

### Direct Owner Marketplace
We pioneered the Direct Owner Exotic Marketplace, empowering verified collectors to list and trade high-performance vehicles directly with pre-screened VIP buyers with zero middleman commissions.

Whether purchasing a track-focused exotic or consigning a cherished vehicle, our White-Glove VIP Concierge provides unmatched privacy, statutory RTO transfer support, and bank-grade escrow security.`,
    lastUpdated: new Date().toISOString()
  },
  {
    slug: 'contact-us',
    title: 'Contact VIP Concierge',
    subtitle: '24/7 Dedicated Client Services & Private Showroom Appointments',
    content: `### Direct Concierge Desk
Our Chief Automotive Advisors are available around the clock to coordinate live 1-on-1 video walkarounds, private test drives, and doorstep delivery consultations.

- **VIP Hotline (Voice)**: +91 98201 44820 / +91 97905 83438
- **WhatsApp Concierge**: +91 88384 95661
- **Client Email**: concierge@autovaultluxury.com
- **Press & Corporate Inquiries**: executive@autovault.in

### Flagship Showroom Locations
- **AutoVault Mumbai**: G-Block, Bandra Kurla Complex (BKC), Mumbai 400051 (Mon–Sun: 10:00 AM – 8:00 PM)
- **AutoVault Delhi NCR**: DLF Golf Course Road, Sector 42, Gurugram 122002 (Mon–Sun: 10:00 AM – 8:00 PM)
- **AutoVault Bengaluru**: 24 Lavelle Road, Shanthala Nagar, Bengaluru 560001 (Mon–Sun: 10:00 AM – 7:30 PM)

### Doorstep Valuation & Enclosed Transport
To arrange a certified at-home inspection or private enclosed single-car transporter delivery, contact our concierge via the mobile app chat.`,
    lastUpdated: new Date().toISOString()
  },
  {
    slug: 'terms',
    title: 'Terms & Conditions',
    subtitle: 'Platform Usage, Consignment, and Marketplace Agreement',
    content: `### 1. Acceptance of Terms
By accessing the AutoVault mobile application, online services, or physical showroom hubs, you agree to comply with and be bound by these Terms and Conditions.

### 2. Vehicle Listings & Information Accuracy
- **Showroom Fleet Consignment**: Vehicles consigned under Park n Sale undergo formal verification and physical custody checks. Mileage, service history, and inspection reports are certified at time of listing.
- **Direct Owner Online Marketplace**: Direct sellers warrant that all submitted details, odometer readings, and ownership titles are authentic and free from undisclosed encumbrances. AutoVault reserves the right to unpublish or ban listings containing fraudulent or misleading information.

### 3. Online Listing Charges & Promoted Spotlights
Listing fees paid via Razorpay cover digital hosting, multi-angle media presentation, and promotional push broadcast for the specified duration (default 30 days). Promotional free listing tiers are subject to administrative discretion.

### 4. Valuation & Buyout Offers
Digital valuations generated through the platform or concierge advisors are preliminary estimates. Final binding buyout or exchange offers require in-person inspection and documentation verification.

### 5. Escrow & Title Transfers
All vehicle transactions closed through AutoVault White-Glove services utilize secure banking channels with legal indemnity contracts. Buyers and sellers agree to execute RTO Form 29 & Form 30 for statutory registration transfers.`,
    lastUpdated: new Date().toISOString()
  },
  {
    slug: 'privacy',
    title: 'Privacy Policy',
    subtitle: 'Your Data Protection, GPS Permissions & Confidentiality Commitments',
    content: `### 1. Our Commitment to VIP Privacy
AutoVault recognizes that acquiring and selling luxury and high-performance exotics requires stringent confidentiality. We never sell, rent, or trade your personal information to third-party telemarketers.

### 2. Information We Collect
- **Contact Credentials**: Name, mobile number, and email address used for secure OTP verification via SMS/WhatsApp.
- **Vehicle Identification Data**: Registration state, city, and vehicle specs provided during sell or exchange submissions.
- **GPS & Location Data**: When you opt to use the '📍 Capture Live Location (GPS)' feature during online car listing, approximate coordinates are captured solely to display regional proximity to prospective buyers (e.g., 'Mumbai, Maharashtra').
- **Inspection Media**: High-resolution photos and walkaround videos uploaded to our secure AWS S3 / Cloudflare CDN infrastructure.

### 3. Payment Processing Security
Online listing fees are processed via Razorpay. AutoVault does not store your credit card numbers, CVVs, or net banking passwords. All payment transactions utilize 256-Bit SSL encryption adhering to PCI-DSS Level 1 compliance.

### 4. Data Retention & Deletion Rights
You retain the right at any time to request complete erasure of your profile, saved vehicles, and trade requests by contacting privacy@autovaultluxury.com.`,
    lastUpdated: new Date().toISOString()
  }
];

let notificationBatches = loadJsonSafe(NOTIFICATION_BATCHES_FILE, []);
let pages = loadJsonSafe(PAGES_FILE, DEFAULT_PAGES);

const loadDesksFromDisk = () => {
  try {
    if (fs.existsSync(DESKS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DESKS_FILE, 'utf8'));
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {
    console.error('Error loading desks from disk:', e);
  }
  return null;
};

const saveDesksToDisk = (desksData) => {
  try {
    if (!fs.existsSync(path.dirname(DESKS_FILE))) fs.mkdirSync(path.dirname(DESKS_FILE), { recursive: true });
    fs.writeFileSync(DESKS_FILE, JSON.stringify(desksData, null, 2));
  } catch (e) {
    console.error('Error saving desks to disk:', e);
  }
};

const loadSlotConfigFromDisk = () => {
  try {
    if (fs.existsSync(SLOT_CONFIG_FILE)) {
      return JSON.parse(fs.readFileSync(SLOT_CONFIG_FILE, 'utf8'));
    }
  } catch (e) {
    console.error('Error loading slot config from disk:', e);
  }
  return null;
};

const saveSlotConfigToDisk = (configData) => {
  try {
    if (!fs.existsSync(path.dirname(SLOT_CONFIG_FILE))) fs.mkdirSync(path.dirname(SLOT_CONFIG_FILE), { recursive: true });
    fs.writeFileSync(SLOT_CONFIG_FILE, JSON.stringify(configData, null, 2));
  } catch (e) {
    console.error('Error saving slot config to disk:', e);
  }
};

const loadTestDriveSlotsFromDisk = () => {
  try {
    if (fs.existsSync(TEST_DRIVE_SLOTS_FILE)) {
      return JSON.parse(fs.readFileSync(TEST_DRIVE_SLOTS_FILE, 'utf8'));
    }
  } catch (e) {
    console.error('Error loading test drive slots from disk:', e);
  }
  return null;
};

const saveTestDriveSlotsToDisk = (slotsData) => {
  try {
    if (!fs.existsSync(path.dirname(TEST_DRIVE_SLOTS_FILE))) fs.mkdirSync(path.dirname(TEST_DRIVE_SLOTS_FILE), { recursive: true });
    fs.writeFileSync(TEST_DRIVE_SLOTS_FILE, JSON.stringify(slotsData, null, 2));
  } catch (e) {
    console.error('Error saving test drive slots to disk:', e);
  }
};

const defaultConciergeDesks = [
  { 
    id: 'desk-1', 
    name: 'Alexander Drake', 
    role: 'Managing Director & Lead Appraiser', 
    username: 'alexander.drake', 
    password: 'vault@desk1', 
    enabled: true, 
    isLoggedIn: false, 
    status: 'Logged Out',
    avatar: 'AD'
  },
  { 
    id: 'desk-2', 
    name: 'Priya Sharma', 
    role: 'Senior VIP Client Partner', 
    username: 'priya.sharma', 
    password: 'vault@desk2', 
    enabled: true, 
    isLoggedIn: false, 
    status: 'Logged Out',
    avatar: 'PS'
  },
  { 
    id: 'desk-3', 
    name: 'Rohan Mehta', 
    role: 'Technical Inspection Specialist', 
    username: 'rohan.mehta', 
    password: 'vault@desk3', 
    enabled: true, 
    isLoggedIn: false, 
    status: 'Logged Out',
    avatar: 'RM'
  },
  { 
    id: 'desk-4', 
    name: 'David Chen', 
    role: 'Exotic Portfolio Concierge', 
    username: 'david.chen', 
    password: 'vault@desk4', 
    enabled: true, 
    isLoggedIn: false, 
    status: 'Logged Out',
    avatar: 'DC'
  },
  { 
    id: 'desk-5', 
    name: 'Ananya Varma', 
    role: 'Supercar Experience Consultant', 
    username: 'ananya.varma', 
    password: 'vault@desk5', 
    enabled: true, 
    isLoggedIn: false, 
    status: 'Logged Out',
    avatar: 'AV'
  },
  { 
    id: 'desk-6', 
    name: 'Siddharth Roy', 
    role: 'Bespoke Commissioning Specialist', 
    username: 'siddharth.roy', 
    password: 'vault@desk6', 
    enabled: true, 
    isLoggedIn: false, 
    status: 'Logged Out',
    avatar: 'SR'
  }
];

let conciergeDesks = loadDesksFromDisk() || defaultConciergeDesks;

// Luxury Brands Directory with Custom Logo Mapping
const defaultBrands = [
  { id: "porsche", name: "Porsche", logoUrl: "https://www.carlogos.org/car-logos/porsche-logo.png" },
  { id: "ferrari", name: "Ferrari", logoUrl: "https://www.carlogos.org/car-logos/ferrari-logo.png" },
  { id: "mercedes-amg", name: "Mercedes-AMG", logoUrl: "https://www.carlogos.org/car-logos/mercedes-benz-logo.png" },
  { id: "mercedes-benz", name: "Mercedes-Benz", logoUrl: "https://www.carlogos.org/car-logos/mercedes-benz-logo.png" },
  { id: "aston-martin", name: "Aston Martin", logoUrl: "https://www.carlogos.org/car-logos/aston-martin-logo.png" },
  { id: "audi", name: "Audi", logoUrl: "https://www.carlogos.org/car-logos/audi-logo.png" },
  { id: "land-rover", name: "Land Rover", logoUrl: "https://www.carlogos.org/car-logos/land-rover-logo.png" },
  { id: "bmw", name: "BMW", logoUrl: "https://www.carlogos.org/car-logos/bmw-logo.png" },
  { id: "lamborghini", name: "Lamborghini", logoUrl: "https://www.carlogos.org/car-logos/lamborghini-logo.png" },
  { id: "bentley", name: "Bentley", logoUrl: "https://www.carlogos.org/car-logos/bentley-logo.png" },
  { id: "rolls-royce", name: "Rolls-Royce", logoUrl: "https://www.carlogos.org/car-logos/rolls-royce-logo.png" }
];
let brands = db.getSetting('brands', defaultBrands);

const defaultFleetAttributes = {
  bodyTypes: [
    { id: "coupe", name: "Coupe", imageUrl: "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=200&q=80" },
    { id: "convertible", name: "Convertible", imageUrl: "https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=200&q=80" },
    { id: "suv", name: "SUV", imageUrl: "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=200&q=80" },
    { id: "estate-avant", name: "Estate / Avant", imageUrl: "https://images.unsplash.com/photo-1541348263662-e0c8de4259ba?auto=format&fit=crop&w=200&q=80" },
    { id: "sedan", name: "Sedan", imageUrl: "https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=200&q=80" }
  ],
  fuelTypes: [
    { id: "petrol", name: "Petrol", imageUrl: "https://images.unsplash.com/photo-1527018601619-a508a2be00cd?auto=format&fit=crop&w=200&q=80" },
    { id: "hybrid", name: "Hybrid", imageUrl: "https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=200&q=80" },
    { id: "electric", name: "Electric", imageUrl: "https://images.unsplash.com/photo-1558441719-79f90641dfb3?auto=format&fit=crop&w=200&q=80" },
    { id: "diesel", name: "Diesel", imageUrl: "https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=200&q=80" }
  ],
  transmissions: [
    "7-Speed Dual-Clutch PDK",
    "7-Speed F1 Dual-Clutch",
    "8-Speed Dual-Clutch (PDK / DCT)",
    "AMG SPEEDSHIFT TCT 9G",
    "8-Speed ZF Automatic with Paddle Shift",
    "8-Speed Tiptronic with Sport Differential",
    "6-Speed Manual with Rev-Matching",
    "Automatic with Paddle Shift"
  ],
  drivetrains: [
    "AWD (All-Wheel Drive)",
    "RWD (Rear-Wheel Drive)",
    "4WD (Four-Wheel Drive with Low Range)",
    "FWD (Front-Wheel Drive)"
  ],
  ownersList: [
    "1st Owner (Single Owner)",
    "2nd Owner (Corporate / Individual)",
    "3rd Owner",
    "4th Owner+"
  ],
  registrationStates: [
    "Maharashtra (MH-01 / MH-02)",
    "Delhi NCR (DL-01 / DL-03)",
    "Karnataka (KA-01 / KA-05)",
    "Tamil Nadu (TN-01 / TN-07)",
    "Haryana (HR-26 / HR-29)",
    "Telangana (TS-09 / TS-10)",
    "Gujarat (GJ-01 / GJ-06)",
    "Punjab (PB-65 / PB-10)",
    "West Bengal (WB-02 / WB-06)",
    "Rajasthan (RJ-14 / RJ-45)",
    "Kerala (KL-01 / KL-07)",
    "Uttar Pradesh (UP-16 / UP-32)",
    "Goa (GA-03 / GA-07)",
    "Chandigarh (CH-01)",
    "Bharat Series (BH Series)"
  ]
};
let fleetAttributes = db.getSetting('fleetAttributes', defaultFleetAttributes);

// 15-Year Car Catalog (Brands -> Models -> Variants, 2011-2026)
const seedCatalogPath = path.join(__dirname, 'catalog', 'india_car_catalog_2011_2026.json');
let seedCatalogData = { brands: [], catalog: {} };
try {
  if (fs.existsSync(seedCatalogPath)) {
    seedCatalogData = JSON.parse(fs.readFileSync(seedCatalogPath, 'utf8'));
  }
} catch (err) {
  console.warn('Could not load seed car catalog JSON:', err.message);
}
let brandCatalog = db.getSetting('brandCatalog', seedCatalogData.catalog || {});

// Services & Detailing Suite (Car Wash & Detailing)
const defaultServiceCategories = {
  "car-wash": {
    name: "Car Wash",
    title: "Touchless Foam & Pressure Washes",
    subtitle: "pH-neutral chemicals, deionized pure water & scratch-free drying"
  },
  "detailing": {
    name: "Detailing",
    title: "9H Ceramic, PPF & Leather Spas",
    subtitle: "Paint correction, infrared curing & certified laboratory clean bays"
  }
};
let serviceCategories = db.getSetting('serviceCategories', defaultServiceCategories);

// Facility Bay Capacity & Slot Scheduling Configuration
const loadBaysFromDisk = () => {
  try {
    if (fs.existsSync(BAYS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(BAYS_FILE, 'utf8'));
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {
    console.error('Error loading bays from disk:', e);
  }
  return null;
};

const saveBaysToDisk = (baysData) => {
  try {
    if (!fs.existsSync(path.dirname(BAYS_FILE))) fs.mkdirSync(path.dirname(BAYS_FILE), { recursive: true });
    fs.writeFileSync(BAYS_FILE, JSON.stringify(baysData, null, 2));
  } catch (e) {
    console.error('Error saving bays to disk:', e);
  }
};

const defaultServiceBays = [
  { id: 'wash-1', name: 'Wash Bay 1', category: 'car-wash', type: 'Touchless High-Pressure & Snow Foam', enabled: true, status: 'Operational', assignedServiceId: 'all', assignedServiceTitle: 'All Car Wash Services' },
  { id: 'wash-2', name: 'Wash Bay 2', category: 'car-wash', type: 'Underbody Decontamination & Wheel Spa', enabled: true, status: 'Operational', assignedServiceId: 'all', assignedServiceTitle: 'All Car Wash Services' },
  { id: 'wash-3', name: 'Wash Bay 3', category: 'car-wash', type: 'Spotless 0-TDS Deionized Pure Rinse', enabled: true, status: 'Operational', assignedServiceId: 'all', assignedServiceTitle: 'All Car Wash Services' },
  { id: 'wash-4', name: 'Wash Bay 4', category: 'car-wash', type: 'Express Hand Wash & Hot Blow Drying', enabled: true, status: 'Operational', assignedServiceId: 'all', assignedServiceTitle: 'All Car Wash Services' },
  { id: 'detail-1', name: 'Detailing Bay 1', category: 'detailing', type: 'Clean-Room Ceramic & Graphene Coating', enabled: true, status: 'Operational', assignedServiceId: 'all', assignedServiceTitle: 'All Detailing Services' },
  { id: 'detail-2', name: 'Detailing Bay 2', category: 'detailing', type: 'Multi-Stage Paint Correction & Infrared', enabled: true, status: 'Operational', assignedServiceId: 'all', assignedServiceTitle: 'All Detailing Services' },
  { id: 'detail-3', name: 'Detailing Bay 3', category: 'detailing', type: 'Bespoke PPF Full Body Wrap Station', enabled: true, status: 'Operational', assignedServiceId: 'all', assignedServiceTitle: 'All Detailing Services' }
];

let serviceBays = loadBaysFromDisk() || defaultServiceBays;

const defaultServiceSlotConfig = {
  operatingStartTime: '09:00 AM',
  operatingEndTime: '08:00 PM',
  lunchBreakEnabled: true,
  lunchStartTime: '01:00 PM',
  lunchEndTime: '02:00 PM',
  washSlotDuration: '45 Mins',
  detailSlotDuration: 'Daily / Multi-Day',
  washStartTime: '09:00 AM',
  washEndTime: '08:00 PM',
  detailStartTime: '09:00 AM',
  detailEndTime: '08:00 PM'
};

let serviceSlotConfig = loadSlotConfigFromDisk() || defaultServiceSlotConfig;

let services = [
  {
    id: "srv-wash-01",
    category: "car-wash", // "car-wash" or "detailing"
    title: "AutoVault HyperFoam Snow Bath & Undercarriage Decontamination",
    tagline: "Touchless pre-soak, pH-neutral German foam, and 0-TDS spotless high-pressure rinse",
    photo: "https://images.unsplash.com/photo-1520340356584-f9917d1eea6f?auto=format&fit=crop&w=1200&q=80",
    video: "https://www.w3schools.com/html/mov_bbb.mp4",
    keyHighlights: [
      "Touchless high-pressure chassis & underbody mud/salt decontamination",
      "High-density pH-neutral German snow foam pre-soak barrier",
      "Two-bucket grit-guard microfiber hand contact wash technique",
      "Acid-free forged wheel rim and brake caliper deep cleansing",
      "Deionized 0-TDS spotless filtered water final rinse (zero water spots)",
      "Non-sling silicone-free satin tire dressing & wheel arch treatment"
    ],
    price: 3500,
    duration: "45 Mins",
    availableAt: "All AutoVault Hubs & Doorstep Concierge"
  },
  {
    id: "srv-wash-02",
    category: "car-wash",
    title: "Concierge Hydrophobic Sealant Wash & Interior Cockpit Spa",
    tagline: "Deep snow foam with 90-day SiO2 spray sealant & complete cockpit sanitization",
    photo: "https://images.unsplash.com/photo-1601362840469-51e4d8d58785?auto=format&fit=crop&w=1200&q=80",
    video: "https://www.w3schools.com/html/mov_bbb.mp4",
    keyHighlights: [
      "Complete HyperFoam exterior wash & undercarriage treatment",
      "SiO2 Ceramic spray booster applied wet for 90-day hydrophobic beading",
      "High-velocity heated air-dry for badges, grilles & mirror seams",
      "Full cockpit vacuuming (carpets, floor mats, trunk & spare tire bay)",
      "Leather & dashboard dusting with anti-static interior dressing",
      "Streak-free anti-fog glass polish inside & out"
    ],
    price: 6500,
    duration: "1 Hour 15 Mins",
    availableAt: "All AutoVault Luxury Showrooms"
  },
  {
    id: "srv-det-01",
    category: "detailing",
    title: "Ceramic Pro 9H Multi-Layer Armor & 3-Stage Paint Correction",
    tagline: "Permanent 9H ceramic glass matrix coating with 95%+ swirl elimination & 5-year warranty",
    photo: "https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=1200&q=80",
    video: "https://www.w3schools.com/html/mov_bbb.mp4",
    keyHighlights: [
      "Chemical iron fallout decontamination & ultra-fine clay bar exfoliation",
      "3-Stage rotary & dual-action compound/polish (removes 95%+ swirls & micro-scratches)",
      "Multi-coat Ceramic Pro 9H permanent nano-ceramic matrix application",
      "High-gloss hydrophobic top coat for extreme water repellence & self-cleaning effect",
      "Infrared (IR) short-wave heat lamp baking for guaranteed molecular bond",
      "5-Year AutoVault Ceramic Warranty certification with inspection booklet"
    ],
    price: 48000,
    duration: "2 Days",
    availableAt: "AutoVault Certified Studio Bays (Mumbai, Delhi, Bengaluru, Hyderabad)"
  },
  {
    id: "srv-det-02",
    category: "detailing",
    title: "Connoisseur Interior Leather Spa & Antimicrobial Ozone Sanitization",
    tagline: "Bespoke nourishment for Nappa, Merino & Alcantara hides with deep odor neutralization",
    photo: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80",
    video: "https://www.w3schools.com/html/mov_bbb.mp4",
    keyHighlights: [
      "pH-balanced Swissvax organic leather cleaning foam with soft horsehair brushes",
      "Deep pore hide conditioning with UV inhibitors preventing leather shrinkage & cracks",
      "Alcantara fiber nap lifting, dry extraction, and textile hydrophobic guard",
      "Hospital-grade industrial ozone gas circulation (neutralizes 99.9% bacteria & odors)",
      "HVAC air-conditioning evaporator foam flush and HEPA cabin filter sanitization",
      "Matte non-greasy factory finish restoring original luxury aroma"
    ],
    price: 18500,
    duration: "4 Hours",
    availableAt: "All AutoVault Hubs & Doorstep Studio Van"
  },
  {
    id: "srv-det-03",
    category: "detailing",
    title: "XPEL Ultimate Plus Self-Healing PPF Full Front Armor",
    tagline: "Optically clear 8.5 mil polyurethane shield protecting against stone chips & track gravel",
    photo: "https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=1200&q=80",
    video: "https://www.w3schools.com/html/mov_bbb.mp4",
    keyHighlights: [
      "Computerized DAP plotter-cut patterns tailored to VIN (no razor blades on paint)",
      "Full coverage: front bumper, entire bonnet, front wings, mirrors & LED headlights",
      "Advanced elastomeric self-healing polymer (scratches disappear under engine/sun heat)",
      "Wrapped edge finish around panel folds for near-invisible seam lines",
      "10-Year manufacturer anti-yellowing, bubbling & cracking guarantee"
    ],
    price: 85000,
    duration: "3 Days",
    availableAt: "AutoVault Dedicated Clean-Room Facilities"
  }
];

// Initialize & Sync with Database (seed demo data only once so deletions persist across restarts)
const dbCars = db.getCars();
const carsSeeded = db.getSetting('carsSeeded', false);
if (dbCars && dbCars.length > 0) {
  cars = dbCars;
  if (!carsSeeded) db.setSetting('carsSeeded', true);
} else if (!carsSeeded) {
  db.saveAllCars(cars);
  db.setSetting('carsSeeded', true);
} else {
  cars = [];
}

const dbShowrooms = db.getShowrooms();
const showroomsSeeded = db.getSetting('showroomsSeeded', false);
if (dbShowrooms && dbShowrooms.length > 0) {
  showrooms = dbShowrooms;
  if (!showroomsSeeded) db.setSetting('showroomsSeeded', true);
} else if (!showroomsSeeded) {
  db.saveAllShowrooms(showrooms);
  db.setSetting('showroomsSeeded', true);
} else {
  showrooms = [];
}

const dbServices = db.getServices();
const servicesSeeded = db.getSetting('servicesSeeded', false);
if (dbServices && dbServices.length > 0) {
  services = dbServices;
  if (!servicesSeeded) db.setSetting('servicesSeeded', true);
} else if (!servicesSeeded) {
  db.saveAllServices(services);
  db.setSetting('servicesSeeded', true);
} else {
  services = [];
}

// Reconcile any orphaned or renamed showroom references on startup so deleted hubs never linger
(() => {
  const showroomById = new Map(showrooms.map(s => [s.id, s]));

  let cleanedCars = false;
  cars.forEach(c => {
    const isOnline = c.listingType === 'online' || c.source === 'Online Sale';
    if (isOnline || !c.showroomId) return;
    const matched = showroomById.get(c.showroomId);
    if (!matched) {
      c.showroomId = null;
      c.showroomName = 'Unassigned Showroom';
      try { db.saveCar(c); cleanedCars = true; } catch {}
    } else if (c.showroomName !== matched.name) {
      c.showroomName = matched.name;
      c.location = `${matched.name}, ${matched.city}`;
      try { db.saveCar(c); cleanedCars = true; } catch {}
    }
  });
  if (cleanedCars) saveJsonSafe('cars.json', cars);

  let cleanedBays = false;
  serviceBays.forEach(b => {
    if (!b.showroomId || b.showroomId === 'all') return;
    const matched = showroomById.get(b.showroomId);
    if (!matched) {
      b.showroomId = 'all';
      b.showroomName = 'All AutoVault Hubs';
      cleanedBays = true;
    } else if (b.showroomName !== matched.name) {
      b.showroomName = matched.name;
      cleanedBays = true;
    }
  });
  if (cleanedBays) saveBaysToDisk(serviceBays);

  let cleanedDesks = false;
  conciergeDesks.forEach(d => {
    if (!d.showroomId || d.showroomId === 'all') return;
    const matched = showroomById.get(d.showroomId);
    if (!matched) {
      d.showroomId = 'all';
      d.showroomName = 'All Hubs (Floating Concierge)';
      cleanedDesks = true;
    } else if (d.showroomName !== matched.name) {
      d.showroomName = matched.name;
      cleanedDesks = true;
    }
  });
  if (cleanedDesks) saveDesksToDisk(conciergeDesks);
})();

let serviceBookings = db.getServiceBookings();
let tradeRequests = db.getTradeRequests();
let chatMessages = db.getChatMessages();
let customers = db.getCustomers() || [];

// Brand & Platform Settings (Logo, Branding, Tagline, Concierge Contact, Doorstep/Van Service)
let platformSettings = db.getSetting('platformSettings', {
  brandName: "AutoVault",
  logoUrl: null, // Custom uploaded logo URL or null
  tagline: "Curated Luxury Showrooms",
  primaryColor: "#D97706",
  conciergePhone: "+91 98201 44820",
  conciergeWhatsApp: "+91 98201 44820",
  enableDoorstepService: true, // VIP Doorstep Concierge Van Service toggle
  enableInspectionReport: true, // 150-Point Inspection Report tab visibility
  enableEmiCalculator: true, // EMI Calculator tab visibility
  enableServiceSuite: true, // Service & Detailing Suite tab visibility
  enableExchange: true, // Vehicle Exchange / Trade-In visibility
  enableCustomerLogin: true, // Prompt login for gated customer actions & Profile
  updatedAt: new Date().toISOString()
});
// Default to AutoVault or configured brand
if (!platformSettings.brandName) {
  platformSettings.brandName = "AutoVault";
}
if (platformSettings.enableDoorstepService === undefined) {
  platformSettings.enableDoorstepService = true;
}
if (platformSettings.enableInspectionReport === undefined) {
  platformSettings.enableInspectionReport = true;
}
if (platformSettings.enableEmiCalculator === undefined) {
  platformSettings.enableEmiCalculator = true;
}
if (platformSettings.enableServiceSuite === undefined) {
  platformSettings.enableServiceSuite = true;
}
if (platformSettings.enableExchange === undefined) {
  platformSettings.enableExchange = true;
}
if (platformSettings.enableCustomerLogin === undefined) {
  platformSettings.enableCustomerLogin = true;
}
if (platformSettings.demoAuthMode === undefined) {
  platformSettings.demoAuthMode = false;
}
if (platformSettings.splashBadge === "AutoVault VIP Mobile" || platformSettings.splashBadge === undefined) {
  platformSettings.splashBadge = "";
}
if (!platformSettings.splashTitle) {
  platformSettings.splashTitle = platformSettings.brandName || "AutoVault";
}
if (!platformSettings.splashSubtitle) {
  platformSettings.splashSubtitle = platformSettings.tagline || "Curated Luxury Showrooms";
}
if (!platformSettings.splashWelcomeText) {
  platformSettings.splashWelcomeText = `Welcome to ${platformSettings.brandName || 'AutoVault'}`;
}
if (platformSettings.splashImageUrl === undefined) {
  platformSettings.splashImageUrl = null;
}
if (platformSettings.splashMode === undefined) {
  platformSettings.splashMode = 'fullscreen';
}
if (platformSettings.splashHideText === undefined) {
  platformSettings.splashHideText = false;
}
if (platformSettings.headerLogoUrl === undefined) {
  platformSettings.headerLogoUrl = null;
}
if (platformSettings.siteTitle === undefined) {
  platformSettings.siteTitle = `${platformSettings.brandName || 'AutoVault'} • Curated Luxury Fleet`;
}
if (platformSettings.adminSiteTitle === undefined) {
  platformSettings.adminSiteTitle = `${platformSettings.brandName || 'AutoVault'} Concierge & Admin Studio`;
}
if (platformSettings.siteDescription === undefined) {
  platformSettings.siteDescription = 'Discover curated luxury and exotic automobiles, verified showroom consignments, 1-on-1 live video walkarounds, and VIP concierge care.';
}
if (platformSettings.faviconUrl === undefined) {
  platformSettings.faviconUrl = null;
}
if (platformSettings.onlineListingFee === undefined) {
  platformSettings.onlineListingFee = 2999;
}
if (platformSettings.onlineListingDurationDays === undefined) {
  platformSettings.onlineListingDurationDays = 30;
}
if (!platformSettings.razorpayKeyId) {
  platformSettings.razorpayKeyId = "rzp_test_AutoVaultOnlineListing";
}
if (platformSettings.razorpayKeySecret === undefined) {
  platformSettings.razorpayKeySecret = "";
}
if (platformSettings.razorpayWebhookSecret === undefined) {
  platformSettings.razorpayWebhookSecret = "";
}
if (platformSettings.razorpayMode === undefined) {
  platformSettings.razorpayMode = "test";
}
if (platformSettings.razorpayCurrency === undefined) {
  platformSettings.razorpayCurrency = "INR";
}
if (platformSettings.onlineListingAutoPublish === undefined) {
  platformSettings.onlineListingAutoPublish = false;
}
if (platformSettings.enableOnlineSales === undefined) {
  platformSettings.enableOnlineSales = true;
}
if (platformSettings.onlineListingFeeEnabled === undefined) {
  platformSettings.onlineListingFeeEnabled = true;
}
if (!platformSettings.onlineListingPerks || !Array.isArray(platformSettings.onlineListingPerks) || platformSettings.onlineListingPerks.length === 0) {
  platformSettings.onlineListingPerks = [
    "Direct Buyer Inquiries — No dealer brokerage or middleman fee",
    "Verified Direct Owner Badge across entire platform & search",
    "360° Walkaround Video Showcase & 14-Angle HD photo gallery",
    "Multi-Day VIP Push Notification Broadcast to 25,000+ exotic collectors",
    "30-Day Active Listing Visibility with priority regional spotlight",
    "Complimentary Concierge Guidance for RC transfer & documentation"
  ];
}

// Stepped Filter Hierarchy Orders (Configurable via Admin Panel)
const defaultFilterHierarchies = {
  brand: ['brand', 'bodyType', 'fuelType', 'transmission'],
  bodyType: ['bodyType', 'brand', 'fuelType', 'transmission'],
  fuelType: ['fuelType', 'brand', 'bodyType', 'transmission'],
  transmission: ['transmission', 'brand', 'bodyType', 'fuelType']
};
let filterHierarchies = db.getSetting('filterHierarchies', defaultFilterHierarchies);

// Helper for Indian Rupees formatting
function formatINR(val) {
  if (!val) return '₹0';
  if (val >= 10000000) {
    return `₹${(val / 10000000).toFixed(2)} Cr`;
  }
  if (val >= 100000) {
    return `₹${(val / 100000).toFixed(2)} Lakh`;
  }
  return `₹${val.toLocaleString('en-IN')}`;
}

// REST APIs
const SERVER_STARTED_AT = new Date().toISOString();
const SERVER_BOOT_MTIME = (() => {
  try {
    return fs.statSync(__filename).mtimeMs;
  } catch {
    return Date.now();
  }
})();

const isCodeStaleOnDisk = () => {
  try {
    return fs.statSync(__filename).mtimeMs > SERVER_BOOT_MTIME + 1500;
  } catch {
    return false;
  }
};

const isManagedHostProcess = () => {
  try {
    return Boolean(
      process.env.PASSENGER_APP_ENV ||
      process.env.IN_PASSENGER ||
      process.env.LSNODE_PID ||
      process.env.PM2_HOME ||
      (process.platform === 'linux' && (
        fs.existsSync('/usr/local/cpanel') ||
        /lsnode|litespeed|passenger|alt-nodejs|cloudlinux/i.test(`${process.execPath} ${JSON.stringify(process.env)}`)
      ))
    );
  } catch {
    return false;
  }
};

app.get('/api/health', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    status: 'ok',
    service: 'AutoVault Core API & Signaling Server',
    version: '2.0.0',
    buildTag: '2026-12-15-v5',
    startedAt: SERVER_STARTED_AT,
    uptimeSeconds: Math.round(process.uptime()),
    codeUpdatedOnDisk: isCodeStaleOnDisk(),
    canSelfRestart: isManagedHostProcess(),
    currency: 'INR',
    time: new Date()
  });
});

app.post('/api/system/restart', (req, res) => {
  const managed = isManagedHostProcess();
  try {
    const restartFile = path.join(__dirname, '..', 'tmp', 'restart.txt');
    const restartDir = path.dirname(restartFile);
    if (!fs.existsSync(restartDir)) fs.mkdirSync(restartDir, { recursive: true });
    fs.writeFileSync(restartFile, new Date().toISOString() + '\n');
  } catch (err) {
    console.warn('Could not touch tmp/restart.txt:', err.message);
  }

  try {
    if (typeof db.checkpoint === 'function') db.checkpoint();
  } catch {}

  res.json({
    success: true,
    restarting: managed,
    managed,
    previousStartedAt: SERVER_STARTED_AT,
    message: managed
      ? 'Restarting live Node.js worker now...'
      : 'Local standalone process detected — restart npm start to reload backend code.'
  });

  if (managed) {
    setTimeout(() => {
      try { io.close(); } catch {}
      try { db.db?.close?.(); } catch {}
      try { server.close(() => process.exit(0)); } catch {}
      setTimeout(() => process.exit(0), 500);
    }, 150);
  }
});

app.get('/api/cars', (req, res) => {
  cars = db.getCars();
  let result = [...cars];
  const { make, status, search, videoOnly, showroomId } = req.query;

  if (showroomId && showroomId !== 'All') {
    result = result.filter(c => c.showroomId === showroomId);
  }
  if (make && make !== 'All') {
    result = result.filter(c => c.make.toLowerCase() === make.toLowerCase());
  }
  if (status) {
    result = result.filter(c => c.status.toLowerCase() === status.toLowerCase());
  }
  if (videoOnly === 'true') {
    result = result.filter(c => c.enableVideoCalling === true);
  }
  if (search) {
    const s = search.toLowerCase();
    result = result.filter(c => 
      c.make.toLowerCase().includes(s) ||
      c.model.toLowerCase().includes(s) ||
      c.variant?.toLowerCase().includes(s) ||
      c.vin?.toLowerCase().includes(s) ||
      c.registrationState?.toLowerCase().includes(s) ||
      c.showroomName?.toLowerCase().includes(s)
    );
  }

  res.json({ success: true, count: result.length, data: result });
});

// SHOWROOMS REST APIS (Create, List, Update, Delete & Tag)
app.get('/api/showrooms', (req, res) => {
  cars = db.getCars();
  const showroomsWithData = showrooms.map(s => {
    const taggedCars = cars.filter(c => c.showroomId === s.id);
    return {
      ...s,
      carCount: taggedCars.length,
      availableCount: taggedCars.filter(c => c.status === 'Available').length,
      cars: taggedCars.map(c => ({
        id: c.id,
        make: c.make,
        model: c.model,
        year: c.year,
        price: c.price,
        images: c.images,
        status: c.status,
        enableVideoCalling: c.enableVideoCalling
      }))
    };
  });
  res.json({ success: true, count: showroomsWithData.length, data: showroomsWithData });
});

app.post('/api/showrooms', (req, res) => {
  const { name, city, state, address, latitude, longitude, googleMapsUrl, phone, whatsapp, manager, email, workingHours, dayWiseHours, holidays, image } = req.body;
  if (!name || !city) {
    return res.status(400).json({ success: false, message: 'Showroom name and city are required' });
  }

  const parsedLat = latitude !== undefined && latitude !== '' ? Number(latitude) : undefined;
  const parsedLng = longitude !== undefined && longitude !== '' ? Number(longitude) : undefined;
  const resolvedPhone = phone || "+91 22 6980 4000";

  const newShowroom = {
    id: `showroom-${Date.now().toString(36)}`,
    name,
    city,
    state: state || city,
    address: address || `${city} Flagship Vault`,
    ...(Number.isFinite(parsedLat) ? { latitude: parsedLat } : {}),
    ...(Number.isFinite(parsedLng) ? { longitude: parsedLng } : {}),
    ...(googleMapsUrl ? { googleMapsUrl } : (Number.isFinite(parsedLat) && Number.isFinite(parsedLng) ? { googleMapsUrl: `https://maps.google.com/?q=${parsedLat},${parsedLng}` } : {})),
    phone: resolvedPhone,
    whatsapp: (whatsapp || '').trim() || resolvedPhone,
    manager: manager || "Alexander Drake",
    email: email || `concierge@autovault.in`,
    workingHours: workingHours || "10:00 AM - 08:30 PM (Mon - Sun)",
    ...(dayWiseHours ? { dayWiseHours } : {}),
    ...(Array.isArray(holidays) ? { holidays } : {}),
    image: image || "https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=1200&q=80",
    totalCapacity: 12,
    createdAt: new Date().toISOString()
  };

  showrooms.push(newShowroom);
  try {
    db.saveShowroom(newShowroom);
    saveJsonSafe('showrooms.json', showrooms);
  } catch (err) {
    console.error('Failed to persist new showroom:', err);
  }
  io.emit('showroom-created', newShowroom);

  // Auto-provision dedicated bays & desk for this newly added state / hub
  const hubCity = newShowroom.city || newShowroom.name;
  const newWashBay = {
    id: `wash-${newShowroom.id}-1`,
    name: `Wash Bay 1`,
    category: 'car-wash',
    type: 'Touchless High-Pressure & Snow Foam',
    enabled: true,
    status: 'Operational',
    assignedServiceId: 'all',
    assignedServiceTitle: 'All Car Wash Services',
    showroomId: newShowroom.id,
    showroomName: newShowroom.name
  };
  const newDetailBay = {
    id: `detail-${newShowroom.id}-1`,
    name: `Detailing Bay 1`,
    category: 'detailing',
    type: 'Clean-Room Ceramic & Graphene Coating',
    enabled: true,
    status: 'Operational',
    assignedServiceId: 'all',
    assignedServiceTitle: 'All Detailing Services',
    showroomId: newShowroom.id,
    showroomName: newShowroom.name
  };
  serviceBays.push(newWashBay, newDetailBay);
  saveBaysToDisk(serviceBays);
  io.emit('service-bays-updated', serviceBays);

  const newDesk = {
    id: `desk-${newShowroom.id}-1`,
    name: `${hubCity} Lead Specialist`,
    role: `${hubCity} VIP Concierge & Appraiser`,
    username: `${hubCity.toLowerCase().replace(/\s+/g, '')}.desk`,
    password: `vault@${newShowroom.id}`,
    enabled: true,
    isLoggedIn: false,
    status: 'Ready',
    avatar: hubCity.slice(0, 2).toUpperCase(),
    showroomId: newShowroom.id,
    showroomName: newShowroom.name
  };
  conciergeDesks.push(newDesk);
  saveDesksToDisk(conciergeDesks);
  io.emit('desks-updated', conciergeDesks);

  res.status(201).json({ success: true, message: 'Showroom created successfully', data: newShowroom });
});

app.put('/api/showrooms/:id', (req, res) => {
  const idx = showrooms.findIndex(s => s.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'Showroom not found' });
  }

  showrooms[idx] = { ...showrooms[idx], ...req.body };
  try {
    db.saveShowroom(showrooms[idx]);
    saveJsonSafe('showrooms.json', showrooms);
  } catch (err) {
    console.error('Failed to persist showroom:', err);
  }
  io.emit('showroom-updated', showrooms[idx]);
  res.json({ success: true, message: 'Showroom updated', data: showrooms[idx] });
});

app.delete('/api/showrooms/:id', (req, res) => {
  const idx = showrooms.findIndex(s => s.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'Showroom not found' });
  }

  // Untag cars that belonged to this showroom
  cars = db.getCars();
  let untaggedAny = false;
  cars.forEach(c => {
    if (c.showroomId === req.params.id) {
      c.showroomId = null;
      c.showroomName = "Unassigned Showroom";
      try {
        db.saveCar(c);
        untaggedAny = true;
      } catch (err) {
        console.error('Failed to persist car untag on showroom deletion:', err);
      }
    }
  });
  if (untaggedAny) {
    saveJsonSafe('cars.json', cars);
    io.emit('cars-updated', cars);
  }

  // Re-assign desks that belonged to this deleted showroom to 'all' (National Floating)
  conciergeDesks.forEach(d => {
    if (d.showroomId === req.params.id) {
      d.showroomId = 'all';
      d.showroomName = 'All Showroom Hubs (National Floating)';
    }
  });
  saveDesksToDisk(conciergeDesks);
  io.emit('desks-updated', conciergeDesks);

  // Re-assign service bays that belonged to this deleted showroom to 'all'
  serviceBays.forEach(b => {
    if (b.showroomId === req.params.id) {
      b.showroomId = 'all';
      b.showroomName = 'All Hubs / Mobile Van';
    }
  });
  saveBaysToDisk(serviceBays);
  io.emit('service-bays-updated', serviceBays);

  const deleted = showrooms.splice(idx, 1);
  try {
    db.deleteShowroom(req.params.id);
    saveJsonSafe('showrooms.json', showrooms);
  } catch (err) {
    console.error('Failed to persist showroom deletion:', err);
  }
  io.emit('showroom-deleted', { id: req.params.id });
  res.json({ success: true, message: 'Showroom deleted', data: deleted[0] });
});

app.post('/api/cars/:id/tag-showroom', (req, res) => {
  const { showroomId } = req.body;
  cars = db.getCars();
  const car = cars.find(c => c.id === req.params.id);
  if (!car) {
    return res.status(404).json({ success: false, message: 'Car not found' });
  }

  const showroom = showrooms.find(s => s.id === showroomId);
  if (!showroom) {
    return res.status(404).json({ success: false, message: 'Showroom not found' });
  }

  car.showroomId = showroom.id;
  car.showroomName = showroom.name;
  car.location = `${showroom.name}, ${showroom.city}`;

  try {
    db.saveCar(car);
    saveJsonSafe('cars.json', cars);
  } catch (err) {
    console.error('Failed to persist showroom tag on car:', err);
  }

  io.emit('car-updated', car);
  io.emit('cars-updated', cars);
  res.json({ success: true, message: `Vehicle successfully tagged to ${showroom.name}`, data: car });
});

app.get('/api/cars/:id', (req, res) => {
  const allCars = db.getCars();
  const car = allCars.find(c => c.id === req.params.id) || cars.find(c => c.id === req.params.id);
  if (!car) {
    return res.status(404).json({ success: false, message: 'Car not found' });
  }
  res.json({ success: true, data: car });
});

app.get(['/api/cars/:id/og-image', '/api/cars/:id/image/:index'], async (req, res) => {
  const allCars = db.getCars();
  const car = allCars.find(c => c.id === req.params.id) || cars.find(c => c.id === req.params.id);
  if (!car || !Array.isArray(car.images) || car.images.length === 0) {
    return res.status(404).json({ success: false, message: 'Image not found' });
  }
  const idx = Math.max(0, Math.min(car.images.length - 1, parseInt(req.params.index || '0', 10) || 0));
  const rawImg = car.images[idx];
  if (!rawImg || typeof rawImg !== 'string') {
    return res.status(404).json({ success: false, message: 'Image not found' });
  }

  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'public, max-age=3600');

  if (rawImg.startsWith('data:image/')) {
    const match = rawImg.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (match) {
      const mime = match[1];
      const buf = Buffer.from(match[2], 'base64');
      res.setHeader('Content-Type', mime);
      return res.send(buf);
    }
  }

  const uploadMatch = rawImg.match(/\/uploads\/([^?#]+)/);
  if (uploadMatch) {
    const safeName = path.basename(uploadMatch[1]);
    const localPath = path.join(uploadsDir, safeName);
    if (fs.existsSync(localPath)) {
      return res.sendFile(localPath);
    }
  }

  if (/^https?:\/\//i.test(rawImg)) {
    try {
      const upstream = await fetch(rawImg);
      if (upstream.ok) {
        const contentType = upstream.headers.get('content-type') || 'image/jpeg';
        const arrayBuf = await upstream.arrayBuffer();
        res.setHeader('Content-Type', contentType);
        return res.send(Buffer.from(arrayBuf));
      }
    } catch {}
    return res.redirect(rawImg);
  }

  return res.status(404).json({ success: false, message: 'Image unavailable' });
});

app.post('/api/cars', (req, res) => {
  const newCar = {
    id: `car-${Date.now().toString(36)}`,
    ...req.body,
    currency: "INR",
    createdAt: new Date().toISOString()
  };

  if (!newCar.make || !newCar.model || !newCar.price) {
    return res.status(400).json({ success: false, message: 'Make, Model, and Price are required' });
  }

  if (newCar.enableVideoCalling === undefined) {
    newCar.enableVideoCalling = true;
  }
  if (!newCar.images || newCar.images.length === 0) {
    newCar.images = ["https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?auto=format&fit=crop&w=1200&q=80"];
  }
  if (!newCar.status) newCar.status = "Available";
  if (!newCar.inspectionScore) newCar.inspectionScore = 98;

  cars = db.getCars();
  cars.unshift(newCar);
  try {
    db.saveCar(newCar);
    saveJsonSafe('cars.json', cars);
  } catch (err) {
    console.error('Failed to persist new car:', err);
  }
  io.emit('cars-updated', cars);

  const resolvedCarTitle = (newCar.title && String(newCar.title).trim()) || `${newCar.year || ''} ${newCar.make} ${newCar.model}`.trim();
  const autoNotif = {
    id: `notif-${Date.now()}`,
    title: `✨ New Arrival: ${resolvedCarTitle}`,
    body: `${newCar.variant || 'Exquisite model'} in ${newCar.exteriorColor || 'Premium Finish'}. Offered at ${formatINR(newCar.price)}.`,
    type: "NEW_ARRIVAL",
    targetCarId: newCar.id,
    category: "Inventory",
    sentAt: new Date().toISOString(),
    read: false
  };
  recordAndEmitNotification(autoNotif);

  res.status(201).json({ success: true, message: 'Car listing created successfully', data: newCar });
});

app.put('/api/cars/:id', (req, res) => {
  cars = db.getCars();
  const index = cars.findIndex(c => c.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Car not found' });
  }

  const prevPrice = cars[index].price;
  cars[index] = { ...cars[index], ...req.body };
  try {
    db.saveCar(cars[index]);
    saveJsonSafe('cars.json', cars);
  } catch (err) {
    console.error('Failed to persist car update:', err);
  }

  if (req.body.price && req.body.price < prevPrice) {
    const priceDropNotif = {
      id: `notif-${Date.now()}`,
      title: `🏷️ Price Drop: ${cars[index].make} ${cars[index].model}`,
      body: `Price reduced to ${formatINR(req.body.price)}!`,
      type: "PRICE_DROP",
      targetCarId: cars[index].id,
      category: "Pricing",
      sentAt: new Date().toISOString(),
      read: false
    };
    recordAndEmitNotification(priceDropNotif);
  }

  io.emit('car-updated', cars[index]);
  io.emit('cars-updated', cars);
  res.json({ success: true, message: 'Car listing updated', data: cars[index] });
});

app.delete('/api/cars/:id', (req, res) => {
  cars = db.getCars();
  const index = cars.findIndex(c => c.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Car not found' });
  }
  const deleted = cars.splice(index, 1);
  try {
    db.deleteCar(req.params.id);
    saveJsonSafe('cars.json', cars);
  } catch (err) {
    console.error('Failed to persist car deletion:', err);
  }
  io.emit('car-deleted', { id: req.params.id });
  io.emit('cars-updated', cars);
  res.json({ success: true, message: 'Car deleted', data: deleted[0] });
});

// Inquiries & Appointments (Test Drives, Inspections, Video Tours)
app.get('/api/inquiries', (req, res) => {
  res.json({ success: true, count: inquiries.length, data: inquiries });
});

// Normalized date/time helpers for physical car slot mutual exclusion across services
const normalizeDateKey = (dateStr) => {
  if (!dateStr) return '';
  const str = String(dateStr).toLowerCase();
  const isoMatch = str.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    const m = String(isoMatch[2]).padStart(2, '0');
    const d = String(isoMatch[3]).padStart(2, '0');
    return `${d}-${m}`;
  }
  const slashMatch = str.match(/(\d{1,2})[\/\-](\d{1,2})/);
  if (slashMatch) {
    const d = String(slashMatch[1]).padStart(2, '0');
    const m = String(slashMatch[2]).padStart(2, '0');
    return `${d}-${m}`;
  }
  const months = {
    jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
    jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12'
  };
  let foundMonth = null;
  for (const [mName, mNum] of Object.entries(months)) {
    if (str.includes(mName)) {
      foundMonth = mNum;
      break;
    }
  }
  const dayMatch = str.match(/\b([0-2]?[1-9]|[123]0|31)\b/);
  if (foundMonth && dayMatch) {
    const d = String(dayMatch[1]).padStart(2, '0');
    return `${d}-${foundMonth}`;
  }
  return str.replace(/[^a-z0-9]/g, '');
};

const normalizeTimeKey = (timeStr) => {
  if (!timeStr) return '';
  const str = String(timeStr).toLowerCase();
  const match = str.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/);
  if (!match) return str.replace(/\s+/g, '');
  let h = parseInt(match[1], 10);
  const min = match[2] || '00';
  const meridiem = match[3] || (h < 12 ? 'am' : 'pm');
  if (meridiem === 'pm' && h < 12) h += 12;
  if (meridiem === 'am' && h === 12) h = 0;
  return `${String(h).padStart(2, '0')}:${min}`;
};

// Slot Availability & Conflict Check API
app.get('/api/appointments/availability', (req, res) => {
  const { carId, preferredTime, showroomId, location } = req.query;
  const car = carId ? cars.find(c => c.id === carId) : null;
  const targetShowroomId = showroomId || car?.showroomId;
  const targetLocation = location || car?.location;

  const extractCity = (str) => {
    if (!str) return '';
    const s = str.toLowerCase();
    if (s.includes('mumbai') || s.includes('bkc')) return 'mumbai';
    if (s.includes('delhi') || s.includes('aerocity')) return 'delhi';
    if (s.includes('bengaluru') || s.includes('bangalore') || s.includes('ub city')) return 'bengaluru';
    if (s.includes('hyderabad') || s.includes('jubilee')) return 'hyderabad';
    return '';
  };
  const targetCity = extractCity(targetLocation);

  // Available Desks Capacity: governed strictly by whether the desk is enabled/in-service and location-allocated
  const availableDesks = conciergeDesks.filter(d => {
    if (d.enabled === false) return false;
    if (targetShowroomId && d.showroomId && d.showroomId !== 'all' && d.showroomId !== targetShowroomId) {
      return false;
    }
    if (targetCity) {
      const deskCity = extractCity(d.showroomName);
      if (deskCity && deskCity !== targetCity && d.showroomId !== 'all') return false;
    }
    return true;
  });
  const loggedInDesks = availableDesks.filter(d => d.isLoggedIn !== false);
  const maxCapacity = availableDesks.length; // If 0 desks are enabled for this hub, capacity is STRICTLY 0

  // Check if specific car is locked at this slot (across video tours & test drives)
  let isCarLocked = false;
  let carBookedBy = null;
  if (carId && preferredTime) {
    const qDateKey = normalizeDateKey(preferredTime);
    const qTimeKey = normalizeTimeKey(preferredTime);
    const conflict = inquiries.find(i => {
      if (i.carId !== carId) return false;
      if (i.status === 'Cancelled' || i.status === 'Completed' || i.status === 'Did Not Happen') return false;
      const iDateKey = normalizeDateKey(i.preferredTime);
      const iTimeKey = normalizeTimeKey(i.preferredTime);
      return iDateKey === qDateKey && iTimeKey === qTimeKey;
    });
    if (conflict) {
      isCarLocked = true;
      carBookedBy = conflict.customerName;
    }
  }

  // Count active bookings for slot within this location
  const slotBookings = preferredTime ? inquiries.filter(i => {
    if (i.status === 'Cancelled' || i.status === 'Completed' || i.status === 'Did Not Happen') return false;
    const qDateKey = normalizeDateKey(preferredTime);
    const qTimeKey = normalizeTimeKey(preferredTime);
    const iDateKey = normalizeDateKey(i.preferredTime);
    const iTimeKey = normalizeTimeKey(i.preferredTime);
    if (iDateKey !== qDateKey || iTimeKey !== qTimeKey) return false;
    if (targetCity) {
      const inqCar = cars.find(c => c.id === i.carId);
      const inqCity = extractCity(i.location || inqCar?.location);
      if (inqCity && inqCity !== targetCity) return false;
    }
    return true;
  }) : [];

  const isSlotFull = maxCapacity === 0 || slotBookings.length >= maxCapacity;

  res.json({
    success: true,
    totalDesks: conciergeDesks.length,
    availableDesksCount: availableDesks.length,
    loggedInDesksCount: loggedInDesks.length,
    maxCapacityPerSlot: maxCapacity,
    isCarLocked,
    carBookedBy,
    currentSlotBookings: slotBookings.length,
    isSlotFull,
    existingBookings: inquiries.map(i => ({
      id: i.id,
      carId: i.carId,
      carTitle: i.carTitle,
      preferredTime: i.preferredTime,
      type: i.type,
      status: i.status,
      assignedDeskId: i.assignedDeskId,
      assignedDeskName: i.assignedDeskName
    }))
  });
});

app.post('/api/inquiries', (req, res) => {
  const { carId, customerName, customerEmail, customerPhone, type, preferredTime, message, assignedDeskId, location, showroomId } = req.body;
  const car = cars.find(c => c.id === carId);

  const extractCity = (str) => {
    if (!str) return '';
    const s = str.toLowerCase();
    if (s.includes('mumbai') || s.includes('bkc')) return 'mumbai';
    if (s.includes('delhi') || s.includes('aerocity')) return 'delhi';
    if (s.includes('bengaluru') || s.includes('bangalore') || s.includes('ub city')) return 'bengaluru';
    if (s.includes('hyderabad') || s.includes('jubilee')) return 'hyderabad';
    return '';
  };

  const defaultShowroom = showrooms[0];
  const targetLocation = location || car?.location || defaultShowroom?.name || 'Showroom Hub';
  const targetShowroomId = showroomId || car?.showroomId || defaultShowroom?.id || null;
  const targetCity = extractCity(targetLocation);

  const availableDesks = conciergeDesks.filter(d => {
    if (d.enabled === false) return false;
    if (targetShowroomId && d.showroomId && d.showroomId !== 'all' && d.showroomId !== targetShowroomId) {
      return false;
    }
    if (targetCity) {
      const deskCity = extractCity(d.showroomName);
      if (deskCity && deskCity !== targetCity && d.showroomId !== 'all') return false;
    }
    return true;
  });
  const maxCapacity = availableDesks.length;

  if (maxCapacity === 0) {
    return res.status(429).json({
      success: false,
      code: 'NO_DESKS_AVAILABLE',
      message: `All concierge desks for ${car?.showroomName || targetLocation} are currently offline/disabled. No bookings can be accepted.`
    });
  }

  // DUPLICATE SUBMISSION PROTECTION
  if (customerPhone && preferredTime) {
    const recentDuplicate = inquiries.find(i => 
      i.customerPhone === customerPhone &&
      i.carId === carId &&
      i.preferredTime?.toLowerCase().trim() === preferredTime.toLowerCase().trim() &&
      (Date.now() - new Date(i.createdAt).getTime()) < 10000
    );
    if (recentDuplicate) {
      return res.status(200).json({ 
        success: true, 
        message: 'Inquiry already confirmed', 
        data: recentDuplicate,
        duplicatePrevented: true 
      });
    }
  }

  // RULE 1: PHYSICAL CAR MUTUAL EXCLUSION CONFLICT CHECK
  // If the physical car in this hub is booked for 1-1 video tour OR test drive on date D at time T,
  // it is strictly unavailable for both (it is one single car in that hub)
  if (carId && preferredTime) {
    const reqDateKey = normalizeDateKey(preferredTime);
    const reqTimeKey = normalizeTimeKey(preferredTime);

    const existingCarBooking = inquiries.find(i => {
      if (i.carId !== carId) return false;
      if (i.status === 'Cancelled' || i.status === 'Completed' || i.status === 'Did Not Happen') return false;
      const iDateKey = normalizeDateKey(i.preferredTime);
      const iTimeKey = normalizeTimeKey(i.preferredTime);
      return iDateKey === reqDateKey && iTimeKey === reqTimeKey;
    });

    if (existingCarBooking) {
      return res.status(409).json({ 
        success: false, 
        code: 'CAR_ALREADY_RESERVED',
        message: `This vehicle (${car?.year || ''} ${car?.make || ''} ${car?.model || 'Selected Vehicle'}) is already reserved at this hub for a ${existingCarBooking.type || 'session'} at ${preferredTime}. One vehicle cannot be in two places at once.` 
      });
    }
  }

  // RULE 2: MULTI-DESK CAPACITY CHECK (Governed by Enabled Desks for that location)
  if (preferredTime) {
    const reqDateKey = normalizeDateKey(preferredTime);
    const reqTimeKey = normalizeTimeKey(preferredTime);
    const slotBookings = inquiries.filter(i => {
      if (i.status === 'Cancelled' || i.status === 'Completed' || i.status === 'Did Not Happen') return false;
      const iDateKey = normalizeDateKey(i.preferredTime);
      const iTimeKey = normalizeTimeKey(i.preferredTime);
      if (iDateKey !== reqDateKey || iTimeKey !== reqTimeKey) return false;
      if (targetCity) {
        const inqCar = cars.find(c => c.id === i.carId);
        const inqCity = extractCity(i.location || inqCar?.location);
        if (inqCity && inqCity !== targetCity) return false;
      }
      return true;
    });
    if (slotBookings.length >= maxCapacity) {
      return res.status(429).json({
        success: false,
        code: 'ALL_DESKS_BUSY',
        message: `All ${maxCapacity} available concierge desk(s) for ${car?.showroomName || targetLocation} are occupied for ${preferredTime}. Please select another time slot.`
      });
    }
  }

  // Determine assigned desk: explicit or auto-assign to first available enabled desk
  let deskToAssign = null;
  if (assignedDeskId) {
    deskToAssign = conciergeDesks.find(d => d.id === assignedDeskId && d.enabled !== false);
  }
  if (!deskToAssign && availableDesks.length > 0) {
    // Find an enabled desk not yet busy at this slot
    const busyDeskIds = inquiries
      .filter(i => i.preferredTime?.toLowerCase().trim() === preferredTime?.toLowerCase().trim())
      .map(i => i.assignedDeskId)
      .filter(Boolean);
    deskToAssign = availableDesks.find(d => !busyDeskIds.includes(d.id)) || availableDesks[0];
  }

  const inquiry = {
    id: `inq-${Date.now().toString(36)}`,
    carId,
    carTitle: car ? `${car.year} ${car.make} ${car.model}` : "General Inquiry",
    customerName: customerName || "VIP Client",
    customerEmail: customerEmail || "vip@autovault.in",
    customerPhone: customerPhone || "N/A",
    type: type || "1-on-1 Video Walkaround Appointment",
    preferredTime: preferredTime || "Immediate / ASAP",
    message: message || "Requested a live inspection consultation.",
    status: "Confirmed",
    assignedDeskId: deskToAssign ? deskToAssign.id : null,
    assignedDeskName: deskToAssign ? deskToAssign.name : 'Unassigned',
    createdAt: new Date().toISOString()
  };

  inquiries.unshift(inquiry);
  try {
    db.saveInquiry(inquiry);
    saveJsonSafe('inquiries.json', inquiries);
  } catch (err) {
    console.error('Failed to persist new inquiry:', err);
  }
  io.emit('new-inquiry', inquiry);

  // VIP Security Policy: Dispatch confirmation email ONLY if recipient customer's email is verified
  if (customerEmail && customerEmail.includes('@')) {
    const activeBrand = platformSettings.brandName || 'AutoVault';
    sendVerifiedEmail({
      to: customerEmail,
      customerPhone,
      subject: `${activeBrand} VIP Booking Confirmed • ${inquiry.carTitle}`,
      bodyHtml: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px; background-color: #ffffff;">
          <div style="background: linear-gradient(135deg, #0f172a, #1e293b); padding: 20px; border-radius: 12px; text-align: center; margin-bottom: 20px;">
            <h1 style="color: #f59e0b; margin: 0; font-size: 20px; font-weight: 800; letter-spacing: 2px;">${activeBrand.toUpperCase()} LUXURY CONCIERGE</h1>
            <p style="color: #94a3b8; margin: 6px 0 0 0; font-size: 12px;">VIP Reservation & Consultation Pass</p>
          </div>
          <p style="font-size: 14px; color: #1e293b; margin-bottom: 12px;">Dear <strong>${customerName || 'VIP Client'}</strong>,</p>
          <p style="font-size: 13px; color: #475569; line-height: 1.6;">
            Your reservation for the <strong>${inquiry.carTitle}</strong> has been officially confirmed with our VIP showroom team.
          </p>
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px; margin: 16px 0;">
            <p style="margin: 0 0 6px 0; font-size: 12px; color: #64748b;">SERVICE: <strong style="color: #0f172a;">${inquiry.type}</strong></p>
            <p style="margin: 0 0 6px 0; font-size: 12px; color: #64748b;">SCHEDULED FOR: <strong style="color: #0f172a;">${inquiry.preferredTime}</strong></p>
            <p style="margin: 0; font-size: 12px; color: #64748b;">LOCATION: <strong style="color: #0f172a;">${inquiry.location || 'Flagship Pavilion'}</strong></p>
          </div>
          <p style="font-size: 11px; color: #94a3b8; text-align: center; margin-top: 24px; border-top: 1px solid #f1f5f9; padding-top: 14px;">
            Protected by ${activeBrand} VIP Verified Email Protocol • Strictly Private & Confidential
          </p>
        </div>
      `,
      bodyText: `Dear ${customerName || 'VIP Client'}, your reservation for ${inquiry.carTitle} on ${inquiry.preferredTime} is confirmed.`
    }).then(result => {
      if (result.skipped) {
        console.log(`[Booking Email Notice] Skipped sending to ${customerEmail}: ${result.reason}`);
      } else {
        console.log(`[Booking Email Notice] Confirmation email successfully dispatched to verified address ${customerEmail}`);
      }
    }).catch(e => console.error('[Booking Email Notice] Exception:', e));
  }

  res.status(201).json({ success: true, message: 'Booking confirmed and assigned to concierge desk', data: inquiry });
});

// Assign or reassign desk caller to a 1-on-1 appointment
app.put('/api/inquiries/:id/assign-desk', (req, res) => {
  const { deskId } = req.body;
  const inq = inquiries.find(i => i.id === req.params.id);
  if (!inq) {
    return res.status(404).json({ success: false, message: 'Appointment not found' });
  }

  const desk = conciergeDesks.find(d => d.id === deskId);
  inq.assignedDeskId = desk ? desk.id : null;
  inq.assignedDeskName = desk ? desk.name : 'Unassigned';

  try {
    db.saveInquiry(inq);
    saveJsonSafe('inquiries.json', inquiries);
  } catch (err) {
    console.error('Failed to persist desk assignment:', err);
  }

  io.emit('inquiry-updated', inq);
  res.json({ success: true, message: 'Desk caller assigned successfully', data: inq });
});

// ==========================================
// TEST DRIVE & INSPECTION TIME SLOTS CONFIGURATION
// ==========================================
const defaultTestDriveSlotSchedule = {
  startTime: '10:00 AM',
  endTime: '07:00 PM',
  slotDuration: 90,
  lunchBreakEnabled: true,
  lunchStartTime: '01:00 PM',
  lunchEndTime: '02:00 PM',
  defaultSlots: [
    '10:00 AM',
    '11:30 AM',
    '02:30 PM',
    '04:00 PM',
    '05:30 PM'
  ],
  dayWiseSlots: {
    'Monday': ['10:00 AM', '11:30 AM', '02:30 PM', '04:00 PM', '05:30 PM'],
    'Tuesday': ['10:00 AM', '11:30 AM', '02:30 PM', '04:00 PM', '05:30 PM'],
    'Wednesday': ['10:00 AM', '11:30 AM', '02:30 PM', '04:00 PM', '05:30 PM'],
    'Thursday': ['10:00 AM', '11:30 AM', '02:30 PM', '04:00 PM', '05:30 PM'],
    'Friday': ['10:00 AM', '11:30 AM', '02:30 PM', '04:00 PM', '05:30 PM'],
    'Saturday': ['10:00 AM', '11:30 AM', '02:30 PM', '04:00 PM', '05:30 PM'],
    'Sunday': ['11:00 AM', '12:30 PM', '02:30 PM', '04:00 PM', '05:30 PM']
  }
};

let testDriveSlotSchedule = loadTestDriveSlotsFromDisk() || defaultTestDriveSlotSchedule;

app.get('/api/appointments/slots', (req, res) => {
  res.json({ success: true, data: testDriveSlotSchedule });
});

app.put('/api/appointments/slots', (req, res) => {
  testDriveSlotSchedule = { ...testDriveSlotSchedule, ...req.body };
  saveTestDriveSlotsToDisk(testDriveSlotSchedule);
  io.emit('test-drive-slots-updated', testDriveSlotSchedule);
  res.json({ success: true, message: 'Time slots updated successfully', data: testDriveSlotSchedule });
});

// ==========================================
// 1-ON-1 VIDEO TOUR TIME SLOTS API
// ==========================================
const VIDEO_TOUR_SLOTS_FILE = path.join(dataDir, 'video_tour_slots.json');

const defaultVideoTourSlotSchedule = {
  startTime: '10:00 AM',
  endTime: '07:00 PM',
  slotDuration: 45,
  lunchBreakEnabled: true,
  lunchStartTime: '01:00 PM',
  lunchEndTime: '02:00 PM',
  defaultSlots: [
    '10:30 AM',
    '01:00 PM',
    '02:30 PM',
    '04:30 PM',
    '06:00 PM'
  ],
  dayWiseSlots: {
    'Monday': ['10:30 AM', '01:00 PM', '02:30 PM', '04:30 PM', '06:00 PM'],
    'Tuesday': ['10:30 AM', '01:00 PM', '02:30 PM', '04:30 PM', '06:00 PM'],
    'Wednesday': ['10:30 AM', '01:00 PM', '02:30 PM', '04:30 PM', '06:00 PM'],
    'Thursday': ['10:30 AM', '01:00 PM', '02:30 PM', '04:30 PM', '06:00 PM'],
    'Friday': ['10:30 AM', '01:00 PM', '02:30 PM', '04:30 PM', '06:00 PM'],
    'Saturday': ['10:30 AM', '01:00 PM', '02:30 PM', '04:30 PM', '06:00 PM'],
    'Sunday': ['11:00 AM', '01:00 PM', '02:30 PM', '04:30 PM', '06:00 PM']
  }
};

const loadVideoTourSlotsFromDisk = () => {
  try {
    if (fs.existsSync(VIDEO_TOUR_SLOTS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(VIDEO_TOUR_SLOTS_FILE, 'utf8'));
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch (e) {
    console.error('Error loading video tour slots from disk:', e);
  }
  return null;
};

const saveVideoTourSlotsToDisk = (slotsData) => {
  try {
    if (!fs.existsSync(path.dirname(VIDEO_TOUR_SLOTS_FILE))) fs.mkdirSync(path.dirname(VIDEO_TOUR_SLOTS_FILE), { recursive: true });
    fs.writeFileSync(VIDEO_TOUR_SLOTS_FILE, JSON.stringify(slotsData, null, 2));
  } catch (e) {
    console.error('Error saving video tour slots to disk:', e);
  }
};

let videoTourSlotSchedule = loadVideoTourSlotsFromDisk() || defaultVideoTourSlotSchedule;

app.get('/api/video-tour/slots', (req, res) => {
  res.json({ success: true, data: videoTourSlotSchedule });
});

app.put('/api/video-tour/slots', (req, res) => {
  videoTourSlotSchedule = { ...videoTourSlotSchedule, ...req.body };
  saveVideoTourSlotsToDisk(videoTourSlotSchedule);
  io.emit('video-tour-slots-updated', videoTourSlotSchedule);
  res.json({ success: true, message: 'Video tour time slots updated successfully', data: videoTourSlotSchedule });
});

// ==========================================
// CONCIERGE DESK MANAGEMENT & AUTH
// ==========================================
app.get('/api/desks', (req, res) => {
  // Return desks list with direct login links
  const rawHost = req.get('host') || 'localhost:5001';
  const hostOnly = rawHost.split(':')[0];
  const origin = req.get('origin') || req.get('referer') || '';
  const adminBaseUrl = origin.includes(':3000')
    ? `http://${hostOnly}:3000`
    : `${req.protocol || 'http'}://${rawHost}/admin`;
  const data = conciergeDesks.map(d => ({
    ...d,
    directLoginUrl: `${adminBaseUrl}?desk=${d.id}&token=${Buffer.from(`${d.username}:${d.password}`).toString('base64')}`
  }));
  res.json({ success: true, count: data.length, data });
});

// Add new concierge desk
app.post('/api/desks', (req, res) => {
  const { name, role, username, password, showroomId, showroomName } = req.body;
  if (!name || !role) {
    return res.status(400).json({ success: false, message: 'Name and role are required' });
  }

  const deskNumber = conciergeDesks.length + 1;
  const newDesk = {
    id: `desk-${deskNumber}`,
    name,
    role,
    username: username || name.toLowerCase().replace(/\s+/g, '.'),
    password: password || `vault@desk${deskNumber}`,
    enabled: true,
    isLoggedIn: true,
    status: 'Ready',
    avatar: name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase(),
    showroomId: showroomId || 'all',
    showroomName: showroomName || 'All Hubs (Floating Concierge)'
  };

  conciergeDesks.push(newDesk);
  io.emit('desks-updated', conciergeDesks);
  saveDesksToDisk(conciergeDesks);

  res.status(201).json({ success: true, message: 'New concierge desk added', data: newDesk });
});

// Update desk (toggle enable/disable, toggle login, update credentials)
app.put('/api/desks/:id', (req, res) => {
  const desk = conciergeDesks.find(d => d.id === req.params.id);
  if (!desk) {
    return res.status(404).json({ success: false, message: 'Desk not found' });
  }

  const { name, role, enabled, isLoggedIn, status, username, password, showroomId, showroomName } = req.body;
  if (name !== undefined) desk.name = name;
  if (role !== undefined) desk.role = role;
  if (enabled !== undefined) desk.enabled = enabled;
  if (isLoggedIn !== undefined) desk.isLoggedIn = isLoggedIn;
  if (status !== undefined) desk.status = status;
  if (username !== undefined) desk.username = username;
  if (password !== undefined) desk.password = password;
  if (showroomId !== undefined) desk.showroomId = showroomId;
  if (showroomName !== undefined) desk.showroomName = showroomName;

  io.emit('desks-updated', conciergeDesks);
  saveDesksToDisk(conciergeDesks);
  res.json({ success: true, message: 'Desk updated successfully', data: desk });
});

// Delete desk
app.delete('/api/desks/:id', (req, res) => {
  const idx = conciergeDesks.findIndex(d => d.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'Desk not found' });
  }

  const deleted = conciergeDesks.splice(idx, 1);
  io.emit('desks-updated', conciergeDesks);
  saveDesksToDisk(conciergeDesks);
  res.json({ success: true, message: 'Desk removed', data: deleted[0] });
});

// Desk Member Login endpoint
app.post('/api/desks/login', (req, res) => {
  const { username, password, deskId } = req.body;

  if (!password) {
    return res.status(401).json({ success: false, message: 'Password is required to sign in' });
  }

  let desk = null;
  if (deskId) {
    desk = conciergeDesks.find(d => d.id === deskId && d.password === password);
  } else if (username) {
    desk = conciergeDesks.find(d => 
      (d.username?.toLowerCase() === username.toLowerCase() || d.id === username.toLowerCase()) && 
      d.password === password
    );
  }

  if (!desk) {
    return res.status(401).json({ success: false, message: 'Invalid Desk User ID or Password' });
  }

  if (!desk.enabled) {
    return res.status(403).json({ success: false, message: 'This concierge desk is currently disabled by administrator' });
  }

  desk.isLoggedIn = true;
  desk.status = 'Ready';
  saveDesksToDisk(conciergeDesks);
  io.emit('desks-updated', conciergeDesks);

  res.json({
    success: true,
    message: `Welcome back, ${desk.name}. Connected to ${desk.id.toUpperCase()}.`,
    desk
  });
});

// Desk Member Logout endpoint
app.post('/api/desks/logout', (req, res) => {
  const { deskId, username } = req.body;
  const desk = conciergeDesks.find(d => d.id === deskId || d.username === username);
  if (desk) {
    desk.isLoggedIn = false;
    desk.status = 'Logged Out';
    saveDesksToDisk(conciergeDesks);
    io.emit('desks-updated', conciergeDesks);
    return res.json({ success: true, message: `${desk.name} signed out.`, desk });
  }
  res.status(404).json({ success: false, message: 'Desk not found' });
});

app.put('/api/inquiries/:id', (req, res) => {
  const inq = inquiries.find(i => i.id === req.params.id);
  if (!inq) {
    return res.status(404).json({ success: false, message: 'Inquiry not found' });
  }
  if (req.body.status) inq.status = req.body.status;
  try {
    db.saveInquiry(inq);
    saveJsonSafe('inquiries.json', inquiries);
  } catch (err) {
    console.error('Failed to persist inquiry status:', err);
  }
  io.emit('inquiry-updated', inq);
  res.json({ success: true, data: inq });
});

app.patch('/api/inquiries/:id', (req, res) => {
  const inq = inquiries.find(i => i.id === req.params.id);
  if (!inq) {
    return res.status(404).json({ success: false, message: 'Inquiry not found' });
  }
  if (req.body.status) inq.status = req.body.status;
  try {
    db.saveInquiry(inq);
    saveJsonSafe('inquiries.json', inquiries);
  } catch (err) {
    console.error('Failed to persist inquiry status:', err);
  }
  io.emit('inquiry-updated', inq);
  res.json({ success: true, data: inq });
});

app.delete('/api/inquiries/:id', (req, res) => {
  const index = inquiries.findIndex(i => i.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Appointment not found' });
  }
  const deleted = inquiries.splice(index, 1)[0];
  try {
    db.deleteInquiry(req.params.id);
    saveJsonSafe('inquiries.json', inquiries);
  } catch (err) {
    console.error('Failed to persist inquiry deletion:', err);
  }
  io.emit('inquiry-deleted', { id: req.params.id });
  res.json({ success: true, message: 'Appointment deleted successfully', data: deleted });
});

// Admin Go-Live for a specific appointment (Requested by user: "admin can click on the appointment and then go live")
app.post('/api/inquiries/:id/go-live', (req, res) => {
  const inq = inquiries.find(i => i.id === req.params.id);
  if (!inq) {
    return res.status(404).json({ success: false, message: 'Appointment not found' });
  }

  inq.status = 'Live Now';
  inq.isLive = true;
  inq.liveStartedAt = new Date().toISOString();
  const roomId = `call-${inq.id}`;
  inq.roomId = roomId;

  const livePayload = {
    appointmentId: inq.id,
    carId: inq.carId,
    carTitle: inq.carTitle,
    customerName: inq.customerName,
    customerPhone: inq.customerPhone,
    roomId: roomId,
    preferredTime: inq.preferredTime,
    message: inq.message
  };

  // Track active live session & broadcast to mobile customer app
  liveSessions[roomId] = { ...livePayload, startedAt: Date.now() };
  io.emit('appointment-live', livePayload);

  // Dispatch luxury real-time push alert
  const liveNotification = {
    id: `notif-${Date.now().toString(36)}`,
    title: `🔴 Concierge is LIVE: ${inq.carTitle}`,
    body: `Master Concierge is in the live studio for your private walkaround appointment. Tap to join room now.`,
    type: 'LIVE_CALL',
    targetCarId: inq.carId,
    appointmentId: inq.id,
    roomId: roomId,
    category: 'Concierge',
    sentAt: new Date().toISOString(),
    read: false
  };
  recordAndEmitNotification(liveNotification);

  res.json({
    success: true,
    message: 'Live session activated for appointment and customer notified',
    data: inq,
    livePayload
  });
});

app.post('/api/inquiries/:id/end-live', (req, res) => {
  const inq = inquiries.find(i => i.id === req.params.id);
  if (inq) {
    inq.status = 'Completed';
    inq.isLive = false;
    if (inq.roomId) delete liveSessions[inq.roomId];
    delete liveSessions[`call-${inq.id}`];
    io.emit('appointment-ended', { appointmentId: inq.id, roomId: inq.roomId });
  }
  res.json({ success: true, message: 'Live session concluded' });
});

// Notifications
app.get('/api/notifications', (req, res) => {
  res.json({ success: true, count: notifications.length, data: notifications });
});

app.post('/api/notifications', (req, res) => {
  const { title, body, type, targetCarId, category } = req.body;
  if (!title || !body) {
    return res.status(400).json({ success: false, message: 'Title and body are required' });
  }

  const notif = {
    id: `notif-${Date.now()}`,
    title,
    body,
    type: type || "CUSTOM_ALERT",
    targetCarId: targetCarId || null,
    category: category || "VIP Announcement",
    sentAt: new Date().toISOString(),
    read: false
  };

  recordAndEmitNotification(notif);

  res.status(201).json({ success: true, message: 'Push notification sent to all devices', data: notif });
});

app.delete('/api/notifications/:id', (req, res) => {
  const { id } = req.params;
  const idx = notifications.findIndex(n => String(n.id) === String(id));
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'Notification not found' });
  }
  notifications.splice(idx, 1);
  saveNotificationsHistory();
  io.emit('notification-deleted', { id });
  res.json({ success: true, message: 'Notification deleted successfully' });
});

app.delete('/api/notifications', (req, res) => {
  notifications = [];
  saveNotificationsHistory();
  io.emit('notifications-cleared');
  res.json({ success: true, message: 'All notifications cleared successfully' });
});

// =========================================================================
// MULTI-DAY VEHICLE PUSH NOTIFICATION BATCH CAMPAIGNS
// =========================================================================
app.get('/api/notifications/batches', (req, res) => {
  res.json({
    success: true,
    count: notificationBatches.length,
    data: notificationBatches
  });
});

app.post('/api/notifications/batches', (req, res) => {
  const { 
    campaignName, 
    targetCarId, 
    durationDays = 7, 
    frequencyCount = 3, 
    messages = [], 
    sendFirstImmediately = true 
  } = req.body;

  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ success: false, message: 'At least one notification message is required in the batch.' });
  }

  // Find target car
  const car = cars.find(c => c.id === targetCarId);
  const isOnlineListing = car ? Boolean(
    car.source === 'Online Sale' || 
    car.listingType === 'online' || 
    car.isOnlineListing || 
    car.directOwnerContact
  ) : false;

  const now = new Date();
  const batchId = `batch-${Date.now()}`;

  // Process scheduled messages
  const processedMessages = messages.map((m, idx) => {
    const dayOffset = Number(m.dayOffset !== undefined ? m.dayOffset : (idx * (Number(durationDays) / Math.max(messages.length - 1, 1))));
    const scheduledTimestamp = new Date(now.getTime() + (dayOffset * 24 * 60 * 60 * 1000)).toISOString();
    
    return {
      step: idx + 1,
      dayOffset,
      label: m.label || `Drop #${idx + 1}`,
      headline: m.headline || m.title || `Featured Exotic: ${car ? `${car.year} ${car.make} ${car.model}` : 'AutoVault VIP Drop'}`,
      body: m.body || m.message || 'Inspect verified vehicle specs & schedule your concierge consultation.',
      scheduledAt: scheduledTimestamp,
      status: 'pending',
      sentAt: null
    };
  });

  // If sendFirstImmediately is true, immediately fire the first message
  if (sendFirstImmediately && processedMessages.length > 0) {
    processedMessages[0].status = 'sent';
    processedMessages[0].sentAt = now.toISOString();
    processedMessages[0].scheduledAt = now.toISOString();

    const immediateNotif = {
      id: `notif-${Date.now()}-1`,
      title: processedMessages[0].headline,
      body: processedMessages[0].body,
      type: isOnlineListing ? 'ONLINE_CAR_DROP' : 'NEW_ARRIVAL',
      targetCarId: targetCarId || null,
      category: isOnlineListing ? 'Online Marketplace' : 'Showroom Fleet',
      sentAt: now.toISOString(),
      read: false,
      batchId,
      stepIndex: 1
    };

    recordAndEmitNotification(immediateNotif);
  }

  const pendingSteps = processedMessages.filter(m => m.status === 'pending');
  const completedSteps = processedMessages.filter(m => m.status === 'sent').length;

  const newBatch = {
    id: batchId,
    campaignName: campaignName || (car ? `${car.year} ${car.make} ${car.model} Drip Campaign` : 'Exotic Fleet Drip Campaign'),
    targetCarId: targetCarId || null,
    carDetails: car ? {
      id: car.id,
      make: car.make,
      model: car.model,
      year: car.year,
      price: car.price,
      image: car.images && car.images.length > 0 ? car.images[0] : (car.imageUrl || ''),
      location: car.location || car.city || 'Showroom Fleet',
      isOnlineListing
    } : null,
    durationDays: Number(durationDays) || 7,
    frequencyCount: Number(frequencyCount) || messages.length,
    status: pendingSteps.length === 0 ? 'completed' : 'active',
    createdAt: now.toISOString(),
    completedCount: completedSteps,
    messages: processedMessages,
    nextScheduledDispatch: pendingSteps.length > 0 ? pendingSteps[0].scheduledAt : null
  };

  notificationBatches.unshift(newBatch);
  saveJsonSafe('notification_batches.json', notificationBatches);
  io.emit('batch-campaign-created', newBatch);

  res.status(201).json({
    success: true,
    message: `Batch campaign "${newBatch.campaignName}" scheduled successfully across ${newBatch.durationDays} days.`,
    data: newBatch
  });
});

app.post('/api/notifications/batches/:id/dispatch-next', (req, res) => {
  const batch = notificationBatches.find(b => b.id === req.params.id);
  if (!batch) {
    return res.status(404).json({ success: false, message: 'Batch campaign not found' });
  }

  const nextStep = batch.messages.find(m => m.status === 'pending');
  if (!nextStep) {
    batch.status = 'completed';
    batch.nextScheduledDispatch = null;
    saveJsonSafe('notification_batches.json', notificationBatches);
    return res.status(400).json({ success: false, message: 'All scheduled notifications in this batch have already been dispatched.' });
  }

  const now = new Date().toISOString();
  nextStep.status = 'sent';
  nextStep.sentAt = now;

  const notif = {
    id: `notif-${Date.now()}-${nextStep.step}`,
    title: nextStep.headline,
    body: nextStep.body,
    type: batch.carDetails?.isOnlineListing ? 'ONLINE_CAR_DROP' : 'NEW_ARRIVAL',
    targetCarId: batch.targetCarId,
    category: batch.carDetails?.isOnlineListing ? 'Online Marketplace' : 'Showroom Fleet',
    sentAt: now,
    read: false,
    batchId: batch.id,
    stepIndex: nextStep.step
  };

  recordAndEmitNotification(notif);

  const pending = batch.messages.filter(m => m.status === 'pending');
  batch.completedCount = batch.messages.filter(m => m.status === 'sent').length;
  if (pending.length === 0) {
    batch.status = 'completed';
    batch.nextScheduledDispatch = null;
  } else {
    batch.nextScheduledDispatch = pending[0].scheduledAt;
  }

  saveJsonSafe('notification_batches.json', notificationBatches);
  io.emit('batch-campaign-updated', batch);

  res.json({
    success: true,
    message: `Successfully dispatched Drop #${nextStep.step} to mobile network!`,
    data: batch,
    dispatchedNotification: notif
  });
});

app.put('/api/notifications/batches/:id/toggle', (req, res) => {
  const batch = notificationBatches.find(b => b.id === req.params.id);
  if (!batch) {
    return res.status(404).json({ success: false, message: 'Batch campaign not found' });
  }

  batch.status = batch.status === 'active' ? 'paused' : 'active';
  saveJsonSafe('notification_batches.json', notificationBatches);
  io.emit('batch-campaign-updated', batch);

  res.json({
    success: true,
    message: `Campaign is now ${batch.status}`,
    data: batch
  });
});

app.delete('/api/notifications/batches/:id', (req, res) => {
  const index = notificationBatches.findIndex(b => b.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Batch campaign not found' });
  }

  notificationBatches.splice(index, 1);
  saveJsonSafe('notification_batches.json', notificationBatches);
  io.emit('batch-campaign-deleted', { id: req.params.id });

  res.json({
    success: true,
    message: 'Batch campaign deleted successfully'
  });
});

// Periodic Batch Campaign Dispatcher (Runs every 30 seconds)
setInterval(() => {
  try {
    const now = new Date();
    let updatedAny = false;

    for (const batch of notificationBatches) {
      if (batch.status !== 'active') continue;

      for (const msg of batch.messages) {
        if (msg.status === 'pending' && new Date(msg.scheduledAt) <= now) {
          msg.status = 'sent';
          msg.sentAt = now.toISOString();
          updatedAny = true;

          const notif = {
            id: `notif-${Date.now()}-${msg.step}`,
            title: msg.headline,
            body: msg.body,
            type: batch.carDetails?.isOnlineListing ? 'ONLINE_CAR_DROP' : 'NEW_ARRIVAL',
            targetCarId: batch.targetCarId,
            category: batch.carDetails?.isOnlineListing ? 'Online Marketplace' : 'Showroom Fleet',
            sentAt: now.toISOString(),
            read: false,
            batchId: batch.id,
            stepIndex: msg.step
          };

          recordAndEmitNotification(notif);
          console.log(`[Batch Scheduler] Dispatched Drop #${msg.step} for batch "${batch.campaignName}"`);
        }
      }

      const pending = batch.messages.filter(m => m.status === 'pending');
      batch.completedCount = batch.messages.filter(m => m.status === 'sent').length;
      if (pending.length === 0) {
        batch.status = 'completed';
        batch.nextScheduledDispatch = null;
      } else {
        batch.nextScheduledDispatch = pending[0].scheduledAt;
      }

      if (updatedAny) {
        io.emit('batch-campaign-updated', batch);
      }
    }

    if (updatedAny) {
      saveJsonSafe('notification_batches.json', notificationBatches);
    }
  } catch (err) {
    console.error('[Batch Scheduler] Error in dispatch loop:', err);
  }
}, 30000);

app.get('/api/stats', (req, res) => {
  const totalCars = cars.length;
  const availableCars = cars.filter(c => c.status === 'Available').length;
  const totalInventoryValue = cars.reduce((acc, c) => acc + (c.price || 0), 0);
  const pendingInquiries = inquiries.filter(i => i.status === 'Pending').length;
  const totalVideoRequests = inquiries.filter(i => i.type.includes('Video')).length;
  const videoEnabledCars = cars.filter(c => c.enableVideoCalling === true).length;
  const totalShowrooms = showrooms.length;

  res.json({
    success: true,
    data: {
      totalCars,
      availableCars,
      totalInventoryValue,
      pendingInquiries,
      totalVideoRequests,
      videoEnabledCars,
      totalShowrooms,
      currency: "INR",
      activeNotifications: notifications.length
    }
  });
});

// ==========================================
// SERVICES & DETAILING SUITE ENDPOINTS
// ==========================================
app.get('/api/services/categories', (req, res) => {
  res.json({ success: true, data: serviceCategories });
});

app.put('/api/services/categories', (req, res) => {
  const { category, title, subtitle } = req.body;
  if (!category || !serviceCategories[category]) {
    return res.status(400).json({ success: false, message: 'Invalid category' });
  }
  if (title !== undefined) serviceCategories[category].title = title;
  if (subtitle !== undefined) serviceCategories[category].subtitle = subtitle;
  db.setSetting('serviceCategories', serviceCategories);
  io.emit('service-categories-updated', serviceCategories);
  res.json({ success: true, message: 'Category text updated successfully', data: serviceCategories });
});

app.get('/api/services', (req, res) => {
  const { category, showroomId } = req.query;
  let list = services;
  if (category) {
    list = list.filter(s => s.category === category);
  }
  if (showroomId && showroomId !== 'all') {
    list = list.filter(s => {
      if (!s.showroomId || s.showroomId === 'all') return true;
      if (Array.isArray(s.showroomIds) && (s.showroomIds.includes('all') || s.showroomIds.includes(showroomId))) return true;
      return s.showroomId === showroomId;
    });
  }
  res.json({ success: true, count: list.length, data: list });
});

app.post('/api/services', (req, res) => {
  const { category, title, tagline, photo, video, keyHighlights, price, duration, availableAt, showroomId, showroomIds } = req.body;
  if (!title || !price || !category) {
    return res.status(400).json({ success: false, message: 'Category, title, and price are required' });
  }

  const newService = {
    id: `srv-${Date.now().toString(36)}`,
    category: category === 'detailing' ? 'detailing' : 'car-wash',
    title,
    tagline: tagline || 'Luxury automotive rejuvenation standard',
    photo: photo || 'https://images.unsplash.com/photo-1520340356584-f9917d1eea6f?auto=format&fit=crop&w=1200&q=80',
    video: video || '',
    keyHighlights: Array.isArray(keyHighlights) ? keyHighlights : [
      'Comprehensive pre-wash inspection',
      'Professional certified detailing application',
      'Final VIP handover quality check'
    ],
    price: Number(price),
    duration: duration || '60 Mins',
    availableAt: availableAt || 'All AutoVault Hubs',
    showroomId: showroomId || 'all',
    showroomIds: Array.isArray(showroomIds) ? showroomIds : [showroomId || 'all'],
    createdAt: new Date().toISOString()
  };

  services.unshift(newService);
  try {
    db.saveService(newService);
  } catch (err) {
    console.error('Failed to persist new service:', err);
  }
  io.emit('service-created', newService);

  res.status(201).json({ success: true, message: 'Service created successfully', data: newService });
});

app.put('/api/services/:id', (req, res) => {
  const idx = services.findIndex(s => s.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'Service not found' });
  }

  services[idx] = {
    ...services[idx],
    ...req.body,
    price: req.body.price !== undefined ? Number(req.body.price) : services[idx].price,
    updatedAt: new Date().toISOString()
  };

  try {
    db.saveService(services[idx]);
  } catch (err) {
    console.error('Failed to persist service update:', err);
  }
  io.emit('service-updated', services[idx]);
  res.json({ success: true, message: 'Service updated', data: services[idx] });
});

app.delete('/api/services/:id', (req, res) => {
  services = db.getServices();
  const idx = services.findIndex(s => s.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'Service not found' });
  }

  const deleted = services.splice(idx, 1);
  try {
    db.deleteService(req.params.id);
  } catch (err) {
    console.error('Failed to persist service deletion:', err);
  }
  io.emit('service-deleted', { id: req.params.id });
  res.json({ success: true, message: 'Service deleted', data: deleted[0] });
});

// SERVICE APPOINTMENTS / BOOKINGS
app.get('/api/service-bookings', (req, res) => {
  res.json({ success: true, count: serviceBookings.length, data: serviceBookings });
});

// Slot Availability for Car Wash & Detailing (Location-isolated)
app.get('/api/services/slot-availability', (req, res) => {
  const { showroomId, location } = req.query;

  const extractCity = (str) => {
    if (!str) return '';
    const s = str.toLowerCase();
    if (s.includes('mumbai') || s.includes('bkc')) return 'mumbai';
    if (s.includes('delhi') || s.includes('aerocity')) return 'delhi';
    if (s.includes('bengaluru') || s.includes('bangalore') || s.includes('ub city')) return 'bengaluru';
    if (s.includes('hyderabad') || s.includes('jubilee')) return 'hyderabad';
    return '';
  };
  const targetCity = extractCity(location);

  const matchesLoc = (bay) => {
    if (!showroomId && !location) return true;
    if (showroomId) {
      if (showroomId === 'all') return true;
      return bay.showroomId === showroomId;
    }
    if (targetCity) {
      const isDoorstep = location && location.toLowerCase().includes('doorstep');
      if (isDoorstep) return bay.showroomId === 'all' || bay.id.includes('van');
      if (bay.showroomId === 'all' || bay.id.includes('van')) return false;
      const bayCity = extractCity(bay.showroomName || bay.name);
      if (bayCity && bayCity !== targetCity) return false;
    }
    return true;
  };

  const activeWashBays = serviceBays.filter(b => b.category === 'car-wash' && b.enabled !== false && matchesLoc(b));
  const activeDetailBays = serviceBays.filter(b => b.category === 'detailing' && b.enabled !== false && matchesLoc(b));
  
  res.json({
    success: true,
    washBayCapacity: activeWashBays.length,
    detailBayCapacity: activeDetailBays.length,
    activeWashBays,
    activeDetailBays,
    bays: serviceBays,
    slotConfig: serviceSlotConfig,
    services,
    bookings: serviceBookings.filter(b => b.status !== 'Cancelled' && b.status !== 'Did Not Happen')
  });
});

app.post('/api/service-bookings', (req, res) => {
  if (platformSettings.enableServiceSuite === false) {
    return res.status(403).json({
      success: false,
      message: 'Service & detailing suite is currently disabled by AutoVault administration.'
    });
  }
  const { serviceId, serviceTitle, serviceCategory, price, clientName, clientPhone, clientVehicle, date, time, location, showroomId, notes } = req.body;
  if (!clientName || !clientPhone) {
    return res.status(400).json({ success: false, message: 'Client name and phone are required' });
  }

  const reqDate = date || 'Today, Nov 16';
  const reqTime = time || '11:00 AM';
  const cat = serviceCategory || 'car-wash';
  const defaultShowroom = showrooms[0];
  const reqLocation = location || defaultShowroom?.name || 'Showroom Hub';

  const extractCity = (str) => {
    if (!str) return '';
    const s = str.toLowerCase();
    if (s.includes('mumbai') || s.includes('bkc')) return 'mumbai';
    if (s.includes('delhi') || s.includes('aerocity')) return 'delhi';
    if (s.includes('bengaluru') || s.includes('bangalore') || s.includes('ub city')) return 'bengaluru';
    if (s.includes('hyderabad') || s.includes('jubilee')) return 'hyderabad';
    return '';
  };
  const targetCity = extractCity(reqLocation);

  // 1. DUPLICATE SUBMISSION PROTECTION (Prevents double entries on rapid double-clicks)
  const recentDuplicate = serviceBookings.find(b => 
    b.clientPhone === clientPhone &&
    b.date?.toLowerCase().trim() === reqDate.toLowerCase().trim() &&
    b.time?.toLowerCase().trim() === reqTime.toLowerCase().trim() &&
    b.serviceCategory === cat &&
    (Date.now() - new Date(b.createdAt).getTime()) < 10000
  );
  if (recentDuplicate) {
    return res.status(200).json({ 
      success: true, 
      message: 'Service appointment already confirmed', 
      data: recentDuplicate,
      duplicatePrevented: true 
    });
  }

  // 2. FACILITY BAY CAPACITY CHECK SPECIFIC TO THIS SERVICE & LOCATION
  const eligibleBays = serviceBays.filter(b => {
    if (b.category !== cat || b.enabled === false) return false;
    if (b.assignedServiceId && b.assignedServiceId !== 'all' && b.assignedServiceId !== serviceId) return false;
    if (targetCity) {
      const isDoorstep = reqLocation && reqLocation.toLowerCase().includes('doorstep');
      if (isDoorstep) {
        if (b.showroomId !== 'all' && !b.id.includes('van')) return false;
      } else {
        if (b.showroomId === 'all' || b.id.includes('van')) return false;
        const bayCity = extractCity(b.showroomName || b.name);
        if (bayCity && bayCity !== targetCity) return false;
      }
    }
    return true;
  });
  const maxBayCapacity = eligibleBays.length || 1;

  if (maxBayCapacity === 0) {
    return res.status(429).json({
      success: false,
      code: 'BAY_OFFLINE',
      message: `No operational bays are currently assigned to ${serviceTitle || 'this service'} at ${reqLocation}. All assigned bays are offline.`
    });
  }

  const activeBookingsAtSlot = serviceBookings.filter(b => {
    if (b.status === 'Cancelled' || b.status === 'Did Not Happen') return false;
    if (b.serviceCategory !== cat) return false;
    if (b.date?.toLowerCase().trim() !== reqDate.toLowerCase().trim()) return false;
    if (b.time?.toLowerCase().trim() !== reqTime.toLowerCase().trim()) return false;
    if (targetCity) {
      const bCity = extractCity(b.location);
      if (bCity && bCity !== targetCity) return false; // Different location, no slot collision!
    }
    return true;
  });

  if (activeBookingsAtSlot.length >= maxBayCapacity) {
    return res.status(429).json({
      success: false,
      code: 'BAY_CAPACITY_FULL',
      message: `All ${maxBayCapacity} active bays assigned to ${serviceTitle || 'this service'} at ${reqLocation} are fully booked for ${reqDate} at ${reqTime}. Please select another time slot.`
    });
  }

  const booking = {
    id: `srv-book-${Date.now().toString(36)}`,
    serviceId: serviceId || 'custom-service',
    serviceTitle: serviceTitle || 'AutoVault Luxury Car Care',
    serviceCategory: cat,
    price: Number(price || 0),
    clientName,
    clientPhone,
    clientVehicle: clientVehicle || 'Luxury Automobile',
    date: reqDate,
    time: reqTime,
    location: reqLocation,
    showroomId: showroomId || defaultShowroom?.id || null,
    notes: notes || '',
    status: req.body.status || 'Confirmed',
    createdAt: new Date().toISOString()
  };

  serviceBookings.unshift(booking);
  saveJsonSafe('service_bookings.json', serviceBookings);
  io.emit('new-service-booking', booking);

  // Auto-sync customer to VIP database if new
  const cleanPhone = (clientPhone || '').replace(/\D/g, '').slice(-10);
  if (cleanPhone && clientName) {
    const existingCust = customers.find(c => (c.phone || '').replace(/\D/g, '').slice(-10) === cleanPhone);
    if (!existingCust) {
      const autoCust = {
        id: `cust-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
        name: clientName.trim(),
        phone: clientPhone.trim(),
        email: '',
        tier: 'VIP Black Card Tier',
        location: reqLocation,
        notes: `Service Client: ${booking.serviceTitle} (${clientVehicle || 'Vehicle'})`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      db.saveCustomer(autoCust);
      customers = db.getCustomers();
      io.emit('customer-created', autoCust);
    }
  }

  // Push notification alert
  const notif = {
    id: `notif-${Date.now().toString(36)}`,
    title: `✨ Service Confirmed: ${booking.serviceTitle}`,
    body: `Appointment booked for ${booking.clientVehicle} on ${booking.date} at ${booking.time} (${booking.location}).`,
    type: 'SERVICE_BOOKING',
    category: 'Service',
    sentAt: new Date().toISOString(),
    read: false
  };
  recordAndEmitNotification(notif);

  res.status(201).json({ success: true, message: 'Service appointment confirmed', data: booking });
});

app.patch('/api/service-bookings/:id', (req, res) => {
  const booking = serviceBookings.find(b => b.id === req.params.id);
  if (!booking) {
    return res.status(404).json({ success: false, message: 'Booking not found' });
  }

  if (req.body.status) booking.status = req.body.status;
  saveJsonSafe('service_bookings.json', serviceBookings);
  io.emit('service-booking-updated', booking);
  res.json({ success: true, data: booking });
});

app.delete('/api/service-bookings/:id', (req, res) => {
  const index = serviceBookings.findIndex(b => b.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Booking not found' });
  }
  const deleted = serviceBookings.splice(index, 1)[0];
  try {
    db.deleteServiceBooking(req.params.id);
    saveJsonSafe('service_bookings.json', serviceBookings);
  } catch (err) {
    console.error('Failed to persist service booking delete:', err);
  }
  io.emit('service-booking-deleted', { id: req.params.id });
  res.json({ success: true, message: 'Service booking removed', data: deleted });
});

// ==========================================
// FACILITY BAY CAPACITY & SLOT SCHEDULING ENDPOINTS
// ==========================================
app.get('/api/services/bays', (req, res) => {
  res.json({
    success: true,
    count: serviceBays.length,
    data: serviceBays,
    slotConfig: serviceSlotConfig
  });
});

app.put('/api/services/bays/:id', (req, res) => {
  const bay = serviceBays.find(b => b.id === req.params.id);
  if (!bay) {
    return res.status(404).json({ success: false, message: 'Facility bay not found' });
  }

  if (req.body.enabled !== undefined) bay.enabled = Boolean(req.body.enabled);
  if (req.body.status !== undefined) bay.status = req.body.status;
  if (req.body.name !== undefined) bay.name = req.body.name;
  if (req.body.type !== undefined) bay.type = req.body.type;
  if (req.body.assignedServiceId !== undefined) bay.assignedServiceId = req.body.assignedServiceId;
  if (req.body.assignedServiceTitle !== undefined) bay.assignedServiceTitle = req.body.assignedServiceTitle;
  if (req.body.showroomId !== undefined) bay.showroomId = req.body.showroomId;
  if (req.body.showroomName !== undefined) bay.showroomName = req.body.showroomName;

  saveBaysToDisk(serviceBays);
  io.emit('service-bays-updated', serviceBays);
  res.json({ success: true, message: 'Bay updated successfully', data: bay, allBays: serviceBays });
});

app.post('/api/services/bays', (req, res) => {
  const { name, category, type, assignedServiceId, assignedServiceTitle, showroomId, showroomName } = req.body;
  if (!name || !category) {
    return res.status(400).json({ success: false, message: 'Bay name and category are required' });
  }

  const newBay = {
    id: `${category === 'car-wash' ? 'wash' : 'detail'}-${Date.now().toString(36)}`,
    name,
    category,
    type: type || (category === 'car-wash' ? 'High-Pressure Pure Snow Foam' : 'Precision Detailing Station'),
    enabled: true,
    status: 'Operational',
    assignedServiceId: assignedServiceId || 'all',
    assignedServiceTitle: assignedServiceTitle || (category === 'car-wash' ? 'All Car Wash Services' : 'All Detailing Services'),
    showroomId: showroomId || 'all',
    showroomName: showroomName || 'All Hubs (Floating Concierge)'
  };

  serviceBays.push(newBay);
  saveBaysToDisk(serviceBays);
  io.emit('service-bays-updated', serviceBays);
  res.status(201).json({ success: true, message: 'New bay added successfully', data: newBay, allBays: serviceBays });
});

app.delete('/api/services/bays/:id', (req, res) => {
  const index = serviceBays.findIndex(b => b.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Bay not found' });
  }
  const deleted = serviceBays.splice(index, 1)[0];
  saveBaysToDisk(serviceBays);
  io.emit('service-bays-updated', serviceBays);
  res.json({ success: true, message: 'Bay removed', data: deleted, allBays: serviceBays });
});

app.put('/api/services/slot-config', (req, res) => {
  serviceSlotConfig = { ...serviceSlotConfig, ...req.body };
  saveSlotConfigToDisk(serviceSlotConfig);
  io.emit('service-slot-config-updated', serviceSlotConfig);
  res.json({ success: true, message: 'Slot configuration updated', data: serviceSlotConfig });
});

// ==========================================
// BRAND MASTER & LOGO MANAGEMENT ENDPOINTS
// ==========================================
app.get('/api/brands', (req, res) => {
  res.json({ success: true, count: brands.length, data: brands });
});

app.post('/api/brands', (req, res) => {
  const { name, logoUrl } = req.body;
  if (!name) {
    return res.status(400).json({ success: false, message: 'Brand name is required' });
  }

  const existingIdx = brands.findIndex(b => b.name.toLowerCase() === name.trim().toLowerCase());
  if (existingIdx !== -1) {
    if (logoUrl !== undefined) brands[existingIdx].logoUrl = logoUrl;
    db.setSetting('brands', brands);
    io.emit('brands-updated', brands);
    return res.json({ success: true, message: 'Brand updated', data: brands[existingIdx] });
  }

  const newBrand = {
    id: name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    name: name.trim(),
    logoUrl: logoUrl || 'https://www.carlogos.org/car-logos/porsche-logo.png'
  };

  brands.push(newBrand);
  db.setSetting('brands', brands);
  io.emit('brands-updated', brands);
  res.status(201).json({ success: true, message: 'Brand created successfully', data: newBrand });
});

app.put('/api/brands/:id', (req, res) => {
  const { id } = req.params;
  const { name, logoUrl } = req.body;
  const brand = brands.find(b => b.id === id || b.name.toLowerCase() === id.toLowerCase());
  if (!brand) {
    return res.status(404).json({ success: false, message: 'Brand not found' });
  }

  if (name) {
    // If brand name changed, also update corresponding cars
    const oldName = brand.name;
    brand.name = name.trim();
    cars = db.getCars();
    let updatedCars = false;
    cars.forEach(car => {
      if (car.make === oldName) {
        car.make = brand.name;
        try {
          db.saveCar(car);
          updatedCars = true;
        } catch (err) {
          console.error('Failed to persist brand rename on car:', err);
        }
      }
    });
    if (updatedCars) {
      saveJsonSafe('cars.json', cars);
      io.emit('cars-updated', cars);
    }
    io.emit('inventory-updated', cars);
  }
  if (logoUrl !== undefined) brand.logoUrl = logoUrl;

  db.setSetting('brands', brands);
  io.emit('brands-updated', brands);
  res.json({ success: true, message: 'Brand updated successfully', data: brand });
});

app.delete('/api/brands/:id', (req, res) => {
  const { id } = req.params;
  const idx = brands.findIndex(b => b.id === id || b.name.toLowerCase() === id.toLowerCase());
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'Brand not found' });
  }

  const removed = brands.splice(idx, 1)[0];
  db.setSetting('brands', brands);
  io.emit('brands-updated', brands);
  res.json({ success: true, message: 'Brand deleted successfully', data: removed });
});

// Fleet Attributes (Body Types, Fuel Types, Transmissions)
app.get('/api/fleet-attributes', (req, res) => {
  res.json({ success: true, data: fleetAttributes });
});

app.put('/api/fleet-attributes', (req, res) => {
  const { bodyTypes, fuelTypes, transmissions, drivetrains, ownersList, registrationStates } = req.body;
  if (bodyTypes) fleetAttributes.bodyTypes = bodyTypes;
  if (fuelTypes) fleetAttributes.fuelTypes = fuelTypes;
  if (transmissions) fleetAttributes.transmissions = transmissions;
  if (drivetrains) fleetAttributes.drivetrains = drivetrains;
  if (ownersList) fleetAttributes.ownersList = ownersList;
  if (registrationStates) fleetAttributes.registrationStates = registrationStates;

  db.setSetting('fleetAttributes', fleetAttributes);
  io.emit('fleet-attributes-updated', fleetAttributes);
  res.json({ success: true, message: 'Fleet attributes updated successfully', data: fleetAttributes });
});

// ==========================================
// 15-YEAR CAR CATALOG (BRAND -> MODEL -> VARIANT) ENDPOINTS
// ==========================================
app.get('/api/car-catalog', (req, res) => {
  res.json({ success: true, data: brandCatalog, seedBrandsCount: (seedCatalogData.brands || []).length });
});

app.post('/api/car-catalog/import', (req, res) => {
  const { mode, rows } = req.body || {};
  let addedBrands = 0;
  let addedModels = 0;
  let addedVariants = 0;

  const ensureBrandInDirectory = (brandName, logoUrl = '') => {
    const clean = (brandName || '').trim();
    if (!clean) return;
    if (!brands.some(b => b.name.toLowerCase() === clean.toLowerCase())) {
      brands.push({
        id: clean.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        name: clean,
        logoUrl: logoUrl || 'https://www.carlogos.org/car-logos/porsche-logo.png'
      });
      addedBrands++;
    }
  };

  const ensureModelVariant = (brandName, modelName, variantName) => {
    const b = (brandName || '').trim();
    const m = (modelName || '').trim();
    const v = (variantName || '').trim();
    if (!b || !m) return;
    const existingBrandKey = Object.keys(brandCatalog).find(k => k.toLowerCase() === b.toLowerCase()) || b;
    if (!brandCatalog[existingBrandKey]) brandCatalog[existingBrandKey] = {};
    const existingModelKey = Object.keys(brandCatalog[existingBrandKey]).find(k => k.toLowerCase() === m.toLowerCase()) || m;
    if (!brandCatalog[existingBrandKey][existingModelKey]) {
      brandCatalog[existingBrandKey][existingModelKey] = [];
      addedModels++;
    }
    if (v && !brandCatalog[existingBrandKey][existingModelKey].some(x => x.toLowerCase() === v.toLowerCase())) {
      brandCatalog[existingBrandKey][existingModelKey].push(v);
      addedVariants++;
    }
  };

  if (mode === 'india-15yr') {
    (seedCatalogData.brands || []).forEach((sb) => {
      ensureBrandInDirectory(sb.name, sb.logoUrl);
    });
    Object.entries(seedCatalogData.catalog || {}).forEach(([bName, modelsObj]) => {
      Object.entries(modelsObj || {}).forEach(([mName, variantsArr]) => {
        if (Array.isArray(variantsArr) && variantsArr.length > 0) {
          variantsArr.forEach((vName) => ensureModelVariant(bName, mName, vName));
        } else {
          ensureModelVariant(bName, mName, '');
        }
      });
    });
  } else if (Array.isArray(rows)) {
    rows.forEach((r) => {
      const bName = r.Brand || r.brand || r.make || '';
      const mName = r.Model || r.model || '';
      const vName = r.Variant || r.variant || '';
      const logo = r.LogoUrl || r.logoUrl || '';
      if (bName) ensureBrandInDirectory(bName, logo);
      if (bName && mName) ensureModelVariant(bName, mName, vName);
    });
  } else {
    return res.status(400).json({ success: false, message: 'Provide mode: "india-15yr" or rows array' });
  }

  db.setSetting('brands', brands);
  db.setSetting('brandCatalog', brandCatalog);
  io.emit('brands-updated', brands);
  io.emit('car-catalog-updated', brandCatalog);

  res.json({
    success: true,
    message: `Imported ${addedBrands} brands, ${addedModels} models, and ${addedVariants} variants.`,
    addedBrands,
    addedModels,
    addedVariants,
    brandsCount: brands.length,
    catalog: brandCatalog
  });
});

app.get('/api/car-catalog/export', (req, res) => {
  const format = (req.query.format || 'csv').toLowerCase();
  if (format === 'xlsx') {
    const xlsxPath = path.join(__dirname, '..', 'data', 'india-cars-2011-2026.xlsx');
    if (fs.existsSync(xlsxPath)) {
      return res.download(xlsxPath, 'AutoVault-India-Cars-2011-2026.xlsx');
    }
  }

  const csvPath = path.join(__dirname, '..', 'data', 'india-cars-2011-2026.csv');
  if (format === 'csv' && req.query.source === 'full' && fs.existsSync(csvPath)) {
    return res.download(csvPath, 'AutoVault-India-Cars-2011-2026.csv');
  }

  const esc = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const lines = ['Brand,Model,Variant'];
  Object.entries(brandCatalog || {}).forEach(([bName, modelsObj]) => {
    Object.entries(modelsObj || {}).forEach(([mName, variantsArr]) => {
      if (Array.isArray(variantsArr) && variantsArr.length > 0) {
        variantsArr.forEach((vName) => lines.push([esc(bName), esc(mName), esc(vName)].join(',')));
      } else {
        lines.push([esc(bName), esc(mName), esc('')].join(','));
      }
    });
  });

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="AutoVault-Brands-Models-Variants.csv"');
  res.send('\uFEFF' + lines.join('\n'));
});

app.put('/api/car-catalog/brand', (req, res) => {
  const { brand, models } = req.body || {};
  const cleanBrand = (brand || '').trim();
  if (!cleanBrand || !models || typeof models !== 'object' || Array.isArray(models)) {
    return res.status(400).json({ success: false, message: 'Brand name and models map are required' });
  }

  const existingBrandKey = Object.keys(brandCatalog || {}).find(
    k => k.toLowerCase() === cleanBrand.toLowerCase()
  ) || cleanBrand;

  const cleanedModels = {};
  Object.entries(models).forEach(([mName, variants]) => {
    const cleanModel = (mName || '').trim();
    if (!cleanModel) return;
    const uniqueVars = Array.isArray(variants)
      ? Array.from(new Set(variants.map(v => String(v || '').trim()).filter(Boolean)))
      : [];
    cleanedModels[cleanModel] = uniqueVars;
  });

  brandCatalog[existingBrandKey] = cleanedModels;
  db.setSetting('brandCatalog', brandCatalog);
  io.emit('car-catalog-updated', brandCatalog);

  if (!brands.some(b => b.name.toLowerCase() === existingBrandKey.toLowerCase())) {
    brands.push({
      id: existingBrandKey.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      name: existingBrandKey,
      logoUrl: 'https://www.carlogos.org/car-logos/porsche-logo.png'
    });
    db.setSetting('brands', brands);
    io.emit('brands-updated', brands);
  }

  res.json({ success: true, message: `Updated models & trims for ${existingBrandKey}`, catalog: brandCatalog });
});

// Brand & Logo Settings Endpoints
app.get('/api/settings', (req, res) => {
  const host = req.get('host') || 'localhost:5001';
  const protocol = req.protocol || 'http';
  const currentOrigin = `${protocol}://${host}`;

  const sanitizedSettings = { ...platformSettings };
  ['splashImageUrl', 'logoUrl', 'headerLogoUrl', 'faviconUrl'].forEach(key => {
    if (typeof sanitizedSettings[key] === 'string' && sanitizedSettings[key].includes(':5001')) {
      sanitizedSettings[key] = sanitizedSettings[key].replace(/https?:\/\/[^/]+:5001/g, currentOrigin);
    }
  });
  res.json({
    success: true,
    data: sanitizedSettings,
    meta: {
      codeUpdatedOnDisk: isCodeStaleOnDisk(),
      canSelfRestart: isManagedHostProcess(),
      buildTag: '2026-12-15-v5',
      startedAt: SERVER_STARTED_AT
    }
  });
});

app.put('/api/settings', (req, res) => {
  const { 
    brandName, logoUrl, headerLogoUrl, tagline, primaryColor, conciergePhone, conciergeWhatsApp, enableDoorstepService, demoAuthMode,
    splashBadge, splashTitle, splashSubtitle, splashWelcomeText, splashImageUrl, splashMode, splashHideText,
    siteTitle, adminSiteTitle, siteDescription, faviconUrl
  } = req.body;
  if (brandName) platformSettings.brandName = brandName;
  if (logoUrl !== undefined) platformSettings.logoUrl = logoUrl;
  if (headerLogoUrl !== undefined) platformSettings.headerLogoUrl = headerLogoUrl;
  if (tagline !== undefined) platformSettings.tagline = tagline;
  if (primaryColor) platformSettings.primaryColor = primaryColor;
  if (conciergePhone !== undefined) platformSettings.conciergePhone = conciergePhone;
  if (conciergeWhatsApp !== undefined) platformSettings.conciergeWhatsApp = conciergeWhatsApp;
  if (enableDoorstepService !== undefined) platformSettings.enableDoorstepService = Boolean(enableDoorstepService);
  if (demoAuthMode !== undefined) platformSettings.demoAuthMode = Boolean(demoAuthMode);
  if (splashBadge !== undefined) platformSettings.splashBadge = splashBadge;
  if (splashTitle !== undefined) platformSettings.splashTitle = splashTitle;
  if (splashSubtitle !== undefined) platformSettings.splashSubtitle = splashSubtitle;
  if (splashWelcomeText !== undefined) platformSettings.splashWelcomeText = splashWelcomeText;
  if (splashImageUrl !== undefined) platformSettings.splashImageUrl = splashImageUrl;
  if (splashMode !== undefined) platformSettings.splashMode = splashMode;
  if (splashHideText !== undefined) platformSettings.splashHideText = Boolean(splashHideText);
  if (siteTitle !== undefined) platformSettings.siteTitle = siteTitle;
  if (adminSiteTitle !== undefined) platformSettings.adminSiteTitle = adminSiteTitle;
  if (siteDescription !== undefined) platformSettings.siteDescription = siteDescription;
  if (faviconUrl !== undefined) platformSettings.faviconUrl = faviconUrl;
  if (req.body.onlineListingFee !== undefined) platformSettings.onlineListingFee = Number(req.body.onlineListingFee);
  if (req.body.onlineListingDurationDays !== undefined) platformSettings.onlineListingDurationDays = Number(req.body.onlineListingDurationDays);
  if (req.body.razorpayKeyId !== undefined) platformSettings.razorpayKeyId = req.body.razorpayKeyId;
  if (req.body.razorpayKeySecret !== undefined) platformSettings.razorpayKeySecret = req.body.razorpayKeySecret;
  if (req.body.razorpayWebhookSecret !== undefined) platformSettings.razorpayWebhookSecret = req.body.razorpayWebhookSecret;
  if (req.body.razorpayMode !== undefined) platformSettings.razorpayMode = req.body.razorpayMode;
  if (req.body.razorpayCurrency !== undefined) platformSettings.razorpayCurrency = req.body.razorpayCurrency;
  if (req.body.onlineListingAutoPublish !== undefined) platformSettings.onlineListingAutoPublish = Boolean(req.body.onlineListingAutoPublish);
  if (req.body.enableOnlineSales !== undefined) platformSettings.enableOnlineSales = Boolean(req.body.enableOnlineSales);
  if (req.body.enableInspectionReport !== undefined) platformSettings.enableInspectionReport = Boolean(req.body.enableInspectionReport);
  if (req.body.enableEmiCalculator !== undefined) platformSettings.enableEmiCalculator = Boolean(req.body.enableEmiCalculator);
  if (req.body.enableServiceSuite !== undefined) platformSettings.enableServiceSuite = Boolean(req.body.enableServiceSuite);
  if (req.body.enableExchange !== undefined) platformSettings.enableExchange = Boolean(req.body.enableExchange);
  if (req.body.enableCustomerLogin !== undefined) platformSettings.enableCustomerLogin = Boolean(req.body.enableCustomerLogin);
  if (req.body.onlineListingFeeEnabled !== undefined) platformSettings.onlineListingFeeEnabled = Boolean(req.body.onlineListingFeeEnabled);
  if (req.body.onlineListingPerks !== undefined && Array.isArray(req.body.onlineListingPerks)) platformSettings.onlineListingPerks = req.body.onlineListingPerks;

  // Forward-compatible persistence for any new primitive/array settings keys added in Admin UI
  const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype', 'updatedAt']);
  Object.entries(req.body || {}).forEach(([key, val]) => {
    if (FORBIDDEN_KEYS.has(key) || typeof key !== 'string' || key.length > 80) return;
    if (val === undefined) return;
    if (
      val === null ||
      typeof val === 'boolean' ||
      typeof val === 'number' ||
      typeof val === 'string' ||
      Array.isArray(val)
    ) {
      if (!(key in platformSettings) || typeof platformSettings[key] === typeof val || val === null) {
        platformSettings[key] = val;
      }
    }
  });

  platformSettings.updatedAt = new Date().toISOString();

  // Persist to SQLite
  db.setSetting('platformSettings', platformSettings);

  // Real-time broadcast to Customer App & Admin Panel
  io.emit('settings-updated', platformSettings);

  res.json({ success: true, message: 'Platform settings and payment gateway updated successfully', data: platformSettings });
});

// Test Razorpay API Connection & Format Verification
app.post('/api/settings/test-razorpay', async (req, res) => {
  const { keyId, keySecret, mode } = req.body;
  const targetKeyId = (keyId !== undefined ? keyId : platformSettings.razorpayKeyId) || '';
  const targetSecret = (keySecret !== undefined ? keySecret : platformSettings.razorpayKeySecret) || '';
  const targetMode = mode || platformSettings.razorpayMode || 'test';

  if (!targetKeyId || !targetKeyId.trim()) {
    return res.status(400).json({
      success: false,
      message: 'Razorpay Key ID is required to test gateway integration.'
    });
  }

  const isTestKey = targetKeyId.startsWith('rzp_test_');
  const isLiveKey = targetKeyId.startsWith('rzp_live_');

  if (!isTestKey && !isLiveKey && !targetKeyId.startsWith('rzp_')) {
    return res.status(400).json({
      success: false,
      message: 'Invalid Razorpay Key ID format. Key ID should start with "rzp_test_" (for sandbox) or "rzp_live_" (for production).'
    });
  }

  // If real live or test secret is provided, attempt basic auth verification against Razorpay API
  if (targetSecret && targetSecret.trim() && !targetKeyId.includes('AutoVaultOnlineListing')) {
    try {
      const authHeader = 'Basic ' + Buffer.from(`${targetKeyId}:${targetSecret}`).toString('base64');
      const response = await fetch('https://api.razorpay.com/v1/payments?count=1', {
        headers: { 'Authorization': authHeader }
      });
      if (response.ok) {
        return res.json({
          success: true,
          liveVerified: true,
          message: `🎉 Razorpay API connection verified! Authentication successful in ${isLiveKey ? 'LIVE PRODUCTION' : 'SANDBOX TEST'} mode.`,
          keyType: isLiveKey ? 'Live Production' : 'Sandbox Test',
          keyId: targetKeyId
        });
      } else {
        const errData = await response.json().catch(() => ({}));
        return res.status(400).json({
          success: false,
          liveVerified: false,
          message: errData.error?.description || 'Razorpay authentication failed. Please double check your Key ID and Key Secret.'
        });
      }
    } catch (err) {
      return res.json({
        success: true,
        liveVerified: false,
        message: `Valid key format (${isLiveKey ? 'Live' : 'Test'}). Ready for processing listing charges.`,
        keyType: isLiveKey ? 'Live Production' : 'Sandbox Test',
        keyId: targetKeyId
      });
    }
  }

  return res.json({
    success: true,
    liveVerified: false,
    message: `Valid Razorpay Key ID format (${isLiveKey ? 'Live Production' : 'Sandbox / Test Mode'}). Ready to process online listing fees.`,
    keyType: isLiveKey ? 'Live Production' : 'Sandbox Test',
    keyId: targetKeyId
  });
});

// Razorpay Webhook Endpoint for payment events
app.post('/api/online-listings/razorpay-webhook', (req, res) => {
  console.log('[Razorpay Webhook] Received event:', req.body?.event);
  res.json({ status: 'ok', received: true });
});

// =========================================================================
// INSTITUTIONAL PAGES (ABOUT US, CONTACT US, TERMS & CONDITIONS, PRIVACY POLICY)
// =========================================================================
app.get('/api/pages', (req, res) => {
  res.json({ success: true, count: pages.length, data: pages });
});

app.get('/api/pages/:slug', (req, res) => {
  const page = pages.find(p => p.slug === req.params.slug);
  if (!page) {
    return res.status(404).json({ success: false, message: 'Institutional page not found' });
  }
  res.json({ success: true, data: page });
});

app.put('/api/pages/:slug', (req, res) => {
  const index = pages.findIndex(p => p.slug === req.params.slug);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Institutional page not found' });
  }
  const { title, subtitle, content } = req.body;
  if (title) pages[index].title = title;
  if (subtitle !== undefined) pages[index].subtitle = subtitle;
  if (content !== undefined) pages[index].content = content;
  pages[index].lastUpdated = new Date().toISOString();

  saveJsonSafe('pages.json', pages);
  io.emit('page-updated', pages[index]);
  res.json({ success: true, message: `Page "${pages[index].title}" updated successfully`, data: pages[index] });
});

app.put('/api/pages', (req, res) => {
  if (Array.isArray(req.body.pages)) {
    pages = req.body.pages.map(p => ({
      ...p,
      lastUpdated: new Date().toISOString()
    }));
    saveJsonSafe('pages.json', pages);
    io.emit('pages-updated', pages);
    return res.json({ success: true, message: 'All institutional pages updated successfully', data: pages });
  }
  res.status(400).json({ success: false, message: 'Array of pages is required' });
});

// Configurable Filter Hierarchies Endpoints
app.get('/api/filter-hierarchies', (req, res) => {
  res.json({ success: true, data: filterHierarchies });
});

app.put('/api/filter-hierarchies', (req, res) => {
  const { brand, bodyType, fuelType, transmission } = req.body;
  if (brand && Array.isArray(brand)) filterHierarchies.brand = brand;
  if (bodyType && Array.isArray(bodyType)) filterHierarchies.bodyType = bodyType;
  if (fuelType && Array.isArray(fuelType)) filterHierarchies.fuelType = fuelType;
  if (transmission && Array.isArray(transmission)) filterHierarchies.transmission = transmission;

  db.setSetting('filterHierarchies', filterHierarchies);
  io.emit('filter-hierarchies-updated', filterHierarchies);
  res.json({ success: true, message: 'Filter hierarchy sequence updated successfully', data: filterHierarchies });
});

// Trade-In, Sell & Exchange Endpoints
app.get('/api/trade-requests', (req, res) => {
  res.json({ success: true, count: tradeRequests.length, data: tradeRequests });
});

// Create Razorpay Payment Order for Online Listing
app.post('/api/online-listings/create-payment-order', (req, res) => {
  if (platformSettings.enableOnlineSales === false) {
    return res.status(403).json({
      success: false,
      message: 'Online vehicle listings are currently disabled by AutoVault administration.'
    });
  }
  const isFree = platformSettings.onlineListingFeeEnabled === false;
  const fee = isFree ? 0 : (platformSettings.onlineListingFee || 2999);
  const orderId = `order_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 7)}`;
  res.json({
    success: true,
    data: {
      orderId,
      amount: fee * 100, // amount in paise for Razorpay
      currency: "INR",
      key: platformSettings.razorpayKeyId || "rzp_test_AutoVaultOnlineListing",
      feeAmountINR: fee,
      durationDays: platformSettings.onlineListingDurationDays || 30,
      isFree,
      perks: platformSettings.onlineListingPerks || []
    }
  });
});

app.post('/api/trade-requests', (req, res) => {
  const { 
    type, 
    saleMethod,
    hubId,
    hubName,
    dropOffDate,
    dropOffTime,
    state,
    city,
    latitude,
    longitude,
    locationAddress,
    clientName, 
    clientPhone, 
    clientEmail, 
    brand, 
    model, 
    year, 
    km, 
    expectedPrice, 
    mediaUrls, 
    notes, 
    exchangePreferences 
  } = req.body;

  const resolvedSaleMethod = saleMethod || (type === 'sell' ? 'park-n-sale' : null);
  if (type === 'exchange' && platformSettings.enableExchange === false) {
    return res.status(403).json({
      success: false,
      message: 'Vehicle exchange / trade-in is currently disabled by AutoVault administration.'
    });
  }
  if (type === 'sell' && resolvedSaleMethod === 'online' && platformSettings.enableOnlineSales === false) {
    return res.status(403).json({
      success: false,
      message: 'Online vehicle listings are currently disabled by AutoVault administration.'
    });
  }

  let initialStatus = 'Pending Review';
  if (type === 'sell') {
    if (resolvedSaleMethod === 'park-n-sale') {
      initialStatus = 'Pending Drop-off at Hub';
    } else if (resolvedSaleMethod === 'online') {
      initialStatus = 'Pending Admin Approval';
    }
  }

  const newReq = {
    id: `tr-${Date.now().toString().slice(-4)}`,
    type: type || 'sell',
    saleMethod: resolvedSaleMethod,
    hubId: hubId || null,
    hubName: hubName || null,
    dropOffDate: dropOffDate || null,
    dropOffTime: dropOffTime || null,
    state: state || null,
    city: city || null,
    latitude: latitude || null,
    longitude: longitude || null,
    locationAddress: locationAddress || null,
    clientName: clientName || 'VIP Client',
    clientPhone: clientPhone || '+91 98201 44820',
    clientEmail: clientEmail || '',
    brand: brand || 'Bespoke',
    model: model || 'Exotic',
    year: parseInt(year, 10) || new Date().getFullYear(),
    km: parseInt(km, 10) || 0,
    expectedPrice: expectedPrice ? Number(expectedPrice) : null,
    mediaUrls: Array.isArray(mediaUrls) ? mediaUrls : (mediaUrls ? [mediaUrls] : []),
    inspectionPhotos: req.body.inspectionPhotos || {},
    videoUrl: req.body.videoUrl || null,
    notes: notes || '',
    exchangePreferences: type === 'exchange' ? (exchangePreferences || {}) : null,
    paymentStatus: resolvedSaleMethod === 'online' ? (req.body.paymentStatus || (platformSettings.onlineListingFeeEnabled === false ? 'Free' : 'Paid')) : null,
    paymentId: req.body.paymentId || (resolvedSaleMethod === 'online' ? (platformSettings.onlineListingFeeEnabled === false ? 'free_listing' : `pay_${Date.now().toString(36)}`) : null),
    paymentAmount: req.body.paymentAmount !== undefined ? Number(req.body.paymentAmount) : (resolvedSaleMethod === 'online' ? (platformSettings.onlineListingFeeEnabled === false ? 0 : (platformSettings.onlineListingFee || 2999)) : null),
    paidAt: req.body.paidAt || (resolvedSaleMethod === 'online' ? new Date().toISOString() : null),
    listingDurationDays: req.body.listingDurationDays || platformSettings.onlineListingDurationDays || 30,
    status: initialStatus,
    valuationOffer: null,
    createdAt: new Date().toISOString()
  };

  tradeRequests.unshift(newReq);
  saveJsonSafe('trade_requests.json', tradeRequests);
  io.emit('new-trade-request', newReq);
  res.status(201).json({ success: true, message: 'VIP request submitted successfully', data: newReq });
});

// Mark Park & Sale vehicle as received at showroom hub
app.post('/api/trade-requests/:id/mark-received', (req, res) => {
  const { id } = req.params;
  const index = tradeRequests.findIndex(t => t.id === id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Trade request not found' });
  }

  tradeRequests[index].status = 'Vehicle Received at Hub';
  tradeRequests[index].receivedAt = new Date().toISOString();
  saveJsonSafe('trade_requests.json', tradeRequests);
  io.emit('trade-request-updated', tradeRequests[index]);

  res.json({ 
    success: true, 
    message: 'Vehicle marked as received at showroom hub', 
    data: tradeRequests[index] 
  });
});

// Approve Sell Request and Publish Live to Active Fleet
app.post('/api/trade-requests/:id/approve-and-publish', (req, res) => {
  const { id } = req.params;
  const index = tradeRequests.findIndex(t => t.id === id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Trade request not found' });
  }

  const tr = tradeRequests[index];
  const price = req.body.price || tr.valuationOffer || tr.expectedPrice || 15000000;

  // Extract images
  let images = [];
  if (tr.mediaUrls && Array.isArray(tr.mediaUrls)) {
    images = tr.mediaUrls.filter(u => typeof u === 'string' && (u.startsWith('http') || u.startsWith('data:')));
  }
  if (tr.inspectionPhotos && typeof tr.inspectionPhotos === 'object') {
    Object.values(tr.inspectionPhotos).forEach(p => {
      if (p?.url && (p.url.startsWith('http') || p.url.startsWith('data:'))) {
        images.push(p.url);
      }
    });
  }
  if (images.length === 0) {
    images = ["https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?auto=format&fit=crop&w=1200&q=80"];
  }

  const isParkNSale = tr.saleMethod === 'park-n-sale';
  const durationDays = tr.listingDurationDays || platformSettings.onlineListingDurationDays || 30;
  const newCar = {
    id: `car-${Date.now().toString(36)}`,
    make: tr.brand || 'Luxury Vehicle',
    model: tr.model || 'Exotic Edition',
    year: tr.year || new Date().getFullYear(),
    price: Number(price),
    currency: "INR",
    mileage: tr.km ? `${Number(tr.km).toLocaleString('en-IN')} km` : '12,500 km',
    fuelType: req.body.fuelType || "Petrol",
    transmission: req.body.transmission || "Automatic",
    bodyType: req.body.bodyType || "Coupe",
    showroomId: isParkNSale ? (tr.hubId || showrooms[0]?.id || null) : null,
    showroomName: isParkNSale ? (tr.hubName || showrooms[0]?.name || 'AutoVault Showroom Hub') : null,
    location: isParkNSale ? (tr.hubName || 'AutoVault Showroom Hub') : `${tr.city || 'Mumbai'}, ${tr.state || 'India'}`,
    latitude: tr.latitude || null,
    longitude: tr.longitude || null,
    locationAddress: tr.locationAddress || tr.address || null,
    state: tr.state || null,
    city: tr.city || null,
    images: images,
    status: "Available",
    inspectionScore: 99,
    badge: isParkNSale ? 'Park & Sale Consignment' : 'Direct from Verified Owner',
    source: isParkNSale ? 'Park n Sale' : 'Online Sale',
    listingType: isParkNSale ? 'showroom' : 'online',
    enableVideoCalling: isParkNSale ? true : false,
    enableBooking: isParkNSale ? true : false,
    ownerInfo: {
      name: tr.clientName,
      phone: tr.clientPhone,
      email: tr.clientEmail
    },
    sellerPhone: tr.clientPhone,
    sellerName: tr.clientName,
    notes: tr.notes || '',
    listedAt: new Date().toISOString(),
    listedAtFormatted: new Date().toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
    expiresAt: new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000).toISOString(),
    durationDays: durationDays,
    listingFee: tr.paymentAmount || platformSettings.onlineListingFee || 2999,
    paymentStatus: tr.paymentStatus || 'Paid',
    paymentId: tr.paymentId || `pay_rzp_${Date.now().toString(36)}`,
    createdAt: new Date().toISOString()
  };

  cars.unshift(newCar);
  try {
    db.saveCar(newCar);
    saveJsonSafe('cars.json', cars);
  } catch (err) {
    console.error('Failed to persist approved car:', err);
  }

  // Push notification for live listing
  const autoNotif = {
    id: `notif-${Date.now()}`,
    title: `✨ Live on AutoVault: ${newCar.year} ${newCar.make} ${newCar.model}`,
    body: `${isParkNSale ? 'Consigned at ' + newCar.showroomName : 'Direct online listing in ' + newCar.location}. Listed at ${formatINR(newCar.price)}.`,
    type: "NEW_ARRIVAL",
    targetCarId: newCar.id,
    category: "Inventory",
    sentAt: new Date().toISOString(),
    read: false
  };
  recordAndEmitNotification(autoNotif);
  io.emit('car-created', newCar);
  io.emit('cars-updated', cars);

  // Update Trade Request
  const finalStatus = isParkNSale ? 'Approved & Live on Website' : 'Approved & Live on Platform';
  tr.status = finalStatus;
  tr.publishedCarId = newCar.id;
  tr.approvedAt = new Date().toISOString();
  tradeRequests[index] = tr;
  saveJsonSafe('trade_requests.json', tradeRequests);
  io.emit('trade-request-updated', tr);

  res.json({
    success: true,
    message: `Vehicle approved and is now LIVE on AutoVault!`,
    data: {
      tradeRequest: tr,
      car: newCar
    }
  });
});

// Delete Online Listing (30-day expiration or manual deletion by Admin)
app.delete('/api/online-listings/:id', (req, res) => {
  cars = db.getCars();
  const { id } = req.params;
  const index = cars.findIndex(c => c.id === id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Online listing car not found' });
  }

  const removedCar = cars[index];
  cars.splice(index, 1);
  try {
    db.deleteCar(id);
    saveJsonSafe('cars.json', cars);
  } catch (err) {
    console.error('Failed to delete online listing from db:', err);
  }

  // Update associated trade request if any
  const trIndex = tradeRequests.findIndex(t => t.publishedCarId === id);
  if (trIndex !== -1) {
    tradeRequests[trIndex].status = 'Listing Removed (30 Days Expired)';
    saveJsonSafe('trade_requests.json', tradeRequests);
    io.emit('trade-request-updated', tradeRequests[trIndex]);
  }

  io.emit('car-deleted', { id });
  io.emit('cars-updated', cars);

  res.json({
    success: true,
    message: `Online listing for ${removedCar.year} ${removedCar.make} ${removedCar.model} has been deleted successfully`,
    deletedCarId: id
  });
});

app.put('/api/trade-requests/:id', (req, res) => {
  const { id } = req.params;
  const index = tradeRequests.findIndex(t => t.id === id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Trade request not found' });
  }

  tradeRequests[index] = { 
    ...tradeRequests[index], 
    ...req.body, 
    updatedAt: new Date().toISOString() 
  };
  saveJsonSafe('trade_requests.json', tradeRequests);
  io.emit('trade-request-updated', tradeRequests[index]);
  res.json({ success: true, message: 'Trade request updated', data: tradeRequests[index] });
});

app.delete('/api/trade-requests/:id', (req, res) => {
  const { id } = req.params;
  const index = tradeRequests.findIndex(t => t.id === id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Trade request not found' });
  }

  const removed = tradeRequests.splice(index, 1)[0];
  try {
    db.deleteTradeRequest(id);
    saveJsonSafe('trade_requests.json', tradeRequests);
  } catch (err) {
    console.error('Failed to persist trade request deletion:', err);
  }

  // If this trade request was published live to cars, remove it from active fleet / online marketplace
  if (removed.publishedCarId) {
    cars = db.getCars();
    const carIdx = cars.findIndex(c => c.id === removed.publishedCarId);
    if (carIdx !== -1) {
      cars.splice(carIdx, 1);
      try {
        db.deleteCar(removed.publishedCarId);
        saveJsonSafe('cars.json', cars);
      } catch (err) {
        console.error('Failed to persist published car deletion:', err);
      }
      io.emit('car-deleted', { id: removed.publishedCarId });
      io.emit('cars-updated', cars);
    }
  }

  io.emit('trade-request-deleted', { id });
  res.json({ success: true, message: 'Listing deleted successfully', data: removed });
});

// AUTHENTICATION APIs (SMS & WhatsApp OTP via MSG91 & Fast2SMS)
let activeOtps = {};

// Gateway Configuration Endpoints (MSG91 & Fast2SMS)
app.get('/api/notifications/gateways', (req, res) => {
  const config = getGatewayConfig();
  res.json({ success: true, data: config });
});

app.post('/api/notifications/gateways', (req, res) => {
  const updated = updateGatewayConfig(req.body);
  io.emit('gateways-updated', updated);
  res.json({ success: true, message: 'Notification gateways updated successfully', data: updated });
});

app.post('/api/notifications/gateways/test', async (req, res) => {
  const { phone, channel, message, otp } = req.body;
  const testOtp = otp || Math.floor(100000 + Math.random() * 900000).toString();
  const testPhone = phone || '9820144820';

  let result;
  if (channel === 'whatsapp') {
    result = await sendWhatsApp({ phone: testPhone, otp: testOtp, message });
  } else {
    result = await sendSMS({ phone: testPhone, otp: testOtp, message });
  }

  res.json({
    success: result.success !== false,
    channel: channel || 'sms',
    phone: testPhone,
    otp: testOtp,
    result
  });
});

app.post('/api/notifications/gateways/test-email', async (req, res) => {
  const { to, subject, message } = req.body;
  const testEmail = to || 'concierge.client@autovault.com';
  const testSubject = subject || 'AutoVault VIP Concierge • Test Notification';
  const testMessage = message || 'This is a test notification dispatched via the AutoVault Google Gmail REST API service integration.';

  const result = await sendGmailEmail({
    to: testEmail,
    subject: testSubject,
    bodyText: testMessage,
    bodyHtml: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 560px; margin: 0 auto; background-color: #0f172a; color: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #334155;">
        <div style="background: linear-gradient(135deg, #d97706, #b45309); padding: 24px; text-align: center;">
          <h1 style="margin: 0; font-size: 20px; font-weight: 800; letter-spacing: 2px; color: #ffffff; font-family: Georgia, serif;">AUTOVAULT</h1>
          <p style="margin: 4px 0 0; font-size: 11px; text-transform: uppercase; letter-spacing: 1.5px; color: #fef3c7;">VIP Concierge Email Dispatch</p>
        </div>
        <div style="padding: 28px 24px;">
          <h2 style="font-size: 16px; color: #f59e0b; margin-top: 0;">Gmail REST API Test Verified</h2>
          <p style="font-size: 13px; color: #cbd5e1; line-height: 1.6;">${testMessage}</p>
          <div style="margin-top: 24px; padding: 14px; background: #1e293b; border-radius: 10px; border-left: 4px solid #f59e0b;">
            <p style="margin: 0; font-size: 11px; color: #94a3b8;"><strong>Recipient:</strong> ${testEmail}</p>
            <p style="margin: 4px 0 0; font-size: 11px; color: #94a3b8;"><strong>Timestamp:</strong> ${new Date().toUTCString()}</p>
          </div>
        </div>
      </div>
    `
  });

  res.json({
    success: result.success !== false,
    to: testEmail,
    subject: testSubject,
    result
  });
});

app.post('/api/auth/send-otp', async (req, res) => {
  const { phone, channel, role } = req.body;
  if (!phone) {
    return res.status(400).json({ success: false, message: 'Phone number is required' });
  }

  const cleanPhone = normalizeIndianPhone(phone) || phone.replace(/\D/g, '');
  const rawPhone = String(phone).replace(/\s+/g, '');
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const otpRecord = {
    otp,
    expiresAt: Date.now() + 5 * 60 * 1000,
    role: role || 'customer',
    channel: channel || 'whatsapp'
  };

  activeOtps[cleanPhone] = otpRecord;
  if (rawPhone && rawPhone !== cleanPhone) {
    activeOtps[rawPhone] = otpRecord;
  }

  console.log(`[AUTH] 📱 Generated OTP: ${otp} for +91${cleanPhone} via ${channel || 'whatsapp'} (${role || 'customer'})`);

  // Dispatch live OTP via MSG91 or Fast2SMS
  let gatewayResult = null;
  try {
    if (channel === 'whatsapp') {
      gatewayResult = await sendWhatsApp({ 
        phone: cleanPhone, 
        otp, 
        message: `Your AutoVault VIP verification code is ${otp}. Valid for 5 minutes.` 
      });
    } else {
      gatewayResult = await sendSMS({ 
        phone: cleanPhone, 
        otp, 
        message: `Your AutoVault VIP verification code is ${otp}. Valid for 5 minutes.` 
      });
    }
  } catch (err) {
    console.error('[AUTH GATEWAY DISPATCH ERROR]', err);
  }

  io.emit('auth-otp-dispatched', {
    phone: cleanPhone,
    channel: channel || 'whatsapp',
    role: role || 'customer',
    otp,
    gateway: gatewayResult
  });

  res.json({
    success: true,
    message: `Verification code sent via ${channel === 'whatsapp' ? 'WhatsApp (MSG91)' : 'SMS (Fast2SMS)'} to ${cleanPhone}`,
    otpDemo: otp,
    channel: channel || 'whatsapp',
    gateway: gatewayResult,
    expiresInSeconds: 300
  });
});

app.post('/api/auth/verify-otp', (req, res) => {
  const { phone, otp, role, name } = req.body;
  if (!phone || !otp) {
    return res.status(400).json({ success: false, message: 'Phone number and OTP code are required' });
  }

  const cleanPhone = normalizeIndianPhone(phone) || phone.replace(/\D/g, '');
  const rawPhone = String(phone).replace(/\s+/g, '');
  const record = activeOtps[cleanPhone] || activeOtps[rawPhone];

  // Master VIP demo pass 849201 or active generated OTP
  const isValid = (otp === '849201') || (record && record.otp === otp && Date.now() < record.expiresAt);

  if (!isValid) {
    return res.status(400).json({ success: false, message: 'Invalid or expired verification code. Please check and try again.' });
  }

  delete activeOtps[cleanPhone];
  if (rawPhone) delete activeOtps[rawPhone];

  const userRole = role || (record ? record.role : 'customer');
  const existingCust = customers.find(c => {
    const custClean = normalizeIndianPhone(c.phone) || c.phone.replace(/\D/g, '');
    return custClean === cleanPhone || c.phone.replace(/\s+/g, '') === rawPhone;
  });

  const finalName = name || (existingCust ? existingCust.name : '') || (userRole === 'admin' ? 'Alexander Drake' : '');
  const finalEmail = req.body.email || (existingCust ? existingCust.email : '');

  const user = {
    id: existingCust ? existingCust.id : `usr-${Date.now().toString(36)}`,
    phone: cleanPhone,
    role: userRole,
    name: finalName,
    email: finalEmail,
    title: userRole === 'admin' ? 'Managing Director' : 'VIP High-Net-Worth Collector',
    tier: (existingCust && existingCust.tier) || (userRole === 'admin' ? 'Executive Director' : 'VIP Black Tier'),
    verifiedChannel: record ? record.channel : 'whatsapp',
    authenticatedAt: new Date().toISOString(),
    isProfileComplete: Boolean(finalName && finalEmail && finalEmail.includes('@')),
    emailVerified: (existingCust && existingCust.emailVerified === true) ? true : false,
    savedCarIds: Array.isArray(existingCust?.savedCarIds) ? existingCust.savedCarIds : [],
    token: `av-token-${uuidv4()}`
  };

  if (userRole === 'customer') {
    if (!existingCust && (finalName || finalEmail)) {
      const newCust = {
        id: user.id,
        name: finalName || 'AutoVault VIP Member',
        phone: phone,
        email: finalEmail,
        tier: 'VIP Black Card Tier',
        location: 'Mumbai - BKC Flagship',
        notes: `Authenticated via ${user.verifiedChannel ? user.verifiedChannel.toUpperCase() : 'SMS'} OTP`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      db.saveCustomer(newCust);
      customers = db.getCustomers();
      io.emit('customer-created', newCust);
    } else if (existingCust && (req.body.name || req.body.email)) {
      const updatedCust = {
        ...existingCust,
        name: finalName || existingCust.name,
        email: finalEmail || existingCust.email,
        updatedAt: new Date().toISOString()
      };
      db.saveCustomer(updatedCust);
      customers = db.getCustomers();
      io.emit('customer-updated', updatedCust);
    }
  }

  res.json({
    success: true,
    message: 'Identity authenticated successfully',
    user
  });
});

// ==========================================
// EMAIL OTP VERIFICATION ENDPOINTS
// ==========================================
app.post('/api/auth/send-email-otp', async (req, res) => {
  const { email, phone, name } = req.body;
  if (!email || !email.includes('@')) {
    return res.status(400).json({ success: false, message: 'Valid email address is required' });
  }

  const cleanEmail = email.trim().toLowerCase();
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  activeOtps[cleanEmail] = {
    otp,
    expiresAt: Date.now() + 10 * 60 * 1000,
    role: 'customer',
    channel: 'email'
  };

  console.log(`[AUTH] 📧 Generated Email OTP: ${otp} for ${cleanEmail}`);

  let gatewayResult = null;
  const activeBrand = platformSettings.brandName || 'AutoVault';
  try {
    gatewayResult = await sendGmailEmail({
      to: cleanEmail,
      subject: `${activeBrand} VIP • Your Email Verification Code is ${otp}`,
      bodyHtml: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px; background-color: #ffffff;">
          <div style="background: linear-gradient(135deg, #d97706, #b45309); padding: 18px; border-radius: 12px; text-align: center; margin-bottom: 20px;">
            <h1 style="color: #ffffff; margin: 0; font-size: 22px; font-weight: 800; font-family: Georgia, serif; letter-spacing: 2px;">${activeBrand.toUpperCase()}</h1>
            <p style="margin: 4px 0 0; font-size: 11px; text-transform: uppercase; letter-spacing: 1.5px; color: #fef3c7;">VIP Customer Concierge</p>
          </div>
          <h2 style="font-size: 16px; color: #0f172a; margin-top: 0;">Verify Your Email Address</h2>
          <p style="font-size: 13px; color: #475569; line-height: 1.5;">Hello ${name || 'VIP Member'},</p>
          <p style="font-size: 13px; color: #475569; line-height: 1.5;">Please enter the 6-digit security code below in your ${activeBrand} App to verify your email address:</p>
          <div style="background: #f8fafc; border: 2px dashed #cbd5e1; border-radius: 12px; padding: 18px; text-align: center; margin: 20px 0;">
            <span style="font-size: 32px; font-weight: 900; letter-spacing: 6px; color: #b45309; font-family: monospace;">${otp}</span>
          </div>
          <p style="font-size: 11px; color: #94a3b8; line-height: 1.4;">This code is valid for 10 minutes. If you did not request this verification, you can safely ignore this email.</p>
        </div>
      `,
      bodyText: `Your ${activeBrand} VIP Email Verification Code is ${otp}. Valid for 10 minutes.`
    });
  } catch (err) {
    console.error('[EMAIL OTP DISPATCH ERROR]', err);
  }

  res.json({
    success: true,
    message: `Verification code sent to ${cleanEmail}`,
    otpDemo: otp,
    gateway: gatewayResult,
    expiresInSeconds: 600
  });
});

// Helper to send email only if recipient email is verified
async function sendVerifiedEmail({ to, subject, bodyHtml, bodyText, customerPhone }) {
  if (!to || !to.includes('@')) {
    console.log(`[Email Dispatch Guard] Skipped: Invalid recipient email "${to}".`);
    return { success: false, skipped: true, reason: 'Invalid email address' };
  }

  const cleanEmail = to.trim().toLowerCase();
  const cleanPhoneDigits = (customerPhone || '').replace(/\D/g, '');

  // Look up customer in SQLite DB or memory
  const allCusts = (db && typeof db.getCustomers === 'function') ? (db.getCustomers() || customers) : customers;
  const cust = allCusts.find(c => 
    (c.email && c.email.toLowerCase() === cleanEmail) ||
    (cleanPhoneDigits && c.phone && c.phone.replace(/\D/g, '').includes(cleanPhoneDigits.slice(-10)))
  );

  if (!cust || cust.emailVerified !== true) {
    console.log(`[Email Dispatch Guard] BLOCKED dispatch to ${cleanEmail}: Customer email is NOT verified in DB.`);
    return { 
      success: false, 
      skipped: true, 
      reason: 'Recipient email is not verified. Email dispatch blocked per VIP security policy.' 
    };
  }

  return await sendGmailEmail({ to: cleanEmail, subject, bodyHtml, bodyText });
}

app.post('/api/auth/verify-email-otp', (req, res) => {
  const { email, otp, phone } = req.body;
  if (!email || !otp) {
    return res.status(400).json({ success: false, message: 'Email and OTP code are required' });
  }

  const cleanEmail = email.trim().toLowerCase();
  const record = activeOtps[cleanEmail];
  const isValid = (otp === '849201') || (record && record.otp === otp && Date.now() < record.expiresAt);

  if (!isValid) {
    return res.status(400).json({ success: false, message: 'Invalid or expired email verification code' });
  }

  delete activeOtps[cleanEmail];

  const cleanPhoneDigits = (phone || '').replace(/\D/g, '');
  let targetCust = customers.find(c => 
    (c.email && c.email.toLowerCase() === cleanEmail) || 
    (cleanPhoneDigits && c.phone && c.phone.replace(/\D/g, '').includes(cleanPhoneDigits.slice(-10)))
  );

  if (targetCust) {
    targetCust.email = cleanEmail;
    targetCust.emailVerified = true;
    targetCust.updatedAt = new Date().toISOString();
    db.saveCustomer(targetCust);
    customers = db.getCustomers();
    io.emit('customer-updated', targetCust);
  }

  res.json({
    success: true,
    message: 'Email verified successfully',
    email: cleanEmail,
    emailVerified: true,
    user: targetCust || { email: cleanEmail, emailVerified: true }
  });
});

// Dedicated Biometric & VIP Profile Registration Endpoint
app.post('/api/auth/register-biometric', (req, res) => {
  const { name, email, phone, credentialId, authMethod, emailVerified } = req.body;
  if (!name || !email || !phone) {
    return res.status(400).json({ success: false, message: 'Name, email, and phone number are required.' });
  }

  const cleanPhone = phone.replace(/\s+/g, '');
  let existingCust = customers.find(c => c.phone.replace(/\s+/g, '') === cleanPhone);

  const isEmailVerified = emailVerified !== undefined 
    ? Boolean(emailVerified) 
    : (existingCust ? Boolean(existingCust.emailVerified) : false);

  const customerProfile = {
    id: existingCust ? existingCust.id : `cust-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
    name: name.trim(),
    phone: phone.trim(),
    email: email.trim().toLowerCase(),
    emailVerified: isEmailVerified,
    savedCarIds: Array.isArray(existingCust?.savedCarIds) ? existingCust.savedCarIds : [],
    tier: (existingCust && existingCust.tier) || 'VIP Black Card Tier',
    channel: 'biometric',
    authMethod: authMethod || 'Apple Face ID',
    biometricCredentialId: credentialId || `bio-${Date.now()}`,
    location: 'Mumbai - BKC Flagship',
    notes: `Enrolled via verified ${authMethod || 'Apple Face ID'} Biometrics`,
    createdAt: (existingCust && existingCust.createdAt) || new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  db.saveCustomer(customerProfile);
  customers = db.getCustomers();
  io.emit(existingCust ? 'customer-updated' : 'customer-created', customerProfile);

  res.json({
    success: true,
    message: 'Biometric credential enrolled and verified successfully',
    user: customerProfile
  });
});

app.post('/api/auth/complete-profile', (req, res) => {
  const { phone, name, email, emailVerified } = req.body;
  if (!phone || !name || !email) {
    return res.status(400).json({ success: false, message: 'Phone, name, and email are required.' });
  }

  const cleanPhone = phone.replace(/\s+/g, '');
  let existingCust = customers.find(c => c.phone.replace(/\s+/g, '') === cleanPhone);

  const isEmailVerified = emailVerified !== undefined 
    ? Boolean(emailVerified) 
    : (existingCust ? Boolean(existingCust.emailVerified) : false);

  const customerProfile = {
    id: existingCust ? existingCust.id : `cust-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
    name: name.trim(),
    phone: phone.trim(),
    email: email.trim().toLowerCase(),
    emailVerified: isEmailVerified,
    savedCarIds: Array.isArray(existingCust?.savedCarIds) ? existingCust.savedCarIds : [],
    tier: (existingCust && existingCust.tier) || 'VIP Black Card Tier',
    location: 'Mumbai - BKC Flagship',
    notes: existingCust?.notes || 'Authenticated via OTP',
    createdAt: (existingCust && existingCust.createdAt) || new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  db.saveCustomer(customerProfile);
  customers = db.getCustomers();
  io.emit(existingCust ? 'customer-updated' : 'customer-created', customerProfile);

  res.json({
    success: true,
    message: 'VIP profile updated successfully',
    user: customerProfile
  });
});

// Endpoint to fetch current customer profile by phone/email with live emailVerified status
app.get('/api/auth/me', (req, res) => {
  const { phone, email } = req.query;
  if (!phone && !email) {
    return res.status(400).json({ success: false, message: 'Phone or email required' });
  }

  const cleanPhone = phone ? String(phone).replace(/\D/g, '') : '';
  const cleanEmail = email ? String(email).trim().toLowerCase() : '';
  customers = db.getCustomers();

  const cust = customers.find(c => {
    if (cleanPhone && c.phone && c.phone.replace(/\D/g, '').includes(cleanPhone.slice(-10))) return true;
    if (cleanEmail && c.email && c.email.toLowerCase() === cleanEmail) return true;
    return false;
  });

  if (!cust) {
    return res.status(404).json({ success: false, message: 'Customer not found' });
  }

  res.json({ success: true, user: cust });
});

// Persist customer saved/bookmarked car IDs in server DB
app.put('/api/auth/saved-cars', (req, res) => {
  const { customerId, phone, email, savedCarIds } = req.body;
  const cleanIds = Array.isArray(savedCarIds) ? [...new Set(savedCarIds.map(String))] : [];
  customers = db.getCustomers();

  const cleanPhone = phone ? String(phone).replace(/\D/g, '') : '';
  const cleanEmail = email ? String(email).trim().toLowerCase() : '';
  const cust = customers.find(c =>
    (customerId && c.id === customerId) ||
    (cleanPhone && c.phone && c.phone.replace(/\D/g, '').includes(cleanPhone.slice(-10))) ||
    (cleanEmail && c.email && c.email.toLowerCase() === cleanEmail)
  );

  if (!cust) {
    return res.json({ success: true, savedCarIds: cleanIds, syncedToProfile: false });
  }

  cust.savedCarIds = cleanIds;
  cust.updatedAt = new Date().toISOString();
  db.saveCustomer(cust);
  customers = db.getCustomers();
  io.emit('customer-updated', cust);

  res.json({ success: true, savedCarIds: cleanIds, syncedToProfile: true, user: cust });
});

// ==========================================
// VIP CUSTOMER MANAGEMENT & CRM APIS
// ==========================================
app.get('/api/customers', (req, res) => {
  const all = db.getCustomers();
  res.json({ success: true, count: all.length, data: all });
});

app.post('/api/customers', (req, res) => {
  const { name, phone, email, tier, location, notes } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ success: false, message: 'Customer name is required' });
  }
  if (!phone || !phone.trim()) {
    return res.status(400).json({ success: false, message: 'Phone number is required' });
  }

  const id = req.body.id || `cust-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`;
  const now = new Date().toISOString();
  const customer = {
    id,
    name: name.trim(),
    phone: phone.trim(),
    email: (email || '').trim(),
    tier: tier || 'VIP Black Card Tier',
    location: location || 'Mumbai - BKC Flagship',
    notes: (notes || '').trim(),
    createdAt: req.body.createdAt || now,
    updatedAt: now
  };

  db.saveCustomer(customer);
  customers = db.getCustomers();
  io.emit('customer-created', customer);
  res.status(201).json({ success: true, data: customer });
});

app.put('/api/customers/:id', (req, res) => {
  const { id } = req.params;
  const existing = db.getCustomer(id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Customer not found' });
  }

  const { name, phone, email, tier, location, notes } = req.body;
  const updated = {
    ...existing,
    name: name !== undefined ? name.trim() : existing.name,
    phone: phone !== undefined ? phone.trim() : existing.phone,
    email: email !== undefined ? email.trim() : existing.email,
    tier: tier !== undefined ? tier : existing.tier,
    location: location !== undefined ? location : existing.location,
    notes: notes !== undefined ? notes.trim() : existing.notes,
    updatedAt: new Date().toISOString()
  };

  db.saveCustomer(updated);
  customers = db.getCustomers();
  io.emit('customer-updated', updated);
  res.json({ success: true, data: updated });
});

app.delete('/api/customers/:id', (req, res) => {
  const { id } = req.params;
  const existing = db.getCustomer(id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Customer not found' });
  }

  db.deleteCustomer(id);
  customers = db.getCustomers();
  io.emit('customer-deleted', { id });
  res.json({ success: true, message: 'Customer removed successfully', id });
});

// ==========================================
// VIP CONCIERGE TEXT CHAT APIS
// ==========================================
app.get('/api/concierge-chat/messages', (req, res) => {
  res.json({ success: true, count: chatMessages.length, data: chatMessages });
});

app.post('/api/concierge-chat/send', (req, res) => {
  const { sender, text, clientName, clientPhone } = req.body;
  if (!text || !text.trim()) {
    return res.status(400).json({ success: false, message: 'Message text required' });
  }

  const newMsg = {
    id: `msg-${Date.now().toString(36)}-${Math.random().toString(36).substr(2, 4)}`,
    sender: sender || 'concierge',
    role: sender === 'user' ? 'customer' : 'concierge',
    text: text.trim(),
    message: text.trim(),
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    createdAt: new Date().toISOString(),
    clientName: clientName || 'Vikramaditya Singhania',
    clientPhone: clientPhone || '+91 98201 44820'
  };

  chatMessages.push(newMsg);
  saveJsonSafe('chat_messages.json', chatMessages);
  io.emit('concierge-vip-chat-msg', newMsg);

  // Auto-capture customer into directory if new phone
  if (newMsg.clientPhone) {
    const existing = customers.find(c => c.phone === newMsg.clientPhone);
    if (!existing) {
      const autoCust = {
        id: `cust-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
        name: newMsg.clientName || 'VIP Client',
        phone: newMsg.clientPhone,
        email: '',
        tier: 'VIP Black Card Tier',
        location: 'Mumbai - BKC Flagship',
        notes: 'Captured via Concierge Live Chat Desk',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      db.saveCustomer(autoCust);
      customers = db.getCustomers();
      io.emit('customer-created', autoCust);
    }
  }

  res.status(201).json({ success: true, data: newMsg });
});

app.delete('/api/concierge-chat/clear', (req, res) => {
  chatMessages = [];
  try {
    db.clearChatMessages();
    saveJsonSafe('chat_messages.json', []);
  } catch (err) {
    console.error('Failed to persist cleared concierge chat:', err);
  }
  io.emit('concierge-chat-cleared');
  res.json({ success: true, message: 'Chat history cleared' });
});

// WebRTC Signaling
io.on('connection', (socket) => {
  console.log(`[Socket] Client connected: ${socket.id}`);

  // Replay any currently live 1-on-1 sessions so late-opening or refreshed customer tabs see the Join banner
  for (const [rId, session] of Object.entries(liveSessions)) {
    if (Date.now() - (session.startedAt || 0) < 2 * 60 * 60 * 1000) {
      socket.emit('appointment-live', session);
    } else {
      delete liveSessions[rId];
    }
  }

  socket.on('admin-go-live', (payload) => {
    if (!payload?.roomId) return;
    liveSessions[payload.roomId] = { ...payload, startedAt: Date.now() };
    const targetInq = inquiries.find(i => i.id === payload.appointmentId || i.roomId === payload.roomId);
    if (targetInq) {
      targetInq.isLive = true;
      targetInq.status = 'Live Now';
      targetInq.liveStartedAt = targetInq.liveStartedAt || new Date().toISOString();
      targetInq.roomId = payload.roomId;
    }
    io.emit('appointment-live', payload);
  });

  // VIP Concierge Live Text Messaging
  socket.on('concierge-vip-chat-msg', (msg) => {
    const content = (msg.text || msg.message || '').trim();
    if (!content) return;
    const timeFormatted = msg.timestamp || msg.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const savedMsg = {
      id: msg.id || `msg-${Date.now().toString(36)}-${Math.random().toString(36).substr(2, 4)}`,
      sender: msg.sender || 'user',
      role: msg.role || (msg.sender === 'concierge' ? 'concierge' : 'customer'),
      text: content,
      message: content,
      timestamp: timeFormatted,
      time: timeFormatted,
      createdAt: msg.createdAt || new Date().toISOString(),
      clientName: msg.clientName || 'Vikramaditya Singhania',
      clientPhone: msg.clientPhone || '+91 98201 44820'
    };
    chatMessages.push(savedMsg);
    saveJsonSafe('chat_messages.json', chatMessages);
    socket.broadcast.emit('concierge-vip-chat-msg', savedMsg);

    if (savedMsg.clientPhone) {
      const existing = customers.find(c => c.phone === savedMsg.clientPhone);
      if (!existing) {
        const autoCust = {
          id: `cust-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
          name: savedMsg.clientName || 'VIP Client',
          phone: savedMsg.clientPhone,
          email: '',
          tier: 'VIP Black Card Tier',
          location: 'Mumbai - BKC Flagship',
          notes: 'Captured via Concierge Live Chat Desk',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        db.saveCustomer(autoCust);
        customers = db.getCustomers();
        io.emit('customer-created', autoCust);
      }
    }
  });

  socket.on('join-room', ({ roomId, role, userName }) => {
    if (!roomId) return;
    socket.join(roomId);
    console.log(`[Socket] User ${userName || socket.id} (${role}) joined room: ${roomId}`);

    if (!activeCalls[roomId]) {
      activeCalls[roomId] = { participants: [] };
    }
    activeCalls[roomId].participants = activeCalls[roomId].participants.filter(
      p => p.socketId !== socket.id
    );
    const otherPeers = [...activeCalls[roomId].participants];
    activeCalls[roomId].participants.push({ socketId: socket.id, role, userName });

    socket.emit('room-joined', { roomId, otherPeers });
    socket.to(roomId).emit('peer-joined', { socketId: socket.id, role, userName, roomId });

    if (role === 'customer') {
      io.emit('incoming-call-alert', { roomId, userName, carId: roomId.replace('call-', '') });
    }
  });

  socket.on('leave-room', ({ roomId }) => {
    if (!roomId) return;
    socket.leave(roomId);
    if (activeCalls[roomId]) {
      activeCalls[roomId].participants = activeCalls[roomId].participants.filter(
        p => p.socketId !== socket.id
      );
      if (activeCalls[roomId].participants.length === 0) {
        delete activeCalls[roomId];
      }
    }
    socket.to(roomId).emit('peer-left', { socketId: socket.id, roomId });
  });

  socket.on('offer', ({ roomId, sdp }) => {
    if (!roomId || !sdp) return;
    socket.to(roomId).emit('offer', { sdp, senderId: socket.id, roomId });
  });

  socket.on('answer', ({ roomId, sdp }) => {
    if (!roomId || !sdp) return;
    socket.to(roomId).emit('answer', { sdp, senderId: socket.id, roomId });
  });

  socket.on('ice-candidate', ({ roomId, candidate }) => {
    if (!roomId || !candidate) return;
    socket.to(roomId).emit('ice-candidate', { candidate, senderId: socket.id, roomId });
  });

  socket.on('call-chat-message', ({ roomId, sender, message }) => {
    io.in(roomId).emit('call-chat-message', {
      id: uuidv4(),
      sender,
      message,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    });
  });

  socket.on('media-toggle', ({ roomId, type, enabled }) => {
    socket.to(roomId).emit('peer-media-toggle', { type, enabled });
  });

  socket.on('end-call', ({ roomId }) => {
    if (!roomId) return;
    delete liveSessions[roomId];
    for (const inq of inquiries) {
      if (inq.roomId === roomId || `call-${inq.id}` === roomId) {
        inq.isLive = false;
        io.emit('appointment-ended', { appointmentId: inq.id, roomId });
      }
    }
    io.emit('appointment-ended', { roomId });
    socket.to(roomId).emit('call-ended', { roomId });
    delete activeCalls[roomId];
  });

  socket.on('disconnect', () => {
    for (const [rId, callState] of Object.entries(activeCalls)) {
      const before = callState.participants.length;
      callState.participants = callState.participants.filter(p => p.socketId !== socket.id);
      if (callState.participants.length !== before) {
        io.to(rId).emit('peer-left', { socketId: socket.id, roomId: rId });
      }
      if (callState.participants.length === 0) {
        delete activeCalls[rId];
      }
    }
    console.log(`[Socket] Client disconnected: ${socket.id}`);
  });
});

// ==========================================
// PRODUCTION STATIC FRONTEND SERVING
// ==========================================
const escapeHtmlAttr = (str = '') => String(str)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

const sendSeoHtml = (req, res, htmlPath, { isAdmin = false } = {}) => {
  try {
    let html = fs.readFileSync(htmlPath, 'utf8');
    const brand = platformSettings.brandName || 'AutoVault';
    const host = req.get('host') || 'localhost:5001';
    const protocol = req.protocol || 'http';
    const currentOrigin = `${protocol}://${host}`;

    let titleText = isAdmin
      ? (platformSettings.adminSiteTitle || `${brand} Concierge & Admin Studio`)
      : (platformSettings.siteTitle || `${brand} • Curated Luxury Fleet`);
    let descText = platformSettings.siteDescription || 'Discover curated luxury and exotic automobiles, verified showroom consignments, 1-on-1 live video walkarounds, and VIP concierge care.';
    let ogImageUrl = '';
    let ogPageUrl = currentOrigin;

    if (!isAdmin) {
      const pathCarMatch = (req.path || '').match(/^\/car\/([^/?#]+)/);
      const requestedCarId = (req.query?.car && String(req.query.car)) || (pathCarMatch ? decodeURIComponent(pathCarMatch[1]) : '');
      if (requestedCarId) {
        const allCars = db.getCars();
        const sharedCar = allCars.find(c => c.id === requestedCarId) || cars.find(c => c.id === requestedCarId);
        if (sharedCar) {
          const carTitle = (typeof sharedCar.title === 'string' && sharedCar.title.trim())
            ? sharedCar.title.trim()
            : [sharedCar.year, sharedCar.make, sharedCar.model].filter(Boolean).join(' ');
          const priceStr = sharedCar.price ? formatINR(sharedCar.price) : 'Price on Request';
          titleText = `${carTitle}${sharedCar.variant ? ` • ${sharedCar.variant}` : ''} (${priceStr}) | ${brand}`;
          const specBits = [
            sharedCar.mileage != null ? `${Number(sharedCar.mileage).toLocaleString()} ${sharedCar.mileageUnit || 'km'}` : null,
            sharedCar.fuelType || null,
            sharedCar.transmission || null,
            sharedCar.numberOfOwners || null,
            sharedCar.location || sharedCar.showroomName || null
          ].filter(Boolean);
          descText = specBits.join(' • ');
          ogPageUrl = `${currentOrigin}/?car=${encodeURIComponent(sharedCar.id)}`;

          const firstImg = Array.isArray(sharedCar.images) ? sharedCar.images[0] : '';
          if (firstImg) {
            if (firstImg.startsWith('data:')) {
              ogImageUrl = `${currentOrigin}/api/cars/${encodeURIComponent(sharedCar.id)}/image/0`;
            } else if (firstImg.startsWith('/')) {
              ogImageUrl = `${currentOrigin}${firstImg}`;
            } else if (firstImg.includes(':5001')) {
              ogImageUrl = firstImg.replace(/https?:\/\/[^/]+:5001/g, currentOrigin);
            } else {
              ogImageUrl = firstImg;
            }
          }
        }
      }
    }

    let faviconHref = platformSettings.faviconUrl || '';
    if (faviconHref && faviconHref.includes(':5001')) {
      faviconHref = faviconHref.replace(/https?:\/\/[^/]+:5001/g, currentOrigin);
    }

    html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtmlAttr(titleText)}</title>`);

    if (/<meta\s+name=["']description["'][^>]*>/i.test(html)) {
      html = html.replace(/<meta\s+name=["']description["'][^>]*>/i, `<meta name="description" content="${escapeHtmlAttr(descText)}" />`);
    } else {
      html = html.replace(/<\/head>/i, `  <meta name="description" content="${escapeHtmlAttr(descText)}" />\n  </head>`);
    }

    const ogTags = [
      `<meta property="og:site_name" content="${escapeHtmlAttr(brand)}" />`,
      `<meta property="og:type" content="website" />`,
      `<meta property="og:title" content="${escapeHtmlAttr(titleText)}" />`,
      `<meta property="og:description" content="${escapeHtmlAttr(descText)}" />`,
      `<meta property="og:url" content="${escapeHtmlAttr(ogPageUrl)}" />`,
      `<meta name="twitter:card" content="${ogImageUrl ? 'summary_large_image' : 'summary'}" />`,
      `<meta name="twitter:title" content="${escapeHtmlAttr(titleText)}" />`,
      `<meta name="twitter:description" content="${escapeHtmlAttr(descText)}" />`
    ];
    if (ogImageUrl) {
      ogTags.push(
        `<meta property="og:image" content="${escapeHtmlAttr(ogImageUrl)}" />`,
        `<meta property="og:image:secure_url" content="${escapeHtmlAttr(ogImageUrl)}" />`,
        `<meta property="og:image:type" content="image/jpeg" />`,
        `<meta property="og:image:width" content="1200" />`,
        `<meta property="og:image:height" content="800" />`,
        `<meta property="og:image:alt" content="${escapeHtmlAttr(titleText)}" />`,
        `<meta name="twitter:image" content="${escapeHtmlAttr(ogImageUrl)}" />`
      );
    }
    html = html.replace(/<title>[\s\S]*?<\/title>/i, (m) => `${m}\n  ${ogTags.join('\n  ')}`);

    if (faviconHref) {
      if (/<link[^>]*rel=["'](?:shortcut )?icon["'][^>]*>/i.test(html)) {
        html = html.replace(/<link[^>]*rel=["'](?:shortcut )?icon["'][^>]*>/i, `<link rel="icon" href="${escapeHtmlAttr(faviconHref)}" />`);
      } else {
        html = html.replace(/<\/head>/i, `  <link rel="icon" href="${escapeHtmlAttr(faviconHref)}" />\n  </head>`);
      }
    }

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.send(html);
  } catch (err) {
    return res.sendFile(htmlPath);
  }
};

const adminDistDir = path.join(__dirname, '..', 'admin-panel', 'dist');
const customerDistDir = path.join(__dirname, '..', 'customer-mobile', 'dist');

if (fs.existsSync(adminDistDir)) {
  app.use('/admin', express.static(adminDistDir, { index: false }));
  app.use('/admin', (req, res, next) => {
    if (req.method !== 'GET') return next();
    return sendSeoHtml(req, res, path.join(adminDistDir, 'index.html'), { isAdmin: true });
  });
}

if (fs.existsSync(customerDistDir)) {
  app.use(express.static(customerDistDir, { index: false }));
  app.use((req, res, next) => {
    if (
      req.method !== 'GET' ||
      req.path.startsWith('/api/') ||
      req.path.startsWith('/uploads/') ||
      req.path.startsWith('/socket.io/') ||
      req.path.startsWith('/admin')
    ) {
      return next();
    }
    return sendSeoHtml(req, res, path.join(customerDistDir, 'index.html'), { isAdmin: false });
  });
}

const PORT = process.env.PORT || 5001;
server.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(`  🚗 AutoVault Premium Backend & Signaling Running   `);
  console.log(`  Port: http://localhost:${PORT}                      `);
  console.log(`  Currency: INR (₹)                                 `);
  console.log(`====================================================`);
});
