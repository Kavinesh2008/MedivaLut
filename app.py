import os
import csv
from threading import Lock
from functools import wraps

from flask import Flask, request, jsonify, render_template, session, redirect, url_for
from flask_cors import CORS
from pymongo import MongoClient
import uuid
from datetime import datetime, timedelta

app = Flask(__name__)
app.secret_key = os.environ.get('MEDIVAULT_SECRET_KEY', 'medivault-development-key')
CORS(app)

USERS = {
    'admin': {
        'username': os.environ.get('MEDIVAULT_ADMIN_USERNAME', os.environ.get('MEDIVAULT_USERNAME', 'admin')),
        'password': os.environ.get('MEDIVAULT_ADMIN_PASSWORD', os.environ.get('MEDIVAULT_PASSWORD', 'admin123')),
    },
    'staff': {
        'username': os.environ.get('MEDIVAULT_STAFF_USERNAME', 'staff'),
        'password': os.environ.get('MEDIVAULT_STAFF_PASSWORD', 'staff123'),
    },
}
ROLE_MODULES = {
    'admin': {'dashboard', 'medicines', 'purchases', 'suppliers', 'alerts'},
    'staff': {'dashboard', 'medicines', 'alerts'},
}


def login_required(view):
    @wraps(view)
    def wrapped_view(*args, **kwargs):
        if not session.get('logged_in'):
            return jsonify({'error': 'Authentication required'}), 401
        return view(*args, **kwargs)
    return wrapped_view


@app.before_request
def protect_api():
    if not request.path.startswith('/api/'):
        return None
    if not session.get('logged_in'):
        return jsonify({'error': 'Authentication required'}), 401

    role = session.get('role')
    path_parts = request.path.strip('/').split('/')
    module = path_parts[1] if len(path_parts) > 1 else ''
    if module == 'purchase-history':
        module = 'purchases'
    if module not in ROLE_MODULES.get(role, set()):
        return jsonify({'error': 'You do not have access to this module'}), 403
    if role == 'staff' and request.method != 'GET':
        return jsonify({'error': 'Staff access is read-only'}), 403
    return None

# MongoDB Setup
client = MongoClient("mongodb://localhost:27017/")
db = client["medivault"]
med_collection = db["medicines"]
sup_collection = db["suppliers"]
purchase_collection = db["purchases"]
sample_seed_lock = Lock()
SAMPLE_MEDICINE_IDS = {f'MED{i}' for i in range(501, 511)}
_samples_seeded = False


def seed_sample_medicines():
    """Insert missing sample medicines from data/datasets.csv without overwriting existing records."""
    global _samples_seeded
    with sample_seed_lock:
        if _samples_seeded:
            return 0
        existing_ids = set(
            med_collection.distinct('id', {'id': {'$in': list(SAMPLE_MEDICINE_IDS)}})
        )
        missing_ids = SAMPLE_MEDICINE_IDS - existing_ids
        if not missing_ids:
            _samples_seeded = True
            return 0

        dataset_path = os.path.join(os.path.dirname(__file__), 'data', 'datasets.csv')
        samples = []
        with open(dataset_path, newline='', encoding='utf-8-sig') as dataset_file:
            for row in csv.DictReader(dataset_file):
                if row.get('Medicine_ID') not in missing_ids:
                    continue
                samples.append({
                    'id': row['Medicine_ID'],
                    'name': row['Medicine_Name'],
                    'generic_name': row['Generic_Name'],
                    'category': row['Category'],
                    'dosage': row['Dosage'],
                    'manufacturer': row['Manufacturer'],
                    'batch_number': row['Batch_Number'],
                    'quantity': int(row['Stock_Quantity']),
                    'min_stock': int(row['Minimum_Stock']),
                    'expiry_date': row['Expiry_Date'],
                    'purchase_date': row['Purchase_Date'],
                    'cost_per_unit': float(row['Unit_Price']),
                    'supplier': row['Supplier'],
                    'location': row['Storage_Location'],
                    'status': row['Status'],
                })

        inserted_count = 0
        if samples:
            med_collection.insert_many(samples)
            inserted_count = len(samples)
        _samples_seeded = True
        return inserted_count


def get_all_medicines():
    seed_sample_medicines()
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
    if not session.get('logged_in'):
        return render_template('landing.html')
    return render_template(
        'index.html',
        logged_in=True,
        username=session.get('username'),
        role=session.get('role'),
        modules=ROLE_MODULES.get(session.get('role'), set()),
    )


@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'GET':
        if session.get('logged_in'):
            return redirect(url_for('home'))
        return render_template('index.html', logged_in=False)

    data = request.get_json(silent=True) or request.form
    for role, credentials in USERS.items():
        if data.get('username') == credentials['username'] and data.get('password') == credentials['password']:
            session.clear()
            session['logged_in'] = True
            session['username'] = credentials['username']
            session['role'] = role
            return redirect(url_for('home'))
    return render_template('index.html', logged_in=False, login_error='Invalid username or password.'), 401


