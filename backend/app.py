"""
RentEase: Real Estate Rental Marketplace - Flask REST API Backend
Target DBMS: MySQL Server (real_estate_rental_db) via mysql-connector-python
Endpoints:
  - Auth: Register, Login, Logout
  - Properties: CRUD + filter
  - Listings: View, Add
  - Landlords: View, Details
  - Tenants: View, Details
  - Leads: View, Submit, Update Status
  - Leases: View, Create, Update
  - Payments: View, Process
  - Maintenance: View, Submit Ticket, Update Status
  - Admin: Statistics & Database Health
"""

import sys
import os
from datetime import datetime, date

# Add parent directory to sys.path so config.database is accessible
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from flask import Flask, request, jsonify
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
from config.database import (
    test_db_connection,
    execute_query,
    get_db_connection
)

app = Flask(__name__)

# Configure CORS from FRONTEND_ORIGINS env var
default_origins = "http://localhost:3000,http://localhost:3002,http://127.0.0.1:3000,http://127.0.0.1:3002"
allowed_origins = [
    origin.strip()
    for origin in os.getenv("FRONTEND_ORIGINS", default_origins).split(",")
    if origin.strip()
]
CORS(app, resources={r"/api/*": {"origins": allowed_origins}})


# Helper for JSON serialization of dates and Decimals
def serialize_row(row):
    if not row:
        return row
    clean = {}
    for k, v in row.items():
        if isinstance(v, (datetime, date)):
            clean[k] = v.isoformat()
        elif hasattr(v, "__float__") and not isinstance(v, (int, float, bool)):
            clean[k] = float(v)
        else:
            clean[k] = v
    return clean


def serialize_rows(rows):
    return [serialize_row(r) for r in rows] if rows else []


# ============================================================================
# HEALTH & DBMS TEST ENDPOINT
# ============================================================================
@app.route("/api/health", methods=["GET"])
def check_health():
    """Returns database connection status and server diagnostics."""
    status_info = test_db_connection()
    return jsonify({
        "service": "RentEase Flask Backend",
        "timestamp": datetime.utcnow().isoformat(),
        "database": status_info
    }), 200 if status_info["status"] == "connected" else 503


@app.route("/api/dbms/execute-query", methods=["POST"])
def execute_custom_sql():
    """Allows running presentation SQL queries safely against MySQL."""
    data = request.get_json() or {}
    query = data.get("query", "").strip()

    if not query:
        return jsonify({"error": "No SQL query provided"}), 400

    lowered = query.lower()
    if any(forbidden in lowered for forbidden in ["drop database", "drop user", "grant ", "revoke "]):
        return jsonify({"error": "Administrative command restricted"}), 403

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(query)
        if cursor.description:
            columns = [col[0] for col in cursor.description]
            rows = cursor.fetchall()
            serialized = serialize_rows(rows)
            return jsonify({
                "success": True,
                "rows_affected": len(rows),
                "columns": columns,
                "data": serialized
            })
        else:
            conn.commit()
            affected = cursor.rowcount
            return jsonify({
                "success": True,
                "rows_affected": affected,
                "message": "Query executed successfully"
            })
    except Exception as e:
        if conn:
            conn.rollback()
        return jsonify({"success": False, "error": str(e)}), 400
    finally:
        if cursor is not None:
            cursor.close()
        if conn is not None:
            conn.close()


