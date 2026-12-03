-- ============================================================================
-- RentEase: Real Estate Rental Marketplace
-- Sample Seed Data for MySQL Workbench / MySQL Server
-- Demonstrating full population across all 8 entities
-- ============================================================================

USE real_estate_rental_db;

-- Clear previous data in reverse foreign-key order
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE MAINTENANCE_TICKET;
TRUNCATE TABLE PAYMENT;
TRUNCATE TABLE LEASE;
TRUNCATE TABLE `LEAD`;
TRUNCATE TABLE LISTING;
TRUNCATE TABLE PROPERTY;
TRUNCATE TABLE TENANT;
TRUNCATE TABLE LANDLORD;
SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- 1. SEED LANDLORDS
-- Passwords hashed with bcrypt representation ($2b$12$... for 'password123')
-- ============================================================================
INSERT INTO LANDLORD (landlord_id, name, email, phone, password_hash, address, created_at) VALUES
(1, 'John Smith', 'john.smith@rentease.com', '+1 (555) 234-8901', '$2b$12$e8F0sM9bA6p2vL3nQ5o1weFjHqZKlMnOpQrStUvWxYzAbCdEfGhIj', '742 Evergreen Terrace, Seattle, WA', '2024-01-10 09:30:00'),
(2, 'Sarah Jenkins', 'sarah.j@rentease.com', '+1 (555) 345-9012', '$2b$12$e8F0sM9bA6p2vL3nQ5o1weFjHqZKlMnOpQrStUvWxYzAbCdEfGhIj', '1204 Pine Grove Way, Austin, TX', '2024-01-15 11:20:00'),
(3, 'David Lee', 'david.lee@rentease.com', '+1 (555) 456-0123', '$2b$12$e8F0sM9bA6p2vL3nQ5o1weFjHqZKlMnOpQrStUvWxYzAbCdEfGhIj', '88 Marina Boulevard, San Francisco, CA', '2024-02-01 14:15:00'),
(4, 'Elena Rostova', 'elena.r@rentease.com', '+1 (555) 567-1234', '$2b$12$e8F0sM9bA6p2vL3nQ5o1weFjHqZKlMnOpQrStUvWxYzAbCdEfGhIj', '502 Michigan Avenue, Chicago, IL', '2024-02-12 16:45:00');

-- ============================================================================
-- 2. SEED PROPERTIES
-- ============================================================================
INSERT INTO PROPERTY (property_id, landlord_id, title, description, address, city, property_type, bedrooms, bathrooms, monthly_rent, security_deposit, availability_status, created_at) VALUES
(1, 1, 'The Glassline Horizon Sky Residence', 'Exclusive luxury 3-bedroom penthouse with panoramic skyline view, private balcony terrace, floor-to-ceiling glass, Italian kitchen cabinetry, and dedicated private elevator access.', '1000 2nd Avenue #34B', 'Seattle', 'Apartment', 3, 2, 3400.00, 5000.00, 'Available', '2024-02-15 10:00:00'),
(2, 2, 'Oakridge Heritage Family Villa', 'Expansive 4-bedroom two-story suburban stone estate featuring manicured private gardens, heated pool, two-car garage, chef kitchen with marble island, and cozy living fireplace.', '4502 Westlake Highland Drive', 'Austin', 'Villa', 4, 3, 4200.00, 6000.00, 'Available', '2024-02-20 12:30:00'),
(3, 3, 'SoMa Foundry Urban Brick Loft', 'Authentic industrial loft with exposed red brick walls, 14-foot timber beam ceilings, polished concrete floors, steel-frame windows, and open concept living lounge.', '720 Howard Street #302', 'San Francisco', 'Apartment', 2, 2, 3100.00, 4500.00, 'Rented', '2024-03-01 09:15:00'),
(4, 4, 'Michigan Park Waterfront Townhouse', 'Elegant 3-level contemporary townhouse overlooking park grounds. Features hardwood flooring, attached double garage, master suite with spa bathroom, and rooftop sundeck.', '145 Lakeshore Promenade', 'Chicago', 'Townhouse', 3, 3, 2850.00, 4000.00, 'Available', '2024-03-05 14:00:00'),
(5, 1, 'Capitol Hill Studio Minimalist Suite', 'Efficient designer studio apartment located steps from cafes and transit. Complete with smart home automation, built-in Murphy storage bed, and quartz countertops.', '415 Broadway East #4C', 'Seattle', 'Studio', 1, 1, 1650.00, 2000.00, 'Rented', '2024-03-10 11:00:00'),
(6, 2, 'Barton Creek Modern Condo', 'Spacious 2-bedroom condominium with scenic Hill Country views, community clubhouse pool, stainless steel appliances, and private covered patio.', '2800 South Lamar Blvd #210', 'Austin', 'Condo', 2, 2, 2450.00, 3000.00, 'Available', '2024-03-15 15:45:00');

-- ============================================================================
-- 3. SEED LISTINGS
-- ============================================================================
INSERT INTO LISTING (listing_id, property_id, listing_date, listing_status, expiry_date) VALUES
(1, 1, '2024-02-16', 'Active', '2024-08-16'),
(2, 2, '2024-02-22', 'Active', '2024-08-22'),
(3, 3, '2024-03-02', 'Expired', '2024-05-02'),
(4, 4, '2024-03-06', 'Active', '2024-09-06'),
(5, 5, '2024-03-11', 'Expired', '2024-06-11'),
(6, 6, '2024-03-16', 'Active', '2024-09-16');

