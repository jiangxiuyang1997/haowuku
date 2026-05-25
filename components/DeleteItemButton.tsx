"use client";

import { useRouter } from "next/navigation";

export function DeleteItemButton({ id }: { id: number }) {
  const router = useRouter();
  async function del() {
    if (!confirm("确定删除该物品及所有记录？")) return;
    await fetch(`/api/items/${id}`, { method: "DELETE" });
    router.push("/items");
    router.refresh();
  }
  return (
    <button type="button" onClick={del} className="text-sm text-rose-600 hover:underline">
      删除物品
    </button>
  );
}