# MediVault — Digital Medicine Inventory System

A full-stack web application for managing hospital/pharmacy medicine inventory.
Built with **Python Flask** (backend) and **HTML/CSS/JavaScript** (frontend).

## Features
- 📦 **Medicine Stock Tracking** — Add, edit, delete medicines with quantity, location, category
- ⚠ **Expiry Alerts** — Critical/warning alerts for expired and soon-to-expire medicines
- 📉 **Low Stock Alerts** — Automatic alerts when stock falls below minimum threshold
- 🏭 **Supplier Management** — Track suppliers with contact info and ratings
- 🧾 **Purchase History** — Log and view all procurement records
- 📊 **Dashboard** — Real-time overview with KPIs and inventory value

## SDG Alignment
**SDG 3 — Good Health and Well-being**

## Project Structure
```
medivault/
├── app.py              # Flask backend with REST API
├── requirements.txt    # Python dependencies
├── templates/
│   └── index.html      # Frontend (HTML + CSS + JS)
└── README.md
```

## Setup & Run

### 1. Install dependencies
```bash
pip install -r requirements.txt
```

### 2. Run the Flask server
```bash
python app.py
```

### 3. Open in browser
```
http://localhost:5000
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/dashboard | Dashboard stats & alerts |
| GET | /api/medicines | All medicines |
| POST | /api/medicines | Add medicine |
| PUT | /api/medicines/<id> | Update medicine |
| DELETE | /api/medicines/<id> | Delete medicine |
| GET | /api/suppliers | All suppliers |
| POST | /api/suppliers | Add supplier |
| GET | /api/purchase-history | All purchases |
| POST | /api/purchase-history | Add purchase |
| GET | /api/alerts | All active alerts |
