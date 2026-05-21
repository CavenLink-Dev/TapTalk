import { CircleDot, GitPullRequest, CheckCircle2, XCircle } from "lucide-react";

export default function StatsBar({ stats }) {
  const items = [
    { label: "Open Issues", value: stats.openIssues, icon: CircleDot, color: "text-green-600", bg: "bg-green-50" },
    { label: "Closed Issues", value: stats.closedIssues, icon: CheckCircle2, color: "text-purple-600", bg: "bg-purple-50" },
    { label: "Open PRs", value: stats.openPRs, icon: GitPullRequest, color: "text-blue-600", bg: "bg-blue-50" },
    { label: "Merged PRs", value: stats.closedPRs, icon: XCircle, color: "text-gray-600", bg: "bg-gray-50" },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {items.map((item) => (
        <div key={item.label} className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-3">
          <div className={`w-9 h-9 rounded-lg ${item.bg} flex items-center justify-center`}>
            <item.icon className={`w-4 h-4 ${item.color}`} />
          </div>
          <div>
            <div className="text-xl font-bold text-gray-900">{item.value ?? "—"}</div>
            <div className="text-xs text-gray-500">{item.label}</div>
          </div>
        </div>
      ))}
    </div>
  );
}