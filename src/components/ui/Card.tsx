import { cn } from "@/lib/utils";

interface CardProps {
  children: React.ReactNode;
  className?: string;
  padding?: "sm" | "md" | "lg";
}

const paddingMap = {
  sm: "p-4",
  md: "p-5",
  lg: "p-6",
};

export default function Card({ children, className, padding = "lg" }: CardProps) {
  return (
    <div
      className={cn(
        "bg-white rounded-2xl border border-border-light shadow-card",
        paddingMap[padding],
        className
      )}
    >
      {children}
    </div>
  );
}
