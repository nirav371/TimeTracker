"use client"

import { useRouter } from "next/navigation"
import { CategorySelect } from "@/components/shared"
import type { Category } from "@/lib/types"

export function CategoryFilter({ categories, value, baseHref }: { categories: Category[]; value: string | null; baseHref: string }) {
  const router = useRouter()
  return (
    <CategorySelect
      className="w-44"
      categories={categories}
      value={value}
      emptyLabel="All categories"
      onChange={(cat) => router.push(cat ? `${baseHref}&cat=${cat}` : baseHref)}
    />
  )
}
