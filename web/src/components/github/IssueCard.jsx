import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GitMerge, GitPullRequest, CircleDot, CheckCircle2, Clock, MessageCircle, AlertCircle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

const priorityLabel = (labels) => {
  const names = (labels || []).map(l => l.name.toLowerCase());
  if (names.some(n => n.includes("critical") || n.includes("urgent"))) return "critical";
  if (names.some(n => n.includes("high"))) return "high";
  if (names.some(n => n.includes("medium"))) return "medium";
  if (names.some(n => n.includes("low"))) return "low";
  return null;
};

const priorityColors = {
  critical: "bg-red-100 text-red-700 border-red-200",
  high: "bg-orange-100 text-orange-700 border-orange-200",
  medium: "bg-yellow-100 text-yellow-700 border-yellow-200",
  low: "bg-blue-100 text-blue-700 border-blue-200",
};

export default function IssueCard({ item, type = "issue", onClick }) {
  const isPR = type === "pr";
  const isOpen = item.state === "open";
  const isMerged = item.merged_at != null;
  const priority = priorityLabel(item.labels);
  const age = formatDistanceToNow(new Date(item.created_at), { addSuffix: true });

  const StateIcon = isPR
    ? (isMerged ? GitMerge : isOpen ? GitPullRequest : GitPullRequest)
    : (isOpen ? CircleDot : CheckCircle2);

  const stateColor = isPR
    ? (isMerged ? "text-purple-600" : isOpen ? "text-green-600" : "text-red-500")
    : (isOpen ? "text-green-600" : "text-gray-400");

  return (
    <div
      onClick={() => onClick(item)}
      className="group bg-white border border-gray-200 rounded-xl p-4 hover:border-gray-400 hover:shadow-md transition-all cursor-pointer"
    >
      <div className="flex items-start gap-3">
        <StateIcon className={`w-5 h-5 mt-0.5 flex-shrink-0 ${stateColor}`} />
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className="font-semibold text-gray-900 text-sm leading-tight group-hover:text-blue-700 transition-colors truncate">
              {item.title}
            </p>
            <span className="text-xs text-gray-400 flex-shrink-0">#{item.number}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2 mt-2">
            {priority && (
              <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${priorityColors[priority]}`}>
                {priority}
              </span>
            )}
            {(item.labels || []).filter(l => !l.name.toLowerCase().match(/critical|urgent|high|medium|low/)).slice(0, 3).map(label => (
              <span
                key={label.id}
                className="text-xs px-2 py-0.5 rounded-full border"
                style={{ backgroundColor: `#${label.color}22`, color: `#${label.color}`, borderColor: `#${label.color}44` }}
              >
                {label.name}
              </span>
            ))}
          </div>

          <div className="flex items-center gap-3 mt-2 text-xs text-gray-500">
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {age}
            </span>
            {item.comments > 0 && (
              <span className="flex items-center gap-1">
                <MessageCircle className="w-3 h-3" />
                {item.comments}
              </span>
            )}
            {item.user && (
              <span className="flex items-center gap-1">
                <img src={item.user.avatar_url} className="w-4 h-4 rounded-full" alt="" />
                {item.user.login}
              </span>
            )}
            {item.assignee && (
              <span className="flex items-center gap-1 text-blue-600">
                → {item.assignee.login}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}