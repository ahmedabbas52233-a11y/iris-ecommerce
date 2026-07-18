export default function ProductGridSkeleton({ count = 8 }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="animate-pulse">
          <div className="aspect-[3/4] bg-espresso/10" />
          <div className="mt-3 h-3 w-1/2 bg-espresso/10" />
          <div className="mt-2 h-4 w-3/4 bg-espresso/10" />
          <div className="mt-2 h-3 w-1/3 bg-espresso/10" />
        </div>
      ))}
    </div>
  );
}
