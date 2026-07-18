import { useParams, Link } from 'react-router-dom';
import { PAGES, POLICIES } from '../content/staticPages.js';
import { usePageTitle } from '../hooks/usePageTitle.js';

export default function StaticPage({ source }) {
  const { slug } = useParams();
  const dictionary = source === 'policies' ? POLICIES : PAGES;
  const entry = dictionary[slug];

  usePageTitle(entry ? `${entry.title} — IRIS` : 'IRIS');

  if (!entry) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center">
        <h1 className="font-display text-2xl mb-3">Page not found</h1>
        <Link to="/" className="text-oxblood hover:underline text-sm">Back to home</Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-16">
      <h1 className="font-display text-3xl mb-6">{entry.title}</h1>
      <div className="space-y-4 text-sm text-espresso/80 leading-relaxed">
        {entry.body.map((paragraph, i) => (
          <p key={i}>{paragraph}</p>
        ))}
      </div>
    </div>
  );
}
