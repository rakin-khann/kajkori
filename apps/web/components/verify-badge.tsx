/** Verified badge with accessible label. */
import { IconVerified } from "./icons";

export default function VerifyBadge({ size = 15, title = "যাচাইকৃত পরিচয়" }: { size?: number; title?: string }) {
  return (
    <span className="verified" title={title} aria-label={title}>
      <IconVerified width={size} height={size} />
    </span>
  );
}
