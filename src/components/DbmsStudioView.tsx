import { FormEvent, useState } from 'react';
import { Play } from 'lucide-react';
import { PRESENTATION_SQL_PRESETS, SCHEMA_ENTITIES } from '../data/seedPreview';
import { executeSqlQuery } from '../services/api';
import { SqlQueryResult } from '../types/rentease';

type StudioTab = 'er' | 'sql' | 'objects' | 'normalization';

const DATABASE_OBJECTS = [
  {
    kind: 'Trigger',
    name: 'trg_prevent_double_active_lease',
    timing: 'BEFORE INSERT ON LEASE',
    purpose:
      'Enforces business invariant: raises SQLSTATE 45000 if a second Active lease is inserted for the same property.',
    sql: `CREATE TRIGGER trg_prevent_double_active_lease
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
END;`,
  },
  {
    kind: 'Trigger',
    name: 'trg_after_lease_status_change',
    timing: 'AFTER UPDATE ON LEASE',
    purpose:
      'Synchronizes PROPERTY.availability_status to Rented when activated, or back to Available when Terminated/Expired.',
    sql: `CREATE TRIGGER trg_after_lease_status_change
AFTER UPDATE ON LEASE
FOR EACH ROW
BEGIN
  IF NEW.lease_status = 'Active' AND OLD.lease_status <> 'Active' THEN
    UPDATE PROPERTY SET availability_status = 'Rented' WHERE property_id = NEW.property_id;
  ELSEIF NEW.lease_status IN ('Terminated', 'Expired') AND OLD.lease_status = 'Active' THEN
    UPDATE PROPERTY SET availability_status = 'Available' WHERE property_id = NEW.property_id;
  END IF;
END;`,
  },
  {
    kind: 'View',
    name: 'vw_active_marketplace_listings',
    timing: 'Virtual Table (JOIN)',
    purpose:
      'Combines Active LISTING rows, Available PROPERTY details, and LANDLORD contact information for fast marketplace reads.',
    sql: `CREATE OR REPLACE VIEW vw_active_marketplace_listings AS
SELECT l.listing_id, l.listing_date, l.expiry_date, p.property_id, p.title, p.city,
       p.monthly_rent, ll.name AS landlord_name, ll.email AS landlord_email
FROM LISTING l
INNER JOIN PROPERTY p ON l.property_id = p.property_id
INNER JOIN LANDLORD ll ON p.landlord_id = ll.landlord_id
WHERE l.listing_status = 'Active' AND p.availability_status = 'Available';`,
  },
  {
    kind: 'View',
    name: 'vw_lease_financial_summary',
    timing: 'Virtual Table (Aggregation)',
    purpose:
      'Aggregates completed rent and deposit payments per lease using LEFT JOIN and conditional SUM.',
    sql: `CREATE OR REPLACE VIEW vw_lease_financial_summary AS
SELECT le.lease_id, p.title AS property_title, t.name AS tenant_name,
       le.monthly_rent, le.lease_status,
       COALESCE(SUM(CASE WHEN pay.payment_status = 'Completed' THEN pay.amount ELSE 0 END), 0.00) AS total_paid
FROM LEASE le
INNER JOIN PROPERTY p ON le.property_id = p.property_id
INNER JOIN TENANT t ON le.tenant_id = t.tenant_id
LEFT JOIN PAYMENT pay ON le.lease_id = pay.lease_id
GROUP BY le.lease_id, p.title, t.name, le.monthly_rent, le.lease_status;`,
  },
  {
    kind: 'Stored Procedure',
    name: 'sp_approve_lead_and_create_lease',
    timing: 'ACID Transaction Boundary',
    purpose:
      'Locks the target LEAD row (FOR UPDATE), verifies Property availability, approves the Lead, and inserts an Active Lease atomically.',
    sql: `CALL sp_approve_lead_and_create_lease(p_lead_id, p_tenant_id, p_start_date, p_end_date, @new_lease_id);`,
  },
  {
    kind: 'Stored Procedure',
    name: 'sp_record_rent_payment',
    timing: 'Validated Ledger Insert',
    purpose:
      'Verifies an Active lease belongs to the paying tenant before inserting a Completed payment row.',
    sql: `CALL sp_record_rent_payment(1, 1, 3100.00, 'UPI', @new_payment_id);`,
  },
];

