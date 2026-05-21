import { CircleDot, CheckCircle2, Tag, MessageSquare } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDistanceToNow } from "date-fns";

const LABEL_COLORS = {
  bug: "bg-red-100 text-red-700",
  enhancement: "bg-blue-100 text-blue-700",
  documentation: "bg-yellow-100 text-yellow-700",
  question: "bg-purple-100 text-purple-700",
  "good first issue": "bg-green-100 text-green-700",
};

function labelClass(name) {
  return LABEL_COLORS[name?.toLowerCase()] || "bg-gray-100 text-gray-700";
}

export default function IssueList({ issues, loading, filter, onFilterChange, onSelect }) {
  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="p-4 space-y-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Filter tabs */}
      <div className="flex gap-1">
        {["open", "closed", "all"].map((f) => (
          <Button
            key={f}
            variant={filter === f ? "default" : "ghost"}
            size="sm"
            onClick={() => onFilterChange(f)}
            className="capitalize text-xs h-7"
          >
            {f === "open" && <CircleDot className="w-3 h-3 mr-1.5" />}
            {f === "closed" && <CheckCircle2 className="w-3 h-3 mr-1.5" />}
            {f}
          </Button>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
        {issues.length === 0 && (
          <div className="py-12 text-center text-sm text-gray-500">No {filter} issues</div>
        )}
        {issues.map((issue) => (
          <button
            key={issue.id}
            onClick={() => onSelect(issue.number)}
            className="w-full text-left p-4 hover:bg-gray-50 transition-colors group"
          >
            <div className="flex items-start gap-3">
              <div className="mt-0.5 shrink-0">
                {issue.state === "open"
                  ? <CircleDot className="w-4 h-4 text-green-600" />
                  : <CheckCircle2 className="w-4 h-4 text-purple-600" />
                }
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <span className="font-medium text-gray-900 group-hover:text-blue-600 text-sm leading-snug">
                    {issue.title}
                  </span>
                  {issue.comments > 0 && (
                    <span className="flex items-center gap-1 text-xs text-gray-400 shrink-0">
                      <MessageSquare className="w-3 h-3" />{issue.comments}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                  <span className="text-xs text-gray-400">
                    #{issue.number} opened {formatDistanceToNow(new Date(issue.created_at), { addSuffix: true })}
                    {issue.user?.login && ` by ${issue.user.login}`}
                  </span>
                  {issue.labels?.map((label) => (
                    <span
                      key={label.id}
                      className={`text-xs px-2 py-0.5 rounded-full font-medium ${labelClass(label.name)}`}
                    >
                      {label.name}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}