import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="mt-24 bg-espresso text-ivory">
      <div className="max-w-6xl mx-auto px-4 py-14 grid grid-cols-2 md:grid-cols-4 gap-10 text-sm">
        <div>
          <h3 className="font-display text-lg mb-4">About</h3>
          <ul className="space-y-2 text-ivory/75">
            <li><Link to="/pages/who-we-are" className="hover:text-gold">Who We Are</Link></li>
            <li><Link to="/pages/careers" className="hover:text-gold">Careers</Link></li>
            <li><Link to="/pages/stores" className="hover:text-gold">Store Locations</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="font-display text-lg mb-4">Customer Service</h3>
          <ul className="space-y-2 text-ivory/75">
            <li><Link to="/pages/contact" className="hover:text-gold">Contact Us</Link></li>
            <li><Link to="/pages/dispatch" className="hover:text-gold">Dispatch Timeline</Link></li>
            <li><Link to="/pages/exchange" className="hover:text-gold">Exchange &amp; Refund</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="font-display text-lg mb-4">Policies</h3>
          <ul className="space-y-2 text-ivory/75">
            <li><Link to="/policies/privacy" className="hover:text-gold">Privacy Policy</Link></li>
            <li><Link to="/policies/shipping" className="hover:text-gold">Shipping Policy</Link></li>
            <li><Link to="/policies/terms" className="hover:text-gold">Terms of Service</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="font-display text-lg mb-4">Reach Us</h3>
          <p className="text-ivory/75">UAN 111-000-000</p>
          <p className="text-ivory/75">hello@iris.example</p>
        </div>
      </div>
      <div className="border-t border-ivory/15 py-5 text-center text-xs text-ivory/60">
        © {new Date().getFullYear()} IRIS. Built as a portfolio/assignment project.
      </div>
    </footer>
  );
}
