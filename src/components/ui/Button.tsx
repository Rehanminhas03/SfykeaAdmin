import { cn } from "@/lib/utils";
import { iconMap } from "@/lib/constants";

interface ButtonProps {
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md" | "lg";
  icon?: string;
  className?: string;
  onClick?: () => void;
}

const variantClasses = {
  primary:
    "btn-primary-gradient text-white font-bold shadow-lg shadow-blue-500/20 hover:shadow-blue-500/40 hover:-translate-y-0.5",
  secondary:
    "bg-white border border-border-light text-text-main font-semibold hover:bg-slate-50 shadow-sm hover:shadow-md",
  ghost:
    "bg-transparent text-slate-500 hover:bg-slate-50 hover:text-primary",
};

const sizeClasses = {
  sm: "px-3 py-1.5 text-xs gap-1.5",
  md: "px-4 py-2 text-sm gap-2",
  lg: "px-5 py-2.5 text-sm gap-2",
};

export default function Button({
  children,
  variant = "secondary",
  size = "md",
  icon,
  className,
  onClick,
}: ButtonProps) {
  const IconComponent = icon ? iconMap[icon] : null;

  return (
    <button
      className={cn(
        "flex items-center rounded-lg transition-all cursor-pointer",
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      onClick={onClick}
    >
      {IconComponent && <IconComponent size={18} />}
      {children}
    </button>
  );
}
