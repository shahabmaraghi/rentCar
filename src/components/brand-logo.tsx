import Image from "next/image";

export function BrandLogo({
  src,
  alt,
}: {
  src?: string;
  alt: string;
}) {
  return (
    <Image
      src={src || "/logos/renta-logo.svg"}
      alt={alt}
      fill
      unoptimized
      className="object-contain"
    />
  );
}
