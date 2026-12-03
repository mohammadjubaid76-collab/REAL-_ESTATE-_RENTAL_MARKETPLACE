# RentEase - Real Estate Rental Marketplace
## B.Tech CSE DBMS Project - Full Stack & Database Setup Guide

RentEase manages the complete rental process between landlords and tenants, strictly implementing 8 core normalized database entities, stored procedures, triggers, views, and ACID transactions.

---

## 1. 8 Core Relational Entities

1. **`LANDLORD`**: Property owners with credentials, contact, and registration date.
2. **`PROPERTY`**: Physical rental properties with location, type, rent, deposit, and status.
3. **`LISTING`**: Public marketplace listing lifecycle with status and expiry dates.
4. **`TENANT`**: Verified prospective and current renters.
5. **`LEASE`**: Formal rental agreements. *Integrity Rule: Only one active lease per property.*
6. **`PAYMENT`**: Complete financial transaction ledger linked to leases.
7. **`LEAD`**: Tenant rental inquiries and viewing requests with landlord approval workflow.
8. **`MAINTENANCE_TICKET`**: Service issues submitted by tenants for leased properties.

---

## 2. Setting Up MySQL in MySQL Workbench

1. Open **MySQL Workbench** and connect to your local MySQL Server (`localhost:3306`, user: `root`).
2. For a new, empty installation only, run `database/schema.sql` to create the database, tables, foreign keys, triggers, views, and stored procedures. The script does not drop an existing database.
3. For an existing RentEase database, do not rerun the schema or sample-data script. Run `database/migrations/001_add_property_image_url.sql` once to add property image storage. The migration preserves all existing rows.
4. `database/sample_data.sql` truncates its tables before inserting demo rows. Run it only against a disposable, freshly created database; never use it with existing user data.
5. Verify in MySQL Workbench by running:
   ```sql
   USE real_estate_rental_db;
   SHOW TABLES;
   SELECT * FROM PROPERTY;
   ```
6. Open `database/queries.sql` to test and present Joins, Aggregates, Subqueries, Triggers, Views, and ACID Transactions to your college examiner.

---

## 3. Configuring Environment Variables

Create or update your `.env` file (copy from `.env.example`):

```bash
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_root_password
DB_NAME=real_estate_rental_db
FLASK_PORT=5000
FLASK_DEBUG=false
FRONTEND_ORIGINS=http://localhost:3000,http://localhost:3002,http://127.0.0.1:3000,http://127.0.0.1:3002
VITE_API_BASE_URL=http://127.0.0.1:5000/api
```

Keep database credentials in the backend `.env` only; `VITE_API_BASE_URL` is the only setting above intended for browser use. Preserve existing working credentials when updating `.env`.

---

## 4. Running the Python Flask Backend

1. Install Python dependencies:
   ```bash
   python -m pip install -r requirements.txt
   ```
2. Start the Flask server:
   ```bash
   python backend/app.py
   ```
   The API will listen on `http://127.0.0.1:5000`. Test it in your browser:
   `http://127.0.0.1:5000/api/health`

---

## 5. Running the React Frontend

1. In the project root, ensure Node dependencies are installed:
   ```bash
   npm install
   ```
2. Run the Vite development server:
   ```bash
   npm run dev
   ```
3. Open `http://localhost:3000` (or `http://localhost:3002` if configured) in your browser.

---

## 6. Live MySQL Operation

- RentEase reads and writes through the Flask REST API; when Flask or MySQL is unavailable, database operations report an error rather than showing or saving simulated records.
- **In-App DBMS Studio**: Explore the live Entity Relationship (ER) Diagram, run SQL queries, view Views & Triggers, and inspect normalization proofs (1NF, 2NF, 3NF) directly in the UI.

## 7. Verify Property Persistence

After adding a property through the landlord dashboard, run:

```sql
USE real_estate_rental_db;
SELECT COUNT(*) FROM PROPERTY;
SELECT * FROM PROPERTY ORDER BY property_id DESC;
SELECT * FROM LISTING ORDER BY listing_id DESC;
```

An available property is inserted together with its active listing in one transaction.
