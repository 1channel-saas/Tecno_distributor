"use client";

import { Download, FileSpreadsheet } from "lucide-react";

const reportTypes = [
  {
    id: "distributors",
    title: "Distributors Report",
    description: "Export all distributor profiles with tier and region data",
  },
  {
    id: "scores",
    title: "Scores Report",
    description: "Export composite scores and rankings for a specific cycle",
  },
];

export default function ReportsPage() {
  function handleDownload(reportType: string) {
    const url = `/api/reports?type=${reportType}`;
    window.open(url, "_blank");
  }

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-gray-900">Reports</h1>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {reportTypes.map((report) => (
          <div
            key={report.id}
            className="rounded-xl border border-gray-200 bg-white p-6"
          >
            <div className="mb-4 flex items-start gap-3">
              <div className="rounded-lg bg-blue-50 p-2">
                <FileSpreadsheet className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">{report.title}</h3>
                <p className="mt-1 text-sm text-gray-500">
                  {report.description}
                </p>
              </div>
            </div>
            <button
              onClick={() => handleDownload(report.id)}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              <Download className="h-4 w-4" />
              Download Excel
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