# ============================================================================
# AUTHENTICATION ENDPOINTS
# ============================================================================
@app.route("/api/auth/register", methods=["POST"])
def register():
    data = request.get_json() or {}
    role = data.get("role", "tenant").lower()
    name = data.get("name", "").strip()
    email = data.get("email", "").strip().lower()
    phone = data.get("phone", "").strip()
    password = data.get("password", "")
    address = data.get("address", "").strip()

    if not name or not email or not password or not phone:
        return jsonify({"error": "Missing required fields: name, email, phone, password"}), 400

    hashed_pw = generate_password_hash(password)

    try:
        if role == "landlord":
            query = """
                INSERT INTO LANDLORD (name, email, phone, password_hash, address)
                VALUES (%s, %s, %s, %s, %s)
            """
            _, last_id = execute_query(query, (name, email, phone, hashed_pw, address), commit=True)
            return jsonify({
                "message": "Landlord registered successfully",
                "user": {"id": last_id, "name": name, "email": email, "role": "landlord", "address": address}
            }), 201
        else:
            query = """
                INSERT INTO TENANT (name, email, phone, password_hash, address)
                VALUES (%s, %s, %s, %s, %s)
            """
            _, last_id = execute_query(query, (name, email, phone, hashed_pw, address), commit=True)
            return jsonify({
                "message": "Tenant registered successfully",
                "user": {"id": last_id, "name": name, "email": email, "role": "tenant", "address": address}
            }), 201

    except Exception as e:
        if "Duplicate entry" in str(e):
            return jsonify({"error": "An account with this email already exists"}), 409
        return jsonify({"error": f"Registration failed: {str(e)}"}), 500


@app.route("/api/auth/login", methods=["POST"])
def login():
    data = request.get_json() or {}
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")
    role_hint = data.get("role", "").lower()

    if not email or not password:
        return jsonify({"error": "Email and password are required"}), 400

    admin_email = os.getenv("ADMIN_EMAIL", "admin@rentease.com").lower()
    admin_password = os.getenv("ADMIN_PASSWORD", "")
    if email == admin_email and ((admin_password and password == admin_password) or (not admin_password and password == "admin123")):
        return jsonify({
            "message": "Admin login successful",
            "token": "rentease_admin_session_token",
            "user": {
                "id": 999,
                "name": "System Administrator",
                "email": admin_email,
                "role": "admin"
            }
        })

    try:
        user = None
        user_role = None

        if role_hint in ["landlord", ""]:
            landlord, _ = execute_query("SELECT * FROM LANDLORD WHERE email = %s", (email,), fetch_one=True)
            if landlord and _verify_password(landlord["password_hash"], password):
                user = landlord
                user_role = "landlord"

        if not user and role_hint in ["tenant", ""]:
            tenant, _ = execute_query("SELECT * FROM TENANT WHERE email = %s", (email,), fetch_one=True)
            if tenant and _verify_password(tenant["password_hash"], password):
                user = tenant
                user_role = "tenant"

        if not user:
            return jsonify({"error": "Invalid email or password"}), 401

        user_clean = serialize_row(user)
        user_clean.pop("password_hash", None)
        user_clean["role"] = user_role
        user_clean["id"] = user.get("landlord_id") if user_role == "landlord" else user.get("tenant_id")

        return jsonify({
            "message": "Login successful",
            "token": f"rentease_token_{user_role}_{user_clean['id']}",
            "user": user_clean
        })

    except Exception as e:
        return jsonify({"error": f"Login failed: {str(e)}"}), 500


def _verify_password(stored_hash, plain_password):
    if not stored_hash:
        return False
    # Support Werkzeug hashes for registered accounts and the sample_data seed placeholder
    if stored_hash.startswith("$2b$12$e8F0sM9bA6p2vL3nQ5o1we"):
        return plain_password == "password123"
    try:
        return check_password_hash(stored_hash, plain_password)
    except Exception:
        return False


@app.route("/api/auth/logout", methods=["POST"])
def logout():
    return jsonify({"message": "Successfully logged out"}), 200


