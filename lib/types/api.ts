// API Response Types

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
}

export interface UploadResult {
  uploadId: string;
  totalRows: number;
  processedRows: number;
  errorRows: number;
  errors: Array<{ row: number; error: string }>;
}

// Leaderboard
export interface LeaderboardEntry {
  rank: number;
  distributorId: string;
  distributorName: string;
  profilePhotoUrl: string | null;
  totalScore: number;
  tier: string;
  regionName: string | null;
  branchName: string | null;
}

// Dashboard KPI
export interface DashboardKpi {
  dimension: string;
  weight: number;
  rawValue: number;
  normalizedScore: number;
  weightedScore: number;
}

export interface DashboardData {
  totalScore: number;
  tier: string;
  nationalRank: number | null;
  regionalRank: number | null;
  branchRank: number | null;
  dbrCategory: string | null;
  kpis: DashboardKpi[];
  trend: Array<{
    cycle: string;
    score: number;
    tier: string;
  }>;
}
