import { FormEvent, useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  AvailabilityStatus,
  Landlord,
  Lead,
  LeadStatus,
  MaintenanceTicket,
  Property,
  PropertyType,
  Tenant,
  TicketStatus,
  UserSession,
} from '../types/rentease';

interface LandlordDashboardProps {
  session: UserSession | null;
  landlords: Landlord[];
  tenants: Tenant[];
  properties: Property[];
  leads: Lead[];
  tickets: MaintenanceTicket[];
  onCreateProperty: (payload: {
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
  }) => Promise<void>;
  onUpdatePropertyStatus: (propertyId: number, status: AvailabilityStatus) => Promise<void>;
  onDeleteProperty: (propertyId: number) => Promise<void>;
  onUpdateLeadStatus: (leadId: number, status: LeadStatus) => Promise<void>;
  onApproveLeadAndCreateLease: (payload: {
    lead_id: number;
    property_id: number;
    tenant_id: number;
    monthly_rent: number;
    security_deposit: number;
  }) => Promise<void>;
  onUpdateTicketStatus: (ticketId: number, status: TicketStatus) => Promise<void>;
}

export function LandlordDashboard({
  session,
  landlords,
  tenants,
  properties,
  leads,
  tickets,
  onCreateProperty,
  onUpdatePropertyStatus,
  onDeleteProperty,
  onUpdateLeadStatus,
  onApproveLeadAndCreateLease,
  onUpdateTicketStatus,
}: LandlordDashboardProps) {
  const defaultLandlordId =
    session?.role === 'landlord' ? session.id : landlords[0]?.landlord_id || 1;
  const [selectedLandlordId, setSelectedLandlordId] = useState<number>(defaultLandlordId);
  const [showAddForm, setShowAddForm] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [title, setTitle] = useState('');
  const [city, setCity] = useState('Seattle');
  const [address, setAddress] = useState('');
  const [propertyType, setPropertyType] = useState<PropertyType>('Apartment');
  const [bedrooms, setBedrooms] = useState(2);
  const [bathrooms, setBathrooms] = useState(2);
  const [monthlyRent, setMonthlyRent] = useState(2600);
  const [securityDeposit, setSecurityDeposit] = useState(3500);
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  const activeLandlordId = session?.role === 'landlord' ? session.id : selectedLandlordId;

  const myProperties = useMemo(
    () => properties.filter((p) => p.landlord_id === activeLandlordId),
    [properties, activeLandlordId]
  );

  const myLeads = useMemo(
    () =>
      leads.filter((ld) => {
        if (ld.landlord_id) return ld.landlord_id === activeLandlordId;
        return myProperties.some((p) => p.property_id === ld.property_id);
      }),
    [leads, myProperties, activeLandlordId]
  );

  const myTickets = useMemo(
    () =>
      tickets.filter((t) => {
        if (t.landlord_id) return t.landlord_id === activeLandlordId;
        return myProperties.some((p) => p.property_id === t.property_id);
      }),
    [tickets, myProperties, activeLandlordId]
  );

  const handleAddProperty = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      await onCreateProperty({
        landlord_id: activeLandlordId,
        title: title.trim(),
        description: description.trim(),
        address: address.trim(),
        city: city.trim(),
        property_type: propertyType,
        bedrooms: Number(bedrooms),
        bathrooms: Number(bathrooms),
        monthly_rent: Number(monthlyRent),
        security_deposit: Number(securityDeposit),
        availability_status: 'Available',
        image_url: imageUrl.trim() || undefined,
      });
      setTitle('');
      setAddress('');
      setDescription('');
      setImageUrl('');
      setShowAddForm(false);
      setFeedback({
        type: 'success',
        text: 'Property and its Active Listing inserted atomically in MySQL.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to create property.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAction = async (fn: () => Promise<void>, successMessage: string) => {
    setFeedback(null);
    try {
      await fn();
      setFeedback({ type: 'success', text: successMessage });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Operation failed.',
      });
    }
  };

  const activeLandlord = landlords.find((l) => l.landlord_id === activeLandlordId);

  return (
    <div className="mx-auto max-w-7xl px-6 py-10 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-zinc-200 pb-6">
        <div>
          <p className="text-xs font-medium text-teal-800">Landlord Operations Portal</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-zinc-950 mt-1">
            {activeLandlord ? activeLandlord.name : 'Property Owner Console'}
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Manage rental inventory, approve prospective tenant leads into leases, and resolve service tickets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {session?.role !== 'landlord' && landlords.length > 0 && (
            <select
              aria-label="Inspect landlord account"
              value={activeLandlordId}
              onChange={(e) => setSelectedLandlordId(Number(e.target.value))}
              className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-800 focus:border-teal-700 focus:outline-none"
            >
              {landlords.map((ll) => (
                <option key={ll.landlord_id} value={ll.landlord_id}>
                  Viewing: {ll.name}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-900 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            {showAddForm ? 'Close Form' : 'Add Property'}
          </button>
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

      {/* 4-column Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <p className="text-xs text-zinc-500">Owned Properties</p>
          <p className="text-2xl font-semibold text-zinc-950 font-mono-tabular mt-1">
            {myProperties.length}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <p className="text-xs text-zinc-500">Available Units</p>
          <p className="text-2xl font-semibold text-zinc-950 font-mono-tabular mt-1">
            {myProperties.filter((p) => p.availability_status === 'Available').length}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <p className="text-xs text-zinc-500">Active Leads</p>
          <p className="text-2xl font-semibold text-zinc-950 font-mono-tabular mt-1">
            {myLeads.filter((l) => l.lead_status !== 'Rejected').length}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <p className="text-xs text-zinc-500">Open Maintenance</p>
          <p className="text-2xl font-semibold text-zinc-950 font-mono-tabular mt-1">
            {myTickets.filter((t) => ['Open', 'In Progress'].includes(t.ticket_status)).length}
          </p>
        </div>
      </div>

      {/* Add Property Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddProperty}
          className="rounded-xl border border-zinc-200 bg-white p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-zinc-950">
            Add New Property (Inserts PROPERTY + Active LISTING)
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Property Title (e.g. Harborview 2BR Loft)"
              className="rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
            />
            <input
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="City"
              className="rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
            />
            <select
              value={propertyType}
              onChange={(e) => setPropertyType(e.target.value as PropertyType)}
              className="rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
            >
              <option value="Apartment">Apartment</option>
              <option value="Villa">Villa</option>
              <option value="Condo">Condo</option>
              <option value="Townhouse">Townhouse</option>
              <option value="Studio">Studio</option>
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street Address"
              className="rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
            />
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="Optional Image URL"
              className="rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <label className="text-xs text-zinc-600 space-y-1">
              <span>Bedrooms</span>
              <input
                type="number"
                min={0}
                required
                value={bedrooms}
                onChange={(e) => setBedrooms(Number(e.target.value))}
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm font-mono-tabular focus:border-teal-700 focus:outline-none"
              />
            </label>
            <label className="text-xs text-zinc-600 space-y-1">
              <span>Bathrooms</span>
              <input
                type="number"
                min={0}
                required
                value={bathrooms}
                onChange={(e) => setBathrooms(Number(e.target.value))}
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm font-mono-tabular focus:border-teal-700 focus:outline-none"
              />
            </label>
            <label className="text-xs text-zinc-600 space-y-1">
              <span>Monthly Rent ($)</span>
              <input
                type="number"
                min={1}
                required
                value={monthlyRent}
                onChange={(e) => setMonthlyRent(Number(e.target.value))}
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm font-mono-tabular focus:border-teal-700 focus:outline-none"
              />
            </label>
            <label className="text-xs text-zinc-600 space-y-1">
              <span>Security Deposit ($)</span>
              <input
                type="number"
                min={0}
                required
                value={securityDeposit}
                onChange={(e) => setSecurityDeposit(Number(e.target.value))}
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm font-mono-tabular focus:border-teal-700 focus:outline-none"
              />
            </label>
          </div>

          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Property highlights, amenities, and neighborhood notes..."
            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
          />

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-lg border border-zinc-300 px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-teal-800 px-5 py-2 text-xs font-semibold text-white hover:bg-teal-900 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Saving...' : 'Save Property'}
            </button>
          </div>
        </form>
      )}

      {/* Property Inventory Table */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-zinc-950">Property Portfolio</h2>
        <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50 text-xs text-zinc-500">
                <th className="px-4 py-3 font-medium">ID</th>
                <th className="px-4 py-3 font-medium">Residence</th>
                <th className="px-4 py-3 font-medium">Type · City</th>
                <th className="px-4 py-3 font-medium text-right">Monthly Rent</th>
                <th className="px-4 py-3 font-medium">Availability</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {myProperties.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-zinc-500">
                    No properties owned by this landlord yet.
                  </td>
                </tr>
              ) : (
                myProperties.map((prop) => (
                  <tr key={prop.property_id} className="hover:bg-zinc-50/70">
                    <td className="px-4 py-3 font-mono-tabular text-xs text-zinc-500">
                      #{prop.property_id}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-zinc-950">{prop.title}</p>
                      <p className="text-xs text-zinc-500">{prop.address}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-600">
                      {prop.property_type} · {prop.city}
                    </td>
                    <td className="px-4 py-3 text-right font-mono-tabular font-medium text-zinc-950">
                      ${prop.monthly_rent.toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`Availability for ${prop.title}`}
                        value={prop.availability_status}
                        onChange={(e) =>
                          handleAction(
                            () =>
                              onUpdatePropertyStatus(
                                prop.property_id,
                                e.target.value as AvailabilityStatus
                              ),
                            `Updated availability for ${prop.title}.`
                          )
                        }
                        className="rounded-md border border-zinc-300 bg-white px-2.5 py-1 text-xs text-zinc-800 focus:border-teal-700 focus:outline-none"
                      >
                        <option value="Available">Available</option>
                        <option value="Rented">Rented</option>
                        <option value="Under Maintenance">Under Maintenance</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          handleAction(
                            () => onDeleteProperty(prop.property_id),
                            `Deleted ${prop.title}.`
                          )
                        }
                        title="Delete property"
                        className="inline-flex items-center gap-1 rounded-md border border-zinc-200 px-2.5 py-1 text-xs text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Tenant Leads Management */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-zinc-950">Rental Inquiries (LEAD)</h2>
        <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50 text-xs text-zinc-500">
                <th className="px-4 py-3 font-medium">Prospective Tenant</th>
                <th className="px-4 py-3 font-medium">Property</th>
                <th className="px-4 py-3 font-medium">Message</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Workflow</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {myLeads.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-xs text-zinc-500">
                    No rental inquiries received for these properties.
                  </td>
                </tr>
              ) : (
                myLeads.map((lead) => {
                  const matchedProp = myProperties.find((p) => p.property_id === lead.property_id);
                  const matchedTenant =
                    tenants.find(
                      (t) => t.email.toLowerCase() === lead.tenant_email.toLowerCase()
                    ) || tenants[0];
                  return (
                    <tr key={lead.lead_id} className="hover:bg-zinc-50/70">
                      <td className="px-4 py-3">
                        <p className="font-medium text-zinc-950">{lead.tenant_name}</p>
                        <p className="text-xs text-zinc-500">
                          {lead.tenant_email} · {lead.tenant_phone}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-700">
                        {lead.property_title || matchedProp?.title || `Property #${lead.property_id}`}
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-600 max-w-xs">
                        {lead.inquiry_message}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          aria-label={`Lead status for ${lead.tenant_name}`}
                          value={lead.lead_status}
                          onChange={(e) =>
                            handleAction(
                              () =>
                                onUpdateLeadStatus(lead.lead_id, e.target.value as LeadStatus),
                              `Lead #${lead.lead_id} marked ${e.target.value}.`
                            )
                          }
                          className="rounded-md border border-zinc-300 bg-white px-2.5 py-1 text-xs text-zinc-800 focus:border-teal-700 focus:outline-none"
                        >
                          <option value="Pending">Pending</option>
                          <option value="Contacted">Contacted</option>
                          <option value="Scheduled">Scheduled</option>
                          <option value="Approved">Approved</option>
                          <option value="Rejected">Rejected</option>
                        </select>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {lead.lead_status !== 'Approved' &&
                          matchedProp?.availability_status === 'Available' &&
                          matchedTenant && (
                            <button
                              type="button"
                              onClick={() =>
                                handleAction(
                                  () =>
                                    onApproveLeadAndCreateLease({
                                      lead_id: lead.lead_id,
                                      property_id: matchedProp.property_id,
                                      tenant_id: matchedTenant.tenant_id,
                                      monthly_rent: matchedProp.monthly_rent,
                                      security_deposit: matchedProp.security_deposit,
                                    }),
                                  `Approved lead and activated lease for ${matchedProp.title}.`
                                )
                              }
                              className="rounded-md bg-teal-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-900 whitespace-nowrap cursor-pointer"
                            >
                              Approve & Lease
                            </button>
                          )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Maintenance Tickets Queue */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-zinc-950">Maintenance Requests</h2>
        <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50 text-xs text-zinc-500">
                <th className="px-4 py-3 font-medium">Ticket</th>
                <th className="px-4 py-3 font-medium">Property</th>
                <th className="px-4 py-3 font-medium">Tenant</th>
                <th className="px-4 py-3 font-medium">Issue</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {myTickets.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-xs text-zinc-500">
                    No maintenance tickets logged for your properties.
                  </td>
                </tr>
              ) : (
                myTickets.map((ticket) => (
                  <tr key={ticket.ticket_id} className="hover:bg-zinc-50/70">
                    <td className="px-4 py-3 font-mono-tabular text-xs text-zinc-500">
                      #{ticket.ticket_id}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-zinc-900">
                      {ticket.property_title || `Property #${ticket.property_id}`}
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-600">
                      {ticket.tenant_name || `Tenant #${ticket.tenant_id}`}
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-700 max-w-md">
                      {ticket.issue_description}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`Ticket status for #${ticket.ticket_id}`}
                        value={ticket.ticket_status}
                        onChange={(e) =>
                          handleAction(
                            () =>
                              onUpdateTicketStatus(
                                ticket.ticket_id,
                                e.target.value as TicketStatus
                              ),
                            `Ticket #${ticket.ticket_id} updated to ${e.target.value}.`
                          )
                        }
                        className="rounded-md border border-zinc-300 bg-white px-2.5 py-1 text-xs text-zinc-800 focus:border-teal-700 focus:outline-none"
                      >
                        <option value="Open">Open</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                        <option value="Closed">Closed</option>
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