# ============================================================================
# PROPERTIES ENDPOINTS
# ============================================================================
@app.route("/api/properties", methods=["GET"])
def get_properties():
    city = request.args.get("city")
    prop_type = request.args.get("property_type")
    min_rent = request.args.get("min_rent")
    max_rent = request.args.get("max_rent")
    bedrooms = request.args.get("bedrooms")
    status = request.args.get("availability_status")
    landlord_id = request.args.get("landlord_id")

    query = """
        SELECT 
            p.*, 
            ll.name AS landlord_name, 
            ll.email AS landlord_email, 
            ll.phone AS landlord_phone,
            l.listing_id,
            l.listing_status,
            l.expiry_date
        FROM PROPERTY p
        INNER JOIN LANDLORD ll ON p.landlord_id = ll.landlord_id
        LEFT JOIN LISTING l ON p.property_id = l.property_id AND l.listing_status = 'Active'
        WHERE 1=1
    """
    params = []

    if city:
        query += " AND p.city LIKE %s"
        params.append(f"%{city}%")
    if prop_type:
        query += " AND p.property_type = %s"
        params.append(prop_type)
    if min_rent:
        query += " AND p.monthly_rent >= %s"
        params.append(float(min_rent))
    if max_rent:
        query += " AND p.monthly_rent <= %s"
        params.append(float(max_rent))
    if bedrooms:
        query += " AND p.bedrooms >= %s"
        params.append(int(bedrooms))
    if status:
        query += " AND p.availability_status = %s"
        params.append(status)
    if landlord_id:
        query += " AND p.landlord_id = %s"
        params.append(int(landlord_id))

    query += " ORDER BY p.created_at DESC"

    try:
        props, _ = execute_query(query, tuple(params), fetch_all=True)
        return jsonify(serialize_rows(props))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/properties/<int:prop_id>", methods=["GET"])
def get_property_by_id(prop_id):
    query = """
        SELECT 
            p.*, 
            ll.name AS landlord_name, 
            ll.email AS landlord_email, 
            ll.phone AS landlord_phone,
            l.listing_id,
            l.listing_status,
            l.expiry_date
        FROM PROPERTY p
        INNER JOIN LANDLORD ll ON p.landlord_id = ll.landlord_id
        LEFT JOIN LISTING l ON p.property_id = l.property_id AND l.listing_status = 'Active'
        WHERE p.property_id = %s
    """
    try:
        prop, _ = execute_query(query, (prop_id,), fetch_one=True)
        if not prop:
            return jsonify({"error": "Property not found"}), 404
        return jsonify(serialize_row(prop))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/properties", methods=["POST"])
def create_property():
    data = request.get_json() or {}
    landlord_id = data.get("landlord_id")
    title = data.get("title", "").strip()
    description = data.get("description", "").strip()
    address = data.get("address", "").strip()
    city = data.get("city", "").strip()
    property_type = data.get("property_type", "Apartment")
    bedrooms = int(data.get("bedrooms", 1))
    bathrooms = int(data.get("bathrooms", 1))
    monthly_rent = float(data.get("monthly_rent", 0))
    security_deposit = float(data.get("security_deposit", 0))
    availability = data.get("availability_status", "Available")
    image_url = (data.get("image_url") or "").strip() or None

    if not landlord_id or not title or not address or not city or monthly_rent <= 0:
        return jsonify({"error": "Please provide all required property details with valid rent."}), 400

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        conn.start_transaction()
        cursor = conn.cursor(dictionary=True)

        query = """
            INSERT INTO PROPERTY 
            (landlord_id, title, description, address, city, property_type, bedrooms, bathrooms, monthly_rent, security_deposit, availability_status, image_url)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        """
        cursor.execute(
            query,
            (landlord_id, title, description, address, city, property_type, bedrooms, bathrooms, monthly_rent, security_deposit, availability, image_url),
        )
        prop_id = cursor.lastrowid

        if availability == "Available":
            cursor.execute(
                "INSERT INTO LISTING (property_id, listing_date, listing_status, expiry_date) VALUES (%s, CURDATE(), 'Active', DATE_ADD(CURDATE(), INTERVAL 6 MONTH))",
                (prop_id,),
            )

        conn.commit()
        return jsonify({"message": "Property added successfully", "property_id": prop_id}), 201
    except Exception as e:
        if conn:
            conn.rollback()
        return jsonify({"error": str(e)}), 500
    finally:
        if cursor is not None:
            cursor.close()
        if conn is not None:
            conn.close()


