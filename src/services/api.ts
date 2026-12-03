import {
  AdminStatistics,
  Landlord,
  Lead,
  LeadStatus,
  Lease,
  LeaseStatus,
  Listing,
  MaintenanceTicket,
  Payment,
  PaymentMethod,
  Property,
  PropertyType,
  AvailabilityStatus,
  SqlQueryResult,
  Tenant,
  TicketStatus,
  UserRole,
  UserSession,
} from '../types/rentease';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:5000/api').replace(/\/$/, '');

async function requestJson<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data as T;
}

export const apiBaseUrl = API_BASE;

export async function checkHealth(): Promise<{
  connected: boolean;
  mysqlVersion?: string;
  database?: string;
}> {
  const res = await requestJson<{
    database?: { status?: string; mysql_version?: string; database?: string };
  }>('/health');
  return {
    connected: res.database?.status === 'connected',
    mysqlVersion: res.database?.mysql_version,
    database: res.database?.database,
  };
}

export async function loginUser(payload: {
  email: string;
  password: string;
  role?: UserRole;
}): Promise<{ user: UserSession; token: string }> {
  return requestJson<{ user: UserSession; token: string }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function registerUser(payload: {
  role: 'tenant' | 'landlord';
  name: string;
  email: string;
  phone: string;
  password: string;
  address: string;
}): Promise<{ user: UserSession }> {
  return requestJson<{ user: UserSession }>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchProperties(filters?: {
  city?: string;
  property_type?: string;
  max_rent?: string;
  availability_status?: string;
  landlord_id?: number;
}): Promise<Property[]> {
  const params = new URLSearchParams();
  if (filters?.city) params.set('city', filters.city);
  if (filters?.property_type) params.set('property_type', filters.property_type);
  if (filters?.max_rent) params.set('max_rent', filters.max_rent);
  if (filters?.availability_status) params.set('availability_status', filters.availability_status);
  if (filters?.landlord_id) params.set('landlord_id', String(filters.landlord_id));
  const qs = params.toString();
  return requestJson<Property[]>(`/properties${qs ? `?${qs}` : ''}`);
}

export async function createProperty(payload: {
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
  image_url?: string;
}): Promise<{ message: string; property_id: number }> {
  return requestJson<{ message: string; property_id: number }>('/properties', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updatePropertyStatus(
  propertyId: number,
  availability_status: AvailabilityStatus
): Promise<{ message: string }> {
  return requestJson<{ message: string }>(`/properties/${propertyId}`, {
    method: 'PUT',
    body: JSON.stringify({ availability_status }),
  });
}

export async function deleteProperty(propertyId: number): Promise<{ message: string }> {
  return requestJson<{ message: string }>(`/properties/${propertyId}`, {
    method: 'DELETE',
  });
}

export async function fetchListings(): Promise<Listing[]> {
  return requestJson<Listing[]>('/listings');
}

export async function fetchLandlords(): Promise<Landlord[]> {
  return requestJson<Landlord[]>('/landlords');
}

export async function fetchTenants(): Promise<Tenant[]> {
  return requestJson<Tenant[]>('/tenants');
}

export async function fetchLeads(params?: {
  landlord_id?: number;
  tenant_email?: string;
}): Promise<Lead[]> {
  const qs = new URLSearchParams();
  if (params?.landlord_id) qs.set('landlord_id', String(params.landlord_id));
  if (params?.tenant_email) qs.set('tenant_email', params.tenant_email);
  const query = qs.toString();
  return requestJson<Lead[]>(`/leads${query ? `?${query}` : ''}`);
}

export async function submitLead(payload: {
  property_id: number;
  tenant_name: string;
  tenant_email: string;
  tenant_phone: string;
  inquiry_message: string;
}): Promise<{ message: string; lead_id: number }> {
  return requestJson<{ message: string; lead_id: number }>('/leads', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateLeadStatus(
  leadId: number,
  lead_status: LeadStatus
): Promise<{ message: string }> {
  return requestJson<{ message: string }>(`/leads/${leadId}`, {
    method: 'PUT',
    body: JSON.stringify({ lead_status }),
  });
}

export async function fetchLeases(params?: {
  tenant_id?: number;
  landlord_id?: number;
}): Promise<Lease[]> {
  const qs = new URLSearchParams();
  if (params?.tenant_id) qs.set('tenant_id', String(params.tenant_id));
  if (params?.landlord_id) qs.set('landlord_id', String(params.landlord_id));
  const query = qs.toString();
  return requestJson<Lease[]>(`/leases${query ? `?${query}` : ''}`);
}

export async function createLease(payload: {
  property_id: number;
  tenant_id: number;
  start_date: string;
  end_date: string;
  monthly_rent: number;
  security_deposit: number;
  lease_status?: LeaseStatus;
}): Promise<{ message: string; lease_id: number }> {
  return requestJson<{ message: string; lease_id: number }>('/leases', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateLeaseStatus(
  leaseId: number,
  lease_status: LeaseStatus
): Promise<{ message: string }> {
  return requestJson<{ message: string }>(`/leases/${leaseId}`, {
    method: 'PUT',
    body: JSON.stringify({ lease_status }),
  });
}

export async function fetchPayments(params?: {
  tenant_id?: number;
  landlord_id?: number;
}): Promise<Payment[]> {
  const qs = new URLSearchParams();
  if (params?.tenant_id) qs.set('tenant_id', String(params.tenant_id));
  if (params?.landlord_id) qs.set('landlord_id', String(params.landlord_id));
  const query = qs.toString();
  return requestJson<Payment[]>(`/payments${query ? `?${query}` : ''}`);
}

export async function recordPayment(payload: {
  lease_id: number;
  tenant_id: number;
  amount: number;
  payment_method: PaymentMethod;
}): Promise<{ message: string; payment_id: number }> {
  return requestJson<{ message: string; payment_id: number }>('/payments', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchMaintenanceTickets(params?: {
  tenant_id?: number;
  landlord_id?: number;
}): Promise<MaintenanceTicket[]> {
  const qs = new URLSearchParams();
  if (params?.tenant_id) qs.set('tenant_id', String(params.tenant_id));
  if (params?.landlord_id) qs.set('landlord_id', String(params.landlord_id));
  const query = qs.toString();
  return requestJson<MaintenanceTicket[]>(`/maintenance${query ? `?${query}` : ''}`);
}

export async function submitMaintenanceTicket(payload: {
  property_id: number;
  tenant_id: number;
  issue_description: string;
}): Promise<{ message: string; ticket_id: number }> {
  return requestJson<{ message: string; ticket_id: number }>('/maintenance', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateMaintenanceTicketStatus(
  ticketId: number,
  ticket_status: TicketStatus
): Promise<{ message: string }> {
  return requestJson<{ message: string }>(`/maintenance/${ticketId}`, {
    method: 'PUT',
    body: JSON.stringify({ ticket_status }),
  });
}

export async function fetchAdminStatistics(): Promise<AdminStatistics> {
  return requestJson<AdminStatistics>('/admin/statistics');
}

export async function executeSqlQuery(query: string): Promise<SqlQueryResult> {
  return requestJson<SqlQueryResult>('/dbms/execute-query', {
    method: 'POST',
    body: JSON.stringify({ query }),
  });
}
