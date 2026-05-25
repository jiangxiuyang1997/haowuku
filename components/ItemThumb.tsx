import Image from "next/image";

export function ItemThumb({ name, imagePath, size = "md" }: { name: string; imagePath: string | null; size?: "sm" | "md" | "lg" }) {
  const dim = size === "sm" ? 48 : size === "lg" ? 160 : 64;
  if (!imagePath) {
    return (
      <div className="flex shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-xs text-slate-400" style={{ width: dim, height: dim }}>
        无图
      </div>
    );
  }
  return (
    <div className="relative shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100" style={{ width: dim, height: dim }}>
      <Image src={imagePath} alt={name} fill className="object-cover" sizes={`${dim}px`} />
    </div>
  );
}