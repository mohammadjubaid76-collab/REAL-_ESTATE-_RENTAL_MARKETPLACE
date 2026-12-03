import { AppSection, UserSession } from '../types/rentease';

interface NavbarProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  session: UserSession | null;
  onOpenAuth: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: { id: AppSection; label: string }[] = [
  { id: 'marketplace', label: 'Marketplace' },
  { id: 'landlord', label: 'Landlord' },
  { id: 'tenant', label: 'Tenant' },
  { id: 'admin', label: 'Admin' },
  { id: 'dbms', label: 'DBMS Studio' },
];

export function Navbar({
  activeSection,
  onNavigate,
  session,
  onOpenAuth,
  onSignOut,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 bg-[#FAF9F6]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
        <button
          type="button"
          onClick={() => onNavigate('marketplace')}
          className="font-display text-2xl font-bold tracking-tight text-zinc-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded-sm"
        >
          RentEase
        </button>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-600">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded-sm ${
                  isActive
                    ? 'text-zinc-950 font-semibold border-b-2 border-teal-700'
                    : 'hover:text-zinc-950 border-b-2 border-transparent'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          {session ? (
            <button
              type="button"
              onClick={onSignOut}
              title={`Signed in as ${session.name} (${session.role}) — Click to sign out`}
              className="px-4 py-2 text-xs font-semibold text-zinc-900 border border-zinc-300 bg-white rounded-lg hover:bg-zinc-100 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer max-w-[180px] truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
            >
              Sign Out · {session.name.split(' ')[0]}
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-5 py-2.5 text-xs font-semibold text-white bg-teal-800 rounded-lg hover:bg-teal-900 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
            >
              Sign In
            </button>
          )}
        </div>
      </div>

      <div className="flex md:hidden items-center gap-4 overflow-x-auto border-t border-zinc-200 px-6 py-2.5 text-xs font-medium text-zinc-600">
        {NAV_ITEMS.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`whitespace-nowrap shrink-0 py-1 cursor-pointer ${
                isActive ? 'text-teal-800 font-semibold underline underline-offset-4' : 'hover:text-zinc-900'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </header>
  );
}
