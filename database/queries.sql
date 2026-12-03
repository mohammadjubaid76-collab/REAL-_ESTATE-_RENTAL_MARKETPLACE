-- ============================================================================
-- RentEase: Real Estate Rental Marketplace
-- DBMS Academic Demonstration Queries (B.Tech CSE Presentation)
-- Demonstrating: DDL, DML, Joins, Aggregates, Subqueries, Views,
-- Stored Procedures, Triggers, and ACID Transactions.
-- ============================================================================

USE real_estate_rental_db;

-- ----------------------------------------------------------------------------
-- 1. BASIC DML OPERATIONS (INSERT, UPDATE, DELETE, SELECT)
-- ----------------------------------------------------------------------------

-- 1.1 INSERT: Add a new property inquiry lead
INSERT INTO `LEAD` (property_id, tenant_name, tenant_email, tenant_phone, inquiry_message, lead_status)
VALUES (1, 'Jonathan Doe', 'j.doe@example.com', '+1 (555) 777-8899', 'Interested in a move-in date for July 1st.', 'Pending');

-- 1.2 SELECT with WHERE and ORDER BY: Available properties ordered by rent ascending
SELECT property_id, title, city, property_type, bedrooms, monthly_rent, availability_status
FROM PROPERTY
WHERE availability_status = 'Available'
ORDER BY monthly_rent ASC;

-- 1.3 UPDATE: Update a maintenance ticket status
UPDATE MAINTENANCE_TICKET
SET ticket_status = 'In Progress'
WHERE ticket_id = 3;

-- 1.4 DELETE: Soft removal or cleanup of an expired/archived listing
DELETE FROM LISTING
WHERE listing_id = 999;


-- ----------------------------------------------------------------------------
-- 2. JOINS (INNER JOIN, LEFT JOIN, MULTI-TABLE RELATIONAL JOINS)
-- ----------------------------------------------------------------------------

-- 2.1 INNER JOIN: Display active marketplace properties with landlord details
SELECT 
    p.property_id,
    p.title,
    p.city,
    p.monthly_rent,
    l.listing_status,
    l.expiry_date,
    ll.name AS landlord_name,
    ll.email AS landlord_email,
    ll.phone AS landlord_phone
FROM PROPERTY p
INNER JOIN LISTING l ON p.property_id = l.property_id
INNER JOIN LANDLORD ll ON p.landlord_id = ll.landlord_id
WHERE l.listing_status = 'Active';

-- 2.2 LEFT JOIN: List all properties and their inquiry count (even if 0 inquiries)
SELECT 
    p.property_id,
    p.title,
    p.city,
    p.monthly_rent,
    COUNT(ld.lead_id) AS total_inquiries,
    MAX(ld.created_at) AS most_recent_inquiry
FROM PROPERTY p
LEFT JOIN `LEAD` ld ON p.property_id = ld.property_id
GROUP BY p.property_id, p.title, p.city, p.monthly_rent
ORDER BY total_inquiries DESC;

-- 2.3 MULTI-TABLE 4-WAY JOIN: Active Leases with Property, Tenant, and Payment summary
SELECT 
    le.lease_id,
    p.title AS property_title,
    p.city,
    t.name AS tenant_name,
    t.phone AS tenant_contact,
    le.start_date,
    le.end_date,
    le.monthly_rent,
    COALESCE(SUM(pay.amount), 0) AS total_rent_paid_to_date
FROM LEASE le
INNER JOIN PROPERTY p ON le.property_id = p.property_id
INNER JOIN TENANT t ON le.tenant_id = t.tenant_id
LEFT JOIN PAYMENT pay ON le.lease_id = pay.lease_id AND pay.payment_status = 'Completed'
WHERE le.lease_status = 'Active'
GROUP BY le.lease_id, p.title, p.city, t.name, t.phone, le.start_date, le.end_date, le.monthly_rent;


-- ----------------------------------------------------------------------------
-- 3. AGGREGATE FUNCTIONS, GROUP BY, AND HAVING
-- ----------------------------------------------------------------------------

-- 3.1 Rental statistics grouped by city (COUNT, AVG, MIN, MAX)
SELECT 
    city,
    COUNT(*) AS total_properties,
    ROUND(AVG(monthly_rent), 2) AS average_rent,
    MIN(monthly_rent) AS minimum_rent,
    MAX(monthly_rent) AS maximum_rent,
    ROUND(AVG(security_deposit), 2) AS average_deposit