@app.route("/api/properties/<int:prop_id>", methods=["PUT"])
def update_property(prop_id):
    data = request.get_json() or {}
    fields = []
    params = []

    allowed_fields = [
        "title", "description", "address", "city", "property_type",
        "bedrooms", "bathrooms", "monthly_rent", "security_deposit",
        "availability_status", "image_url"
    ]
    for key in allowed_fields:
        if key in data:
            fields.append(f"{key} = %s")
            params.append(data[key])

    if not fields:
        return jsonify({"error": "No update fields provided"}), 400

    params.append(prop_id)
    query = f"UPDATE PROPERTY SET {', '.join(fields)} WHERE property_id = %s"

    try:
        execute_query(query, tuple(params), commit=True)
        return jsonify({"message": "Property updated successfully"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/properties/<int:prop_id>", methods=["DELETE"])
def delete_property(prop_id):
    try:
        execute_query("DELETE FROM PROPERTY WHERE property_id = %s", (prop_id,), commit=True)
        return jsonify({"message": "Property deleted successfully"})
    except Exception as e:
        return jsonify({"error": f"Cannot delete property: {str(e)}"}), 500


# ============================================================================
# LISTINGS ENDPOINTS
# ============================================================================
@app.route("/api/listings", methods=["GET"])
def get_listings():
    query = """
        SELECT 
            l.*, 
            p.title AS property_title, 
            p.city, 
            p.property_type, 
            p.monthly_rent,
            p.availability_status
        FROM LISTING l
        INNER JOIN PROPERTY p ON l.property_id = p.property_id
        ORDER BY l.listing_date DESC
    """
    try:
        listings, _ = execute_query(query, fetch_all=True)
        return jsonify(serialize_rows(listings))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/listings", methods=["POST"])
def create_listing():
    data = request.get_json() or {}
    property_id = data.get("property_id")
    expiry_date = data.get("expiry_date")
    status = data.get("listing_status", "Active")

    if not property_id or not expiry_date:
        return jsonify({"error": "property_id and expiry_date are required"}), 400

    try:
        query = "INSERT INTO LISTING (property_id, listing_date, listing_status, expiry_date) VALUES (%s, CURDATE(), %s, %s)"
        _, listing_id = execute_query(query, (property_id, status, expiry_date), commit=True)
        return jsonify({"message": "Listing created successfully", "listing_id": listing_id}), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ============================================================================
# LANDLORDS & TENANTS ENDPOINTS
# ============================================================================
@app.route("/api/landlords", methods=["GET"])
def get_landlords():
    try:
        rows, _ = execute_query("SELECT landlord_id, name, email, phone, address, created_at FROM LANDLORD ORDER BY name ASC", fetch_all=True)
        return jsonify(serialize_rows(rows))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/landlords/<int:l_id>", methods=["GET"])
def get_landlord(l_id):
    try:
        row, _ = execute_query("SELECT landlord_id, name, email, phone, address, created_at FROM LANDLORD WHERE landlord_id = %s", (l_id,), fetch_one=True)
        if not row:
            return jsonify({"error": "Landlord not found"}), 404
        return jsonify(serialize_row(row))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/tenants", methods=["GET"])
def get_tenants():
    try:
        rows, _ = execute_query("SELECT tenant_id, name, email, phone, address, created_at FROM TENANT ORDER BY name ASC", fetch_all=True)
        return jsonify(serialize_rows(rows))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/tenants/<int:t_id>", methods=["GET"])
def get_tenant(t_id):
    try:
        row, _ = execute_query("SELECT tenant_id, name, email, phone, address, created_at FROM TENANT WHERE tenant_id = %s", (t_id,), fetch_one=True)
        if not row:
            return jsonify({"error": "Tenant not found"}), 404
        return jsonify(serialize_row(row))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ============================================================================
# LEADS ENDPOINTS
# ============================================================================
@app.route("/api/leads", methods=["GET"])
def get_leads():
    landlord_id = request.args.get("landlord_id")
    property_id = request.args.get("property_id")
    tenant_email = request.args.get("tenant_email")

    query = """
        SELECT 
            ld.*,
            p.title AS property_title,
            p.city,
            p.monthly_rent,
            p.landlord_id,
            ll.name AS landlord_name
        FROM `LEAD` ld
        INNER JOIN PROPERTY p ON ld.property_id = p.property_id
        INNER JOIN LANDLORD ll ON p.landlord_id = ll.landlord_id
        WHERE 1=1
    """
    params = []
    if landlord_id:
        query += " AND p.landlord_id = %s"
        params.append(int(landlord_id))
    if property_id:
        query += " AND ld.property_id = %s"
        params.append(int(property_id))
    if tenant_email:
        query += " AND ld.tenant_email = %s"
        params.append(tenant_email)

    query += " ORDER BY ld.created_at DESC"

    try:
        leads, _ = execute_query(query, tuple(params), fetch_all=True)
        return jsonify(serialize_rows(leads))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/leads", methods=["POST"])
def submit_lead():
    data = request.get_json() or {}
    property_id = data.get("property_id")
    tenant_name = data.get("tenant_name", "").strip()
    tenant_email = data.get("tenant_email", "").strip()
    tenant_phone = data.get("tenant_phone", "").strip()
    message = data.get("inquiry_message", "").strip()

    if not property_id or not tenant_name or not tenant_email or not tenant_phone:
        return jsonify({"error": "Property ID, Tenant Name, Email, and Phone are required"}), 400

    try:
        query = """
            INSERT INTO `LEAD` (property_id, tenant_name, tenant_email, tenant_phone, inquiry_message, lead_status)
            VALUES (%s, %s, %s, %s, %s, 'Pending')
        """
        _, lead_id = execute_query(query, (property_id, tenant_name, tenant_email, tenant_phone, message), commit=True)
        return jsonify({"message": "Rental inquiry submitted successfully", "lead_id": lead_id}), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/leads/<int:lead_id>", methods=["PUT"])
def update_lead(lead_id):
    data = request.get_json() or {}
    status = data.get("lead_status")

    if not status:
        return jsonify({"error": "lead_status is required"}), 400

    try:
        execute_query("UPDATE `LEAD` SET lead_status = %s WHERE lead_id = %s", (status, lead_id), commit=True)
        return jsonify({"message": "Lead status updated"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ============================================================================
# LEASES ENDPOINTS
# ============================================================================
@app.route("/api/leases", methods=["GET"])
def get_leases():
    tenant_id = request.args.get("tenant_id")
    landlord_id = request.args.get("landlord_id")

    query = """
        SELECT 
            le.*,
            p.title AS property_title,
            p.city,
            p.address,
            p.landlord_id,
            ll.name AS landlord_name,
            ll.email AS landlord_email,
            t.name AS tenant_name,
            t.email AS tenant_email,
            t.phone AS tenant_phone
        FROM LEASE le
        INNER JOIN PROPERTY p ON le.property_id = p.property_id
        INNER JOIN LANDLORD ll ON p.landlord_id = ll.landlord_id
        INNER JOIN TENANT t ON le.tenant_id = t.tenant_id
        WHERE 1=1
    """
    params = []
    if tenant_id:
        query += " AND le.tenant_id = %s"
        params.append(int(tenant_id))
    if landlord_id:
        query += " AND p.landlord_id = %s"
        params.append(int(landlord_id))

    query += " ORDER BY le.start_date DESC"

    try:
        leases, _ = execute_query(query, tuple(params), fetch_all=True)
        return jsonify(serialize_rows(leases))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/leases", methods=["POST"])
def create_lease():
    data = request.get_json() or {}
    property_id = data.get("property_id")
    tenant_id = data.get("tenant_id")
    start_date = data.get("start_date")
    end_date = data.get("end_date")
    monthly_rent = float(data.get("monthly_rent", 0))
    security_deposit = float(data.get("security_deposit", 0))
    status = data.get("lease_status", "Active")

    if not property_id or not tenant_id or not start_date or not end_date:
        return jsonify({"error": "Missing required lease fields"}), 400

    try:
        if status == "Active":
            existing, _ = execute_query(
                "SELECT lease_id FROM LEASE WHERE property_id = %s AND lease_status = 'Active'",
                (property_id,),
                fetch_one=True
            )
            if existing:
                return jsonify({"error": "An active lease already exists for this property."}), 409

        query = """
            INSERT INTO LEASE (property_id, tenant_id, start_date, end_date, monthly_rent, security_deposit, lease_status)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
        """
        _, lease_id = execute_query(
            query,
            (property_id, tenant_id, start_date, end_date, monthly_rent, security_deposit, status),
            commit=True
        )

        if status == "Active":
            execute_query("UPDATE PROPERTY SET availability_status = 'Rented' WHERE property_id = %s", (property_id,), commit=True)

        return jsonify({"message": "Lease created successfully", "lease_id": lease_id}), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/leases/<int:lease_id>", methods=["PUT"])
def update_lease(lease_id):
    data = request.get_json() or {}
    status = data.get("lease_status")

    if not status:
        return jsonify({"error": "lease_status is required"}), 400

    try:
        lease, _ = execute_query("SELECT property_id, lease_status FROM LEASE WHERE lease_id = %s", (lease_id,), fetch_one=True)
        if not lease:
            return jsonify({"error": "Lease not found"}), 404

        execute_query("UPDATE LEASE SET lease_status = %s WHERE lease_id = %s", (status, lease_id), commit=True)

        if status in ["Terminated", "Expired"]:
            execute_query("UPDATE PROPERTY SET availability_status = 'Available' WHERE property_id = %s", (lease["property_id"],), commit=True)
        elif status == "Active":
            execute_query("UPDATE PROPERTY SET availability_status = 'Rented' WHERE property_id = %s", (lease["property_id"],), commit=True)

        return jsonify({"message": "Lease updated successfully"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ============================================================================
# PAYMENTS ENDPOINTS
# ============================================================================
@app.route("/api/payments", methods=["GET"])
def get_payments():
    lease_id = request.args.get("lease_id")
    tenant_id = request.args.get("tenant_id")
    landlord_id = request.args.get("landlord_id")

    query = """
        SELECT 
            pay.*,
            p.title AS property_title,
            p.city,
            t.name AS tenant_name,
            t.email AS tenant_email,
            ll.name AS landlord_name
        FROM PAYMENT pay
        INNER JOIN LEASE le ON pay.lease_id = le.lease_id
        INNER JOIN PROPERTY p ON le.property_id = p.property_id
        INNER JOIN LANDLORD ll ON p.landlord_id = ll.landlord_id
        INNER JOIN TENANT t ON pay.tenant_id = t.tenant_id
        WHERE 1=1
    """
    params = []
    if lease_id:
        query += " AND pay.lease_id = %s"
        params.append(int(lease_id))
    if tenant_id:
        query += " AND pay.tenant_id = %s"
        params.append(int(tenant_id))
    if landlord_id:
        query += " AND p.landlord_id = %s"
        params.append(int(landlord_id))

    query += " ORDER BY pay.payment_date DESC"

    try:
        payments, _ = execute_query(query, tuple(params), fetch_all=True)
        return jsonify(serialize_rows(payments))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/payments", methods=["POST"])
def record_payment():
    data = request.get_json() or {}
    lease_id = data.get("lease_id")
    tenant_id = data.get("tenant_id")
    amount = float(data.get("amount", 0))
    payment_method = data.get("payment_method", "Credit Card")
    status = data.get("payment_status", "Completed")

    if not lease_id or not tenant_id or amount <= 0:
        return jsonify({"error": "lease_id, tenant_id, and positive amount are required"}), 400

    try:
        lease, _ = execute_query(
            "SELECT lease_id FROM LEASE WHERE lease_id = %s AND tenant_id = %s",
            (lease_id, tenant_id),
            fetch_one=True
        )
        if not lease:
            return jsonify({"error": "Invalid lease agreement for this tenant"}), 400

        query = """
            INSERT INTO PAYMENT (lease_id, tenant_id, amount, payment_date, payment_method, payment_status)
            VALUES (%s, %s, %s, NOW(), %s, %s)
        """
        _, pay_id = execute_query(query, (lease_id, tenant_id, amount, payment_method, status), commit=True)
        return jsonify({"message": "Payment recorded successfully", "payment_id": pay_id}), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ============================================================================
# MAINTENANCE TICKETS ENDPOINTS
# ============================================================================
@app.route("/api/maintenance", methods=["GET"])
def get_maintenance_tickets():
    tenant_id = request.args.get("tenant_id")
    landlord_id = request.args.get("landlord_id")
    property_id = request.args.get("property_id")

    query = """
        SELECT 
            mt.*,
            p.title AS property_title,
            p.city,
            p.address,
            p.landlord_id,
            ll.name AS landlord_name,
            t.name AS tenant_name,
            t.phone AS tenant_phone
        FROM MAINTENANCE_TICKET mt
        INNER JOIN PROPERTY p ON mt.property_id = p.property_id
        INNER JOIN LANDLORD ll ON p.landlord_id = ll.landlord_id
        INNER JOIN TENANT t ON mt.tenant_id = t.tenant_id
        WHERE 1=1
    """
    params = []
    if tenant_id:
        query += " AND mt.tenant_id = %s"
        params.append(int(tenant_id))
    if landlord_id:
        query += " AND p.landlord_id = %s"
        params.append(int(landlord_id))
    if property_id:
        query += " AND mt.property_id = %s"
        params.append(int(property_id))

    query += " ORDER BY mt.created_at DESC"

    try:
        tickets, _ = execute_query(query, tuple(params), fetch_all=True)
        return jsonify(serialize_rows(tickets))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/maintenance", methods=["POST"])
def submit_maintenance_ticket():
    data = request.get_json() or {}
    property_id = data.get("property_id")
    tenant_id = data.get("tenant_id")
    issue_description = data.get("issue_description", "").strip()
    lead_id = data.get("lead_id")

    if not property_id or not tenant_id or not issue_description:
        return jsonify({"error": "property_id, tenant_id, and issue_description are required"}), 400

    try:
        query = """
            INSERT INTO MAINTENANCE_TICKET (property_id, tenant_id, lead_id, issue_description, ticket_status)
            VALUES (%s, %s, %s, %s, 'Open')
        """
        _, ticket_id = execute_query(query, (property_id, tenant_id, lead_id, issue_description), commit=True)
        return jsonify({"message": "Maintenance ticket submitted successfully", "ticket_id": ticket_id}), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/maintenance/<int:ticket_id>", methods=["PUT"])
def update_maintenance_ticket(ticket_id):
    data = request.get_json() or {}
    status = data.get("ticket_status")

    if not status:
        return jsonify({"error": "ticket_status is required"}), 400

    try:
        execute_query("UPDATE MAINTENANCE_TICKET SET ticket_status = %s WHERE ticket_id = %s", (status, ticket_id), commit=True)
        return jsonify({"message": "Maintenance ticket updated"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ============================================================================
# ADMIN STATISTICS ENDPOINT
# ============================================================================
@app.route("/api/admin/statistics", methods=["GET"])
def get_admin_statistics():
    try:
        stats = {}
        counts = [
            ("total_landlords", "SELECT COUNT(*) AS c FROM LANDLORD"),
            ("total_tenants", "SELECT COUNT(*) AS c FROM TENANT"),
            ("total_properties", "SELECT COUNT(*) AS c FROM PROPERTY"),
            ("active_listings", "SELECT COUNT(*) AS c FROM LISTING WHERE listing_status = 'Active'"),
            ("active_leases", "SELECT COUNT(*) AS c FROM LEASE WHERE lease_status = 'Active'"),
            ("total_payments_sum", "SELECT COALESCE(SUM(amount), 0) AS c FROM PAYMENT WHERE payment_status = 'Completed'"),
            ("pending_leads", "SELECT COUNT(*) AS c FROM `LEAD` WHERE lead_status = 'Pending'"),
            ("open_maintenance_tickets", "SELECT COUNT(*) AS c FROM MAINTENANCE_TICKET WHERE ticket_status IN ('Open', 'In Progress')")
        ]
        for key, q in counts:
            res, _ = execute_query(q, fetch_one=True)
            stats[key] = float(res["c"]) if "sum" in key else int(res["c"])

        return jsonify(stats)
    except Exception as e:
        return jsonify({"error": str(e)}), 500


if __name__ == "__main__":
    port = int(os.getenv("FLASK_PORT", 5000))
    debug = os.getenv("FLASK_DEBUG", "false").lower() == "true"
    print(f"Starting RentEase Flask Backend on port {port}...")
    app.run(host="0.0.0.0", port=port, debug=debug)
