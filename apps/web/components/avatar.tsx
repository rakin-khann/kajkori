import { colorForKey, colorInkFor, initialsOf } from "@kajkori/shared";

/** Avatar with deterministic fallback color; supports image URLs later. */
export default function Avatar({
  name,
  src,
  size = 40,
  online,
  className = "",
}: {
  name: string;
  src?: string | null;
  size?: number;
  online?: boolean;
  className?: string;
}) {
  const key = name || "?";
  return (
    <span
      className={`avatar ${className}`}
      style={{
        width: size,
        height: size,
        background: src ? undefined : colorForKey(key),
        color: colorInkFor(key),
        fontSize: Math.max(11, Math.round(size * 0.34)),
      }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={name} width={size} height={size} loading="lazy" />
      ) : (
        initialsOf(key)
      )}
      {online && <i className="avatarOnline" aria-label="অনলাইন" />}
    </span>
  );
}
