import { useCallback, useEffect, useState } from 'react';
import {
  apiBaseUrl,
  checkHealth,
  createLease,
  createProperty,
  deleteProperty,
  fetchAdminStatistics,
  fetchLandlords,
  fetchLeads,
  fetchLeases,
  fetchListings,
  fetchMaintenanceTickets,
  fetchPayments,
  fetchProperties,
  fetchTenants,
  recordPayment,
  submitLead,
  submitMaintenanceTicket,
  updateLeadStatus,
  updateLeaseStatus,
  updateMaintenanceTicketStatus,
  updatePropertyStatus,
} from './services/api';
import {
  SEED_ADMIN_STATS,
  SEED_LANDLORDS,
  SEED_LEADS,
  SEED_LEASES,
  SEED_LISTINGS,
  SEED_PAYMENTS,
  SEED_PROPERTIES,
  SEED_TENANTS,
  SEED_TICKETS,
} from './data/seedPreview';
import {
  AdminStatistics,
  AppSection,
  AvailabilityStatus,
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
  Tenant,
  TicketStatus,
  UserSession,
} from './types/rentease';
import { Navbar } from './components/Navbar';
import { MarketplaceView } from './components/MarketplaceView';
import { LandlordDashboard } from './components/LandlordDashboard';
import { TenantDashboard } from './components/TenantDashboard';
import { AdminDashboard } from './components/AdminDashboard';
import { DbmsStudioView } from './components/DbmsStudioView';
import { AuthModal } from './components/AuthModal';

