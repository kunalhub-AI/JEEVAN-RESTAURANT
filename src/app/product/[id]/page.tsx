import React from "react";
import menuData from "@/data/menu.json";
import { ProductDetailsClient } from "./ProductDetailsClient";

export function generateStaticParams() {
  const params: Array<{ id: string }> = [];
  for (const cat of menuData.categories) {
    for (const item of cat.items) {
      params.push({ id: item.id });
    }
  }
  return params;
}

export default async function ProductDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ProductDetailsClient id={id} />;
}