-- ============================================================================
-- 4. SEED TENANTS
-- ============================================================================
INSERT INTO TENANT (tenant_id, name, email, phone, password_hash, address, created_at) VALUES
(1, 'Alex Turner', 'alex.turner@gmail.com', '+1 (555) 789-0123', '$2b$12$e8F0sM9bA6p2vL3nQ5o1weFjHqZKlMnOpQrStUvWxYzAbCdEfGhIj', '1800 Mission Street, San Francisco, CA', '2024-01-20 10:00:00'),
(2, 'Emily Davis', 'emily.davis@yahoo.com', '+1 (555) 890-1234', '$2b$12$e8F0sM9bA6p2vL3nQ5o1weFjHqZKlMnOpQrStUvWxYzAbCdEfGhIj', '302 Bellevue Way NE, Seattle, WA', '2024-02-05 13:20:00'),
(3, 'Michael Chang', 'michael.chang@outlook.com', '+1 (555) 901-2345', '$2b$12$e8F0sM9bA6p2vL3nQ5o1weFjHqZKlMnOpQrStUvWxYzAbCdEfGhIj', '1250 Colorado Street, Austin, TX', '2024-02-18 15:40:00'),
(4, 'Priya Sharma', 'priya.sharma@gmail.com', '+1 (555) 012-3456', '$2b$12$e8F0sM9bA6p2vL3nQ5o1weFjHqZKlMnOpQrStUvWxYzAbCdEfGhIj', '610 W Adams Street, Chicago, IL', '2024-02-25 17:10:00');

-- ============================================================================
-- 5. SEED LEASES
-- Note: Property 3 and 5 have Active leases
-- ============================================================================
INSERT INTO LEASE (lease_id, property_id, tenant_id, start_date, end_date, monthly_rent, security_deposit, lease_status) VALUES
(1, 3, 1, '2024-03-15', '2025-03-14', 3100.00, 4500.00, 'Active'),
(2, 5, 2, '2024-04-01', '2025-03-31', 1650.00, 2000.00, 'Active'),
(3, 4, 4, '2023-01-01', '2023-12-31', 2700.00, 3800.00, 'Expired');

-- ============================================================================
-- 6. SEED PAYMENTS
-- ============================================================================
INSERT INTO PAYMENT (payment_id, lease_id, tenant_id, amount, payment_date, payment_method, payment_status) VALUES
(1, 1, 1, 4500.00, '2024-03-15 11:00:00', 'Bank Transfer', 'Completed'),
(2, 1, 1, 3100.00, '2024-04-01 08:30:00', 'Credit Card', 'Completed'),
(3, 1, 1, 3100.00, '2024-05-01 09:15:00', 'Credit Card', 'Completed'),
(4, 2, 2, 2000.00, '2024-04-01 10:00:00', 'UPI', 'Completed'),
(5, 2, 2, 1650.00, '2024-05-01 12:45:00', 'UPI', 'Completed'),
(6, 3, 4, 2700.00, '2023-12-01 10:15:00', 'Debit Card', 'Completed');

-- ============================================================================
-- 7. SEED LEADS
-- ============================================================================
INSERT INTO `LEAD` (lead_id, property_id, tenant_name, tenant_email, tenant_phone, inquiry_message, lead_status, created_at) VALUES
(1, 1, 'Michael Chang', 'michael.chang@outlook.com', '+1 (555) 901-2345', 'Hi John, I am interested in scheduling a viewing of the Glassline Penthouse this Saturday. Is parking included?', 'Scheduled', '2024-04-10 14:22:00'),
(2, 2, 'Priya Sharma', 'priya.sharma@gmail.com', '+1 (555) 012-3456', 'Hello Sarah, We are relocating to Austin next month. Would you consider a 24-month lease for the Oakridge Villa?', 'Contacted', '2024-04-12 16:50:00'),
(3, 4, 'Marcus Brody', 'm.brody@gmail.com', '+1 (555) 123-9876', 'Is the Waterfront Townhouse pet friendly? I have a small hypoallergenic golden retriever.', 'Pending', '2024-04-15 09:10:00'),
(4, 6, 'Emily Davis', 'emily.davis@yahoo.com', '+1 (555) 890-1234', 'Looking for an apartment close to Barton Creek greenbelt. What are the typical utility costs?', 'Pending', '2024-04-18 11:30:00');

-- ============================================================================
-- 8. SEED MAINTENANCE_TICKETS
-- ============================================================================
INSERT INTO MAINTENANCE_TICKET (ticket_id, property_id, tenant_id, lead_id, issue_description, ticket_status, created_at) VALUES
(1, 3, 1, NULL, 'The kitchen dishwasher is showing an E2 error code and not draining properly after cycles.', 'In Progress', '2024-04-20 08:30:00'),
(2, 5, 2, NULL, 'Bathroom water heater pressure relief valve has a slight slow drip. Needs inspection.', 'Resolved', '2024-04-14 15:00:00'),
(3, 3, 1, NULL, 'Front entryway smart door lock keypad backlight battery is depleted.', 'Open', '2024-05-02 18:20:00');
