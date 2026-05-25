import { ItemForm } from "@/components/ItemForm";

export default function NewItemPage() {
  return (
    <div className="mx-auto max-w-lg space-y-4">
      <h1 className="text-2xl font-bold">添加潜力商品</h1>
      <ItemForm />
    </div>
  );
}