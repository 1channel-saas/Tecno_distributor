import { prisma } from "@/lib/db/prisma";
import {
  Users,
  TrendingUp,
  Gift,
  MessageSquare,
} from "lucide-react";

async function getAdminStats() {
  const [
    totalDistributors,
    activeDistributors,
    pendingClaims,
    pendingPosts,
  ] = await Promise.all([
    prisma.distributorProfile.count(),
    prisma.distributorProfile.count({ where: { isActive: true } }),
    prisma.rewardClaim.count({ where: { status: "pending" } }),
    prisma.communityPost.count({ where: { status: "pending" } }),
  ]);

  // Tier distribution
  const tierDistribution = await prisma.distributorProfile.groupBy({
    by: ["currentTier"],
    _count: { id: true },
  });

  return {
    totalDistributors,
    activeDistributors,
    pendingClaims,
    pendingPosts,
    tierDistribution,
  };
}

export default async function AdminDashboardPage() {
  const stats = await getAdminStats();

  const cards = [
    {
      title: "Total Distributors",
      value: stats.totalDistributors,
      icon: Users,
      color: "blue",
    },
    {
      title: "Active Distributors",
      value: stats.activeDistributors,
      icon: TrendingUp,
      color: "green",
    },
    {
      title: "Pending Claims",
      value: stats.pendingClaims,
      icon: Gift,
      color: "amber",
    },
    {
      title: "Pending Posts",
      value: stats.pendingPosts,
      icon: MessageSquare,
      color: "purple",
    },
  ];

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-gray-900">Dashboard</h1>

      {/* Stats Cards */}
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.title}
            className="rounded-xl border border-gray-200 bg-white p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">{card.title}</p>
                <p className="mt-1 text-3xl font-bold text-gray-900">
                  {card.value}
                </p>
              </div>
              <div className="rounded-lg bg-blue-50 p-3">
                <card.icon className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Tier Distribution */}
      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold text-gray-900">
          Tier Distribution
        </h2>
        <div className="grid grid-cols-5 gap-4">
          {["diamond", "platinum", "gold", "silver", "bronze"].map((tier) => {
            const count =
              stats.tierDistribution.find((t) => t.currentTier === tier)?._count
                .id ?? 0;
            return (
              <div key={tier} className="text-center">
                <p className="text-2xl font-bold text-gray-900">{count}</p>
                <p className="mt-1 text-sm capitalize text-gray-500">{tier}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
