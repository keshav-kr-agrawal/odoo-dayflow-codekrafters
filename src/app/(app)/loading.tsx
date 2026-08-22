export default function AppLoading() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-pulse">
      {/* Title skeleton */}
      <div className="h-8 bg-rule rounded w-48 mb-8" />

      {/* Card skeleton */}
      <div className="bg-paper-1 border border-rule rounded p-5 mb-6">
        <div className="h-4 bg-rule rounded w-24 mb-3" />
        <div className="h-8 bg-rule rounded w-32 mb-2" />
        <div className="h-3 bg-rule rounded w-48" />
      </div>

      {/* List skeleton */}
      <div className="bg-paper-1 border border-rule rounded divide-y divide-rule">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-4 px-5 py-4">
            <div className="w-9 h-9 rounded-full bg-rule flex-shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-rule rounded w-36" />
              <div className="h-3 bg-rule rounded w-52" />
            </div>
            <div className="h-5 bg-rule rounded w-16" />
          </div>
        ))}
      </div>
    </div>
  );
}
