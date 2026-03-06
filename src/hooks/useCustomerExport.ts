import { UICustomer } from "@/lib/transforms";
import { exportToCSV, ExportColumn } from "@/lib/export";

export function useCustomerExport() {
  const exportCustomers = (customers: UICustomer[]) => {
    const columns: ExportColumn<UICustomer>[] = [
      { header: "Name", accessor: (c) => c.name },
      { header: "Email", accessor: (c) => c.email },
      { header: "Phone", accessor: (c) => c.phone },
      { header: "Bookings", accessor: (c) => c.bookings },
      { header: "Status", accessor: (c) => c.status },
      { header: "Membership", accessor: (c) => c.membershipTier },
      { header: "Last Booking", accessor: (c) => c.lastBookingDate },
      { header: "Location", accessor: (c) => c.location },
      { header: "Joined Date", accessor: (c) => c.detail.joinedDate },
      { header: "Preferred Service", accessor: (c) => c.detail.preferredService },
      { header: "Preferred Payment", accessor: (c) => c.detail.preferredPayment },
      { header: "Address", accessor: (c) => c.detail.address },
      { header: "Total Spent (est.)", accessor: (c) => c.totalSpent },
    ];

    const timestamp = new Date().toISOString().split("T")[0];
    exportToCSV(customers, columns, `customers-export-${timestamp}.csv`);
  };

  return { exportCustomers };
}