export default function App() {
  const [activeSection, setActiveSection] = useState<AppSection>('marketplace');
  const [session, setSession] = useState<UserSession | null>(null);
  const [authOpen, setAuthOpen] = useState(false);

  const [apiConnected, setApiConnected] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);

  const [properties, setProperties] = useState<Property[]>(SEED_PROPERTIES);
  const [listings, setListings] = useState<Listing[]>(SEED_LISTINGS);
  const [landlords, setLandlords] = useState<Landlord[]>(SEED_LANDLORDS);
  const [tenants, setTenants] = useState<Tenant[]>(SEED_TENANTS);
  const [leases, setLeases] = useState<Lease[]>(SEED_LEASES);
  const [payments, setPayments] = useState<Payment[]>(SEED_PAYMENTS);
  const [leads, setLeads] = useState<Lead[]>(SEED_LEADS);
  const [tickets, setTickets] = useState<MaintenanceTicket[]>(SEED_TICKETS);
  const [adminStats, setAdminStats] = useState<AdminStatistics>(SEED_ADMIN_STATS);

  const refreshAllFromApi = useCallback(async () => {
    try {
      const health = await checkHealth();
      if (!health.connected) {
        setApiConnected(false);
        return;
      }

      const [
        propsRes,
        listingsRes,
        landlordsRes,
        tenantsRes,
        leasesRes,
        paymentsRes,
        leadsRes,
        ticketsRes,
        statsRes,
      ] = await Promise.all([
        fetchProperties(),
        fetchListings(),
        fetchLandlords(),
        fetchTenants(),
        fetchLeases(),
        fetchPayments(),
        fetchLeads(),
        fetchMaintenanceTickets(),
        fetchAdminStatistics(),
      ]);

      setProperties(propsRes);
      setListings(listingsRes);
      setLandlords(landlordsRes);
      setTenants(tenantsRes);
      setLeases(leasesRes);
      setPayments(paymentsRes);
      setLeads(leadsRes);
      setTickets(ticketsRes);
      setAdminStats(statsRes);
      setApiConnected(true);
    } catch {
      setApiConnected(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAllFromApi();
  }, [refreshAllFromApi]);

  const ensureLiveBackend = () => {
    if (!apiConnected) {
      throw new Error(
        `Flask/MySQL API at ${apiBaseUrl} is unreachable. Start MySQL and run "python backend/app.py" to save live database changes.`
      );
    }
  };

  const handleSubmitInquiry = async (payload: {
    property_id: number;
    tenant_name: string;
    tenant_email: string;
    tenant_phone: string;
    inquiry_message: string;
  }) => {
    ensureLiveBackend();
    await submitLead(payload);
    await refreshAllFromApi();
  };

  const handleCreateProperty = async (payload: {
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
  }) => {
    ensureLiveBackend();
    await createProperty(payload);
    await refreshAllFromApi();
  };

  const handleUpdatePropertyStatus = async (propertyId: number, status: AvailabilityStatus) => {
    ensureLiveBackend();
    await updatePropertyStatus(propertyId, status);
    await refreshAllFromApi();
  };

  const handleDeleteProperty = async (propertyId: number) => {
    ensureLiveBackend();
    await deleteProperty(propertyId);
    await refreshAllFromApi();
  };

  const handleUpdateLeadStatus = async (leadId: number, status: LeadStatus) => {
    ensureLiveBackend();
    await updateLeadStatus(leadId, status);
    await refreshAllFromApi();
  };

  const handleApproveLeadAndCreateLease = async (payload: {
    lead_id: number;
    property_id: number;
    tenant_id: number;
    monthly_rent: number;
    security_deposit: number;
  }) => {
    ensureLiveBackend();
    const today = new Date();
    const nextYear = new Date(today);
    nextYear.setFullYear(today.getFullYear() + 1);
    const start_date = today.toISOString().slice(0, 10);
    const end_date = nextYear.toISOString().slice(0, 10);

    await updateLeadStatus(payload.lead_id, 'Approved');
    await createLease({
      property_id: payload.property_id,
      tenant_id: payload.tenant_id,
      start_date,
      end_date,
      monthly_rent: payload.monthly_rent,
      security_deposit: payload.security_deposit,
      lease_status: 'Active',
    });
    await refreshAllFromApi();
  };

  const handleUpdateTicketStatus = async (ticketId: number, status: TicketStatus) => {
    ensureLiveBackend();
    await updateMaintenanceTicketStatus(ticketId, status);
    await refreshAllFromApi();
  };

  const handleRecordPayment = async (payload: {
    lease_id: number;
    tenant_id: number;
    amount: number;
    payment_method: PaymentMethod;
  }) => {
    ensureLiveBackend();
    await recordPayment(payload);
    await refreshAllFromApi();
  };

  const handleSubmitTicket = async (payload: {
    property_id: number;
    tenant_id: number;
    issue_description: string;
  }) => {
    ensureLiveBackend();
    await submitMaintenanceTicket(payload);
    await refreshAllFromApi();
  };

  const handleUpdateLeaseStatus = async (leaseId: number, status: LeaseStatus) => {
    ensureLiveBackend();
    await updateLeaseStatus(leaseId, status);
    await refreshAllFromApi();
  };

  const handleAuthenticated = (user: UserSession) => {
    setSession(user);
    if (user.role === 'landlord') setActiveSection('landlord');
    else if (user.role === 'admin') setActiveSection('admin');
    else setActiveSection('tenant');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-zinc-900">
      <Navbar
        activeSection={activeSection}
        onNavigate={setActiveSection}
        session={session}
        onOpenAuth={() => setAuthOpen(true)}
        onSignOut={() => setSession(null)}
      />

      {!loading && apiConnected === false && (
        <div className="border-b border-amber-200 bg-amber-50/90 px-6 py-2.5 text-xs text-amber-950">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
            <span>
              Flask + MySQL API at <code className="font-mono">{apiBaseUrl}</code> is not reachable.
              Displaying reference records from <code className="font-mono">database/sample_data.sql</code>;
              database writes require running Flask &amp; MySQL locally.
            </span>
            <button
              type="button"
              onClick={() => void refreshAllFromApi()}
              className="font-semibold underline underline-offset-2 hover:text-amber-800 cursor-pointer"
            >
              Retry Connection
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {activeSection === 'marketplace' && (
          <MarketplaceView
            properties={properties}
            session={session}
            onSubmitInquiry={handleSubmitInquiry}
          />
        )}

        {activeSection === 'landlord' && (
          <LandlordDashboard
            session={session}
            landlords={landlords}
            tenants={tenants}
            properties={properties}
            leads={leads}
            tickets={tickets}
            onCreateProperty={handleCreateProperty}
            onUpdatePropertyStatus={handleUpdatePropertyStatus}
            onDeleteProperty={handleDeleteProperty}
            onUpdateLeadStatus={handleUpdateLeadStatus}
            onApproveLeadAndCreateLease={handleApproveLeadAndCreateLease}
            onUpdateTicketStatus={handleUpdateTicketStatus}
          />
        )}

        {activeSection === 'tenant' && (
          <TenantDashboard
            session={session}
            tenants={tenants}
            leases={leases}
            payments={payments}
            leads={leads}
            tickets={tickets}
            onRecordPayment={handleRecordPayment}
            onSubmitTicket={handleSubmitTicket}
          />
        )}

        {activeSection === 'admin' && (
          <AdminDashboard
            stats={adminStats}
            landlords={landlords}
            tenants={tenants}
            properties={properties}
            listings={listings}
            leases={leases}
            payments={payments}
            leads={leads}
            tickets={tickets}
            onUpdateLeaseStatus={handleUpdateLeaseStatus}
          />
        )}

        {activeSection === 'dbms' && <DbmsStudioView />}
      </main>

      <footer className="border-t border-zinc-200 bg-white py-6 px-6 text-xs text-zinc-500">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-3">
          <p>
            RentEase · Real Estate Rental Marketplace DBMS · School of Computing &amp; Intelligent Systems, ITM University
          </p>
          <p>8 Normalized Entities · MySQL + Python Flask + React</p>
        </div>
      </footer>

      <AuthModal
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
        onAuthenticated={handleAuthenticated}
      />
    </div>
  );
}
