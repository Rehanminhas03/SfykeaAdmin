"use client";

import { useState } from "react";
import { Eye, Pencil, Filter, RefreshCw } from "lucide-react";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Avatar from "@/components/ui/Avatar";
import Pagination from "@/components/ui/Pagination";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/Table";
import type { Transaction, PaginationData, StatusType } from "@/types";

interface RecentTransactionsTableProps {
  transactions: Transaction[];
  pagination: PaginationData;
}

export default function RecentTransactionsTable({
  transactions,
  pagination,
}: RecentTransactionsTableProps) {
  const [currentPage, setCurrentPage] = useState(pagination.currentPage);

  return (
    <Card padding="sm" className="overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-border-light flex items-center justify-between bg-slate-50/30">
        <h4 className="text-lg font-bold text-text-main">
          Recent Transactions
        </h4>
        <div className="flex gap-2">
          <button className="p-2 bg-white border border-border-light rounded-lg text-slate-500 hover:text-primary hover:border-primary/30 transition-all shadow-sm cursor-pointer">
            <Filter size={18} />
          </button>
          <button className="p-2 bg-white border border-border-light rounded-lg text-slate-500 hover:text-primary hover:border-primary/30 transition-all shadow-sm cursor-pointer">
            <RefreshCw size={18} />
          </button>
        </div>
      </div>

      {/* Table */}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Booking ID</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead>Service Type</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>Status</TableHead>
            <TableHead align="right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {transactions.map((transaction) => (
            <TableRow key={transaction.id}>
              <TableCell>
                <span className="text-sm font-bold text-primary font-mono bg-blue-50/50 px-2 py-1 rounded">
                  {transaction.id}
                </span>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-3">
                  <Avatar
                    name={transaction.customer.name}
                    src={transaction.customer.avatarUrl}
                  />
                  <div>
                    <span className="block text-sm font-bold text-text-main">
                      {transaction.customer.name}
                    </span>
                    <span className="block text-[10px] text-slate-400">
                      {transaction.customer.memberType}
                    </span>
                  </div>
                </div>
              </TableCell>
              <TableCell>
                <span className="text-sm font-medium text-slate-600">
                  {transaction.serviceType}
                </span>
              </TableCell>
              <TableCell>
                <span className="text-sm font-bold text-text-main">
                  {transaction.amount}
                </span>
              </TableCell>
              <TableCell>
                <Badge status={transaction.status as StatusType} />
              </TableCell>
              <TableCell align="right">
                <div className="flex items-center justify-end gap-2 opacity-50 group-hover:opacity-100 transition-opacity">
                  <button className="size-8 rounded-lg bg-white border border-border-light flex items-center justify-center text-slate-400 hover:text-primary hover:border-primary shadow-sm cursor-pointer">
                    <Eye size={18} />
                  </button>
                  <button className="size-8 rounded-lg bg-white border border-border-light flex items-center justify-center text-slate-400 hover:text-primary hover:border-primary shadow-sm cursor-pointer">
                    <Pencil size={18} />
                  </button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {/* Pagination */}
      <Pagination
        currentPage={currentPage}
        totalPages={pagination.totalPages}
        totalItems={pagination.totalItems}
        itemsPerPage={pagination.itemsPerPage}
        onPageChange={setCurrentPage}
      />
    </Card>
  );
}