FROM PROPERTY
GROUP BY city
HAVING COUNT(*) >= 1
ORDER BY average_rent DESC;

-- 3.2 Monthly rental revenue collected grouped by payment method
SELECT 
    payment_method,
    COUNT(payment_id) AS total_transactions,
    SUM(amount) AS total_revenue_collected
FROM PAYMENT
WHERE payment_status = 'Completed'
GROUP BY payment_method
ORDER BY total_revenue_collected DESC;


-- ----------------------------------------------------------------------------
-- 4. SUBQUERIES (SCALAR, NESTED, AND CORRELATED SUBQUERIES)
-- ----------------------------------------------------------------------------

-- 4.1 Subquery in WHERE: Properties with rent higher than the overall average rent
SELECT 
    property_id,
    title,
    city,
    monthly_rent
FROM PROPERTY
WHERE monthly_rent > (SELECT AVG(monthly_rent) FROM PROPERTY)
ORDER BY monthly_rent DESC;

-- 4.2 Correlated Subquery with EXISTS: Tenants who currently have at least one active lease
SELECT 
    t.tenant_id,
    t.name,
    t.email,
    t.phone
FROM TENANT t
WHERE EXISTS (
    SELECT 1 
    FROM LEASE le 
    WHERE le.tenant_id = t.tenant_id AND le.lease_status = 'Active'
);

-- 4.3 Subquery with IN clause: Landlords who own properties that have open maintenance tickets
SELECT 
    landlord_id,
    name,
    email
FROM LANDLORD
WHERE landlord_id IN (
    SELECT DISTINCT p.landlord_id
    FROM PROPERTY p
    INNER JOIN MAINTENANCE_TICKET mt ON p.property_id = mt.property_id
    WHERE mt.ticket_status IN ('Open', 'In Progress')
);


-- ----------------------------------------------------------------------------
-- 5. DATABASE VIEWS USAGE
-- ----------------------------------------------------------------------------

-- 5.1 Querying the Active Marketplace Listings View
SELECT * FROM vw_active_marketplace_listings
WHERE city = 'Seattle';

-- 5.2 Querying the Lease Financial Summary View
SELECT * FROM vw_lease_financial_summary
WHERE lease_status = 'Active';

-- 5.3 Querying the Property Maintenance Overview View
SELECT * FROM vw_property_maintenance_overview
WHERE open_tickets > 0;


-- ----------------------------------------------------------------------------
-- 6. STORED PROCEDURES EXECUTION
-- ----------------------------------------------------------------------------

-- 6.1 Call Admin Dashboard Statistics procedure
CALL sp_get_admin_dashboard_stats();

-- 6.2 Call Stored Procedure for recording a rent payment
SET @new_payment_id = 0;
CALL sp_record_rent_payment(1, 1, 3100.00, 'UPI', @new_payment_id);
SELECT @new_payment_id AS generated_payment_id;


-- ----------------------------------------------------------------------------
-- 7. ACID TRANSACTION DEMONSTRATION
-- ----------------------------------------------------------------------------

-- Demonstrating Atomicity, Consistency, Isolation, and Durability (ACID)
-- Scenario: Finalizing a rental agreement atomically:
-- 1. Verify property is Available
-- 2. Mark property as 'Rented'
-- 3. Create active Lease
-- 4. Record security deposit payment
-- 5. Update inquiry lead to 'Approved'
-- If any step fails, ROLLBACK preserves database consistency.

START TRANSACTION;

-- Step 1 & 2: Update property availability
UPDATE PROPERTY 
SET availability_status = 'Rented' 
WHERE property_id = 4 AND availability_status = 'Available';

-- Savepoint demo
SAVEPOINT property_locked;

-- Step 3: Insert binding Lease
INSERT INTO LEASE (property_id, tenant_id, start_date, end_date, monthly_rent, security_deposit, lease_status)
VALUES (4, 3, '2024-06-01', '2025-05-31', 2850.00, 4000.00, 'Active');

-- Step 4: Record Initial Security Deposit
INSERT INTO PAYMENT (lease_id, tenant_id, amount, payment_date, payment_method, payment_status)
VALUES (LAST_INSERT_ID(), 3, 4000.00, NOW(), 'Bank Transfer', 'Completed');

-- Step 5: Mark any related lead as approved
UPDATE `LEAD`
SET lead_status = 'Approved'
WHERE property_id = 4 AND tenant_email = (SELECT email FROM TENANT WHERE tenant_id = 3);

-- Commit transaction
COMMIT;

-- In case of failure or test rollback:
-- ROLLBACK;