@app.route('/logout', methods=['POST'])
def logout():
    session.clear()
    return redirect(url_for('home'))

def validate_medicine_payload(data):
    """Validate medicine create/update payloads and return a field->message error dict."""
    errors = {}
    if not isinstance(data, dict):
        return {'_form': 'Invalid medicine payload.'}

    name = str(data.get('name', '')).strip()
    if not name:
        errors['name'] = 'Medicine name is required.'

    category = str(data.get('category', '')).strip()
    if not category:
        errors['category'] = 'Please select a category.'

    raw_quantity = data.get('quantity')
    if isinstance(raw_quantity, bool) or raw_quantity is None or str(raw_quantity).strip() == '':
        errors['quantity'] = 'Quantity must be a non-negative number.'
    else:
        try:
            quantity = float(raw_quantity)
            if quantity < 0 or quantity != quantity or quantity == float('inf'):
                errors['quantity'] = 'Quantity must be a non-negative number.'
        except (TypeError, ValueError):
            errors['quantity'] = 'Quantity must be a non-negative number.'

    raw_cost = data.get('cost_per_unit')
    if isinstance(raw_cost, bool) or raw_cost is None or str(raw_cost).strip() == '':
        errors['cost_per_unit'] = 'Price must be a valid positive number.'
    else:
        try:
            cost = float(raw_cost)
            if cost <= 0 or cost != cost or cost == float('inf'):
                errors['cost_per_unit'] = 'Price must be a valid positive number.'
        except (TypeError, ValueError):
            errors['cost_per_unit'] = 'Price must be a valid positive number.'

    expiry_date = str(data.get('expiry_date', '')).strip()
    try:
        datetime.strptime(expiry_date, '%Y-%m-%d')
    except ValueError:
        errors['expiry_date'] = 'Please enter a valid expiry date.'

    return errors


# Medicines APIs
@app.route('/api/medicines', methods=['GET'])
@login_required
def get_medicines():
    return jsonify(get_all_medicines())

@app.route('/api/medicines', methods=['POST'])
@login_required
def add_medicine():
    data = request.get_json(silent=True) or {}
    errors = validate_medicine_payload(data)
    if errors:
        return jsonify({"error": "Validation failed", "fields": errors}), 400
    data['id'] = str(uuid.uuid4())[:8]
    med_collection.insert_one(data.copy())
    return jsonify({"success": True, "medicine": data}), 201

@app.route('/api/medicines/<med_id>', methods=['PUT'])
@login_required
def update_medicine(med_id):
    data = request.get_json(silent=True) or {}
    errors = validate_medicine_payload(data)
    if errors:
        return jsonify({"error": "Validation failed", "fields": errors}), 400
    result = med_collection.update_one({"id": med_id}, {"$set": data})
    if result.matched_count:
        return jsonify({"success": True})
    return jsonify({"error": "Medicine not found"}), 404

@app.route('/api/medicines/<med_id>', methods=['DELETE'])
@login_required
def delete_medicine(med_id):
    med_collection.delete_one({"id": med_id})
    return jsonify({"success": True})

# Suppliers APIs
@app.route('/api/suppliers', methods=['GET'])
@login_required
def get_suppliers():
    return jsonify(list(sup_collection.find({}, {"_id": 0})))

@app.route('/api/suppliers', methods=['POST'])
@login_required
def add_supplier():
    data = request.json
    data['id'] = str(uuid.uuid4())[:8]
    sup_collection.insert_one(data)
    return jsonify({"success": True}), 201

@app.route('/api/suppliers/<sup_id>', methods=['PUT'])
@login_required
def update_supplier(sup_id):
    data = request.json
    result = sup_collection.update_one({"id": sup_id}, {"$set": data})
    if result.matched_count:
        return jsonify({"success": True})
    return jsonify({"error": "Supplier not found"}), 404

@app.route('/api/suppliers/<sup_id>', methods=['DELETE'])
@login_required
def delete_supplier(sup_id):
    result = sup_collection.delete_one({"id": sup_id})
    if result.deleted_count:
        return jsonify({"success": True})
    return jsonify({"error": "Supplier not found"}), 404

# Purchase APIs
@app.route('/api/purchases', methods=['GET'])
@app.route('/api/purchase-history', methods=['GET'])
@login_required
def get_purchases():
    return jsonify(list(purchase_collection.find({}, {"_id": 0})))

@app.route('/api/purchases', methods=['POST'])
@app.route('/api/purchase-history', methods=['POST'])
@login_required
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
@login_required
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
@login_required
def alerts():
    return jsonify(get_alerts())

if __name__ == '__main__':
    app.run(debug=True)
