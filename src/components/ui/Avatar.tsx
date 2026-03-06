import Image from "next/image";
import { cn } from "@/lib/utils";
import { getInitials } from "@/lib/utils";

interface AvatarProps {
  src?: string;
  name: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizeMap = {
  sm: "size-8",
  md: "size-9",
  lg: "size-11",
};

const sizePixels = {
  sm: 32,
  md: 36,
  lg: 44,
};

export default function Avatar({ src, name, size = "md", className }: AvatarProps) {
  if (src) {
    return (
      <Image
        src={src}
        alt={name}
        width={sizePixels[size]}
        height={sizePixels[size]}
        className={cn(
          "rounded-full border-2 border-white shadow-sm object-cover",
          sizeMap[size],
          className
        )}
      />
    );
  }

  return (
    <div
      className={cn(
        "rounded-full bg-primary text-white flex items-center justify-center font-bold text-xs border-2 border-white shadow-sm",
        sizeMap[size],
        className
      )}
    >
      {getInitials(name)}
    </div>
  );
}
