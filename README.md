# 💊 MediVault — Intelligent Medicine Inventory Management System

**MediVault** is a full-stack, data-driven medicine inventory management system designed for hospitals, pharmacies, and healthcare facilities.

It helps organizations manage medicine stock, monitor expiry dates, track suppliers and purchases, and identify inventory risks through real-time alerts and data-driven insights.

Built using **Python Flask, MongoDB, HTML, CSS, and JavaScript**, MediVault combines traditional inventory management with analytics-oriented features to support better stock planning and reduce medicine wastage.

---

## 🎯 Problem Statement

Healthcare facilities manage large numbers of medicines with different stock levels, expiry dates, suppliers, and procurement records.

Manual inventory management can lead to:

* ❌ Medicine expiry and wastage
* ❌ Unexpected stock shortages
* ❌ Overstocking
* ❌ Difficulty tracking suppliers
* ❌ Inefficient purchasing decisions
* ❌ Lack of historical inventory insights

**MediVault addresses these challenges by providing a centralized digital inventory system with automated monitoring and data-driven insights.**

---

## 🚀 Key Features

### 📦 Medicine Inventory Management

* Add new medicines
* Update medicine information
* Delete medicines
* Track available quantities
* Track medicine category and storage location
* Define minimum stock thresholds

### ⚠️ Smart Inventory Alerts

MediVault continuously monitors inventory and generates alerts for:

* 🔴 Expired medicines
* 🟠 Medicines approaching expiry
* 🟠 Low-stock medicines
* 🔴 Completely depleted stock

### 🏭 Supplier Management

Manage supplier information including:

* Supplier name
* Contact details
* Email
* Address
* Supplier rating
* Associated medicines

### 🧾 Purchase Management

Maintain procurement records including:

* Medicine purchased
* Supplier
* Quantity
* Cost per unit
* Total purchase cost
* Purchase status
* Purchase date

### 📊 Real-Time Dashboard

The dashboard provides an overview of the inventory through key performance indicators:

* Total medicines
* Low-stock medicines
* Expired medicines
* Medicines expiring soon
* Total inventory value
* Total suppliers
* Active alerts

---

## 📈 Data-Driven Enhancement

MediVault can be extended using historical medicine datasets to generate deeper inventory insights.

### Historical Data → Analytics → Better Decisions

```text
Historical Medicine Data
          ↓
     Data Processing
          ↓
     Data Analysis
          ↓
   Inventory Insights
          ↓
 Better Stock Decisions
```

Potential analytical capabilities include:

* 📈 Medicine demand trends
* 📊 Stock consumption analysis
* 💰 Inventory cost analysis
* 🏭 Supplier performance analysis
* 📦 Frequently purchased medicines
* ⚠️ High-risk inventory identification
* 🔮 Future demand prediction
* 🤖 Intelligent restocking recommendations

The historical dataset works alongside MongoDB rather than replacing it.

---

## 🏗️ System Architecture

```text
             ┌─────────────────────┐
             │      Frontend       │
             │ HTML / CSS / JS     │
             └──────────┬──────────┘
                        │
                        ▼
             ┌─────────────────────┐
             │     Flask API       │
             │     Backend         │
             └──────────┬──────────┘
                        │
             ┌──────────┴──────────┐
             │                     │
             ▼                     ▼
    ┌─────────────────┐    ┌─────────────────┐
    │    MongoDB      │    │ Historical Data │
    │                 │    │     / Dataset   │
    │ Medicines       │    │                 │
    │ Suppliers       │    │ Analytics / ML  │
    │ Purchases       │    │                 │
    └─────────────────┘    └─────────────────┘
```

---

## 🛠️ Technology Stack

| Layer              | Technology            |
| ------------------ | --------------------- |
| Frontend           | HTML, CSS, JavaScript |
| Backend            | Python, Flask         |
| Database           | MongoDB               |
| Data Analysis      | Python, Pandas        |
| Data Visualization | Matplotlib / Plotly   |
| API                | Flask REST API        |
| Version Control    | Git & GitHub          |

---

## 📁 Project Structure

```text
medivault/
│
├── app.py
├── requirements.txt
│
├── data/
│   └── medicine_history.csv
│
├── templates/
│   └── index.html
│
├── static/
│   ├── style.css
│   └── script.js
│
└── README.md
```

---

## 🔌 REST API

| Method | Endpoint                | Description                      |
| ------ | ----------------------- | -------------------------------- |
| GET    | `/api/dashboard`        | Dashboard statistics and alerts  |
| GET    | `/api/medicines`        | Retrieve all medicines           |
| POST   | `/api/medicines`        | Add a medicine                   |
| PUT    | `/api/medicines/<id>`   | Update medicine                  |
| DELETE | `/api/medicines/<id>`   | Delete medicine                  |
| GET    | `/api/suppliers`        | Retrieve suppliers               |
| POST   | `/api/suppliers`        | Add a supplier                   |
| GET    | `/api/purchase-history` | Retrieve purchase records        |
| POST   | `/api/purchase-history` | Add purchase record              |
| GET    | `/api/alerts`           | Retrieve active inventory alerts |

---

## ⚙️ Installation & Setup

### 1. Clone the repository

```bash
git clone https://github.com/Kavinesh2008/MedivaLut.git
cd MedivaLut
```

### 2. Install Python dependencies

```bash
pip install -r requirements.txt
```

### 3. Start MongoDB

Make sure your local MongoDB server is running.

MediVault uses:

```text
mongodb://localhost:27017/
```

### 4. Run the application

```bash
python app.py
```

### 5. Open the application

Visit:

```text
http://localhost:5000
```

---

## 🔐 Database

MediVault uses **MongoDB** for persistent application data.

### Database

```text
medivault
```

### Collections

```text
medivault
├── medicines
├── suppliers
└── purchases
```

MongoDB provides flexible document-based storage suitable for managing changing medicine, supplier, and procurement information.

---

## 🌱 SDG Alignment

### SDG 3 — Good Health and Well-being

MediVault contributes to **UN Sustainable Development Goal 3** by supporting better healthcare inventory management.

The system aims to:

* Reduce medicine wastage
* Prevent stock shortages
* Improve inventory visibility
* Support timely procurement
* Improve healthcare resource management

---

## 🔮 Future Enhancements

Planned improvements include:

* 🤖 Machine Learning-based demand prediction
* 📦 Automated restocking recommendations
* 📈 Advanced inventory analytics
* 📊 Interactive historical trend dashboards
* 🔔 Email/SMS inventory notifications
* 👥 Role-based authentication
* 📱 Mobile-responsive improvements
* ☁️ Cloud MongoDB deployment
* 📋 Automated inventory reports
* 🔍 Advanced medicine search and filtering

---

## 📌 Project Status

**Current Status:** Active Development 🚧

MediVault currently provides the core inventory management functionality using **Flask + MongoDB**.

The next development phase focuses on integrating historical medicine data and building **data-driven inventory insights and intelligent stock management features**.

---

## 👨‍💻 Author

**Kavinesh M**

Computer Science & Engineering,
Sri Eshwar College of Engineering

---

## ⭐ Support

If you find this project useful, consider giving the repository a ⭐ on GitHub.