const NORMALIZATION_PROOFS = [
  {
    form: '1NF (First Normal Form)',
    rule: 'Atomic attribute values, zero repeating groups, and an explicit Primary Key on every relation.',
    proof:
      'All 8 tables define single-valued atomic columns (e.g., separate bedrooms, bathrooms, city, address) and single-column surrogate Primary Keys (landlord_id, property_id, listing_id, tenant_id, lease_id, payment_id, lead_id, ticket_id).',
  },
  {
    form: '2NF (Second Normal Form)',
    rule: 'Satisfies 1NF and every non-key attribute is fully functionally dependent on the entire Primary Key.',
    proof:
      'Because every table uses a single-attribute surrogate Primary Key (no composite primary keys), partial dependencies cannot exist. Every non-key column depends completely on its table PK.',
  },
  {
    form: '3NF (Third Normal Form)',
    rule: 'Satisfies 2NF and eliminates transitive dependencies (non-key -> non-key).',
    proof:
      'Landlord contact fields (name, email, phone) live exclusively in LANDLORD rather than repeating on PROPERTY or LEASE. Property attributes live in PROPERTY rather than repeating on LISTING or MAINTENANCE_TICKET. Tenant details live in TENANT rather than repeating on LEASE or PAYMENT.',
  },
];

export function DbmsStudioView() {
  const [activeTab, setActiveTab] = useState<StudioTab>('er');
  const [selectedTable, setSelectedTable] = useState<string>('PROPERTY');
  const [sqlText, setSqlText] = useState<string>(PRESENTATION_SQL_PRESETS[0].sql);
  const [running, setRunning] = useState(false);
  const [queryResult, setQueryResult] = useState<SqlQueryResult | null>(null);

  const activeEntitySpec =
    SCHEMA_ENTITIES.find((e) => e.table === selectedTable) || SCHEMA_ENTITIES[0];

  const handleRunSql = async (e: FormEvent) => {
    e.preventDefault();
    if (!sqlText.trim()) return;
    setRunning(true);
    try {
      const res = await executeSqlQuery(sqlText.trim());
      setQueryResult(res);
    } catch (err) {
      setQueryResult({
        success: false,
        error:
          err instanceof Error
            ? err.message
            : 'Unable to reach Flask /api/dbms/execute-query endpoint.',
      });
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-6 py-10 space-y-8">
      <div className="border-b border-zinc-200 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-teal-800">Academic Inspection Workspace</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-zinc-950 mt-1">
            DBMS Studio · real_estate_rental_db
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Inspect the 8-entity relational schema, execute SQL queries against MySQL, and review triggers, views, and 3NF proofs.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg overflow-x-auto">
          {(
            [
              { id: 'er', label: 'ER Schema (8 Tables)' },
              { id: 'sql', label: 'SQL Runner' },
              { id: 'objects', label: 'Views & Triggers' },
              { id: 'normalization', label: '1NF / 2NF / 3NF' },
            ] as { id: StudioTab; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === t.id
                  ? 'bg-white text-zinc-950 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab 1: Interactive 8-Entity ER Schema */}
      {activeTab === 'er' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
            {SCHEMA_ENTITIES.map((entity) => {
              const isSelected = entity.table === selectedTable;
              return (
                <button
                  key={entity.table}
                  type="button"
                  onClick={() => setSelectedTable(entity.table)}
                  className={`text-left rounded-xl border p-4 transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-teal-700 bg-teal-50/50'
                      : 'border-zinc-200 bg-white hover:border-zinc-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-semibold text-zinc-950">
                      {entity.table}
                    </span>
                    <span className="font-mono text-xs text-zinc-500">
                      PK: {entity.pk}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-600 mt-1 leading-relaxed">{entity.role}</p>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7 rounded-xl border border-zinc-200 bg-white p-6 space-y-6">
            <div>
              <p className="text-xs text-teal-800 font-medium">Table Definition</p>
              <h2 className="font-mono text-2xl font-bold text-zinc-950 mt-0.5">
                {activeEntitySpec.table}
              </h2>
              <p className="text-sm text-zinc-600 mt-1">{activeEntitySpec.role}</p>
            </div>

            <div className="overflow-x-auto rounded-lg border border-zinc-200">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200 bg-zinc-50 text-zinc-500">
                    <th className="px-3 py-2.5 font-medium">Column</th>
                    <th className="px-3 py-2.5 font-medium">SQL Type</th>
                    <th className="px-3 py-2.5 font-medium">Key / Reference</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {activeEntitySpec.columns.map((col) => (
                    <tr key={col.name}>
                      <td className="px-3 py-2.5 font-mono font-semibold text-zinc-900">
                        {col.name}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-zinc-600">{col.type}</td>
                      <td className="px-3 py-2.5 text-zinc-600">
                        {col.key ? (
                          <span className="font-mono font-semibold text-teal-800">
                            {col.key}
                            {col.ref ? ` -> ${col.ref}` : ''}
                          </span>
                        ) : (
                          col.constraints || '—'
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-1.5 border-t border-zinc-200 pt-4">
              <p className="text-xs font-semibold text-zinc-900">Foreign Key Cardinality</p>
              <ul className="space-y-1 text-xs text-zinc-600">
                {activeEntitySpec.relationships.map((rel) => (
                  <li key={rel}>{rel}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Live SQL Query Runner */}
      {activeTab === 'sql' && (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            {PRESENTATION_SQL_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setSqlText(preset.sql);
                  setQueryResult(null);
                }}
                className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50 cursor-pointer"
              >
                {preset.category} · {preset.label}
              </button>
            ))}
          </div>

          <form
            onSubmit={handleRunSql}
            className="rounded-xl border border-zinc-200 bg-white p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-4">
              <span className="text-xs font-medium text-zinc-600">
                MySQL Query Editor (Executes via POST /api/dbms/execute-query)
              </span>
              <button
                type="submit"
                disabled={running}
                className="inline-flex items-center gap-2 rounded-lg bg-teal-800 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-900 disabled:opacity-60 cursor-pointer"
              >
                <Play className="h-3.5 w-3.5" />
                {running ? 'Running...' : 'Execute SQL'}
              </button>
            </div>
            <textarea
              rows={7}
              value={sqlText}
              onChange={(e) => setSqlText(e.target.value)}
              spellCheck={false}
              className="w-full rounded-lg border border-zinc-300 bg-zinc-950 p-4 font-mono text-xs text-zinc-100 leading-relaxed focus:border-teal-600 focus:outline-none"
            />
          </form>

          {queryResult && (
            <div className="rounded-xl border border-zinc-200 bg-white overflow-hidden">
              {!queryResult.success ? (
                <div className="p-4 text-xs text-red-900 bg-red-50">
                  {queryResult.error || 'SQL execution failed.'}
                </div>
              ) : queryResult.data && queryResult.columns ? (
                <div className="overflow-x-auto">
                  <div className="border-b border-zinc-200 bg-zinc-50 px-4 py-2.5 text-xs text-zinc-600 font-mono-tabular">
                    Returned {queryResult.rows_affected ?? queryResult.data.length} rows
                  </div>
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-zinc-200 bg-zinc-50 text-zinc-600">
                        {queryResult.columns.map((col) => (
                          <th key={col} className="px-4 py-2.5 font-mono font-semibold">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {queryResult.data.map((row, idx) => (
                        <tr key={idx}>
                          {queryResult.columns!.map((col) => (
                            <td key={col} className="px-4 py-2.5 font-mono-tabular text-zinc-800">
                              {row[col] === null || row[col] === undefined
                                ? 'NULL'
                                : String(row[col])}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-4 text-xs text-emerald-900 bg-emerald-50">
                  {queryResult.message || 'Statement executed.'} (Rows affected:{' '}
                  {queryResult.rows_affected ?? 0})
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Triggers, Views & Stored Procedures */}
      {activeTab === 'objects' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {DATABASE_OBJECTS.map((obj) => (
            <div
              key={obj.name}
              className="rounded-xl border border-zinc-200 bg-white p-5 space-y-3"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-semibold text-teal-800">{obj.kind}</span>
                <span className="font-mono text-xs text-zinc-500">{obj.timing}</span>
              </div>
              <h3 className="font-mono text-base font-semibold text-zinc-950">{obj.name}</h3>
              <p className="text-xs text-zinc-600 leading-relaxed">{obj.purpose}</p>
              <pre className="overflow-x-auto rounded-lg bg-zinc-950 p-3.5 font-mono text-[11px] text-zinc-100 leading-relaxed">
                {obj.sql}
              </pre>
            </div>
          ))}
        </div>
      )}

      {/* Tab 4: Normalization Proofs */}
      {activeTab === 'normalization' && (
        <div className="space-y-4">
          {NORMALIZATION_PROOFS.map((item) => (
            <div
              key={item.form}
              className="rounded-xl border border-zinc-200 bg-white p-6 space-y-2"
            >
              <h3 className="text-lg font-semibold text-zinc-950">{item.form}</h3>
              <p className="text-xs font-medium text-teal-800">{item.rule}</p>
              <p className="text-sm text-zinc-600 leading-relaxed">{item.proof}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
