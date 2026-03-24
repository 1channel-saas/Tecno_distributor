"use client";

import { CheckCircle, XCircle, Eye } from "lucide-react";

export default function CommunityPage() {
  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-gray-900">
        Community Moderation
      </h1>

      {/* Tabs */}
      <div className="mb-6 border-b border-gray-200">
        <nav className="-mb-px flex gap-6">
          <button className="border-b-2 border-blue-500 pb-3 text-sm font-medium text-blue-600">
            Pending Review
          </button>
          <button className="border-b-2 border-transparent pb-3 text-sm font-medium text-gray-500 hover:border-gray-300 hover:text-gray-700">
            Approved
          </button>
          <button className="border-b-2 border-transparent pb-3 text-sm font-medium text-gray-500 hover:border-gray-300 hover:text-gray-700">
            Rejected
          </button>
        </nav>
      </div>

      {/* Posts Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div className="flex items-center justify-center rounded-xl border-2 border-dashed border-gray-300 p-12">
          <p className="text-sm text-gray-500">
            No posts pending review.
          </p>
        </div>
      </div>
    </div>
  );
}
