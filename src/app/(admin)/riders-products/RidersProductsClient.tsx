"use client";
import { useState, useEffect } from "react";
import Button from "@/components/ui/Button";
import MiniStatCard from "@/components/ui/MiniStatCard";
import Badge from "@/components/ui/Badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import type { FsRiderProduct } from "@/lib/firestoreDb";
import type { StatusType } from "@/types";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchRiderProducts } from "@/store/slices/riderProductsSlice";
import SfykeaLoader from "@/components/ui/SfykeaLoader";

const statusMap: Record<string, StatusType> = {
  "in-stock": "completed",
  "low-stock": "pending",
  "out-of-stock": "cancelled",
};

export default function RidersProductsClient() {
  const dispatch = useAppDispatch();
  const { items: products, loading, loaded } = useAppSelector((s) => s.riderProducts);

  useEffect(() => {
    dispatch(fetchRiderProducts());
  }, [dispatch]);

  const [tab, setTab] = useState("all");
  const filtered = products.filter(
    (p) => tab === "all" || (p.status || "").toLowerCase() === tab
  );
  const lowStock = products.filter((p) => {
    const stock = Number(p.stock);
    const min = Number(p.minStock);
    return stock > 0 && stock <= min;
  }).length;
  const outOfStock = products.filter((p) => Number(p.stock) === 0).length;

  if (loading && !loaded) return <SfykeaLoader />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-text-main tracking-tight">Riders Products</h1>
          <p className="text-sm text-text-muted font-medium mt-1">
            Manage cleaning supplies and equipment inventory
          </p>
        </div>
        <Button variant="primary" icon="Plus">Add Product</Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MiniStatCard icon="ShoppingBag" color="blue" label="Total Products" value={products.length} />
        <MiniStatCard icon="AlertTriangle" color="amber" label="Low Stock" value={lowStock} />
        <MiniStatCard icon="XCircle" color="red" label="Out of Stock" value={outOfStock} />
        <MiniStatCard icon="RefreshCw" color="purple" label="In Stock" value={products.length - outOfStock} />
      </div>

      <div className="flex gap-2">
        {[
          { label: "All", value: "all" },
          { label: "In Stock", value: "in-stock" },
          { label: "Low Stock", value: "low-stock" },
          { label: "Out of Stock", value: "out-of-stock" },
        ].map((t) => (
          <button
            key={t.value}
            onClick={() => setTab(t.value)}
            className={`px-4 py-2 rounded-full text-sm font-semibold transition-all cursor-pointer ${
              tab === t.value
                ? "bg-primary text-white shadow-sm"
                : "bg-white border border-slate-200 text-slate-600 hover:border-primary hover:text-primary"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-border-light shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Product</TableHead>
              <TableHead>Category</TableHead>
              <TableHead align="center">Stock</TableHead>
              <TableHead align="right">Unit Price</TableHead>
              <TableHead>Supplier</TableHead>
              <TableHead>Last Restocked</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell>
                  <span className="text-text-muted">No products found</span>
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>
                    <span className="text-sm font-semibold text-text-main">{p.name || "—"}</span>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs font-semibold px-2 py-1 bg-slate-100 text-slate-600 rounded-full">
                      {p.category || "—"}
                    </span>
                  </TableCell>
                  <TableCell align="center">
                    <span
                      className={`font-bold ${
                        Number(p.stock) === 0
                          ? "text-red-500"
                          : Number(p.stock) <= Number(p.minStock)
                          ? "text-amber-500"
                          : "text-text-main"
                      }`}
                    >
                      {p.stock ?? "—"}
                    </span>
                  </TableCell>
                  <TableCell align="right">
                    <span className="font-semibold text-text-main">
                      {p.unitPrice ? `AED ${p.unitPrice}` : "—"}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm text-text-muted">{p.supplier || "—"}</span>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs text-text-muted">{p.lastRestocked || "—"}</span>
                  </TableCell>
                  <TableCell>
                    {p.status ? (
                      <Badge status={statusMap[p.status] || "pending"}>
                        {p.status.replace(/-/g, " ")}
                      </Badge>
                    ) : (
                      <span className="text-text-muted text-xs">—</span>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
