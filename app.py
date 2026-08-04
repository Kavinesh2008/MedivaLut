from flask import Flask, request, jsonify, render_template
from flask_cors import CORS
from pymongo import MongoClient
import uuid
from datetime import datetime, timedelta

app = Flask(__name__)
CORS(app)

# MongoDB Setup
client = MongoClient("mongodb://localhost:27017/")
db = client["medivault"]
med_collection = db["medicines"]
sup_collection = db["suppliers"]
purchase_collection = db["purchases"]

def get_all_medicines():
    return list(med_collection.find({}, {"_id": 0}))

def get_alerts():
    medicines = get_all_medicines()
    alerts_list = []
    today = datetime.now().date()
    today_str = datetime.now().strftime('%Y-%m-%d')

    for m in medicines:
        qty = int(m.get('quantity', 0))
        min_stock = m.get('min_stock', 100)
        exp_date_str = m.get('expiry_date', '')

        # Expired
        if exp_date_str and exp_date_str < today_str:
            alerts_list.append({
                "type": "expired", "severity": "critical",
                "medicine": m.get('name'), "message": "EXPIRED", "id": m.get('id')
            })
        # Expiring soon
        elif exp_date_str:
            try:
                exp_date = datetime.strptime(exp_date_str, "%Y-%m-%d").date()
                days_left = (exp_date - today).days
                if 0 < days_left <= 30:
                    alerts_list.append({
                        "type": "expiry_soon", "severity": "warning",
                        "medicine": m.get('name'), "message": f"Expires in {days_left} days", "id": m.get('id')
                    })
            except: pass
        # Low stock
        if qty < min_stock:
            alerts_list.append({
                "type": "low_stock", "severity": "warning" if qty > 0 else "critical",
                "medicine": m.get('name'), "message": f"Low stock: {qty} remaining", "id": m.get('id')
            })

    return alerts_list

@app.route('/')
def home():
    return render_template('index.html')

# Medicines APIs
@app.route('/api/medicines', methods=['GET'])
def get_medicines():
    return jsonify(get_all_medicines())

@app.route('/api/medicines', methods=['POST'])
def add_medicine():
    data = request.json
    data['id'] = str(uuid.uuid4())[:8]
    med_collection.insert_one(data)
    return jsonify({"success": True, "medicine": data}), 201

@app.route('/api/medicines/<med_id>', methods=['PUT'])
def update_medicine(med_id):
    data = request.json
    result = med_collection.update_one({"id": med_id}, {"$set": data})
    return jsonify({"success": True}) if result.matched_count else jsonify({"error": "Medicine not found"}), 404

@app.route('/api/medicines/<med_id>', methods=['DELETE'])
def delete_medicine(med_id):
    med_collection.delete_one({"id": med_id})
    return jsonify({"success": True})

# Suppliers APIs
@app.route('/api/suppliers', methods=['GET'])
def get_suppliers():
    return jsonify(list(sup_collection.find({}, {"_id": 0})))

@app.route('/api/suppliers', methods=['POST'])
def add_supplier():
    data = request.json
    data['id'] = str(uuid.uuid4())[:8]
    sup_collection.insert_one(data)
    return jsonify({"success": True}), 201

# Purchase APIs
@app.route('/api/purchases', methods=['GET'])
@app.route('/api/purchase-history', methods=['GET'])
def get_purchases():
    return jsonify(list(purchase_collection.find({}, {"_id": 0})))

@app.route('/api/purchases', methods=['POST'])
@app.route('/api/purchase-history', methods=['POST'])
def add_purchase():
    data = request.json
    data['id'] = str(uuid.uuid4())[:8]
    data.setdefault('status', 'Pending')
    if 'total_cost' not in data and 'quantity' in data and 'cost_per_unit' in data:
        data['total_cost'] = data['quantity'] * data['cost_per_unit']
    data['created_at'] = data['updated_at'] = datetime.now()
    purchase_collection.insert_one(data)
    response_data = data.copy()
    response_data['created_at'] = response_data['updated_at'] = str(response_data['created_at'])
    return jsonify({"success": True, "purchase": response_data}), 201

# Dashboard
@app.route('/api/dashboard', methods=['GET'])
def dashboard():
    medicines = get_all_medicines()
    suppliers = list(sup_collection.find({}, {"_id": 0}))
    today = datetime.now().date()
    today_str = datetime.now().strftime('%Y-%m-%d')

    total_medicines = len(medicines)
    low_stock = sum(1 for m in medicines if int(m.get('quantity', 0)) < m.get('min_stock', 100))
    expired = sum(1 for m in medicines if m.get('expiry_date') and m.get('expiry_date') < today_str)
    expiring_soon = sum(1 for m in medicines if m.get('expiry_date') and 0 <= (datetime.strptime(m.get('expiry_date'), "%Y-%m-%d").date() - today).days <= 30)
    total_value = sum(int(m.get('quantity', 0)) * float(m.get('cost_per_unit', 0)) for m in medicines)

    return jsonify({
        "total_medicines": total_medicines,
        "low_stock": low_stock,
        "expired": expired,
        "expiring_soon": expiring_soon,
        "total_value": round(total_value, 2),
        "total_suppliers": len(suppliers),
        "alerts": get_alerts()
    })

# Alerts
@app.route('/api/alerts', methods=['GET'])
def alerts():
    return jsonify(get_alerts())

if __name__ == '__main__':
    app.run(debug=True)
