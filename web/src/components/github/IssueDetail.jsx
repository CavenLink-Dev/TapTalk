import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, CircleDot, CheckCircle2, GitPullRequest, GitMerge, ExternalLink, Send, CheckCheck, XCircle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import ReactMarkdown from "react-markdown";

const invoke = (action, params = {}) =>
  base44.functions.invoke("githubIssues", { action, ...params }).then(r => r.data);

export default function IssueDetail({ number, type, onBack, onUpdate }) {
  const qc = useQueryClient();
  const [comment, setComment] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["detail", type, number],
    queryFn: () => invoke(type === "pr" ? "getPR" : "getIssue", { number }),
  });

  const item = type === "pr" ? data?.pr : data?.issue;
  const comments = data?.comments || [];
  const reviews = data?.reviews || [];

  const commentMutation = useMutation({
    mutationFn: () => invoke("addComment", { number, comment }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["detail", type, number] });
      setComment("");
    },
  });

  const closeMutation = useMutation({
    mutationFn: () => invoke("updateIssue", { number, state: item?.state === "open" ? "closed" : "open" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["detail", type, number] });
      onUpdate?.();
    },
  });

  const mergeMutation = useMutation({
    mutationFn: () => invoke("mergePR", { number }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["detail", type, number] });
      onUpdate?.();
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <Skeleton className="h-8 w-48 mb-6" />
        <Skeleton className="h-32 w-full mb-4" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  if (!item) return null;

  const isOpen = item.state === "open";
  const isMerged = item.merged_at;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-4xl mx-auto">
          <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 mb-3 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to list
          </button>
          <div className="flex items-start gap-3">
            <div className="mt-1 shrink-0">
              {type === "pr"
                ? isMerged
                  ? <GitMerge className="w-5 h-5 text-purple-600" />
                  : isOpen
                    ? <GitPullRequest className="w-5 h-5 text-green-600" />
                    : <XCircle className="w-5 h-5 text-red-500" />
                : isOpen
                  ? <CircleDot className="w-5 h-5 text-green-600" />
                  : <CheckCircle2 className="w-5 h-5 text-purple-600" />
              }
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-xl font-semibold text-gray-900">{item.title}</h1>
              <div className="flex items-center gap-3 mt-1 flex-wrap">
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                  isMerged ? "bg-purple-100 text-purple-700"
                  : isOpen ? "bg-green-100 text-green-700"
                  : "bg-red-100 text-red-700"
                }`}>
                  {isMerged ? "Merged" : isOpen ? "Open" : "Closed"}
                </span>
                <span className="text-xs text-gray-500">
                  #{item.number} · {item.user?.login} opened {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}
                </span>
                <a href={item.html_url} target="_blank" rel="noreferrer"
                  className="flex items-center gap-1 text-xs text-blue-600 hover:underline">
                  View on GitHub <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
            <div className="flex gap-2 shrink-0">
              {type === "issue" && (
                <Button
                  variant="outline" size="sm"
                  onClick={() => closeMutation.mutate()}
                  disabled={closeMutation.isPending}
                  className="text-xs gap-1.5"
                >
                  {isOpen ? <><XCircle className="w-3 h-3" /> Close</> : <><CircleDot className="w-3 h-3" /> Reopen</>}
                </Button>
              )}
              {type === "pr" && isOpen && !isMerged && (
                <Button
                  size="sm"
                  onClick={() => mergeMutation.mutate()}
                  disabled={mergeMutation.isPending}
                  className="text-xs gap-1.5 bg-purple-600 hover:bg-purple-700"
                >
                  <GitMerge className="w-3 h-3" /> Merge PR
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-6 space-y-4">
        {/* Body */}
        {item.body && (
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-center gap-2 mb-3 pb-3 border-b border-gray-100">
              <img src={item.user?.avatar_url} className="w-6 h-6 rounded-full" alt="" />
              <span className="text-sm font-medium text-gray-800">{item.user?.login}</span>
              <span className="text-xs text-gray-400">· {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}</span>
            </div>
            <div className="prose prose-sm max-w-none text-gray-700">
              <ReactMarkdown>{item.body}</ReactMarkdown>
            </div>
          </div>
        )}

        {/* Labels */}
        {item.labels?.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {item.labels.map(l => (
              <span key={l.id} className="text-xs px-2 py-1 rounded-full bg-gray-100 text-gray-700 font-medium">
                {l.name}
              </span>
            ))}
          </div>
        )}

        {/* Comments */}
        {comments.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-700">{comments.length} Comment{comments.length !== 1 ? "s" : ""}</h3>
            {comments.map((c) => (
              <div key={c.id} className="bg-white rounded-xl border border-gray-200 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <img src={c.user?.avatar_url} className="w-5 h-5 rounded-full" alt="" />
                  <span className="text-sm font-medium text-gray-800">{c.user?.login}</span>
                  <span className="text-xs text-gray-400">{formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}</span>
                </div>
                <div className="prose prose-sm max-w-none text-gray-700">
                  <ReactMarkdown>{c.body}</ReactMarkdown>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Add comment */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
          <h3 className="text-sm font-semibold text-gray-700">Add a comment</h3>
          <Textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Leave a comment... (supports Markdown)"
            rows={4}
            className="resize-none text-sm"
          />
          <div className="flex justify-end">
            <Button
              size="sm"
              onClick={() => commentMutation.mutate()}
              disabled={!comment.trim() || commentMutation.isPending}
              className="gap-1.5"
            >
              <Send className="w-3 h-3" />
              {commentMutation.isPending ? "Posting..." : "Comment"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}