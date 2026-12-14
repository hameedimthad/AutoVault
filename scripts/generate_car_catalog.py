#!/usr/bin/env python3
"""
Generate a 15-year (2011-2026) Indian Market Car Catalog covering Luxury, Exotic,
and Mainstream brands with Models, Variants, Active Years, Body Styles, Fuel Types,
and Transmissions.

Outputs:
  - data/india-cars-2011-2026.csv
  - data/india-cars-2011-2026.xlsx
  - backend/data/india_car_catalog_2011_2026.json
"""

import csv
import json
from pathlib import Path
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
BACKEND_DATA_DIR = ROOT / "backend" / "catalog"
DATA_DIR.mkdir(parents=True, exist_ok=True)
BACKEND_DATA_DIR.mkdir(parents=True, exist_ok=True)

# Format:
# Brand -> { category, logoUrl, models: [ (model, y_from, y_to, body, fuel, trans, [variants]) ] }
CATALOG = {
    "Porsche": {
        "category": "Luxury / Exotic",
        "logoUrl": "https://www.carlogos.org/car-logos/porsche-logo.png",
        "models": [
            ("911", 2011, 2026, "Coupe", "Petrol", "PDK Automatic / Manual", [
                "Carrera", "Carrera S", "Carrera 4S", "Carrera GTS", "Targa 4 GTS",
                "Turbo", "Turbo S", "GT3", "GT3 Touring", "GT3 RS", "GT2 RS",
                "S/T", "Sport Classic", "Dakar", "Heritage Design Edition"
            ]),
            ("718 Cayman", 2016, 2026, "Coupe", "Petrol", "PDK / Manual", [
                "Standard", "T", "S", "GTS 4.0", "GT4", "GT4 RS", "Style Edition"
            ]),
            ("718 Boxster", 2016, 2026, "Convertible", "Petrol", "PDK / Manual", [
                "Standard", "S", "GTS 4.0", "Spyder", "Spyder RS", "Style Edition"
            ]),
            ("Cayman / Boxster (981)", 2012, 2016, "Coupe / Convertible", "Petrol", "PDK / Manual", [
                "Base 2.7", "S 3.4", "GTS", "GT4"
            ]),
            ("Taycan", 2021, 2026, "Sedan", "Electric", "Single / 2-Speed EV", [
                "RWD", "4S", "GTS", "Turbo", "Turbo S", "Cross Turismo 4S", "Turbo GT"
            ]),
            ("Panamera", 2011, 2026, "Sedan", "Petrol / Hybrid", "PDK Automatic", [
                "Base", "4", "4 E-Hybrid", "4S", "GTS", "Turbo", "Turbo S E-Hybrid", "Executive"
            ]),
            ("Macan", 2014, 2026, "SUV", "Petrol / Electric", "PDK / Single-Speed EV", [
                "Base", "S", "T", "GTS", "Turbo", "Electric 4", "Electric Turbo"
            ]),
            ("Cayenne", 2011, 2026, "SUV", "Petrol / Hybrid / Diesel", "Tiptronic S Automatic", [
                "Base", "E-Hybrid", "S", "S E-Hybrid", "GTS", "Turbo", "Turbo E-Hybrid",
                "Turbo GT", "Coupe", "Coupe GTS", "Coupe Turbo GT", "Platinum Edition"
            ]),
        ],
    },
    "Ferrari": {
        "category": "Luxury / Exotic",
        "logoUrl": "https://www.carlogos.org/car-logos/ferrari-logo.png",
        "models": [
            ("458", 2011, 2015, "Coupe / Convertible", "Petrol", "7-Speed F1 DCT", [
                "Italia", "Spider", "Speciale", "Speciale A"
            ]),
            ("488", 2015, 2020, "Coupe / Convertible", "Petrol", "7-Speed F1 DCT", [
                "GTB", "Spider", "Pista", "Pista Spider"
            ]),
            ("F8", 2020, 2024, "Coupe / Convertible", "Petrol", "7-Speed F1 DCT", [
                "Tributo", "Spider"
            ]),
            ("296", 2022, 2026, "Coupe / Convertible", "Plug-in Hybrid", "8-Speed F1 DCT", [
                "GTB", "GTS", "Assetto Fiorano"
            ]),
            ("SF90", 2020, 2026, "Coupe / Convertible", "Plug-in Hybrid", "8-Speed F1 DCT", [
                "Stradale", "Spider", "Assetto Fiorano", "XX Stradale"
            ]),
            ("812", 2018, 2024, "Coupe / Convertible", "Petrol", "7-Speed F1 DCT", [
                "Superfast", "GTS", "Competizione"
            ]),
            ("12Cilindri", 2025, 2026, "Coupe / Convertible", "Petrol", "8-Speed F1 DCT", [
                "Coupe", "Spider"
            ]),
            ("Roma", 2021, 2026, "Coupe / Convertible", "Petrol", "8-Speed F1 DCT", [
                "Base Coupe", "Spider"
            ]),
            ("Portofino", 2018, 2023, "Convertible", "Petrol", "7/8-Speed F1 DCT", [
                "Portofino", "Portofino M"
            ]),
            ("California / California T", 2011, 2017, "Convertible", "Petrol", "7-Speed F1 DCT", [
                "California 30", "California T", "Handling Speciale"
            ]),
            ("GTC4Lusso / FF", 2011, 2020, "Shooting Brake", "Petrol", "7-Speed F1 DCT", [
                "FF V12", "GTC4Lusso T V8", "GTC4Lusso V12"
            ]),
            ("Purosangue", 2023, 2026, "SUV", "Petrol", "8-Speed F1 DCT", [
                "V12 4-Seater"
            ]),
        ],
    },
    "Lamborghini": {
        "category": "Luxury / Exotic",
        "logoUrl": "https://www.carlogos.org/car-logos/lamborghini-logo.png",
        "models": [
            ("Gallardo", 2011, 2014, "Coupe / Convertible", "Petrol", "E-Gear / Manual", [
                "LP 550-2", "LP 560-4", "LP 570-4 Superleggera", "LP 570-4 Performante"
            ]),
            ("Huracan", 2014, 2024, "Coupe / Convertible", "Petrol", "7-Speed LDF DCT", [
                "LP 580-2", "LP 610-4", "LP 610-4 Spyder", "Performante", "Performante Spyder",
                "EVO", "EVO RWD", "EVO Spyder", "STO", "Tecnica", "Sterrato"
            ]),
            ("Aventador", 2011, 2022, "Coupe / Convertible", "Petrol", "7-Speed ISR", [
                "LP 700-4", "LP 700-4 Roadster", "LP 750-4 SV", "S LP 740-4", "SVJ", "Ultimae"
            ]),
            ("Revuelto", 2024, 2026, "Coupe", "Plug-in Hybrid", "8-Speed DCT", [
                "V12 HPEV"
            ]),
            ("Temerario", 2025, 2026, "Coupe", "Plug-in Hybrid", "8-Speed DCT", [
                "V8 HPEV", "Alleggerita"
            ]),
            ("Urus", 2018, 2026, "SUV", "Petrol / Hybrid", "8-Speed Automatic", [
                "Standard", "Pearl Capsule", "Graphite Capsule", "S", "Performante", "SE Plug-in Hybrid"
            ]),
        ],
    },
    "Mercedes-Benz": {
        "category": "Luxury",
        "logoUrl": "https://www.carlogos.org/car-logos/mercedes-benz-logo.png",
        "models": [
            ("A-Class / Limousine", 2013, 2026, "Hatchback / Sedan", "Petrol / Diesel", "7G-DCT / 8G-DCT", [
                "A 180", "A 200", "A 200d", "Progressive", "Limousine Edition"
            ]),
            ("C-Class", 2011, 2026, "Sedan", "Petrol / Diesel / Hybrid", "7G / 9G-Tronic", [
                "C 200", "C 220d", "C 250d", "C 300", "C 300d", "Avantgarde", "AMG Line"
            ]),
            ("E-Class (Standard & LWB)", 2011, 2026, "Sedan", "Petrol / Diesel / Hybrid", "7G / 9G-Tronic", [
                "E 200", "E 220d", "E 250 CDI", "E 350d", "E 450 4MATIC", "Expression", "Exclusive", "AMG Line"
            ]),
            ("S-Class", 2011, 2026, "Sedan", "Petrol / Diesel / Hybrid", "7G / 9G-Tronic", [
                "S 350d", "S 400", "S 450 4MATIC", "S 500", "S 560", "S 580", "Maybach S 580", "Maybach S 680"
            ]),
            ("CLA", 2015, 2022, "Sedan", "Petrol / Diesel", "7G-DCT", [
                "200 Sport", "200d Sport", "Urban Sport"
            ]),
            ("CLS", 2011, 2022, "Coupe Sedan", "Petrol / Diesel", "7G / 9G-Tronic", [
                "250 CDI", "300d", "350", "400"
            ]),
            ("GLA", 2014, 2026, "SUV", "Petrol / Diesel", "7G / 8G-DCT", [
                "200", "220d", "220d 4MATIC", "Progressive", "AMG Line"
            ]),
            ("GLB", 2022, 2026, "SUV", "Petrol / Diesel", "7G / 8G-DCT", [
                "200", "220d", "220d 4MATIC"
            ]),
            ("GLC", 2016, 2026, "SUV", "Petrol / Diesel / Hybrid", "9G-Tronic", [
                "200", "220d", "300 4MATIC", "300d 4MATIC", "Coupe 300 4MATIC"
            ]),
            ("GLE", 2015, 2026, "SUV", "Petrol / Diesel / Hybrid", "9G-Tronic", [
                "250d", "300d 4MATIC", "350d", "400d Hip-Hop", "450 4MATIC", "450d 4MATIC"
            ]),
            ("GLS", 2016, 2026, "SUV", "Petrol / Diesel / Hybrid", "9G-Tronic", [
                "350d", "400d 4MATIC", "450 4MATIC", "450d 4MATIC", "Maybach GLS 600"
            ]),
            ("G-Class", 2011, 2026, "SUV", "Petrol / Diesel / Electric", "9G-Tronic / EV", [
                "G 350d", "G 400d Adventure", "G 450d", "G 580 EQ Electric"
            ]),
            ("EQS / EQE / EQA / EQB", 2022, 2026, "Sedan / SUV", "Electric", "Single-Speed EV", [
                "EQA 250+", "EQB 250+", "EQB 350 4MATIC", "EQE 500 4MATIC SUV",
                "EQS 580 4MATIC Sedan", "EQS 450 / 580 SUV", "Maybach EQS 680 SUV"
            ]),
        ],
    },
    "Mercedes-AMG": {
        "category": "Luxury / Performance",
        "logoUrl": "https://www.carlogos.org/car-logos/mercedes-benz-logo.png",
        "models": [
            ("A 35 / A 45 S", 2021, 2026, "Sedan / Hatchback", "Petrol", "AMG SPEEDSHIFT DCT", [
                "A 35 4MATIC Limousine", "A 45 S 4MATIC+"
            ]),
            ("C 43 / C 63", 2016, 2026, "Sedan / Coupe", "Petrol / Hybrid", "AMG SPEEDSHIFT MCT 9G", [
                "C 43 4MATIC", "C 43 Coupe", "C 63 S", "C 63 S E Performance"
            ]),
            ("E 53 / E 63 S", 2018, 2026, "Sedan / Cabriolet", "Petrol / Hybrid", "AMG SPEEDSHIFT TCT / MCT 9G", [
                "E 53 4MATIC+", "E 53 Cabriolet", "E 63 S 4MATIC+"
            ]),
            ("GLA 35 / GLC 43 / GLE 53", 2017, 2026, "SUV", "Petrol", "AMG SPEEDSHIFT", [
                "GLA 35 4MATIC", "GLC 43 Coupe", "GLE 43 Coupe", "GLE 53 Coupe 4MATIC+", "GLE 63 S Coupe"
            ]),
            ("G 63 AMG", 2013, 2026, "SUV", "Petrol", "AMG SPEEDSHIFT TCT 9G", [
                "4MATIC", "Edition 463", "Collector's Edition", "Grand Edition", "Manufaktur"
            ]),
            ("AMG GT / SL", 2015, 2026, "Coupe / Roadster", "Petrol / Hybrid", "7G DCT / 9G MCT", [
                "GT S", "GT R", "GT Black Series", "GT 63 4-Door Coupe", "GT 63 S E Performance", "SL 55 4MATIC+"
            ]),
        ],
    },
    "BMW": {
        "category": "Luxury",
        "logoUrl": "https://www.carlogos.org/car-logos/bmw-logo.png",
        "models": [
            ("2 Series Gran Coupe", 2020, 2026, "Sedan", "Petrol / Diesel", "7-Speed Steptronic / 8-Speed", [
                "220i Sport", "220i M Sport", "220d M Sport", "M Performance Edition"
            ]),
            ("3 Series & Gran Limousine", 2011, 2026, "Sedan", "Petrol / Diesel", "8-Speed Steptronic", [
                "320d Luxury Line", "320d M Sport", "330i M Sport", "330Li M Sport", "320Ld Luxury", "M340i xDrive"
            ]),
            ("5 Series (Std & LWB)", 2011, 2026, "Sedan", "Petrol / Diesel", "8-Speed Steptronic", [
                "520d Luxury Line", "520d M Sport", "530i M Sport", "530d M Sport", "530Li M Sport"
            ]),
            ("6 Series GT", 2018, 2024, "Fastback", "Petrol / Diesel", "8-Speed Steptronic", [
                "620d Luxury Line", "630i M Sport", "630d M Sport", "M Sport Signature"
            ]),
            ("7 Series", 2011, 2026, "Sedan", "Petrol / Diesel / Hybrid", "8-Speed Steptronic", [
                "730Ld", "740Li", "740i M Sport", "740d M Sport", "745Le xDrive", "M760Li xDrive"
            ]),
            ("X1", 2011, 2026, "SUV", "Petrol / Diesel", "7/8-Speed Steptronic", [
                "sDrive18i xLine", "sDrive18d M Sport", "sDrive20i M Sport", "sDrive20d xLine", "xDrive20d M Sport"
            ]),
            ("X3", 2011, 2026, "SUV", "Petrol / Diesel", "8-Speed Steptronic", [
                "xDrive20d xLine", "xDrive20d M Sport", "xDrive30i M Sport", "M40i xDrive"
            ]),
            ("X4 / X6", 2015, 2026, "Coupe SUV", "Petrol / Diesel", "8-Speed Steptronic", [
                "X4 xDrive20d", "X4 xDrive30i M Sport", "X4 M40i", "X6 xDrive40i M Sport"
            ]),
            ("X5", 2011, 2026, "SUV", "Petrol / Diesel", "8-Speed Steptronic", [
                "xDrive30d xLine", "xDrive30d M Sport", "xDrive40i M Sport", "M50d"
            ]),
            ("X7", 2019, 2026, "SUV", "Petrol / Diesel", "8-Speed Steptronic", [
                "xDrive30d DPE", "xDrive40d M Sport", "xDrive40i M Sport", "M50d", "Dark Shadow"
            ]),
            ("XM", 2023, 2026, "SUV", "Plug-in Hybrid", "8-Speed M Steptronic", [
                "xDrive", "Label Red"
            ]),
            ("M Cars (M2 / M3 / M4 / M5 / M8 / Z4)", 2014, 2026, "Coupe / Sedan / Roadster", "Petrol", "M Steptronic / Manual", [
                "M2 Competition", "M2 G87", "M3 Sedan", "M4 Competition", "M4 CS", "M4 CSL",
                "M5 Competition", "M5 Plug-in Hybrid", "M8 Competition Coupe", "Z4 M40i Pure Impulse"
            ]),
            ("BMW i Electric (iX1 / i4 / i5 / i7 / iX)", 2022, 2026, "SUV / Sedan", "Electric", "Single-Speed EV", [
                "iX1 xDrive30", "iX1 LWB eDrive20L", "i4 eDrive35", "i4 eDrive40",
                "i5 M60 xDrive", "i7 eDrive50", "i7 M70 xDrive", "iX xDrive40", "iX xDrive50"
            ]),
        ],
    },
    "Audi": {
        "category": "Luxury",
        "logoUrl": "https://www.carlogos.org/car-logos/audi-logo.png",
        "models": [
            ("A3", 2014, 2020, "Sedan / Cabriolet", "Petrol / Diesel", "S tronic Automatic", [
                "35 TDI Premium Plus", "35 TFSI Technology", "40 TFSI Cabriolet"
            ]),
            ("A4", 2011, 2026, "Sedan", "Petrol / Diesel", "S tronic Automatic", [
                "30 TFSI", "35 TDI", "40 TFSI Premium", "40 TFSI Premium Plus", "40 TFSI Technology", "Signature Edition"
            ]),
            ("A6", 2011, 2026, "Sedan", "Petrol / Diesel", "S tronic Automatic", [
                "35 TDI Matrix", "45 TFSI Premium Plus", "45 TFSI Technology"
            ]),
            ("A8 L", 2011, 2026, "Sedan", "Petrol / Diesel", "Tiptronic Automatic", [
                "50 TDI quattro", "55 TFSI Celebration", "55 TFSI Technology", "Horch"
            ]),
            ("Q2", 2020, 2023, "SUV", "Petrol", "7-Speed S tronic", [
                "Standard", "Premium Plus", "Technology"
            ]),
            ("Q3 / Q3 Sportback", 2012, 2026, "SUV", "Petrol / Diesel", "7-Speed S tronic", [
                "30 TDI", "35 TDI quattro", "40 TFSI Premium Plus", "40 TFSI Technology", "Bold Edition", "Sportback 40 TFSI"
            ]),
            ("Q5", 2011, 2026, "SUV", "Petrol / Diesel", "7-Speed S tronic", [
                "35 TDI", "40 TDI", "45 TFSI Premium Plus", "45 TFSI Technology", "Bold Edition"
            ]),
            ("Q7", 2011, 2026, "SUV", "Petrol / Diesel", "8-Speed Tiptronic", [
                "35 TDI", "45 TDI", "55 TFSI Premium Plus", "55 TFSI Technology", "Signature Edition"
            ]),
            ("Q8", 2020, 2026, "SUV", "Petrol", "8-Speed Tiptronic", [
                "55 TFSI Celebration", "55 TFSI quattro", "RS Q8", "RS Q8 Performance"
            ]),
            ("S / RS Performance", 2012, 2026, "Sedan / Coupe / Estate", "Petrol", "Tiptronic / S tronic", [
                "S4", "S5 Sportback", "RS5 Coupe / Sportback", "RS6 Avant", "RS7 Sportback", "R8 V10 Plus"
            ]),
            ("e-tron / Q8 e-tron / e-tron GT", 2021, 2026, "SUV / Sedan", "Electric", "Single / 2-Speed EV", [
                "e-tron 50", "e-tron 55", "Q8 e-tron 55", "Q8 Sportback e-tron", "e-tron GT quattro", "RS e-tron GT"
            ]),
        ],
    },
    "Land Rover": {
        "category": "Luxury",
        "logoUrl": "https://www.carlogos.org/car-logos/land-rover-logo.png",
        "models": [
            ("Range Rover", 2011, 2026, "SUV", "Petrol / Diesel / Hybrid", "8-Speed Automatic", [
                "HSE LWB", "Autobiography LWB", "SV LWB", "SV Carmel / Ranthambore Edition", "Vogue SE"
            ]),
            ("Range Rover Sport", 2011, 2026, "SUV", "Petrol / Diesel / Hybrid", "8-Speed Automatic", [
                "SE", "Dynamic SE", "Dynamic HSE", "Autobiography", "SVR", "SV Edition One"
            ]),
            ("Range Rover Velar", 2018, 2026, "SUV", "Petrol / Diesel", "8-Speed Automatic", [
                "S", "R-Dynamic S", "Dynamic HSE", "Autobiography"
            ]),
            ("Range Rover Evoque", 2012, 2026, "SUV", "Petrol / Diesel", "9-Speed Automatic", [
                "Pure", "SE", "R-Dynamic SE", "Autobiography"
            ]),
            ("Defender", 2020, 2026, "SUV", "Petrol / Diesel / Hybrid", "8-Speed Automatic", [
                "90 HSE", "110 S", "110 SE", "110 HSE", "110 X", "110 X-Dynamic HSE",
                "110 V8", "130 HSE", "OCTA", "Sedona Edition"
            ]),
            ("Discovery", 2011, 2026, "SUV", "Petrol / Diesel", "8-Speed Automatic", [
                "S", "SE", "HSE", "Metropolitan Edition", "Tempest"
            ]),
            ("Discovery Sport", 2015, 2026, "SUV", "Petrol / Diesel", "9-Speed Automatic", [
                "Pure", "SE", "R-Dynamic SE", "Dynamic SE"
            ]),
        ],
    },
    "Jaguar": {
        "category": "Luxury",
        "logoUrl": "https://www.carlogos.org/car-logos/jaguar-logo.png",
        "models": [
            ("XE", 2016, 2022, "Sedan", "Petrol / Diesel", "8-Speed Automatic", ["Pure", "S", "SE", "Portfolio"]),
            ("XF", 2011, 2024, "Sedan", "Petrol / Diesel", "8-Speed Automatic", ["Pure", "Prestige", "Portfolio", "R-Dynamic S"]),
            ("XJ L", 2011, 2020, "Sedan", "Petrol / Diesel", "8-Speed Automatic", ["Portfolio", "3.0 V6 Diesel", "Supercharged"]),
            ("F-Type", 2013, 2024, "Coupe / Convertible", "Petrol", "8-Speed Quickshift", ["P300", "R-Dynamic", "V8 R", "SVR", "75 Edition"]),
            ("F-Pace", 2016, 2025, "SUV", "Petrol / Diesel", "8-Speed Automatic", ["Prestige", "R-Sport", "R-Dynamic S", "SVR"]),
            ("I-Pace", 2021, 2024, "SUV", "Electric", "Single-Speed EV", ["S", "SE", "HSE"]),
        ],
    },
    "Aston Martin": {
        "category": "Luxury / Exotic",
        "logoUrl": "https://www.carlogos.org/car-logos/aston-martin-logo.png",
        "models": [
            ("Vantage", 2011, 2026, "Coupe / Roadster", "Petrol", "8-Speed ZF / Manual", [
                "V8 Vantage", "V12 Vantage S", "V8 Coupe (2018+)", "F1 Edition", "V12 Edition", "2025 Vantage"
            ]),
            ("DB9 / Vanquish", 2011, 2026, "Coupe / Volante", "Petrol", "6/8-Speed Automatic", [
                "DB9 Coupe", "DB9 Volante", "Vanquish V12 (Gen 2)", "Vanquish V12 (2025)"
            ]),
            ("DB11", 2017, 2023, "Coupe / Volante", "Petrol", "8-Speed ZF", [
                "V8 Coupe", "V8 Volante", "V12 Coupe", "AMR"
            ]),
            ("DB12", 2023, 2026, "Coupe / Volante", "Petrol", "8-Speed ZF", [
                "Coupe", "Volante"
            ]),
            ("DBS Superleggera", 2019, 2024, "Coupe / Volante", "Petrol", "8-Speed ZF", [
                "Superleggera Coupe", "Superleggera Volante", "770 Ultimate"
            ]),
            ("DBX", 2021, 2026, "SUV", "Petrol", "9-Speed Automatic", [
                "V8", "707"
            ]),
        ],
    },
    "Bentley": {
        "category": "Luxury / Exotic",
        "logoUrl": "https://www.carlogos.org/car-logos/bentley-logo.png",
        "models": [
            ("Continental GT", 2011, 2026, "Coupe / Convertible", "Petrol / Hybrid", "8-Speed DCT", [
                "V8", "V8 S", "W12 Speed", "GTC", "Mulliner", "Speed Hybrid"
            ]),
            ("Flying Spur", 2011, 2026, "Sedan", "Petrol / Hybrid", "8-Speed DCT", [
                "V8", "W12", "Azure", "Speed", "Mulliner"
            ]),
            ("Bentayga", 2016, 2026, "SUV", "Petrol / Hybrid", "8-Speed Automatic", [
                "V8", "W12", "S", "Azure", "EWB Mulliner"
            ]),
            ("Mulsanne", 2011, 2020, "Sedan", "Petrol", "8-Speed Automatic", [
                "Standard", "Speed", "Extended Wheelbase"
            ]),
        ],
    },
    "Rolls-Royce": {
        "category": "Luxury / Exotic",
        "logoUrl": "https://www.carlogos.org/car-logos/rolls-royce-logo.png",
        "models": [
            ("Ghost", 2011, 2026, "Sedan", "Petrol", "8-Speed Satellite Aided", [
                "Series I", "Series II", "Extended", "Black Badge"
            ]),
            ("Phantom", 2011, 2026, "Sedan", "Petrol", "8-Speed Satellite Aided", [
                "Phantom VII", "Phantom VIII", "Extended Series II"
            ]),
            ("Wraith / Dawn", 2014, 2023, "Coupe / Convertible", "Petrol", "8-Speed Satellite Aided", [
                "Wraith", "Wraith Black Badge", "Dawn", "Dawn Black Badge"
            ]),
            ("Cullinan", 2019, 2026, "SUV", "Petrol", "8-Speed Satellite Aided", [
                "Standard", "Black Badge", "Series II"
            ]),
            ("Spectre", 2024, 2026, "Coupe", "Electric", "Single-Speed EV", [
                "Ultra-Luxury EV"
            ]),
        ],
    },
    "Maserati": {
        "category": "Luxury / Exotic",
        "logoUrl": "https://www.carlogos.org/car-logos/maserati-logo.png",
        "models": [
            ("Ghibli", 2015, 2024, "Sedan", "Petrol / Diesel / Hybrid", "8-Speed ZF", ["Diesel", "GT Hybrid", "Modena", "Trofeo"]),
            ("Quattroporte", 2011, 2024, "Sedan", "Petrol / Diesel", "8-Speed ZF", ["Diesel", "GranLusso", "GTS", "Trofeo"]),
            ("GranTurismo / GranCabrio", 2011, 2026, "Coupe / Convertible", "Petrol / Electric", "8-Speed ZF / EV", [
                "Sport", "MC Stradale", "Modena", "Trofeo", "Folgore EV"
            ]),
            ("Levante", 2017, 2025, "SUV", "Petrol / Diesel / Hybrid", "8-Speed ZF", ["Diesel", "GT Hybrid", "Modena", "Trofeo"]),
            ("Grecale", 2024, 2026, "SUV", "Petrol / Electric", "8-Speed / EV", ["GT", "Modena", "Trofeo", "Folgore"]),
            ("MC20", 2022, 2026, "Coupe / Convertible", "Petrol", "8-Speed DCT", ["Coupe", "Cielo Spyder"]),
        ],
    },
    "McLaren": {
        "category": "Luxury / Exotic",
        "logoUrl": "https://www.carlogos.org/car-logos/mclaren-logo.png",
        "models": [
            ("GT / GTS", 2021, 2026, "Coupe", "Petrol", "7-Speed SSG", ["GT V8", "GTS"]),
            ("Artura", 2023, 2026, "Coupe / Convertible", "Plug-in Hybrid", "8-Speed SSG", ["Coupe", "Spider"]),
            ("570S / 600LT", 2016, 2021, "Coupe / Spider", "Petrol", "7-Speed SSG", ["570S", "570S Spider", "600LT"]),
            ("720S / 750S / 765LT", 2018, 2026, "Coupe / Spider", "Petrol", "7-Speed SSG", ["720S", "720S Spider", "750S", "750S Spider", "765LT"]),
        ],
    },
    "Lexus": {
        "category": "Luxury",
        "logoUrl": "https://www.carlogos.org/car-logos/lexus-logo.png",
        "models": [
            ("ES", 2017, 2026, "Sedan", "Petrol Hybrid", "e-CVT", ["300h Exquisite", "300h Luxury"]),
            ("LS", 2018, 2025, "Sedan", "Petrol Hybrid", "Multi-Stage Hybrid", ["500h Luxury", "500h Nishijin", "500h Ultra Luxury"]),
            ("NX", 2017, 2026, "SUV", "Petrol Hybrid", "e-CVT", ["300h Luxury", "350h Exquisite", "350h Overtrail", "350h F-Sport"]),
            ("RX", 2017, 2026, "SUV", "Petrol Hybrid", "e-CVT / 6-Speed", ["450hL", "350h Luxury", "500h F-Sport+"]),
            ("LX", 2017, 2026, "SUV", "Diesel / Petrol", "10-Speed Automatic", ["450d", "570", "500d"]),
            ("LM", 2024, 2026, "MPV", "Petrol Hybrid", "e-CVT", ["350h 4-Seater Ultra Luxury", "350h 7-Seater VIP"]),
        ],
    },
    "Volvo": {
        "category": "Luxury",
        "logoUrl": "https://www.carlogos.org/car-logos/volvo-logo.png",
        "models": [
            ("XC40 / EX40 / C40 Recharge", 2018, 2026, "SUV", "Petrol / Electric", "8-Speed / EV", [
                "XC40 B4 Ultimate", "XC40 Recharge", "EX40", "C40 Recharge"
            ]),
            ("XC60", 2011, 2026, "SUV", "Diesel / Petrol Hybrid", "8-Speed Automatic", [
                "D5 Inscription", "B5 Inscription", "B5 Ultimate"
            ]),
            ("XC90", 2011, 2026, "SUV", "Diesel / Petrol Hybrid", "8-Speed Automatic", [
                "D5 Inscription", "T8 Excellence", "B6 Ultimate", "B5 Ultra"
            ]),
            ("S60 / S90", 2011, 2026, "Sedan", "Diesel / Petrol Hybrid", "8-Speed Automatic", [
                "S60 Inscription", "S90 D4 Inscription", "S90 B5 Ultimate"
            ]),
        ],
    },
    "MINI": {
        "category": "Luxury",
        "logoUrl": "https://www.carlogos.org/car-logos/mini-logo.png",
        "models": [
            ("Cooper 3-Door / 5-Door", 2012, 2026, "Hatchback", "Petrol / Diesel / Electric", "7-Speed DCT / EV", [
                "Cooper D", "Cooper S", "Cooper SE Electric", "JCW Hatch"
            ]),
            ("Cooper Convertible", 2016, 2026, "Convertible", "Petrol", "7-Speed DCT", [
                "Cooper S Convertible", "Seaside Edition"
            ]),
            ("Countryman", 2013, 2026, "SUV", "Petrol / Electric", "7-Speed DCT / EV", [
                "Cooper S", "Cooper S JCW Inspired", "Electric E"
            ]),
        ],
    },
    "Maruti Suzuki": {
        "category": "Mainstream",
        "logoUrl": "https://www.carlogos.org/car-logos/suzuki-logo.png",
        "models": [
            ("Alto 800 / Alto K10", 2011, 2026, "Hatchback", "Petrol / CNG", "Manual / AMT", ["Std", "LXi", "VXi", "VXi+", "VXi AGS", "LXi CNG"]),
            ("S-Presso", 2019, 2026, "Hatchback", "Petrol / CNG", "Manual / AMT", ["Std", "LXi", "VXi", "VXi+", "VXi AGS"]),
            ("Celerio", 2014, 2026, "Hatchback", "Petrol / CNG", "Manual / AMT", ["LXi", "VXi", "ZXi", "ZXi+", "ZXi+ AGS"]),
            ("WagonR", 2011, 2026, "Hatchback", "Petrol / CNG", "Manual / AMT", ["LXi", "VXi", "ZXi", "ZXi+", "ZXi+ AGS", "Tour H3"]),
            ("Ignis", 2017, 2026, "Hatchback", "Petrol", "Manual / AMT", ["Sigma", "Delta", "Zeta", "Alpha", "Alpha AMT"]),
            ("Swift", 2011, 2026, "Hatchback", "Petrol / Diesel / CNG", "Manual / AMT", ["LXi", "VXi", "VXi (O)", "ZXi", "ZXi+", "ZXi+ AGS", "VDi / ZDi"]),
            ("Dzire", 2011, 2026, "Sedan", "Petrol / Diesel / CNG", "Manual / AMT", ["LXi", "VXi", "ZXi", "ZXi+", "ZXi+ AGS", "VDi / ZDi"]),
            ("Baleno", 2015, 2026, "Hatchback", "Petrol / CNG", "Manual / AMT / CVT", ["Sigma", "Delta", "Zeta", "Alpha", "Alpha AMT", "RS"]),
            ("Fronx", 2023, 2026, "SUV", "Petrol / CNG", "Manual / AMT / AT", ["Sigma", "Delta", "Delta+", "Zeta 1.0 Turbo", "Alpha 1.0 Turbo AT"]),
            ("Brezza / Vitara Brezza", 2016, 2026, "SUV", "Petrol / Diesel / CNG", "Manual / AT", ["LXi", "VXi", "ZXi", "ZXi+", "ZXi+ AT", "ZDi+"]),
            ("Grand Vitara", 2022, 2026, "SUV", "Petrol / Hybrid / CNG", "Manual / AT / e-CVT", [
                "Sigma", "Delta", "Zeta", "Alpha", "Alpha AWD", "Zeta+ Strong Hybrid", "Alpha+ Strong Hybrid"
            ]),
            ("Ertiga", 2012, 2026, "MPV", "Petrol / Diesel / CNG", "Manual / AT", ["LXi", "VXi", "ZXi", "ZXi+", "ZXi+ AT", "VXi CNG"]),
            ("XL6", 2019, 2026, "MPV", "Petrol / CNG", "Manual / AT", ["Zeta", "Alpha", "Alpha+", "Alpha+ AT"]),
            ("Ciaz", 2014, 2025, "Sedan", "Petrol / Diesel", "Manual / AT", ["Sigma", "Delta", "Zeta", "Alpha", "S"]),
            ("Jimny", 2023, 2026, "SUV", "Petrol", "Manual / AT", ["Zeta 4WD", "Alpha 4WD", "Alpha AT"]),
            ("Invicto", 2023, 2026, "MPV", "Petrol Hybrid", "e-CVT", ["Zeta+", "Alpha+"]),
        ],
    },
    "Hyundai": {
        "category": "Mainstream",
        "logoUrl": "https://www.carlogos.org/car-logos/hyundai-logo.png",
        "models": [
            ("Santro / Eon / i10", 2011, 2022, "Hatchback", "Petrol / CNG", "Manual / AMT", ["Era", "Magna", "Sportz", "Asta"]),
            ("Grand i10 / Nios", 2013, 2026, "Hatchback", "Petrol / Diesel / CNG", "Manual / AMT", ["Era", "Magna", "Sportz", "Asta", "Corporate", "Turbo"]),
            ("i20 / i20 N Line", 2011, 2026, "Hatchback", "Petrol / Diesel", "Manual / iVT / DCT", [
                "Magna", "Sportz", "Asta", "Asta (O)", "N Line N6", "N Line N8 DCT"
            ]),
            ("Exter", 2023, 2026, "SUV", "Petrol / CNG", "Manual / AMT", ["EX", "S", "SX", "SX (O)", "SX (O) Connect", "Knight Edition"]),
            ("Aura / Xcent", 2014, 2026, "Sedan", "Petrol / Diesel / CNG", "Manual / AMT", ["E", "S", "SX", "SX (O)", "SX+ AMT"]),
            ("Venue / Venue N Line", 2019, 2026, "SUV", "Petrol / Diesel", "Manual / iMT / DCT", [
                "E", "S", "S+", "SX", "SX (O)", "N Line N6", "N Line N8 DCT"
            ]),
            ("Verna", 2011, 2026, "Sedan", "Petrol / Diesel", "Manual / IVT / DCT", [
                "EX", "S", "SX", "SX (O)", "SX Turbo", "SX (O) Turbo DCT"
            ]),
            ("Creta / Creta N Line / Electric", 2015, 2026, "SUV", "Petrol / Diesel / Electric", "Manual / IVT / AT / DCT / EV", [
                "E", "EX", "S", "S (O)", "SX", "SX Tech", "SX (O)", "Knight Edition",
                "N Line N8", "N Line N10 DCT", "Electric Executive", "Electric Excellence"
            ]),
            ("Alcazar", 2021, 2026, "SUV", "Petrol / Diesel", "Manual / AT / DCT", [
                "Executive", "Prestige", "Platinum", "Signature"
            ]),
            ("Tucson / Elantra / Santa Fe", 2011, 2026, "SUV / Sedan", "Petrol / Diesel", "Automatic", [
                "GL (O)", "Platinum", "Signature AWD", "SX (O) AT"
            ]),
            ("Ioniq 5 / Kona Electric", 2019, 2026, "SUV", "Electric", "Single-Speed EV", [
                "Kona Premium", "Ioniq 5 RWD 72.6 kWh"
            ]),
        ],
    },
    "Tata": {
        "category": "Mainstream",
        "logoUrl": "https://www.carlogos.org/car-logos/tata-logo.png",
        "models": [
            ("Tiago / Tiago EV", 2016, 2026, "Hatchback", "Petrol / CNG / Electric", "Manual / AMT / EV", [
                "XE", "XM", "XT", "XZ", "XZ+", "NRG", "EV XT MR", "EV XZ+ Tech LR"
            ]),
            ("Tigor / Tigor EV", 2017, 2026, "Sedan", "Petrol / CNG / Electric", "Manual / AMT / EV", [
                "XE", "XM", "XT", "XZ", "XZ+", "EV XZ+ Lux"
            ]),
            ("Punch / Punch EV", 2021, 2026, "SUV", "Petrol / CNG / Electric", "Manual / AMT / EV", [
                "Pure", "Adventure", "Accomplished", "Creative", "Kaziranga",
                "EV Smart", "EV Adventure", "EV Empowered+"
            ]),
            ("Altroz", 2020, 2026, "Hatchback", "Petrol / Diesel / CNG", "Manual / DCA", [
                "XE", "XM+", "XT", "XZ", "XZ+ LUX", "Racer R1", "Racer R3"
            ]),
            ("Nexon / Nexon EV", 2017, 2026, "SUV", "Petrol / Diesel / CNG / Electric", "Manual / AMT / DCA / EV", [
                "Smart", "Pure", "Creative", "Fearless", "Dark Edition",
                "EV Creative+", "EV Fearless+", "EV Empowered+ 45 kWh"
            ]),
            ("Curvv / Curvv EV", 2024, 2026, "Coupe SUV", "Petrol / Diesel / Electric", "Manual / DCA / EV", [
                "Smart", "Pure+", "Creative", "Accomplished+ A", "EV Accomplished", "EV Empowered+ A"
            ]),
            ("Harrier", 2019, 2026, "SUV", "Diesel / Electric", "Manual / AT / EV", [
                "Smart", "Pure", "Adventure", "Fearless+", "Dark Edition", "Red Dark"
            ]),
            ("Safari", 2011, 2026, "SUV", "Diesel", "Manual / AT", [
                "Storme VX", "Smart", "Pure", "Adventure+", "Accomplished+", "Dark Edition"
            ]),
            ("Hexa / Nano / Zest", 2011, 2020, "MPV / Hatchback / Sedan", "Petrol / Diesel", "Manual / AMT / AT", [
                "Nano Twist / GenX XTA", "Zest XT", "Hexa XM / XT / XTA 4x4"
            ]),
        ],
    },
    "Mahindra": {
        "category": "Mainstream",
        "logoUrl": "https://cdn.simpleicons.org/mahindra/0F172A",
        "models": [
            ("Bolero / Bolero Neo", 2011, 2026, "SUV", "Diesel", "Manual", [
                "B4", "B6", "B6 Opt", "Neo N4", "Neo N8", "Neo N10 (O)", "Neo+ P10"
            ]),
            ("XUV300 / XUV 3XO", 2019, 2026, "SUV", "Petrol / Diesel", "Manual / AMT / AT", [
                "MX1", "MX2 Pro", "MX3", "AX5", "AX5 Luxury", "AX7", "AX7 Luxury"
            ]),
            ("XUV400", 2023, 2026, "SUV", "Electric", "Single-Speed EV", ["EC Pro", "EL Pro 39.4 kWh"]),
            ("Thar", 2011, 2026, "SUV", "Petrol / Diesel", "Manual / AT", [
                "CRDe 4x4", "AX Opt RWD", "LX RWD", "LX 4WD Hard Top", "Earth Edition"
            ]),
            ("Thar Roxx", 2024, 2026, "SUV", "Petrol / Diesel", "Manual / AT", [
                "MX1", "MX3", "MX5", "AX3 L", "AX5 L", "AX7 L 4WD"
            ]),
            ("Scorpio Classic / Scorpio-N", 2011, 2026, "SUV", "Petrol / Diesel", "Manual / AT", [
                "Classic S", "Classic S11", "Z2", "Z4", "Z6", "Z8 Select", "Z8", "Z8 L 4XPLOR"
            ]),
            ("XUV500", 2011, 2021, "SUV", "Petrol / Diesel", "Manual / AT", ["W5", "W7", "W9", "W11 (O)", "W11 AWD"]),
            ("XUV700", 2021, 2026, "SUV", "Petrol / Diesel", "Manual / AT", [
                "MX", "AX3", "AX5", "AX7", "AX7 Luxury Pack", "AX7 L AWD", "Blaze Edition"
            ]),
            ("BE 6 / XEV 9e", 2025, 2026, "Coupe SUV", "Electric", "Single-Speed EV", [
                "Pack One", "Pack Two", "Pack Three 79 kWh"
            ]),
        ],
    },
    "Toyota": {
        "category": "Mainstream",
        "logoUrl": "https://www.carlogos.org/car-logos/toyota-logo.png",
        "models": [
            ("Glanza", 2019, 2026, "Hatchback", "Petrol / CNG", "Manual / AMT", ["E", "S", "G", "V", "V AMT"]),
            ("Urban Cruiser / Taisor", 2020, 2026, "SUV", "Petrol / CNG", "Manual / AMT / AT", ["E", "S", "S+", "G Turbo", "V Turbo AT"]),
            ("Urban Cruiser Hyryder", 2022, 2026, "SUV", "Petrol / Hybrid / CNG", "Manual / AT / e-CVT", [
                "E", "S", "G", "V", "V AWD", "S e-Drive Hybrid", "V e-Drive Hybrid"
            ]),
            ("Innova / Innova Crysta", 2011, 2026, "MPV", "Petrol / Diesel", "Manual / AT", [
                "G", "GX", "VX", "ZX", "Leadership Edition"
            ]),
            ("Innova Hycross", 2022, 2026, "MPV", "Petrol / Hybrid", "e-CVT / CVT", [
                "GX", "GX (O)", "VX Strong Hybrid", "ZX", "ZX (O)"
            ]),
            ("Fortuner / Legender", 2011, 2026, "SUV", "Petrol / Diesel", "Manual / AT", [
                "4x2 MT", "4x2 AT", "4x4 MT", "4x4 AT", "Legender 4x2", "Legender 4x4", "GR-S 4x4"
            ]),
            ("Hilux", 2022, 2026, "Pickup", "Diesel", "Manual / AT", ["STD 4x4", "High 4x4 MT", "High 4x4 AT"]),
            ("Camry", 2011, 2026, "Sedan", "Petrol Hybrid", "e-CVT", ["Hybrid", "Elegance", "Sprint Edition"]),
            ("Vellfire", 2020, 2026, "MPV", "Petrol Hybrid", "e-CVT", ["Executive Lounge", "VIP Executive Lounge", "Hi"]),
            ("Land Cruiser (LC200 / LC300)", 2011, 2026, "SUV", "Diesel", "10-Speed Automatic", ["LC 200 VX", "LC 300 ZX", "GR-S"]),
            ("Corolla Altis / Etios", 2011, 2020, "Sedan / Hatchback", "Petrol / Diesel", "Manual / CVT", [
                "Etios G / V / VX", "Altis G / GL / VL CVT"
            ]),
        ],
    },
    "Kia": {
        "category": "Mainstream",
        "logoUrl": "https://www.carlogos.org/car-logos/kia-logo.png",
        "models": [
            ("Sonet", 2020, 2026, "SUV", "Petrol / Diesel", "Manual / iMT / DCT / AT", [
                "HTE", "HTK", "HTK+", "HTX", "HTX+", "GTX+", "X-Line"
            ]),
            ("Syros", 2025, 2026, "SUV", "Petrol / Diesel", "Manual / DCT / AT", [
                "HTK", "HTK+", "HTX", "HTX+", "HTX+ (O)"
            ]),
            ("Seltos", 2019, 2026, "SUV", "Petrol / Diesel", "Manual / iMT / IVT / DCT / AT", [
                "HTE", "HTK", "HTK+", "HTX", "HTX+", "GTX+", "X-Line"
            ]),
            ("Carens", 2022, 2026, "MPV", "Petrol / Diesel", "Manual / iMT / DCT / AT", [
                "Premium", "Prestige", "Prestige+", "Luxury", "Luxury+", "X-Line"
            ]),
            ("Carnival", 2020, 2026, "MPV", "Diesel", "8-Speed Automatic", [
                "Prestige", "Limousine", "Limousine Plus"
            ]),
            ("EV6 / EV9", 2022, 2026, "SUV", "Electric", "Single-Speed EV", [
                "EV6 GT Line RWD", "EV6 GT Line AWD", "EV9 GT-Line AWD"
            ]),
        ],
    },
    "Honda": {
        "category": "Mainstream",
        "logoUrl": "https://www.carlogos.org/car-logos/honda-logo.png",
        "models": [
            ("Amaze", 2013, 2026, "Sedan", "Petrol / Diesel", "Manual / CVT", ["E", "S", "V", "VX", "ZX"]),
            ("City / City e:HEV", 2011, 2026, "Sedan", "Petrol / Diesel / Hybrid", "Manual / CVT / e-CVT", [
                "SV", "V", "VX", "ZX", "e:HEV V", "e:HEV ZX"
            ]),
            ("Elevate", 2023, 2026, "SUV", "Petrol", "Manual / CVT", ["SV", "V", "VX", "ZX", "Apex / Black Edition"]),
            ("Jazz / WR-V / Brio", 2011, 2023, "Hatchback / Crossover", "Petrol / Diesel", "Manual / CVT", ["S", "V", "VX", "ZX"]),
            ("Civic / CR-V / Accord", 2011, 2021, "Sedan / SUV", "Petrol / Diesel / Hybrid", "Manual / CVT / AT", ["V", "VX", "ZX", "Hybrid"]),
        ],
    },
    "MG": {
        "category": "Mainstream",
        "logoUrl": "https://www.carlogos.org/car-logos/mg-logo.png",
        "models": [
            ("Hector / Hector Plus", 2019, 2026, "SUV", "Petrol / Diesel / Hybrid", "Manual / CVT / DCT", [
                "Style", "Shine Pro", "Select Pro", "Smart Pro", "Sharp Pro", "Savvy Pro", "Blackstorm"
            ]),
            ("Astor", 2021, 2026, "SUV", "Petrol", "Manual / CVT / AT", ["Sprint", "Shine", "Select", "Sharp Pro", "Savvy Pro"]),
            ("ZS EV", 2020, 2026, "SUV", "Electric", "Single-Speed EV", ["Executive", "Excite Pro", "Exclusive Plus", "Essence"]),
            ("Comet EV", 2023, 2026, "Hatchback", "Electric", "Single-Speed EV", ["Executive", "Excite", "Exclusive", "100-Year Edition"]),
            ("Windsor EV", 2024, 2026, "MPV / Crossover", "Electric", "Single-Speed EV", ["Excite", "Exclusive", "Essence"]),
            ("Gloster", 2020, 2026, "SUV", "Diesel", "8-Speed Automatic", ["Super", "Sharp", "Savvy 4x4", "Blackstorm"]),
        ],
    },
    "Skoda": {
        "category": "Mainstream",
        "logoUrl": "https://www.carlogos.org/car-logos/skoda-logo.png",
        "models": [
            ("Kylaq", 2025, 2026, "SUV", "Petrol", "Manual / AT", ["Classic", "Signature", "Signature+", "Prestige"]),
            ("Kushaq", 2021, 2026, "SUV", "Petrol", "Manual / AT / DSG", ["Classic", "Onyx", "Signature", "Monte Carlo", "Prestige"]),
            ("Slavia", 2022, 2026, "Sedan", "Petrol", "Manual / AT / DSG", ["Classic", "Signature", "Monte Carlo", "Prestige"]),
            ("Rapid", 2011, 2021, "Sedan", "Petrol / Diesel", "Manual / AT / DSG", ["Rider", "Ambition", "Onyx", "Style", "Monte Carlo"]),
            ("Octavia / Laura", 2011, 2023, "Sedan", "Petrol / Diesel", "Manual / DSG", ["Ambition", "Style", "L&K", "vRS 230 / 245"]),
            ("Superb", 2011, 2025, "Sedan", "Petrol / Diesel", "DSG Automatic", ["Sportline", "Laurin & Klement (L&K)"]),
            ("Kodiaq", 2017, 2026, "SUV", "Petrol / Diesel", "7-Speed DSG", ["Style", "Sportline", "Laurin & Klement (L&K)"]),
        ],
    },
    "Volkswagen": {
        "category": "Mainstream",
        "logoUrl": "https://www.carlogos.org/car-logos/volkswagen-logo.png",
        "models": [
            ("Polo", 2011, 2022, "Hatchback", "Petrol / Diesel", "Manual / AT / DSG", ["Trendline", "Comfortline", "Highline Plus", "GT TSI", "GTI"]),
            ("Vento / Ameo", 2011, 2021, "Sedan", "Petrol / Diesel", "Manual / AT / DSG", ["Trendline", "Comfortline", "Highline Plus", "GT Line"]),
            ("Virtus", 2022, 2026, "Sedan", "Petrol", "Manual / AT / DSG", ["Comfortline", "Highline", "Topline", "GT Line", "GT Plus DSG"]),
            ("Taigun", 2021, 2026, "SUV", "Petrol", "Manual / AT / DSG", ["Comfortline", "Highline", "Topline", "GT Line", "GT Plus Chrome / Sport"]),
            ("Tiguan / T-Roc / Passat", 2011, 2026, "SUV / Sedan", "Petrol / Diesel", "DSG Automatic", ["Comfortline", "Elegance", "Exclusive", "R-Line"]),
        ],
    },
    "Jeep": {
        "category": "Mainstream / Premium",
        "logoUrl": "https://www.carlogos.org/car-logos/jeep-logo.png",
        "models": [
            ("Compass", 2017, 2026, "SUV", "Petrol / Diesel", "Manual / AT / DCT", ["Sport", "Longitude", "Night Eagle", "Limited (O)", "Model S 4x4", "Trailhawk"]),
            ("Meridian", 2022, 2026, "SUV", "Diesel", "Manual / 9-Speed AT", ["Longitude", "Limited (O)", "Overland 4x4"]),
            ("Wrangler", 2016, 2026, "SUV", "Petrol / Diesel", "8-Speed Automatic", ["Unlimited", "Rubicon"]),
            ("Grand Cherokee", 2016, 2026, "SUV", "Petrol / Diesel", "8-Speed Automatic", ["Limited", "Summit", "SRT", "Signature Edition"]),
        ],
    },
    "Nissan": {
        "category": "Mainstream",
        "logoUrl": "https://www.carlogos.org/car-logos/nissan-logo.png",
        "models": [
            ("Magnite", 2020, 2026, "SUV", "Petrol", "Manual / AMT / CVT", ["Visia", "Acenta", "N-Connecta", "Tekna", "Tekna+"]),
            ("X-Trail", 2011, 2026, "SUV", "Petrol Hybrid", "CVT", ["4th Gen STD"]),
            ("Kicks / Terrano / Sunny / Micra", 2011, 2022, "SUV / Sedan / Hatchback", "Petrol / Diesel", "Manual / CVT", ["XL", "XV", "XV Premium"]),
        ],
    },
    "Renault": {
        "category": "Mainstream",
        "logoUrl": "https://www.carlogos.org/car-logos/renault-logo.png",
        "models": [
            ("Kwid", 2015, 2026, "Hatchback", "Petrol", "Manual / AMT", ["RXE", "RXL", "RXL (O)", "RXT", "Climber"]),
            ("Triber", 2019, 2026, "MPV", "Petrol", "Manual / AMT", ["RXE", "RXL", "RXT", "RXZ"]),
            ("Kiger", 2021, 2026, "SUV", "Petrol", "Manual / AMT / CVT", ["RXE", "RXL", "RXT (O)", "RXZ", "RXZ Turbo CVT"]),
            ("Duster / Captur", 2012, 2022, "SUV", "Petrol / Diesel", "Manual / AMT / CVT", ["RxE", "RxS", "RxZ", "RxZ AWD"]),
        ],
    },
    "BYD": {
        "category": "EV / Mainstream",
        "logoUrl": "https://cdn.simpleicons.org/byd/0F172A",
        "models": [
            ("Atto 3", 2022, 2026, "SUV", "Electric", "Single-Speed EV", ["Dynamic", "Premium", "Superior"]),
            ("Seal", 2024, 2026, "Sedan", "Electric", "Single-Speed EV", ["Dynamic", "Premium", "Performance AWD"]),
            ("e6 / eMAX 7", 2021, 2026, "MPV", "Electric", "Single-Speed EV", ["GL", "Premium 6/7-Seater", "Superior 6/7-Seater"]),
            ("Sealion 7", 2025, 2026, "SUV", "Electric", "Single-Speed EV", ["Premium RWD", "Performance AWD"]),
        ],
    },
    "Citroen": {
        "category": "Mainstream",
        "logoUrl": "https://www.carlogos.org/car-logos/citroen-logo.png",
        "models": [
            ("C3 / eC3", 2022, 2026, "Hatchback", "Petrol / Electric", "Manual / AT / EV", ["Live", "Feel", "Shine", "Shine Turbo AT"]),
            ("C3 Aircross", 2023, 2026, "SUV", "Petrol", "Manual / AT", ["You", "Plus", "Max"]),
            ("Basalt", 2024, 2026, "Coupe SUV", "Petrol", "Manual / AT", ["You", "Plus", "Max Turbo AT"]),
            ("C5 Aircross", 2021, 2026, "SUV", "Diesel", "8-Speed Automatic", ["Feel", "Shine"]),
        ],
    },
}


