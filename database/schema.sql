-- ============================================================================
-- RentEase: Real Estate Rental Marketplace
-- DBMS Project - B.Tech Computer Science & Engineering
-- Target RDBMS: MySQL 8.0+ / MySQL Workbench
-- Strict Compliance with 8 Core Relational Entities
-- ============================================================================

CREATE DATABASE IF NOT EXISTS real_estate_rental_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE real_estate_rental_db;

-- ============================================================================
-- TABLE 1: LANDLORD
-- Represents property owners who list rental units on RentEase.
-- ============================================================================
CREATE TABLE LANDLORD (
    landlord_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(120) NOT NULL UNIQUE,
    phone VARCHAR(25) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    address VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_landlord_email (email)
) ENGINE=InnoDB;

-- ============================================================================
-- TABLE 2: PROPERTY
-- Core physical asset available for lease, owned by a Landlord.
-- ============================================================================
CREATE TABLE PROPERTY (
    property_id INT AUTO_INCREMENT PRIMARY KEY,
    landlord_id INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    address VARCHAR(255) NOT NULL,
    city VARCHAR(100) NOT NULL,
    property_type ENUM('Apartment', 'Villa', 'Condo', 'Townhouse', 'Studio') NOT NULL,
    bedrooms INT NOT NULL CHECK (bedrooms >= 0),
    bathrooms INT NOT NULL CHECK (bathrooms >= 0),
    monthly_rent DECIMAL(10, 2) NOT NULL CHECK (monthly_rent > 0),
    security_deposit DECIMAL(10, 2) NOT NULL CHECK (security_deposit >= 0),
    availability_status ENUM('Available', 'Rented', 'Under Maintenance', 'Inactive') DEFAULT 'Available',
    image_url VARCHAR(1000) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_property_landlord
        FOREIGN KEY (landlord_id) REFERENCES LANDLORD(landlord_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    INDEX idx_property_city (city),
    INDEX idx_property_rent (monthly_rent),
    INDEX idx_property_type (property_type),
    INDEX idx_property_status (availability_status)
) ENGINE=InnoDB;

-- ============================================================================
-- TABLE 3: LISTING
-- Public advertisement cycle for a Property in the marketplace.
-- ============================================================================
CREATE TABLE LISTING (
    listing_id INT AUTO_INCREMENT PRIMARY KEY,
    property_id INT NOT NULL,
    listing_date DATE NOT NULL,
    listing_status ENUM('Active', 'Expired', 'Draft', 'Archived') DEFAULT 'Active',
    expiry_date DATE NOT NULL,
    CONSTRAINT fk_listing_property
        FOREIGN KEY (property_id) REFERENCES PROPERTY(property_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT chk_listing_dates
        CHECK (expiry_date >= listing_date),
    INDEX idx_listing_status (listing_status),
    INDEX idx_listing_date (listing_date)
) ENGINE=InnoDB;

-- ============================================================================
-- TABLE 4: TENANT
-- Registered users who search for properties, submit inquiries, and sign leases.
-- ============================================================================
CREATE TABLE TENANT (
    tenant_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(120) NOT NULL UNIQUE,
    phone VARCHAR(25) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    address VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_tenant_email (email)
) ENGINE=InnoDB;

-- ============================================================================
-- TABLE 5: LEASE
-- Binding contractual agreement between Tenant and Landlord for a Property.
-- Rule: Only ONE Active lease allowed per property at any given time.
-- ============================================================================
CREATE TABLE LEASE (
    lease_id INT AUTO_INCREMENT PRIMARY KEY,
    property_id INT NOT NULL,
    tenant_id INT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    monthly_rent DECIMAL(10, 2) NOT NULL CHECK (monthly_rent > 0),
    security_deposit DECIMAL(10, 2) NOT NULL CHECK (security_deposit >= 0),
    lease_status ENUM('Active', 'Pending', 'Terminated', 'Expired') DEFAULT 'Pending',
    CONSTRAINT fk_lease_property
        FOREIGN KEY (property_id) REFERENCES PROPERTY(property_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT fk_lease_tenant
        FOREIGN KEY (tenant_id) REFERENCES TENANT(tenant_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT chk_lease_period
        CHECK (end_date > start_date),
    INDEX idx_lease_status (lease_status),
    INDEX idx_lease_dates (start_date, end_date)
) ENGINE=InnoDB;

-- ============================================================================
-- TABLE 6: PAYMENT
-- Financial transaction records linked to a verified Lease.
-- ============================================================================
CREATE TABLE PAYMENT (
    payment_id INT AUTO_INCREMENT PRIMARY KEY,
    lease_id INT NOT NULL,
    tenant_id INT NOT NULL,
    amount DECIMAL(10, 2) NOT NULL CHECK (amount > 0),
    payment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    payment_method ENUM('Credit Card', 'Debit Card', 'Bank Transfer', 'UPI', 'Cash', 'Cheque') NOT NULL,
    payment_status ENUM('Completed', 'Pending', 'Failed', 'Refunded') DEFAULT 'Completed',
    CONSTRAINT fk_payment_lease
        FOREIGN KEY (lease_id) REFERENCES LEASE(lease_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT fk_payment_tenant
        FOREIGN KEY (tenant_id) REFERENCES TENANT(tenant_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    INDEX idx_payment_date (payment_date),
    INDEX idx_payment_status (payment_status)
) ENGINE=InnoDB;

-- ============================================================================
-- TABLE 7: LEAD
-- Prospective tenant inquiry or rental request regarding a Property.
-- ============================================================================
USE real_estate_rental_db;

CREATE TABLE `LEAD` (
    lead_id INT AUTO_INCREMENT PRIMARY KEY,
    property_id INT NOT NULL,
    tenant_name VARCHAR(100) NOT NULL,
    tenant_email VARCHAR(120) NOT NULL,
    tenant_phone VARCHAR(25) NOT NULL,
    inquiry_message TEXT,
    lead_status ENUM(
        'Pending',
        'Contacted',
        'Scheduled',
        'Approved',
        'Rejected'
    ) DEFAULT 'Pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_lead_property
        FOREIGN KEY (property_id)
        REFERENCES PROPERTY(property_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    INDEX idx_lead_status (lead_status),
    INDEX idx_lead_property (property_id)
) ENGINE=InnoDB;
-- ============================================================================
-- TABLE 8: MAINTENANCE_TICKET
-- Tenant reported service or repair issue for a leased Property.
-- lead_id is optional and nullable (maintaining referencing integrity).
-- ============================================================================
CREATE TABLE MAINTENANCE_TICKET (
    ticket_id INT AUTO_INCREMENT PRIMARY KEY,
    property_id INT NOT NULL,
    tenant_id INT NOT NULL,
    lead_id INT NULL,
    issue_description TEXT NOT NULL,

    ticket_status ENUM(
        'Open',
        'In Progress',
        'Resolved',
        'Closed'
    ) DEFAULT 'Open',

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_ticket_property
        FOREIGN KEY (property_id)
        REFERENCES PROPERTY(property_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    CONSTRAINT fk_ticket_tenant
        FOREIGN KEY (tenant_id)
        REFERENCES TENANT(tenant_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    CONSTRAINT fk_ticket_lead
        FOREIGN KEY (lead_id)
        REFERENCES `LEAD`(lead_id)
        ON DELETE SET NULL
        ON UPDATE CASCADE,

    INDEX idx_ticket_status (ticket_status),
    INDEX idx_ticket_created (created_at)

) ENGINE=InnoDB;

-- ============================================================================
-- DATABASE TRIGGERS
-- ============================================================================

DELIMITER $$

-- Trigger 1: Prevent two active leases for the exact same property
CREATE TRIGGER trg_prevent_double_active_lease
BEFORE INSERT ON LEASE
FOR EACH ROW
BEGIN
    DECLARE active_count INT;
    IF NEW.lease_status = 'Active' THEN
        SELECT COUNT(*) INTO active_count
        FROM LEASE
        WHERE property_id = NEW.property_id AND lease_status = 'Active';

        IF active_count > 0 THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Integrity Violation: An active lease already exists for this property.';
        END IF;
    END IF;
END$$

-- Trigger 2: When a lease is marked Active, update Property availability to 'Rented'
CREATE TRIGGER trg_after_lease_status_change
AFTER UPDATE ON LEASE
FOR EACH ROW
BEGIN
    IF NEW.lease_status = 'Active' AND OLD.lease_status <> 'Active' THEN
        UPDATE PROPERTY
        SET availability_status = 'Rented'
        WHERE property_id = NEW.property_id;
    ELSEIF NEW.lease_status IN ('Terminated', 'Expired') AND OLD.lease_status = 'Active' THEN
        UPDATE PROPERTY
        SET availability_status = 'Available'
        WHERE property_id = NEW.property_id;
    END IF;
END$$

-- Trigger 3: When an Active lease is inserted directly, update Property availability
CREATE TRIGGER trg_after_lease_insert_mark_rented
AFTER INSERT ON LEASE
FOR EACH ROW
BEGIN
    IF NEW.lease_status = 'Active' THEN
        UPDATE PROPERTY
        SET availability_status = 'Rented'
        WHERE property_id = NEW.property_id;
    END IF;
END$$

DELIMITER ;

-- ============================================================================
-- DATABASE VIEWS
-- ============================================================================

-- View 1: Active Marketplace Listings with Landlord contact & property details
CREATE OR REPLACE VIEW vw_active_marketplace_listings AS
SELECT 
    l.listing_id,
    l.listing_date,
    l.expiry_date,
    l.listing_status,
    p.property_id,
    p.title,
    p.description,
    p.address,
    p.city,
    p.property_type,
    p.bedrooms,
    p.bathrooms,
    p.monthly_rent,
    p.security_deposit,
    p.availability_status,
    ll.landlord_id,
    ll.name AS landlord_name,
    ll.email AS landlord_email,
    ll.phone AS landlord_phone
FROM LISTING l
INNER JOIN PROPERTY p ON l.property_id = p.property_id
INNER JOIN LANDLORD ll ON p.landlord_id = ll.landlord_id
WHERE l.listing_status = 'Active' AND p.availability_status = 'Available';

-- View 2: Lease Financial & Payment Summary
CREATE OR REPLACE VIEW vw_lease_financial_summary AS
SELECT 
    le.lease_id,
    le.property_id,
    p.title AS property_title,
    p.city,
    t.tenant_id,
    t.name AS tenant_name,
    t.email AS tenant_email,
    le.monthly_rent,
    le.security_deposit,
    le.start_date,
    le.end_date,
    le.lease_status,
    COALESCE(SUM(CASE WHEN pay.payment_status = 'Completed' THEN pay.amount ELSE 0 END), 0.00) AS total_paid,
    COUNT(pay.payment_id) AS payment_transactions_count
FROM LEASE le
INNER JOIN PROPERTY p ON le.property_id = p.property_id
INNER JOIN TENANT t ON le.tenant_id = t.tenant_id
LEFT JOIN PAYMENT pay ON le.lease_id = pay.lease_id
GROUP BY le.lease_id, le.property_id, p.title, p.city, t.tenant_id, t.name, t.email, 
         le.monthly_rent, le.security_deposit, le.start_date, le.end_date, le.lease_status;

-- View 3: Property Maintenance Overview
CREATE OR REPLACE VIEW vw_property_maintenance_overview AS
SELECT 
    p.property_id,
    p.title AS property_title,
    p.city,
    ll.name AS landlord_name,
    COUNT(mt.ticket_id) AS total_tickets,
    SUM(CASE WHEN mt.ticket_status = 'Open' THEN 1 ELSE 0 END) AS open_tickets,
    SUM(CASE WHEN mt.ticket_status = 'In Progress' THEN 1 ELSE 0 END) AS in_progress_tickets,
    SUM(CASE WHEN mt.ticket_status = 'Resolved' THEN 1 ELSE 0 END) AS resolved_tickets
FROM PROPERTY p
INNER JOIN LANDLORD ll ON p.landlord_id = ll.landlord_id
LEFT JOIN MAINTENANCE_TICKET mt ON p.property_id = mt.property_id
GROUP BY p.property_id, p.title, p.city, ll.name;

-- ============================================================================
-- STORED PROCEDURES
-- ============================================================================

DELIMITER $$

-- Procedure 1: Approve inquiry lead and generate formal lease transactionally
CREATE PROCEDURE sp_approve_lead_and_create_lease(
    IN p_lead_id INT,
    IN p_tenant_id INT,
    IN p_start_date DATE,
    IN p_end_date DATE,
    OUT p_new_lease_id INT
)
proc_body: BEGIN
    DECLARE v_prop_id INT;
    DECLARE v_monthly_rent DECIMAL(10,2);
    DECLARE v_sec_deposit DECIMAL(10,2);
    DECLARE v_avail_status VARCHAR(50);

    -- Transaction boundary ensuring ACID properties
    START TRANSACTION;

    -- Fetch Property details and verify availability
    SELECT property_id INTO v_prop_id 
    FROM `LEAD`
    WHERE lead_id = p_lead_id FOR UPDATE;

    IF v_prop_id IS NULL THEN
        ROLLBACK;
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Lead not found.';
    END IF;

    SELECT monthly_rent, security_deposit, availability_status
    INTO v_monthly_rent, v_sec_deposit, v_avail_status
    FROM PROPERTY 
    WHERE property_id = v_prop_id;

    IF v_avail_status <> 'Available' THEN
        ROLLBACK;
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Property is not available for leasing.';
    END IF;

    -- Update lead status
    UPDATE `LEAD`
    SET lead_status = 'Approved' 
    WHERE lead_id = p_lead_id;

    -- Insert active lease
    INSERT INTO LEASE (property_id, tenant_id, start_date, end_date, monthly_rent, security_deposit, lease_status)
    VALUES (v_prop_id, p_tenant_id, p_start_date, p_end_date, v_monthly_rent, v_sec_deposit, 'Active');

    SET p_new_lease_id = LAST_INSERT_ID();

    -- Commit atomic unit of work
    COMMIT;
END$$

-- Procedure 2: Record verified rent payment
CREATE PROCEDURE sp_record_rent_payment(
    IN p_lease_id INT,
    IN p_tenant_id INT,
    IN p_amount DECIMAL(10, 2),
    IN p_payment_method VARCHAR(50),
    OUT p_payment_id INT
)
BEGIN
    DECLARE v_valid_lease INT;

    SELECT COUNT(*) INTO v_valid_lease
    FROM LEASE
    WHERE lease_id = p_lease_id AND tenant_id = p_tenant_id AND lease_status = 'Active';

    IF v_valid_lease = 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Invalid lease or tenant mismatch for rent payment.';
    END IF;

    INSERT INTO PAYMENT (lease_id, tenant_id, amount, payment_date, payment_method, payment_status)
    VALUES (p_lease_id, p_tenant_id, p_amount, CURRENT_TIMESTAMP, p_payment_method, 'Completed');

    SET p_payment_id = LAST_INSERT_ID();
END$$

-- Procedure 3: Get aggregated admin statistics in a single call
CREATE PROCEDURE sp_get_admin_dashboard_stats()
BEGIN
    SELECT 
        (SELECT COUNT(*) FROM LANDLORD) AS total_landlords,
        (SELECT COUNT(*) FROM TENANT) AS total_tenants,
        (SELECT COUNT(*) FROM PROPERTY) AS total_properties,
        (SELECT COUNT(*) FROM LISTING WHERE listing_status = 'Active') AS active_listings,
        (SELECT COUNT(*) FROM LEASE WHERE lease_status = 'Active') AS active_leases,
        (SELECT COALESCE(SUM(amount), 0.00) FROM PAYMENT WHERE payment_status = 'Completed') AS total_payments_volume,
        (SELECT COUNT(*) FROM `LEAD` WHERE lead_status = 'Pending') AS pending_leads,
        (SELECT COUNT(*) FROM MAINTENANCE_TICKET WHERE ticket_status IN ('Open', 'In Progress')) AS active_maintenance_tickets;
END$$

DELIMITER ;
USE real_estate_rental_db;
SHOW TABLES;
SELECT COUNT(*) AS total_properties FROM PROPERTY;
SELECT VERSION();
SELECT @@hostname, @@port, DATABASE();
SELECT
    @@hostname AS server_host,
    @@port AS server_port,
    VERSION() AS mysql_version,
    DATABASE() AS current_database;
USE real_estate_rental_db;

SELECT COUNT(*) AS total_properties FROM PROPERTY;

SELECT * FROM PROPERTY;
USE real_estate_rental_db;

SELECT COUNT(*) AS total_properties
FROM PROPERTY;

USE real_estate_rental_db;

SELECT DATABASE();

SHOW TABLES;

SELECT COUNT(*) AS total_properties FROM PROPERTY;

SELECT * FROM PROPERTY;
