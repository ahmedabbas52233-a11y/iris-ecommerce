export default function ProductDetailSkeleton() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-10 grid md:grid-cols-2 gap-10 animate-pulse" aria-hidden="true">
      <div>
        <div className="aspect-[3/4] bg-espresso/10" />
        <div className="flex gap-2 mt-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="w-16 h-20 bg-espresso/10" />
          ))}
        </div>
      </div>
      <div>
        <div className="h-3 w-24 bg-espresso/10 mb-3" />
        <div className="h-8 w-2/3 bg-espresso/10 mb-4" />
        <div className="h-5 w-24 bg-espresso/10 mb-6" />
        <div className="space-y-2 mb-8">
          <div className="h-3 w-full bg-espresso/10" />
          <div className="h-3 w-5/6 bg-espresso/10" />
          <div className="h-3 w-2/3 bg-espresso/10" />
        </div>
        <div className="flex gap-2 mb-8">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-10 w-14 bg-espresso/10" />
          ))}
        </div>
        <div className="h-12 w-40 bg-espresso/10" />
      </div>
    </div>
  );
}
