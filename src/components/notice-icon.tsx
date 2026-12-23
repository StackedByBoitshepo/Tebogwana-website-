import { Megaphone } from "lucide-react";
// The blue mark that means "announcement", wherever one appears.
export function NoticeIcon({ size = 18 }: { size?: number }) {
  return (
    <span className="notice-icon" aria-hidden="true">
      <Megaphone size={size} />
    </span>
  );
}
