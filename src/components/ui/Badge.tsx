import { cn } from "@/lib/utils";
import { STATUS_CLASSES } from "@/lib/constants";
import type { StatusType } from "@/types";

interface BadgeProps {
  status: StatusType;
  children?: React.ReactNode;
  className?: string;
}

export default function Badge({ status, children, className }: BadgeProps) {
  const styles = STATUS_CLASSES[status];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase border shadow-sm",
        styles.bg,
        styles.text,
        `border-${status === "completed" ? "emerald" : status === "in-progress" ? "blue" : status === "pending" ? "amber" : "red"}-100`,
        className
      )}
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          styles.dot,
          status === "in-progress" && "animate-pulse"
        )}
      />
      {children || styles.label}
    </span>
  );
}
