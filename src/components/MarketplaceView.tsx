import { FormEvent, useMemo, useState } from 'react';
import { ArrowRight, MapPin, Search, X } from 'lucide-react';
import { Lead, Property, PropertyType, UserSession } from '../types/rentease';
import { PropertyImage } from './PropertyImage';

interface MarketplaceViewProps {
  properties: Property[];
  session: UserSession | null;
  onSubmitInquiry: (payload: {
    property_id: number;
    tenant_name: string;
    tenant_email: string;
    tenant_phone: string;
    inquiry_message: string;
  }) => Promise<Lead | void>;
}

const PROPERTY_TYPES: ('All' | PropertyType)[] = [
  'All',
  'Apartment',
  'Villa',
  'Condo',
  'Townhouse',
  'Studio',
];

export function MarketplaceView({
  properties,
  session,
  onSubmitInquiry,
}: MarketplaceViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<'All' | PropertyType>('All');
  const [selectedCity, setSelectedCity] = useState('All');
  const [availabilityFilter, setAvailabilityFilter] = useState<'All' | 'Available'>('All');
  const [maxRent, setMaxRent] = useState('');
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);

  const [tenantName, setTenantName] = useState(session?.name || '');
  const [tenantEmail, setTenantEmail] = useState(session?.email || '');
  const [tenantPhone, setTenantPhone] = useState(session?.phone || '');
  const [inquiryMessage, setInquiryMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const cities = useMemo(() => {
    const unique = Array.from(new Set(properties.map((p) => p.city).filter(Boolean)));
    return ['All', ...unique];
  }, [properties]);

  const filteredProperties = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const maxNum = maxRent ? Number(maxRent) : Infinity;

    return properties.filter((prop) => {
      if (selectedType !== 'All' && prop.property_type !== selectedType) return false;
      if (selectedCity !== 'All' && prop.city !== selectedCity) return false;
      if (availabilityFilter === 'Available' && prop.availability_status !== 'Available') return false;
      if (Number.isFinite(maxNum) && prop.monthly_rent > maxNum) return false;
      if (q) {
        const hay = `${prop.title} ${prop.city} ${prop.address} ${prop.property_type}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [properties, searchTerm, selectedType, selectedCity, availabilityFilter, maxRent]);

  const featuredProperty = useMemo(
    () => properties.find((p) => p.availability_status === 'Available') || properties[0] || null,
    [properties]
  );

  const openPropertyDetail = (prop: Property) => {
    setSelectedProperty(prop);
    setFeedback(null);
    setTenantName(session?.name || '');
    setTenantEmail(session?.email || '');
    setTenantPhone(session?.phone || '');
    setInquiryMessage(
      `Hello ${prop.landlord_name || 'Owner'}, I would like to schedule a viewing for ${prop.title}.`
    );
  };

  const handleInquirySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedProperty) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await onSubmitInquiry({
        property_id: selectedProperty.property_id,
        tenant_name: tenantName.trim(),
        tenant_email: tenantEmail.trim(),
        tenant_phone: tenantPhone.trim(),
        inquiry_message: inquiryMessage.trim(),
      });
      setFeedback({
        type: 'success',
        text: 'Rental inquiry recorded in the LEAD table. The landlord can now review and approve it.',
      });
      setInquiryMessage('');
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to submit inquiry.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const availableCount = properties.filter((p) => p.availability_status === 'Available').length;

  return (
    <div className="mx-auto max-w-7xl px-6 py-10 space-y-14">
      {/* Split Architectural Hero */}
      {featuredProperty && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch border-b border-zinc-200 pb-12">
          <div className="lg:col-span-6 flex flex-col justify-between space-y-6 py-2">
            <div className="space-y-4">
              <p className="text-xs font-medium tracking-wide text-teal-800">
                Curated Residential Leases · Verified Relational Inventory
              </p>
              <h1
                className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-zinc-950 leading-[1.05]"
                style={{ textWrap: 'balance' }}
              >
                Find Your Next Home With Transparent Lease Records
              </h1>
              <p className="text-base text-zinc-600 max-w-xl leading-relaxed">
                Explore verified apartments, villas, townhouses, and studios backed by single-active-lease
                integrity, direct landlord inquiries, and tracked rental payments.
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search by city, residence, or street..."
                    className="w-full rounded-lg border border-zinc-300 bg-white pl-10 pr-4 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => openPropertyDetail(featuredProperty)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Inspect Featured Home
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-6 pt-4 border-t border-zinc-200">
                <div>
                  <p className="text-xs text-zinc-500">Available Homes</p>
                  <p className="text-2xl font-semibold text-zinc-950 tabular-nums mt-0.5">
                    {availableCount}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Cities Covered</p>
                  <p className="text-2xl font-semibold text-zinc-950 tabular-nums mt-0.5">
                    {Math.max(0, cities.length - 1)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Starting Monthly</p>
                  <p className="text-2xl font-semibold text-zinc-950 font-mono-tabular mt-0.5">
                    $
                    {properties.length
                      ? Math.min(...properties.map((p) => p.monthly_rent)).toLocaleString()
                      : '0'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-72 sm:h-96 lg:h-full min-h-[340px] overflow-hidden rounded-xl border border-zinc-200 bg-stone-100">
              <PropertyImage property={featuredProperty} className="lg:h-full" />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/45 to-transparent p-6 text-white">
                <p className="text-xs text-zinc-200">
                  {featuredProperty.property_type} · {featuredProperty.city} ·{' '}
                  {featuredProperty.bedrooms} Bed / {featuredProperty.bathrooms} Bath
                </p>
                <div className="mt-1 flex items-baseline justify-between gap-4">
                  <h2 className="text-xl font-semibold leading-snug">{featuredProperty.title}</h2>
                  <span className="text-lg font-mono-tabular font-semibold whitespace-nowrap shrink-0">
                    ${featuredProperty.monthly_rent.toLocaleString()}/mo
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Filter Bar + 3-Column Marketplace Grid */}
      <section className="space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg overflow-x-auto">
            {PROPERTY_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setSelectedType(type)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedType === type
                    ? 'bg-white text-zinc-950 shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                {type}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Filter by city"
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-800 focus:border-teal-700 focus:outline-none"
            >
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c === 'All' ? 'All Cities' : c}
                </option>
              ))}
            </select>

            <input
              type="number"
              min={0}
              step={100}
              value={maxRent}
              onChange={(e) => setMaxRent(e.target.value)}
              placeholder="Max rent ($)"
              className="w-32 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-800 placeholder:text-zinc-400 font-mono-tabular focus:border-teal-700 focus:outline-none"
            />

            <button
              type="button"
              onClick={() =>
                setAvailabilityFilter((prev) => (prev === 'All' ? 'Available' : 'All'))
              }
              className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                availabilityFilter === 'Available'
                  ? 'border-teal-700 bg-teal-50 text-teal-900'
                  : 'border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50'
              }`}
            >
              {availabilityFilter === 'Available' ? 'Showing Available Only' : 'Show Available Only'}
            </button>
          </div>
        </div>

        {filteredProperties.length === 0 ? (
          <div className="rounded-xl border border-zinc-200 bg-white p-12 text-center">
            <p className="text-base font-semibold text-zinc-900">No properties match your filters</p>
            <p className="mt-1 text-sm text-zinc-500">
              Clear the city, type, or maximum rent constraints to view all listings.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setSelectedType('All');
                setSelectedCity('All');
                setMaxRent('');
                setAvailabilityFilter('All');
              }}
              className="mt-4 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {filteredProperties.map((prop) => (
              <article
                key={prop.property_id}
                onClick={() => openPropertyDetail(prop)}
                className="group cursor-pointer rounded-xl border border-zinc-200 bg-white overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md flex flex-col"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-stone-100">
                  <PropertyImage
                    property={prop}
                    className="transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs text-zinc-500">
                      <span className="truncate">
                        {prop.property_type} · {prop.city}
                      </span>
                      <span
                        className={`font-medium whitespace-nowrap shrink-0 ${
                          prop.availability_status === 'Available'
                            ? 'text-emerald-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {prop.availability_status}
                      </span>
                    </div>

                    <h3 className="text-base font-semibold text-zinc-950 leading-snug line-clamp-1">
                      {prop.title}
                    </h3>

                    <p className="text-xs text-zinc-500 flex items-center gap-1 line-clamp-1">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                      <span>{prop.address}</span>
                    </p>
                  </div>

                  <div className="pt-3 border-t border-zinc-100 flex items-baseline justify-between gap-2">
                    <span className="text-xs text-zinc-500 tabular-nums">
                      {prop.bedrooms} Bed · {prop.bathrooms} Bath
                    </span>
                    <span className="text-base font-semibold text-zinc-950 font-mono-tabular">
                      ${prop.monthly_rent.toLocaleString()}/mo
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Contiguous Property Detail & Inquiry Modal */}
      {selectedProperty && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedProperty.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto"
        >
          <div className="relative w-full max-w-4xl rounded-xl border border-zinc-200 bg-white overflow-hidden shadow-xl my-8">
            <button
              type="button"
              onClick={() => setSelectedProperty(null)}
              aria-label="Close property details"
              className="absolute right-4 top-4 z-10 rounded-lg bg-white/90 p-2 text-zinc-700 hover:bg-white hover:text-zinc-950 border border-zinc-200 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="grid grid-cols-1 md:grid-cols-12">
              <div className="md:col-span-6 bg-stone-100">
                <div className="aspect-[4/3] md:h-full">
                  <PropertyImage property={selectedProperty} />
                </div>
              </div>

              <div className="md:col-span-6 p-6 sm:p-7 space-y-5 max-h-[85vh] overflow-y-auto">
                <div>
                  <p className="text-xs text-zinc-500">
                    {selectedProperty.property_type} · {selectedProperty.city} ·{' '}
                    <span
                      className={
                        selectedProperty.availability_status === 'Available'
                          ? 'text-emerald-700 font-semibold'
                          : 'text-amber-700 font-semibold'
                      }
                    >
                      {selectedProperty.availability_status}
                    </span>
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-bold text-zinc-950">
                    {selectedProperty.title}
                  </h2>
                  <p className="mt-1 text-xs text-zinc-500">{selectedProperty.address}</p>
                </div>

                <div className="grid grid-cols-3 gap-4 border-y border-zinc-200 py-3.5">
                  <div>
                    <p className="text-xs text-zinc-500">Monthly Rent</p>
                    <p className="text-base font-semibold text-zinc-950 font-mono-tabular">
                      ${selectedProperty.monthly_rent.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-zinc-500">Security Deposit</p>
                    <p className="text-base font-semibold text-zinc-950 font-mono-tabular">
                      ${selectedProperty.security_deposit.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-zinc-500">Layout</p>
                    <p className="text-base font-semibold text-zinc-950 tabular-nums">
                      {selectedProperty.bedrooms}B / {selectedProperty.bathrooms}Ba
                    </p>
                  </div>
                </div>

                <p className="text-sm text-zinc-600 leading-relaxed">
                  {selectedProperty.description || 'No description provided.'}
                </p>

                <div className="text-xs text-zinc-500">
                  Managed by <span className="font-semibold text-zinc-800">{selectedProperty.landlord_name}</span>
                  {selectedProperty.landlord_phone ? ` · ${selectedProperty.landlord_phone}` : ''}
                </div>

                <form onSubmit={handleInquirySubmit} className="space-y-3 pt-2 border-t border-zinc-200">
                  <h3 className="text-sm font-semibold text-zinc-950">
                    Submit Rental Inquiry (LEAD)
                  </h3>

                  {feedback && (
                    <div
                      className={`rounded-lg border px-3 py-2 text-xs ${
                        feedback.type === 'success'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                          : 'border-red-200 bg-red-50 text-red-900'
                      }`}
                    >
                      {feedback.text}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={tenantName}
                      onChange={(e) => setTenantName(e.target.value)}
                      placeholder="Full Name"
                      className="rounded-lg border border-zinc-300 px-3 py-2 text-xs text-zinc-900 focus:border-teal-700 focus:outline-none"
                    />
                    <input
                      type="tel"
                      required
                      value={tenantPhone}
                      onChange={(e) => setTenantPhone(e.target.value)}
                      placeholder="Phone Number"
                      className="rounded-lg border border-zinc-300 px-3 py-2 text-xs text-zinc-900 focus:border-teal-700 focus:outline-none"
                    />
                  </div>
                  <input
                    type="email"
                    required
                    value={tenantEmail}
                    onChange={(e) => setTenantEmail(e.target.value)}
                    placeholder="Email Address"
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-zinc-900 focus:border-teal-700 focus:outline-none"
                  />
                  <textarea
                    rows={3}
                    required
                    value={inquiryMessage}
                    onChange={(e) => setInquiryMessage(e.target.value)}
                    placeholder="Move-in date, lease duration, or viewing question..."
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-zinc-900 focus:border-teal-700 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-lg bg-teal-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-900 disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {submitting ? 'Submitting Inquiry...' : 'Send Rental Inquiry'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
