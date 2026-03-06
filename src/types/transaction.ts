import type { StatusType } from "./common";

export interface Customer {
  name: string;
  memberType: string;
  avatarUrl?: string;
}

export interface Transaction {
  id: string;
  customer: Customer;
  serviceType: string;
  amount: string;
  status: StatusType;
  date: string;
}

export interface PaginationData {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
}
