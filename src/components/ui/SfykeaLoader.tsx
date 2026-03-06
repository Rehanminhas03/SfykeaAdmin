import Image from "next/image";

export default function SfykeaLoader() {
  return (
    <div className="flex-1 flex items-center justify-center min-h-[60vh]">
      <div className="relative flex items-center justify-center">
        <div className="absolute size-20 border-[3px] border-primary/20 border-t-primary rounded-full animate-spin" />
        <Image
          src="/images/logo/logo.png"
          alt="SFYKEA"
          width={48}
          height={48}
          className="object-contain"
        />
      </div>
    </div>
  );
}
