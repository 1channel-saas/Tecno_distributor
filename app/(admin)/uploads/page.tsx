"use client";

import { useState } from "react";
import { Upload, FileSpreadsheet, AlertCircle, CheckCircle } from "lucide-react";

export default function UploadsPage() {
  const [uploadType, setUploadType] = useState<"master-data" | "transactions">(
    "master-data",
  );
  const [isUploading, setIsUploading] = useState(false);
  const [result, setResult] = useState<{
    totalRows: number;
    processedRows: number;
    errorRows: number;
  } | null>(null);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setResult(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch(`/api/uploads/${uploadType}`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        setResult(data.data);
      }
    } catch {
      // handle error
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-gray-900">Data Uploads</h1>

      {/* Upload Type Selector */}
      <div className="mb-6 flex gap-4">
        <button
          onClick={() => setUploadType("master-data")}
          className={`flex items-center gap-2 rounded-lg border px-4 py-3 text-sm font-medium transition-colors ${
            uploadType === "master-data"
              ? "border-blue-500 bg-blue-50 text-blue-700"
              : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
          }`}
        >
          <FileSpreadsheet className="h-5 w-5" />
          Master Data (Distributors)
        </button>
        <button
          onClick={() => setUploadType("transactions")}
          className={`flex items-center gap-2 rounded-lg border px-4 py-3 text-sm font-medium transition-colors ${
            uploadType === "transactions"
              ? "border-blue-500 bg-blue-50 text-blue-700"
              : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
          }`}
        >
          <FileSpreadsheet className="h-5 w-5" />
          Transactions
        </button>
      </div>

      {/* Upload Area */}
      <div className="rounded-xl border border-gray-200 bg-white p-8">
        <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-300 p-12">
          <Upload className="mb-4 h-12 w-12 text-gray-400" />
          <p className="mb-2 text-sm font-medium text-gray-900">
            Upload {uploadType === "master-data" ? "Master Data" : "Transaction"}{" "}
            Excel File
          </p>
          <p className="mb-4 text-xs text-gray-500">
            .xlsx files up to 10MB
          </p>
          <label className="cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
            {isUploading ? "Uploading..." : "Choose File"}
            <input
              type="file"
              accept=".xlsx,.xls"
              onChange={handleUpload}
              disabled={isUploading}
              className="hidden"
            />
          </label>
        </div>

        {/* Expected Format */}
        <div className="mt-6">
          <h3 className="mb-2 text-sm font-medium text-gray-900">
            Expected Columns
          </h3>
          {uploadType === "master-data" ? (
            <p className="text-xs text-gray-500">
              Name | Phone | Distributor Code | Firm Name | Region | Branch
            </p>
          ) : (
            <p className="text-xs text-gray-500">
              Distributor Code | Transaction Date | Quantity | Amount | Invoice
              Number
            </p>
          )}
        </div>

        {/* Upload Result */}
        {result && (
          <div className="mt-6 rounded-lg bg-green-50 p-4">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <p className="text-sm font-medium text-green-800">
                Upload Complete
              </p>
            </div>
            <div className="mt-2 grid grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-gray-500">Total Rows</p>
                <p className="font-medium text-gray-900">{result.totalRows}</p>
              </div>
              <div>
                <p className="text-gray-500">Processed</p>
                <p className="font-medium text-green-600">
                  {result.processedRows}
                </p>
              </div>
              <div>
                <p className="text-gray-500">Errors</p>
                <p className="font-medium text-red-600">{result.errorRows}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
