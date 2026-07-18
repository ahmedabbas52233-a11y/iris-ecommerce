import { Link } from 'react-router-dom';

const BANNERS = [
  {
    title: 'Unstitched Lawn',
    copy: 'Pure cotton lawn, printed and embroidered, cut for the season ahead.',
    image: 'https://picsum.photos/seed/irishero1/1600/900',
    links: [
      { label: 'Shop Unstitched', to: '/collections/unstitched' },
      { label: 'Shop Stitched', to: '/collections/stitched' },
    ],
  },
  {
    title: 'Ready to Wear',
    copy: 'Considered silhouettes, finished and ready for the wardrobe.',
    image: 'https://picsum.photos/seed/irishero2/1600/900',
    links: [{ label: 'Shop All', to: '/collections/ready-to-wear' }],
  },
  {
    title: 'Essentials',
    copy: 'Dupattas and staples built to pair with everything else.',
    image: 'https://picsum.photos/seed/irishero3/1600/900',
    links: [{ label: 'Shop Essentials', to: '/collections/essentials' }],
  },
];

export default function Home() {
  return (
    <div>
      {BANNERS.map((banner, i) => (
        <section key={banner.title} className={i > 0 ? 'mt-4' : ''}>
          <div className="relative">
            <img src={banner.image} alt="" className="w-full h-[60vh] object-cover" />
            <div className="absolute inset-0 bg-espresso/25 flex flex-col items-center justify-end text-center pb-10 px-4">
              <h2 className="font-display text-3xl md:text-4xl text-ivory mb-2">{banner.title}</h2>
              <p className="text-ivory/90 text-sm max-w-md mb-5">{banner.copy}</p>
              <div className="flex gap-3">
                {banner.links.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className="bg-ivory text-espresso px-5 py-2 text-sm tracking-wide hover:bg-gold hover:text-ivory transition-colors focus-ring"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}
