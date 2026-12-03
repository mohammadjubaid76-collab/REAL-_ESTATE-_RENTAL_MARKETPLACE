import { useState } from 'react';
import {
  AdminStatistics,
  Landlord,
  Lead,
  Lease,
  LeaseStatus,
  Listing,
  MaintenanceTicket,
  Payment,
  Property,
  Tenant,
} from '../types/rentease';

interface AdminDashboardProps {
  stats: AdminStatistics;
  landlords: Landlord[];
  tenants: Tenant[];
  properties: Property[];
  listings: Listing[];
  leases: Lease[];
  payments: Payment[];
  leads: Lead[];
  tickets: MaintenanceTicket[];
  onUpdateLeaseStatus: (leaseId: number, status: LeaseStatus) => Promise<void>;
}

type EntityTab =
  | 'LANDLORD'
  | 'TENANT'
  | 'PROPERTY'
  | 'LISTING'
  | 'LEASE'
  | 'PAYMENT'
  | 'LEAD'
  | 'MAINTENANCE_TICKET';

const ENTITY_TABS: EntityTab[] = [
  'LANDLORD',
  'PROPERTY',
  'LISTING',
  'TENANT',
  'LEASE',
  'PAYMENT',
  'LEAD',
  'MAINTENANCE_TICKET',
];

