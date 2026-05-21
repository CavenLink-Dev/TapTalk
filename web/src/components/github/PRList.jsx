import { GitPullRequest, GitMerge, XCircle, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDistanceToNow } from "date-fns";

function PRIcon({ pr }) {
  if (pr.merged_at) return <GitMerge className="w-4 h-4 text-purple-600" />;
  if (pr.state === "closed") return <XCircle className="w-4 h-4 text-red-500" />;
  return <GitPullRequest className="w-4 h-4 text-green-600" />;
}

export default function PRList({ prs, loading, filter, onFilterChange, onSelect }) {
  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
        {[...Array(4)].map((_, i) => (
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
      <div className="flex gap-1">
        {["open", "closed", "all"].map((f) => (
          <Button
            key={f}
            variant={filter === f ? "default" : "ghost"}
            size="sm"
            onClick={() => onFilterChange(f)}
            className="capitalize text-xs h-7"
          >
            {f}
          </Button>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
        {prs.length === 0 && (
          <div className="py-12 text-center text-sm text-gray-500">No {filter} pull requests</div>
        )}
        {prs.map((pr) => (
          <button
            key={pr.id}
            onClick={() => onSelect(pr.number)}
            className="w-full text-left p-4 hover:bg-gray-50 transition-colors group"
          >
            <div className="flex items-start gap-3">
              <div className="mt-0.5 shrink-0">
                <PRIcon pr={pr} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <span className="font-medium text-gray-900 group-hover:text-blue-600 text-sm leading-snug">
                    {pr.title}
                  </span>
                  {pr.comments > 0 && (
                    <span className="flex items-center gap-1 text-xs text-gray-400 shrink-0">
                      <MessageSquare className="w-3 h-3" />{pr.comments}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                  <span className="text-xs text-gray-400">
                    #{pr.number} · {pr.head?.ref} → {pr.base?.ref}
                  </span>
                  <span className="text-xs text-gray-400">
                    {formatDistanceToNow(new Date(pr.created_at), { addSuffix: true })} by {pr.user?.login}
                  </span>
                  {pr.draft && (
                    <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">Draft</span>
                  )}
                </div>
                <div className="flex items-center gap-3 mt-1.5 text-xs text-gray-400">
                  <span className="text-green-600">+{pr.additions ?? 0}</span>
                  <span className="text-red-500">-{pr.deletions ?? 0}</span>
                  <span>{pr.changed_files ?? 0} files</span>
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}