import { FormEvent, useMemo, useState } from 'react';
import {
  Lead,
  Lease,
  MaintenanceTicket,
  Payment,
  PaymentMethod,
  Tenant,
  UserSession,
} from '../types/rentease';

interface TenantDashboardProps {
  session: UserSession | null;
  tenants: Tenant[];
  leases: Lease[];
  payments: Payment[];
  leads: Lead[];
  tickets: MaintenanceTicket[];
  onRecordPayment: (payload: {
    lease_id: number;
    tenant_id: number;
    amount: number;
    payment_method: PaymentMethod;
  }) => Promise<void>;
  onSubmitTicket: (payload: {
    property_id: number;
    tenant_id: number;
    issue_description: string;
  }) => Promise<void>;
}

export function TenantDashboard({
  session,
  tenants,
  leases,
  payments,
  leads,
  tickets,
  onRecordPayment,
  onSubmitTicket,
}: TenantDashboardProps) {
  const defaultTenantId = session?.role === 'tenant' ? session.id : tenants[0]?.tenant_id || 1;
  const [selectedTenantId, setSelectedTenantId] = useState<number>(defaultTenantId);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Credit Card');
  const [customAmount, setCustomAmount] = useState<string>('');
  const [issueDescription, setIssueDescription] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [submittingTicket, setSubmittingTicket] = useState(false);

  const activeTenantId = session?.role === 'tenant' ? session.id : selectedTenantId;
  const activeTenant = tenants.find((t) => t.tenant_id === activeTenantId);

  const myLeases = useMemo(
    () => leases.filter((l) => l.tenant_id === activeTenantId),
    [leases, activeTenantId]
  );

  const activeLease = myLeases.find((l) => l.lease_status === 'Active') || myLeases[0] || null;

  const myPayments = useMemo(
    () => payments.filter((p) => p.tenant_id === activeTenantId),
    [payments, activeTenantId]
  );

  const myTickets = useMemo(
    () => tickets.filter((t) => t.tenant_id === activeTenantId),
    [tickets, activeTenantId]
  );

  const myLeads = useMemo(() => {
    if (!activeTenant) return [];
    return leads.filter(
      (ld) => ld.tenant_email.toLowerCase() === activeTenant.email.toLowerCase()
    );
  }, [leads, activeTenant]);

  const totalPaid = useMemo(
    () =>
      myPayments
        .filter((p) => p.payment_status === 'Completed')
        .reduce((sum, p) => sum + p.amount, 0),
    [myPayments]
  );

  const handlePayRent = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeLease) return;
    setSubmittingPayment(true);
    setFeedback(null);
    const amountToPay = customAmount ? Number(customAmount) : activeLease.monthly_rent;
    try {
      await onRecordPayment({
        lease_id: activeLease.lease_id,
        tenant_id: activeTenantId,
        amount: amountToPay,
        payment_method: paymentMethod,
      });
      setCustomAmount('');
      setFeedback({
        type: 'success',
        text: `Recorded $${amountToPay.toLocaleString()} rent payment via ${paymentMethod}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Payment failed.',
      });
    } finally {
      setSubmittingPayment(false);
    }
  };

  const handleSubmitMaintenance = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeLease) return;
    setSubmittingTicket(true);
    setFeedback(null);
    try {
      await onSubmitTicket({
        property_id: activeLease.property_id,
        tenant_id: activeTenantId,
        issue_description: issueDescription.trim(),
      });
      setIssueDescription('');
      setFeedback({
        type: 'success',
        text: 'Maintenance ticket submitted to the property owner.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to submit maintenance ticket.',
      });
    } finally {
      setSubmittingTicket(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-6 py-10 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-zinc-200 pb-6">
        <div>
          <p className="text-xs font-medium text-teal-800">Tenant Residency & Ledger</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-zinc-950 mt-1">
            {activeTenant ? activeTenant.name : 'Tenant Account'}
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Review your active lease terms, record rent payments, and submit maintenance requests.
          </p>
        </div>

        {session?.role !== 'tenant' && tenants.length > 0 && (
          <select
            aria-label="Inspect tenant account"
            value={activeTenantId}
            onChange={(e) => setSelectedTenantId(Number(e.target.value))}
            className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-800 focus:border-teal-700 focus:outline-none"
          >
            {tenants.map((t) => (
              <option key={t.tenant_id} value={t.tenant_id}>
                Viewing: {t.name}
              </option>
            ))}
          </select>
        )}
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

      {/* Active Lease + Payment Action Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-zinc-200 bg-white p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs text-zinc-500">Current Lease Agreement</p>
              <h2 className="text-xl font-semibold text-zinc-950 mt-0.5">
                {activeLease
                  ? activeLease.property_title || `Property #${activeLease.property_id}`
                  : 'No Lease Found'}
              </h2>
              {activeLease?.address && (
                <p className="text-xs text-zinc-500 mt-0.5">
                  {activeLease.address} · {activeLease.city}
                </p>
              )}
            </div>
            {activeLease && (
              <span
                className={`text-xs font-semibold ${
                  activeLease.lease_status === 'Active' ? 'text-emerald-700' : 'text-zinc-600'
                }`}
              >
                {activeLease.lease_status}
              </span>
            )}
          </div>

          {activeLease ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-zinc-200 pt-4">
              <div>
                <p className="text-xs text-zinc-500">Monthly Rent</p>
                <p className="text-lg font-semibold text-zinc-950 font-mono-tabular mt-0.5">
                  ${activeLease.monthly_rent.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-xs text-zinc-500">Security Deposit</p>
                <p className="text-lg font-semibold text-zinc-950 font-mono-tabular mt-0.5">
                  ${activeLease.security_deposit.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-xs text-zinc-500">Lease Term</p>
                <p className="text-xs font-mono-tabular text-zinc-900 mt-1.5">
                  {activeLease.start_date} to {activeLease.end_date}
                </p>
              </div>
              <div>
                <p className="text-xs text-zinc-500">Total Paid</p>
                <p className="text-lg font-semibold text-teal-800 font-mono-tabular mt-0.5">
                  ${totalPaid.toLocaleString()}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-zinc-500">
              Submit an inquiry in the Marketplace to begin a rental lease.
            </p>
          )}
        </div>

        <form
          onSubmit={handlePayRent}
          className="lg:col-span-5 rounded-xl border border-zinc-200 bg-white p-6 space-y-4"
        >
          <h3 className="text-base font-semibold text-zinc-950">Pay Monthly Rent</h3>
          {activeLease ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="text-xs text-zinc-600 space-y-1">
                  <span>Amount ($)</span>
                  <input
                    type="number"
                    min={1}
                    step="0.01"
                    value={customAmount}
                    onChange={(e) => setCustomAmount(e.target.value)}
                    placeholder={String(activeLease.monthly_rent)}
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm font-mono-tabular focus:border-teal-700 focus:outline-none"
                  />
                </label>
                <label className="text-xs text-zinc-600 space-y-1">
                  <span>Payment Method</span>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
                  >
                    <option value="Credit Card">Credit Card</option>
                    <option value="Debit Card">Debit Card</option>
                    <option value="UPI">UPI</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cash">Cash</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </label>
              </div>
              <button
                type="submit"
                disabled={submittingPayment}
                className="w-full rounded-lg bg-teal-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-900 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submittingPayment
                  ? 'Processing Payment...'
                  : `Record $${(customAmount
                      ? Number(customAmount)
                      : activeLease.monthly_rent
                    ).toLocaleString()} Payment`}
              </button>
            </>
          ) : (
            <p className="text-xs text-zinc-500">An active lease is required to record rent payments.</p>
          )}
        </form>
      </div>

      {/* Payment Ledger */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-zinc-950">Payment Ledger</h2>
        <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50 text-xs text-zinc-500">
                <th className="px-4 py-3 font-medium">Payment ID</th>
                <th className="px-4 py-3 font-medium">Property</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Method</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {myPayments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-zinc-500">
                    No payment transactions recorded for this tenant.
                  </td>
                </tr>
              ) : (
                myPayments.map((pay) => (
                  <tr key={pay.payment_id} className="hover:bg-zinc-50/70">
                    <td className="px-4 py-3 font-mono-tabular text-xs text-zinc-500">
                      #{pay.payment_id}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-zinc-900">
                      {pay.property_title || `Lease #${pay.lease_id}`}
                    </td>
                    <td className="px-4 py-3 font-mono-tabular text-xs text-zinc-600">
                      {pay.payment_date.slice(0, 10)}
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-700">{pay.payment_method}</td>
                    <td className="px-4 py-3 text-xs font-medium text-emerald-700">
                      {pay.payment_status}
                    </td>
                    <td className="px-4 py-3 text-right font-mono-tabular font-semibold text-zinc-950">
                      ${pay.amount.toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Maintenance Submission & History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSubmitMaintenance}
          className="lg:col-span-5 rounded-xl border border-zinc-200 bg-white p-6 space-y-4 h-fit"
        >
          <h3 className="text-base font-semibold text-zinc-950">Report Maintenance Issue</h3>
          {activeLease ? (
            <>
              <p className="text-xs text-zinc-500">
                Unit: <span className="font-medium text-zinc-800">{activeLease.property_title}</span>
              </p>
              <textarea
                rows={4}
                required
                value={issueDescription}
                onChange={(e) => setIssueDescription(e.target.value)}
                placeholder="Describe the plumbing, electrical, appliance, or lock issue..."
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
              />
              <button
                type="submit"
                disabled={submittingTicket}
                className="w-full rounded-lg bg-zinc-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submittingTicket ? 'Submitting Ticket...' : 'Submit Maintenance Ticket'}
              </button>
            </>
          ) : (
            <p className="text-xs text-zinc-500">
              Maintenance tickets can only be opened on a leased property.
            </p>
          )}
        </form>

        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-3">
            <h2 className="text-lg font-semibold text-zinc-950">Your Maintenance Tickets</h2>
            <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200 bg-zinc-50 text-xs text-zinc-500">
                    <th className="px-4 py-3 font-medium">ID</th>
                    <th className="px-4 py-3 font-medium">Issue</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {myTickets.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-4 py-6 text-center text-xs text-zinc-500">
                        No maintenance tickets submitted.
                      </td>
                    </tr>
                  ) : (
                    myTickets.map((t) => (
                      <tr key={t.ticket_id}>
                        <td className="px-4 py-3 font-mono-tabular text-xs text-zinc-500">
                          #{t.ticket_id}
                        </td>
                        <td className="px-4 py-3 text-xs text-zinc-800">{t.issue_description}</td>
                        <td className="px-4 py-3 text-xs font-medium text-zinc-800 whitespace-nowrap">
                          {t.ticket_status}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-lg font-semibold text-zinc-950">Submitted Inquiries</h2>
            <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200 bg-zinc-50 text-xs text-zinc-500">
                    <th className="px-4 py-3 font-medium">Property</th>
                    <th className="px-4 py-3 font-medium">Message</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {myLeads.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-4 py-6 text-center text-xs text-zinc-500">
                        No property inquiries submitted by this tenant email.
                      </td>
                    </tr>
                  ) : (
                    myLeads.map((ld) => (
                      <tr key={ld.lead_id}>
                        <td className="px-4 py-3 text-xs font-medium text-zinc-900">
                          {ld.property_title || `Property #${ld.property_id}`}
                        </td>
                        <td className="px-4 py-3 text-xs text-zinc-600">{ld.inquiry_message}</td>
                        <td className="px-4 py-3 text-xs font-medium text-teal-800 whitespace-nowrap">
                          {ld.lead_status}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
