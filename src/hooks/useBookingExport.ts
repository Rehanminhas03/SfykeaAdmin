import { UIBooking } from "@/lib/transforms";
import { exportToCSV, ExportColumn } from "@/lib/export";

export function useBookingExport() {
  const exportBookings = (bookings: UIBooking[]) => {
    const columns: ExportColumn<UIBooking>[] = [
      { header: "Booking ID", accessor: (b) => b.id.slice(0, 10) },
      { header: "Customer Name", accessor: (b) => b.customer.name },
      { header: "Phone", accessor: (b) => b.customer.phone },
      { header: "Service", accessor: (b) => b.service },
      { header: "Rider", accessor: (b) => b.rider?.name || "Not Assigned" },
      { header: "Area", accessor: (b) => b.area },
      { header: "Scheduled Date", accessor: (b) => b.scheduledDate },
      { header: "Scheduled Time", accessor: (b) => b.scheduledTime },
      { header: "Amount", accessor: (b) => b.amount },
      { header: "Status", accessor: (b) => b.status },
      { header: "Address", accessor: (b) => b.detail.address },
      { header: "Car Model", accessor: (b) => b.detail.carModel },
      { header: "Car Type", accessor: (b) => b.detail.carType },
      { header: "Wash Type", accessor: (b) => b.detail.washType },
    ];

    const timestamp = new Date().toISOString().split("T")[0];
    exportToCSV(bookings, columns, `bookings-export-${timestamp}.csv`);
  };

  return { exportBookings };
}
