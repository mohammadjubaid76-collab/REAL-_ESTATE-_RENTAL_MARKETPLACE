-- ============================================================================
-- RentEase: Real Estate Rental Marketplace
-- Migration 001: Add optional image_url column to PROPERTY
-- Preserves all existing rows; safe for existing installations.
-- ============================================================================

USE real_estate_rental_db;

SET @col_exists := (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'PROPERTY'
    AND COLUMN_NAME = 'image_url'
);

SET @ddl := IF(
  @col_exists = 0,
  'ALTER TABLE PROPERTY ADD COLUMN image_url VARCHAR(1000) NULL AFTER availability_status;',
  'SELECT ''Column image_url already exists on PROPERTY'' AS migration_status;'
);

PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
