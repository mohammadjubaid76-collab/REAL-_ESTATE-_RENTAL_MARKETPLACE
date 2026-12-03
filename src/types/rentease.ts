export type UserRole = 'tenant' | 'landlord' | 'admin';

export type PropertyType = 'Apartment' | 'Villa' | 'Condo' | 'Townhouse' | 'Studio';
export type AvailabilityStatus = 'Available' | 'Rented' | 'Under Maintenance' | 'Inactive';
export type ListingStatus = 'Active' | 'Expired' | 'Draft' | 'Archived';
export type LeaseStatus = 'Active' | 'Pending' | 'Terminated' | 'Expired';
export type PaymentMethod = 'Credit Card' | 'Debit Card' | 'Bank Transfer' | 'UPI' | 'Cash' | 'Cheque';
export type PaymentStatus = 'Completed' | 'Pending' | 'Failed' | 'Refunded';
export type LeadStatus = 'Pending' | 'Contacted' | 'Scheduled' | 'Approved' | 'Rejected';
export type TicketStatus = 'Open' | 'In Progress' | 'Resolved' | 'Closed';

export interface UserSession {
  id: number;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  role: UserRole;
  token?: string;
}

export interface Landlord {
  landlord_id: number;
  name: string;
  email: string;
  phone: string;
  address: string;
  created_at: string;
}

export interface Tenant {
  tenant_id: number;
  name: string;
  email: string;
  phone: string;
  address: string;
  created_at: string;
}

export interface Property {
  property_id: number;
  landlord_id: number;
  title: string;
  description: string;
  address: string;
  city: string;
  property_type: PropertyType;
  bedrooms: number;
  bathrooms: number;
  monthly_rent: number;
  security_deposit: number;
  availability_status: AvailabilityStatus;
  image_url?: string | null;
  created_at: string;
  landlord_name?: string;
  landlord_email?: string;
  landlord_phone?: string;
  listing_id?: number | null;
  listing_status?: ListingStatus | null;
  expiry_date?: string | null;
}

export interface Listing {
  listing_id: number;
  property_id: number;
  listing_date: string;
  listing_status: ListingStatus;
  expiry_date: string;
  property_title?: string;
  city?: string;
  property_type?: PropertyType;
  monthly_rent?: number;
  availability_status?: AvailabilityStatus;
}

export interface Lease {
  lease_id: number;
  property_id: number;
  tenant_id: number;
  start_date: string;
  end_date: string;
  monthly_rent: number;
  security_deposit: number;
  lease_status: LeaseStatus;
  property_title?: string;
  city?: string;
  address?: string;
  landlord_id?: number;
  landlord_name?: string;
  landlord_email?: string;
  tenant_name?: string;
  tenant_email?: string;
  tenant_phone?: string;
}

export interface Payment {
  payment_id: number;
  lease_id: number;
  tenant_id: number;
  amount: number;
  payment_date: string;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  property_title?: string;
  city?: string;
  tenant_name?: string;
  tenant_email?: string;
  landlord_name?: string;
}

export interface Lead {
  lead_id: number;
  property_id: number;
  tenant_name: string;
  tenant_email: string;
  tenant_phone: string;
  inquiry_message: string;
  lead_status: LeadStatus;
  created_at: string;
  property_title?: string;
  city?: string;
  monthly_rent?: number;
  landlord_id?: number;
  landlord_name?: string;
}

export interface MaintenanceTicket {
  ticket_id: number;
  property_id: number;
  tenant_id: number;
  lead_id?: number | null;
  issue_description: string;
  ticket_status: TicketStatus;
  created_at: string;
  property_title?: string;
  city?: string;
  address?: string;
  landlord_id?: number;
  landlord_name?: string;
  tenant_name?: string;
  tenant_phone?: string;
}

export interface AdminStatistics {
  total_landlords: number;
  total_tenants: number;
  total_properties: number;
  active_listings: number;
  active_leases: number;
  total_payments_sum: number;
  pending_leads: number;
  open_maintenance_tickets: number;
}

export interface SqlQueryResult {
  success: boolean;
  rows_affected?: number;
  columns?: string[];
  data?: Record<string, unknown>[];
  message?: string;
  error?: string;
}

export type AppSection = 'marketplace' | 'landlord' | 'tenant' | 'admin' | 'dbms';
