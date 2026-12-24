/** Loading skeletons — pure CSS pulse, no fabricated content. */

export function FeedSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card skeletonCard">
          <div className="skeletonRow">
            <span className="skeletonDot" />
            <span className="skeletonLine w40" />
          </div>
          <span className="skeletonLine w90" />
          <span className="skeletonLine w70" />
          <span className="skeletonLine w50" />
        </div>
      ))}
    </div>
  );
}

export function ListSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="card skeletonCard" aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="skeletonRow" style={{ marginBottom: 14 }}>
          <span className="skeletonDot" />
          <span className="skeletonLine" style={{ flex: 1 }} />
        </div>
      ))}
    </div>
  );
}
