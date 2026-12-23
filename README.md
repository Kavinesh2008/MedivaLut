# 💊 MediVault
### Intelligent Healthcare Inventory Management System

![MediVault Banner](https://capsule-render.vercel.app/api?type=waving&height=250&color=0:061B2C,35:0F766E,70:14B8A6,100:99F6E4&text=MEDIVAULT&fontSize=68&fontColor=FFFFFF&fontAlignY=38&desc=Smarter%20Medicine.%20Safer%20Inventory.&descSize=20&descAlignY=60&animation=fadeIn)

![Typing SVG](https://readme-typing-svg.demolab.com?font=JetBrains+Mono&weight=600&size=19&duration=2800&pause=900&color=2DD4BF&center=true&vCenter=true&width=750&lines=Smarter+Medicine.+Safer+Inventory.;Monitor+Stock.+Prevent+Expiry.;Transform+Inventory+Data+Into+Insights.;Building+Intelligence+For+Healthcare.)

<p align="center">

![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-000000?style=for-the-badge&logo=flask&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![Pandas](https://img.shields.io/badge/Pandas-150458?style=flat-square&logo=pandas&logoColor=white)
![REST API](https://img.shields.io/badge/REST_API-009688?style=flat-square)
![GitHub](https://img.shields.io/badge/GitHub-181717?style=flat-square&logo=github&logoColor=white)

</p>

<p align="center">

**📦 INVENTORY MANAGEMENT · ⚠️ EXPIRY MONITORING · 📊 DATA ANALYTICS · 🤖 INTELLIGENCE**

</p>

---

## 🌿 About MediVault

**MediVault** is a full-stack, data-driven medicine inventory management system designed to modernize how healthcare facilities monitor, organize, and manage pharmaceutical resources.

Traditional inventory management often relies on disconnected records and manual monitoring. MediVault brings essential inventory operations into one centralized platform, providing better visibility into medicine availability, expiry dates, suppliers, and procurement activities.

Built using **Python Flask, MongoDB, HTML, CSS, and JavaScript**, MediVault combines traditional inventory management with an analytics-oriented approach to support smarter healthcare resource management.

> **Our Vision:** Move beyond simply tracking medicines. Build an intelligent inventory ecosystem that helps healthcare facilities make better, data-driven decisions.

## 🎯 The Problem We're Solving

Healthcare facilities manage large numbers of medicines, each with different stock quantities, expiry dates, suppliers, and procurement requirements.

Without effective monitoring, they can experience:

| Challenge | Impact |
|---|---|
| 🔴 Medicine expiry | Financial loss and medicine wastage |
| 📉 Stock shortages | Disruption to medicine availability |
| 📦 Overstocking | Unnecessary inventory expenses |
| 🏭 Supplier tracking | Inefficient procurement |
| 🧾 Purchase records | Limited purchasing visibility |
| 📊 Historical analysis | Difficult inventory planning |

### 💡 The MediVault Solution

A centralized inventory management platform that connects medicine records, supplier information, purchase history, and inventory alerts.

**Reduce Wastage. Improve Availability. Make Inventory Smarter.**

---

## 🚀 Core Features

### 📦 01. Medicine Inventory Management

- Add, update, and delete medicine records.
- Maintain medicine names and categories.
- Track available stock quantities.
- Manage medicine storage locations.
- Configure minimum stock thresholds.
- Maintain medicine expiry information.

### ⚠️ 02. Smart Inventory Alerts

MediVault monitors inventory conditions and identifies potential risks.

| Alert | Description |
|---|---|
| 🔴 Expired | Medicines past their expiry date |
| 🟠 Expiring Soon | Medicines approaching expiry |
| 🟠 Low Stock | Stock below the configured threshold |
| 🔴 Out of Stock | Medicines with zero available quantity |

### 🏭 03. Supplier Management

- Maintain supplier names and contact details.
- Manage supplier email addresses and locations.
- Record supplier ratings.
- Associate suppliers with medicines.
- Organize supplier information centrally.

### 🧾 04. Purchase Management

- Record medicine purchases.
- Associate purchases with suppliers.
- Track purchased quantities.
- Maintain unit purchase costs.
- Calculate total purchase expenses.
- Record purchase dates and statuses.

### 📊 05. Inventory Dashboard

A centralized dashboard offering an overview of inventory performance.

| KPI | Purpose |
|---|---|
| Total Medicines | Overall medicine records |
| Low Stock | Medicines requiring replenishment |
| Expired Medicines | Expired inventory records |
| Expiring Soon | Upcoming expiry risks |
| Inventory Value | Estimated inventory valuation |
| Total Suppliers | Registered suppliers |
| Active Alerts | Current inventory warnings |

---

## 🖥️ Application Preview

Add actual screenshots from your running application here.

| Dashboard | Medicine Inventory |
|---|---|
| ![Dashboard](docs/assets/dashboard.png) | ![Medicines](docs/assets/medicines.png) |
| **Supplier Management** | **Purchase Management** |
| ![Suppliers](docs/assets/suppliers.png) | ![Purchases](docs/assets/purchases.png) |

*Create the `docs/assets/` directory and add your actual screenshots using these filenames.*

---

## 🧠 Beyond Inventory — Data-Driven Intelligence

MediVault is designed to evolve beyond traditional inventory management through historical medicine datasets and analytical processing.

Historical information can help identify patterns in medicine consumption, purchasing behavior, supplier performance, and inventory costs.

### 📈 Analytics Pipeline

```mermaid
flowchart TD
    A["Historical Medicine Dataset"] --> B["Data Collection"]
    B --> C["Data Cleaning"]
    C --> D["Exploratory Data Analysis"]
    D --> E["Inventory Analytics"]
    E --> F["Demand Trends"]
    E --> G["Cost Analysis"]
    E --> H["Inventory Risk Analysis"]
    F --> I["Intelligent Recommendations"]
    G --> I
    H --> I
    I --> J["Better Stock Decisions"]

    style A fill:#0F766E,color:#fff
    style E fill:#0D9488,color:#fff
    style I fill:#115E59,color:#fff
    style J fill:#064E3B,color:#fff
```

### 🔍 Potential Analytical Capabilities

| Capability | Expected Insight |
|---|---|
| 📈 Demand Analysis | Medicine consumption trends |
| 📦 Stock Analysis | Frequently consumed medicines |
| 💰 Cost Analysis | Inventory expenditure |
| 🏭 Supplier Analysis | Supplier performance |
| ⚠️ Risk Analysis | High-risk inventory identification |
| 🔮 Demand Forecasting | Future medicine requirements |
| 🤖 Restocking Intelligence | Replenishment recommendations |

**Note:** These advanced analytical capabilities are planned enhancements, not claims of already implemented machine learning functionality.

### Data Storage Strategy

MongoDB serves as the primary operational database. Historical datasets can be processed separately using Python and Pandas.

This allows operational inventory management and analytical processing to complement each other.

---

## 🏗️ System Architecture

MediVault follows a modular architecture separating the frontend, backend, database, and analytical processing.

```mermaid
flowchart TB
    U["👤 Inventory Manager"]

    subgraph FE["FRONTEND"]
        A["HTML"]
        B["CSS"]
        C["JavaScript"]
        D["Dashboard & Interface"]
    end

    subgraph BE["BACKEND"]
        E["Python Flask"]
        F["REST API"]
        G["Inventory Processing"]
        H["Alert Processing"]
    end

    subgraph DB["DATABASE"]
        I[("MongoDB")]
        J["Medicines"]
        K["Suppliers"]
        L["Purchases"]
    end

    subgraph AN["ANALYTICS"]
        M["Historical Dataset"]
        N["Python / Pandas"]
        O["Inventory Insights"]
    end

    U --> D
    A --> D
    B --> D
    C --> D
    D <--> E
    E --> F
    F --> G
    G --> H
    G <--> I
    I --> J
    I --> K
    I --> L
    M --> N
    N --> O
    O -.-> D

    style FE fill:#CCFBF1,stroke:#0F766E,color:#134E4A
    style BE fill:#DBEAFE,stroke:#2563EB,color:#1E3A8A
    style DB fill:#E2E8F0,stroke:#475569,color:#1E293B
    style AN fill:#FEF3C7,stroke:#D97706,color:#78350F
```

### Architecture Responsibilities

| Layer | Technology | Responsibility |
|---|---|---|
| Frontend | HTML, CSS, JavaScript | User interaction |
| Backend | Python Flask | Application logic |
| API | Flask REST API | Frontend-backend communication |
| Database | MongoDB | Persistent data storage |
| Analytics | Python, Pandas | Historical data processing |

---

## 🔌 REST API Reference

### Dashboard

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/dashboard` | Dashboard statistics and alerts |

### Medicine Management

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/medicines` | Retrieve medicines |
| POST | `/api/medicines` | Add a medicine |
| PUT | `/api/medicines/<id>` | Update medicine |
| DELETE | `/api/medicines/<id>` | Delete medicine |

### Supplier Management

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/suppliers` | Retrieve suppliers |
| POST | `/api/suppliers` | Add a supplier |

### Purchase Management

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/purchase-history` | Retrieve purchase records |
| POST | `/api/purchase-history` | Add purchase record |

### Inventory Alerts

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/alerts` | Retrieve active inventory alerts |

---

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| ![Python](https://skillicons.dev/icons?i=python) Python | Backend and data processing |
| ![Flask](https://skillicons.dev/icons?i=flask) Flask | Backend framework |
| ![MongoDB](https://skillicons.dev/icons?i=mongodb) MongoDB | NoSQL database |
| ![HTML](https://skillicons.dev/icons?i=html) HTML5 | Frontend structure |
| ![CSS](https://skillicons.dev/icons?i=css) CSS3 | Interface styling |
| ![JavaScript](https://skillicons.dev/icons?i=javascript) JavaScript | Frontend functionality |
| ![Pandas](https://skillicons.dev/icons?i=pandas) Pandas | Historical data analysis |
| ![Git](https://skillicons.dev/icons?i=git) Git & GitHub | Version control |

---

## 📁 Project Structure

```text
MediVault/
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
├── docs/
│   └── assets/
│       ├── dashboard.png
│       ├── medicines.png
│       ├── suppliers.png
│       └── purchases.png
│
└── README.md
```

---

## ⚙️ Getting Started

### Prerequisites

- Python 3.x
- MongoDB Community Server
- Git
- Modern web browser

### 1. Clone the repository

```bash
git clone https://github.com/Kavinesh2008/MedivaLut.git
cd MedivaLut
```

### 2. Install dependencies

```bash
pip install -r requirements.txt
```

### 3. Start MongoDB

Ensure that your local MongoDB server is running.

Default connection string:

```text
mongodb://localhost:27017/
```

### 4. Run the application

```bash
python app.py
```

### 5. Access MediVault

```text
http://localhost:5000
```

---

## 🗄️ Database Design

**Database:** `medivault`

```text
medivault
│
├── medicines
├── suppliers
└── purchases
```

| Collection | Information |
|---|---|
| `medicines` | Medicine details, stock, categories, expiry dates and thresholds |
| `suppliers` | Supplier details, contacts and ratings |
| `purchases` | Procurement records, quantities, costs and dates |

MongoDB provides flexible document-based storage suitable for managing medicine, supplier, and procurement information.

---

## 🌍 Social Impact — UN Sustainable Development Goals

### SDG 3 — Good Health and Well-being

![SDG 3](https://sdgs.un.org/sites/default/files/goals/E_SDG_Icons-03.jpg)

MediVault aligns with **United Nations Sustainable Development Goal 3** by supporting more efficient healthcare inventory management.

The project aims to:

- Reduce medicine wastage.
- Support better medicine availability.
- Identify stock shortages earlier.
- Improve procurement visibility.
- Encourage efficient healthcare resource management.

---

## 🗺️ Project Roadmap

- [x] Core medicine inventory management
- [x] Medicine CRUD operations
- [x] Supplier management
- [x] Purchase record management
- [x] Inventory monitoring and alerts
- [x] Dashboard statistics
- [ ] Historical dataset integration
- [ ] Advanced inventory analytics
- [ ] Medicine demand forecasting
- [ ] Intelligent restocking recommendations
- [ ] Interactive analytics dashboard
- [ ] Email/SMS notifications
- [ ] Role-based authentication
- [ ] Cloud MongoDB deployment
- [ ] Automated inventory reports

---

## 🔮 Future Vision

The next development phase focuses on transforming MediVault into an intelligent inventory decision-support platform.

The long-term vision includes answering questions such as:

- Which medicines are likely to experience increased demand?
- Which medicines are at a higher risk of expiry?
- When should inventory be replenished?
- Which suppliers provide better procurement performance?
- How can unnecessary purchasing and medicine wastage be reduced?

**The goal is not just to store inventory data, but to extract meaningful intelligence from it.**

---

## 👨‍💻 Developed By

### Kavinesh M

**Computer Science & Engineering**  
Sri Eshwar College of Engineering

Building practical software solutions through programming, data analytics, and intelligent systems.

[![GitHub](https://img.shields.io/badge/GitHub-Kavinesh2008-181717?style=for-the-badge&logo=github)](https://github.com/Kavinesh2008)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Connect-0A66C2?style=for-the-badge&logo=linkedin)](https://www.linkedin.com/in/kavinesh-m-593ab7380/)
[![Portfolio](https://img.shields.io/badge/Portfolio-Explore-0F766E?style=for-the-badge&logo=vercel)](https://my-portfolio-dun-iota-45.vercel.app/)

---

![Footer](https://capsule-render.vercel.app/api?type=waving&height=150&color=0:061B2C,50:0F766E,100:14B8A6&section=footer)

<p align="center">

**💊 MediVault — Making Healthcare Inventory Smarter, One Record at a Time.**

⭐ If you find this project interesting, consider giving the repository a star!

</p>
