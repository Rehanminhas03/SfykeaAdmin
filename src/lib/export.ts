/**
 * CSV Export Utilities
 * Uses browser Blob API - no external dependencies needed
 */

export interface ExportColumn<T> {
  header: string;
  accessor: (row: T) => string | number;
}

export function exportToCSV<T>(
  data: T[],
  columns: ExportColumn<T>[],
  filename: string
): void {
  // Build CSV header row
  const headers = columns.map((col) => col.header).join(",");

  // Build CSV data rows
  const rows = data.map((row) =>
    columns
      .map((col) => {
        const value = col.accessor(row);
        // Escape commas and quotes
        const escaped = String(value)
          .replace(/"/g, '""')
          .replace(/\n/g, " ");
        return `"${escaped}"`;
      })
      .join(",")
  );

  // Combine header + rows
  const csv = [headers, ...rows].join("\n");

  // Create Blob and trigger download
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);

  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