def generate_catalog():
    rows = []
    structured_brands = []
    brand_model_variant_map = {}

    for brand_name, info in CATALOG.items():
        structured_brands.append({
            "id": brand_name.lower().replace(" ", "-").replace("é", "e"),
            "name": brand_name,
            "category": info["category"],
            "logoUrl": info["logoUrl"],
        })
        brand_model_variant_map[brand_name] = {}

        for model_name, y_from, y_to, body, fuel, trans, variants in info["models"]:
            brand_model_variant_map[brand_name][model_name] = list(variants)
            years_active = f"{y_from}-{y_to}"
            for variant in variants:
                rows.append({
                    "Brand": brand_name,
                    "Category": info["category"],
                    "Model": model_name,
                    "Variant": variant,
                    "Years_Active": years_active,
                    "Year_From": y_from,
                    "Year_To": y_to,
                    "Body_Type": body,
                    "Fuel_Type": fuel,
                    "Transmission": trans,
                })

    # 1. CSV Export
    csv_path = DATA_DIR / "india-cars-2011-2026.csv"
    fieldnames = [
        "Brand", "Category", "Model", "Variant",
        "Years_Active", "Year_From", "Year_To",
        "Body_Type", "Fuel_Type", "Transmission"
    ]
    with csv_path.open("w", newline="", encoding="utf-8-sig") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)

    # 2. Excel (.xlsx) Export with 3 Formatted Sheets
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Catalog (2011-2026)"

    header_fill = PatternFill(start_color="0F172A", end_color="0F172A", fill_type="solid")
    header_font = Font(name="Calibri", size=11, bold=True, color="F59E0B")
    alt_fill = PatternFill(start_color="F8FAFC", end_color="F8FAFC", fill_type="solid")
    thin_border = Border(
        left=Side(style="thin", color="E2E8F0"),
        right=Side(style="thin", color="E2E8F0"),
        top=Side(style="thin", color="E2E8F0"),
        bottom=Side(style="thin", color="E2E8F0"),
    )

    ws.append(fieldnames)
    for col_idx in range(1, len(fieldnames) + 1):
        cell = ws.cell(row=1, column=col_idx)
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = Alignment(horizontal="left", vertical="center")
        cell.border = thin_border
    ws.row_dimensions[1].height = 24

    for r_idx, row in enumerate(rows, start=2):
        values = [row[k] for k in fieldnames]
        ws.append(values)
        for c_idx in range(1, len(fieldnames) + 1):
            c = ws.cell(row=r_idx, column=c_idx)
            c.font = Font(name="Calibri", size=10, bold=(c_idx in (1, 3)))
            c.border = thin_border
            if r_idx % 2 == 0:
                c.fill = alt_fill

    ws.freeze_panes = "A2"
    ws.auto_filter.ref = f"A1:{get_column_letter(len(fieldnames))}{len(rows) + 1}"

    col_widths = [18, 20, 28, 30, 14, 11, 11, 22, 26, 26]
    for idx, w in enumerate(col_widths, start=1):
        ws.column_dimensions[get_column_letter(idx)].width = w

    # Sheet 2: Brands Summary
    ws_brands = wb.create_sheet("Brands Summary")
    ws_brands.append(["Brand", "Category", "Total Models", "Total Variants"])
    for col_idx in range(1, 5):
        c = ws_brands.cell(row=1, column=col_idx)
        c.fill = header_fill
        c.font = header_font
        c.border = thin_border
    for brand_name, info in CATALOG.items():
        total_models = len(info["models"])
        total_variants = sum(len(m[6]) for m in info["models"])
        ws_brands.append([brand_name, info["category"], total_models, total_variants])
    ws_brands.freeze_panes = "A2"
    for idx, w in enumerate([20, 22, 15, 16], start=1):
        ws_brands.column_dimensions[get_column_letter(idx)].width = w

    # Sheet 3: Models Summary
    ws_models = wb.create_sheet("Models Summary")
    ws_models.append(["Brand", "Model", "Years Active", "Body Type", "Fuel Type", "Variants Count"])
    for col_idx in range(1, 7):
        c = ws_models.cell(row=1, column=col_idx)
        c.fill = header_fill
        c.font = header_font
        c.border = thin_border
    for brand_name, info in CATALOG.items():
        for model_name, y_from, y_to, body, fuel, _trans, variants in info["models"]:
            ws_models.append([brand_name, model_name, f"{y_from}-{y_to}", body, fuel, len(variants)])
    ws_models.freeze_panes = "A2"
    for idx, w in enumerate([20, 30, 14, 22, 26, 16], start=1):
        ws_models.column_dimensions[get_column_letter(idx)].width = w

    xlsx_path = DATA_DIR / "india-cars-2011-2026.xlsx"
    wb.save(xlsx_path)

    # 3. Backend JSON Catalog Export
    json_path = BACKEND_DATA_DIR / "india_car_catalog_2011_2026.json"
    json_payload = {
        "generatedWindow": "2011-2026",
        "totalBrands": len(structured_brands),
        "totalModels": sum(len(v["models"]) for v in CATALOG.values()),
        "totalVariants": len(rows),
        "brands": structured_brands,
        "catalog": brand_model_variant_map,
    }
    json_path.write_text(json.dumps(json_payload, indent=2, ensure_ascii=False), encoding="utf-8")

    print(
        f"Generated: {len(structured_brands)} brands, "
        f"{json_payload['totalModels']} models, {len(rows)} variants.\n"
        f"CSV:  {csv_path}\nXLSX: {xlsx_path}\nJSON: {json_path}"
    )


if __name__ == "__main__":
    generate_catalog()
