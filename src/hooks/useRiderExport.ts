import { UIRider } from "@/lib/transforms";
import { exportToCSV, ExportColumn } from "@/lib/export";

export function useRiderExport() {
  const exportRiders = (riders: UIRider[]) => {
    const columns: ExportColumn<UIRider>[] = [
      { header: "Name", accessor: (r) => r.name },
      { header: "Email", accessor: (r) => r.detail.email },
      { header: "Phone", accessor: (r) => r.phone },
      { header: "Status", accessor: (r) => r.status },
      { header: "Areas", accessor: (r) => r.areas.join(", ") || "\u2014" },
      { header: "Total Jobs", accessor: (r) => r.jobs },
      { header: "Completed Jobs", accessor: (r) => r.completedJobs },
      { header: "Completion Rate", accessor: (r) => r.detail.completionRate },
      { header: "Joined Date", accessor: (r) => r.detail.joinedDate },
      { header: "Total Earnings (est.)", accessor: (r) => r.detail.totalEarnings },
    ];

    const timestamp = new Date().toISOString().split("T")[0];
    exportToCSV(riders, columns, `riders-export-${timestamp}.csv`);
  };

  return { exportRiders };
}