export function AdminDashboard({
  stats,
  landlords,
  tenants,
  properties,
  listings,
  leases,
  payments,
  leads,
  tickets,
  onUpdateLeaseStatus,
}: AdminDashboardProps) {
  const [activeEntity, setActiveEntity] = useState<EntityTab>('LEASE');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleLeaseChange = async (leaseId: number, status: LeaseStatus) => {
    setFeedback(null);
    try {
      await onUpdateLeaseStatus(leaseId, status);
      setFeedback({ type: 'success', text: `Lease #${leaseId} updated to ${status}.` });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update lease status.',
      });
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-6 py-10 space-y-10">
      <div className="border-b border-zinc-200 pb-6">
        <p className="text-xs font-medium text-teal-800">System Administration</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-zinc-950 mt-1">
          8-Entity Relational Overview
        </h1>
        <p className="text-sm text-zinc-500 mt-1">
          Inspect live records across all normalized tables in real_estate_rental_db.
        </p>
      </div>

      {/* KPI Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <p className="text-xs text-zinc-500">Total Properties / Active Listings</p>
          <p className="text-2xl font-semibold text-zinc-950 font-mono-tabular mt-1">
            {stats.total_properties} / {stats.active_listings}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <p className="text-xs text-zinc-500">Active Leases</p>
          <p className="text-2xl font-semibold text-zinc-950 font-mono-tabular mt-1">
            {stats.active_leases}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <p className="text-xs text-zinc-500">Completed Payment Volume</p>
          <p className="text-2xl font-semibold text-teal-800 font-mono-tabular mt-1">
            ${stats.total_payments_sum.toLocaleString()}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <p className="text-xs text-zinc-500">Pending Leads · Open Tickets</p>
          <p className="text-2xl font-semibold text-zinc-950 font-mono-tabular mt-1">
            {stats.pending_leads} · {stats.open_maintenance_tickets}
          </p>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-900'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Entity Table Explorer */}
      <div className="space-y-4">
        <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg overflow-x-auto">
          {ENTITY_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveEntity(tab)}
              className={`px-3 py-1.5 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeEntity === tab
                  ? 'bg-white text-zinc-950 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
          {activeEntity === 'LANDLORD' && (
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-xs text-zinc-500">
                  <th className="px-4 py-3 font-medium">landlord_id</th>
                  <th className="px-4 py-3 font-medium">name</th>
                  <th className="px-4 py-3 font-medium">email</th>
                  <th className="px-4 py-3 font-medium">phone</th>
                  <th className="px-4 py-3 font-medium">address</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {landlords.map((l) => (
                  <tr key={l.landlord_id}>
                    <td className="px-4 py-3 font-mono-tabular text-xs">{l.landlord_id}</td>
                    <td className="px-4 py-3 font-medium text-zinc-900">{l.name}</td>
                    <td className="px-4 py-3 text-xs text-zinc-600">{l.email}</td>
                    <td className="px-4 py-3 font-mono-tabular text-xs text-zinc-600">{l.phone}</td>
                    <td className="px-4 py-3 text-xs text-zinc-600">{l.address}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeEntity === 'TENANT' && (
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-xs text-zinc-500">
                  <th className="px-4 py-3 font-medium">tenant_id</th>
                  <th className="px-4 py-3 font-medium">name</th>
                  <th className="px-4 py-3 font-medium">email</th>
                  <th className="px-4 py-3 font-medium">phone</th>
                  <th className="px-4 py-3 font-medium">address</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {tenants.map((t) => (
                  <tr key={t.tenant_id}>
                    <td className="px-4 py-3 font-mono-tabular text-xs">{t.tenant_id}</td>
                    <td className="px-4 py-3 font-medium text-zinc-900">{t.name}</td>
                    <td className="px-4 py-3 text-xs text-zinc-600">{t.email}</td>
                    <td className="px-4 py-3 font-mono-tabular text-xs text-zinc-600">{t.phone}</td>
                    <td className="px-4 py-3 text-xs text-zinc-600">{t.address}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeEntity === 'PROPERTY' && (
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-xs text-zinc-500">
                  <th className="px-4 py-3 font-medium">property_id</th>
                  <th className="px-4 py-3 font-medium">title</th>
                  <th className="px-4 py-3 font-medium">city</th>
                  <th className="px-4 py-3 font-medium">property_type</th>
                  <th className="px-4 py-3 font-medium text-right">monthly_rent</th>
                  <th className="px-4 py-3 font-medium">availability_status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {properties.map((p) => (
                  <tr key={p.property_id}>
                    <td className="px-4 py-3 font-mono-tabular text-xs">{p.property_id}</td>
                    <td className="px-4 py-3 font-medium text-zinc-900">{p.title}</td>
                    <td className="px-4 py-3 text-xs text-zinc-600">{p.city}</td>
                    <td className="px-4 py-3 text-xs text-zinc-600">{p.property_type}</td>
                    <td className="px-4 py-3 text-right font-mono-tabular text-xs">
                      ${p.monthly_rent.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-zinc-800">
                      {p.availability_status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeEntity === 'LISTING' && (
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-xs text-zinc-500">
                  <th className="px-4 py-3 font-medium">listing_id</th>
                  <th className="px-4 py-3 font-medium">property_id</th>
                  <th className="px-4 py-3 font-medium">listing_date</th>
                  <th className="px-4 py-3 font-medium">expiry_date</th>
                  <th className="px-4 py-3 font-medium">listing_status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {listings.map((ls) => (
                  <tr key={ls.listing_id}>
                    <td className="px-4 py-3 font-mono-tabular text-xs">{ls.listing_id}</td>
                    <td className="px-4 py-3 text-xs text-zinc-800">
                      #{ls.property_id} {ls.property_title ? `· ${ls.property_title}` : ''}
                    </td>
                    <td className="px-4 py-3 font-mono-tabular text-xs text-zinc-600">
                      {ls.listing_date}
                    </td>
                    <td className="px-4 py-3 font-mono-tabular text-xs text-zinc-600">
                      {ls.expiry_date}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-zinc-900">
                      {ls.listing_status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeEntity === 'LEASE' && (
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-xs text-zinc-500">
                  <th className="px-4 py-3 font-medium">lease_id</th>
                  <th className="px-4 py-3 font-medium">Property</th>
                  <th className="px-4 py-3 font-medium">Tenant</th>
                  <th className="px-4 py-3 font-medium">Period</th>
                  <th className="px-4 py-3 font-medium text-right">monthly_rent</th>
                  <th className="px-4 py-3 font-medium">lease_status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {leases.map((le) => (
                  <tr key={le.lease_id}>
                    <td className="px-4 py-3 font-mono-tabular text-xs">{le.lease_id}</td>
                    <td className="px-4 py-3 text-xs font-medium text-zinc-900">
                      {le.property_title || `#${le.property_id}`}
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-700">
                      {le.tenant_name || `#${le.tenant_id}`}
                    </td>
                    <td className="px-4 py-3 font-mono-tabular text-xs text-zinc-600">
                      {le.start_date} to {le.end_date}
                    </td>
                    <td className="px-4 py-3 text-right font-mono-tabular text-xs">
                      ${le.monthly_rent.toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`Lease status for #${le.lease_id}`}
                        value={le.lease_status}
                        onChange={(e) =>
                          handleLeaseChange(le.lease_id, e.target.value as LeaseStatus)
                        }
                        className="rounded-md border border-zinc-300 bg-white px-2.5 py-1 text-xs text-zinc-800 focus:border-teal-700 focus:outline-none"
                      >
                        <option value="Active">Active</option>
                        <option value="Pending">Pending</option>
                        <option value="Terminated">Terminated</option>
                        <option value="Expired">Expired</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeEntity === 'PAYMENT' && (
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-xs text-zinc-500">
                  <th className="px-4 py-3 font-medium">payment_id</th>
                  <th className="px-4 py-3 font-medium">lease_id</th>
                  <th className="px-4 py-3 font-medium">Tenant</th>
                  <th className="px-4 py-3 font-medium">payment_method</th>
                  <th className="px-4 py-3 font-medium">payment_status</th>
                  <th className="px-4 py-3 font-medium text-right">amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {payments.map((p) => (
                  <tr key={p.payment_id}>
                    <td className="px-4 py-3 font-mono-tabular text-xs">{p.payment_id}</td>
                    <td className="px-4 py-3 font-mono-tabular text-xs">#{p.lease_id}</td>
                    <td className="px-4 py-3 text-xs text-zinc-800">
                      {p.tenant_name || `#${p.tenant_id}`}
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-600">{p.payment_method}</td>
                    <td className="px-4 py-3 text-xs font-medium text-emerald-700">
                      {p.payment_status}
                    </td>
                    <td className="px-4 py-3 text-right font-mono-tabular text-xs font-semibold">
                      ${p.amount.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeEntity === 'LEAD' && (
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-xs text-zinc-500">
                  <th className="px-4 py-3 font-medium">lead_id</th>
                  <th className="px-4 py-3 font-medium">tenant_name</th>
                  <th className="px-4 py-3 font-medium">tenant_email</th>
                  <th className="px-4 py-3 font-medium">Property</th>
                  <th className="px-4 py-3 font-medium">lead_status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {leads.map((ld) => (
                  <tr key={ld.lead_id}>
                    <td className="px-4 py-3 font-mono-tabular text-xs">{ld.lead_id}</td>
                    <td className="px-4 py-3 text-xs font-medium text-zinc-900">
                      {ld.tenant_name}
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-600">{ld.tenant_email}</td>
                    <td className="px-4 py-3 text-xs text-zinc-700">
                      {ld.property_title || `#${ld.property_id}`}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-zinc-800">
                      {ld.lead_status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeEntity === 'MAINTENANCE_TICKET' && (
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-xs text-zinc-500">
                  <th className="px-4 py-3 font-medium">ticket_id</th>
                  <th className="px-4 py-3 font-medium">Property</th>
                  <th className="px-4 py-3 font-medium">Tenant</th>
                  <th className="px-4 py-3 font-medium">issue_description</th>
                  <th className="px-4 py-3 font-medium">ticket_status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {tickets.map((t) => (
                  <tr key={t.ticket_id}>
                    <td className="px-4 py-3 font-mono-tabular text-xs">{t.ticket_id}</td>
                    <td className="px-4 py-3 text-xs font-medium text-zinc-900">
                      {t.property_title || `#${t.property_id}`}
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-700">
                      {t.tenant_name || `#${t.tenant_id}`}
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-600">{t.issue_description}</td>
                    <td className="px-4 py-3 text-xs font-medium text-zinc-800">
                      {t.ticket_status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
