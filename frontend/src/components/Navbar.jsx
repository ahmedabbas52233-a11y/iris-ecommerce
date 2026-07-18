import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';

const NAV_LINKS = [
  { label: 'Unstitched', to: '/collections/unstitched' },
  { label: 'Stitched', to: '/collections/stitched' },
  { label: 'Ready to Wear', to: '/collections/ready-to-wear' },
  { label: 'Essentials', to: '/collections/essentials' },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const { items, setIsOpen } = useCart();
  const navigate = useNavigate();
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');

  function submitSearch(e) {
    e.preventDefault();
    if (!searchValue.trim()) return;
    navigate(`/search?q=${encodeURIComponent(searchValue.trim())}`);
    setSearchOpen(false);
    setMobileMenuOpen(false);
  }

  return (
    <header className="border-b border-espresso/10 bg-ivory sticky top-0 z-40">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:bg-espresso focus:text-ivory focus:px-3 focus:py-2 focus:z-50"
      >
        Skip to content
      </a>

      <div className="text-center text-xs tracking-wide py-2 bg-espresso text-ivory">
        Complimentary shipping on orders over Rs. 5,000
      </div>

      <div className="max-w-6xl mx-auto px-4 flex items-center justify-between h-20">
        <button
          type="button"
          className="md:hidden focus-ring text-2xl leading-none"
          onClick={() => setMobileMenuOpen((v) => !v)}
          aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? '✕' : '☰'}
        </button>

        <Link to="/" className="font-display text-3xl tracking-[0.2em] text-espresso focus-ring">
          IRIS
        </Link>

        <nav className="hidden md:flex gap-8 font-body text-sm tracking-wide uppercase">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `focus-ring pb-1 border-b-2 transition-colors ${
                  isActive ? 'border-oxblood text-oxblood' : 'border-transparent hover:text-oxblood'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-4 sm:gap-5 font-body text-sm">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            className="focus-ring hover:text-oxblood"
            aria-label={searchOpen ? 'Close search' : 'Open search'}
            aria-expanded={searchOpen}
          >
            Search
          </button>

          {user ? (
            <div className="hidden sm:flex items-center gap-3">
              <Link to="/account" className="focus-ring hover:text-oxblood">
                Hi, {user.name.split(' ')[0]}
              </Link>
              {user.role === 'admin' && (
                <Link to="/admin" className="focus-ring hover:text-oxblood">
                  Admin
                </Link>
              )}
              <button onClick={logout} className="focus-ring hover:text-oxblood" type="button">
                Log out
              </button>
            </div>
          ) : (
            <Link to="/login" className="hidden sm:inline focus-ring hover:text-oxblood">
              Log in
            </Link>
          )}

          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="focus-ring relative hover:text-oxblood"
            aria-label={`Open cart, ${itemCount} item${itemCount === 1 ? '' : 's'}`}
          >
            Cart
            {itemCount > 0 && (
              <span className="ml-1 inline-flex items-center justify-center w-5 h-5 text-xs rounded-full bg-oxblood text-ivory">
                {itemCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {searchOpen && (
        <form onSubmit={submitSearch} className="border-t border-espresso/10 px-4 py-3 max-w-6xl mx-auto">
          <input
            type="search"
            autoFocus
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            placeholder="Search products…"
            className="w-full border border-espresso/20 px-3 py-2 focus-ring"
            aria-label="Search products"
          />
        </form>
      )}

      {mobileMenuOpen && (
        <nav className="md:hidden border-t border-espresso/10 px-4 py-4 flex flex-col gap-3 text-sm uppercase tracking-wide">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) => (isActive ? 'text-oxblood' : 'hover:text-oxblood')}
            >
              {link.label}
            </NavLink>
          ))}
          <div className="thread-divider my-1" />
          {user ? (
            <>
              <Link to="/account" onClick={() => setMobileMenuOpen(false)} className="hover:text-oxblood">
                My Account
              </Link>
              {user.role === 'admin' && (
                <Link to="/admin" onClick={() => setMobileMenuOpen(false)} className="hover:text-oxblood">
                  Admin
                </Link>
              )}
              <button
                type="button"
                onClick={() => {
                  logout();
                  setMobileMenuOpen(false);
                }}
                className="text-left hover:text-oxblood"
              >
                Log out
              </button>
            </>
          ) : (
            <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="hover:text-oxblood">
              Log in
            </Link>
          )}
        </nav>
      )}

      <div className="thread-divider" />
    </header>
  );
}
