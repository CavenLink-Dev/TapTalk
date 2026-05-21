import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { base44 } from "@/api/base44Client";
import { GitMerge, GitPullRequest, CircleDot, CheckCircle2, MessageCircle, ExternalLink, Send, XCircle, RefreshCw } from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import ReactMarkdown from "react-markdown";

export default function IssueDetailModal({ item, type, open, onClose, onUpdated }) {
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (open && item) loadComments();
  }, [open, item]);

  const loadComments = async () => {
    setLoading(true);
    const res = await base44.functions.invoke("githubIssues", { action: "getComments", number: item.number });
    setComments(res.data.comments || []);
    setLoading(false);
  };

  const submitComment = async () => {
    if (!newComment.trim()) return;
    setSubmitting(true);
    await base44.functions.invoke("githubIssues", { action: "addComment", number: item.number, comment: newComment });
    setNewComment("");
    await loadComments();
    setSubmitting(false);
  };

  const toggleState = async () => {
    setClosing(true);
    const newState = item.state === "open" ? "closed" : "open";
    await base44.functions.invoke("githubIssues", { action: "updateIssue", number: item.number, state: newState });
    setClosing(false);
    onUpdated();
    onClose();
  };

  if (!item) return null;
  const isPR = type === "pr";
  const isOpen = item.state === "open";
  const isMerged = item.merged_at != null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col p-0 gap-0">
        <DialogHeader className="p-6 pb-4 border-b flex-shrink-0">
          <div className="flex items-start gap-3">
            {isPR ? (
              isMerged ? <GitMerge className="w-5 h-5 text-purple-600 mt-1 flex-shrink-0" /> :
              isOpen ? <GitPullRequest className="w-5 h-5 text-green-600 mt-1 flex-shrink-0" /> :
              <GitPullRequest className="w-5 h-5 text-red-500 mt-1 flex-shrink-0" />
            ) : (
              isOpen ? <CircleDot className="w-5 h-5 text-green-600 mt-1 flex-shrink-0" /> :
              <CheckCircle2 className="w-5 h-5 text-gray-400 mt-1 flex-shrink-0" />
            )}
            <div className="flex-1">
              <DialogTitle className="text-base font-bold text-gray-900 leading-tight">{item.title}</DialogTitle>
              <div className="flex items-center gap-2 mt-1 text-xs text-gray-500">
                <span>#{item.number}</span>
                <span>·</span>
                <span>{isOpen ? "Open" : isMerged ? "Merged" : "Closed"}</span>
                <span>·</span>
                <span>opened {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })} by {item.user?.login}</span>
              </div>
              <div className="flex flex-wrap gap-1 mt-2">
                {(item.labels || []).map(label => (
                  <span key={label.id} className="text-xs px-2 py-0.5 rounded-full border"
                    style={{ backgroundColor: `#${label.color}22`, color: `#${label.color}`, borderColor: `#${label.color}44` }}>
                    {label.name}
                  </span>
                ))}
              </div>
            </div>
            <a href={item.html_url} target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-blue-600">
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {item.body && (
            <div className="prose prose-sm max-w-none text-gray-700 bg-gray-50 rounded-lg p-4">
              <ReactMarkdown>{item.body}</ReactMarkdown>
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="w-5 h-5 animate-spin text-gray-400" />
            </div>
          ) : (
            <div className="space-y-3">
              {comments.map(c => (
                <div key={c.id} className="flex gap-3">
                  <img src={c.user.avatar_url} className="w-7 h-7 rounded-full flex-shrink-0" alt="" />
                  <div className="flex-1 bg-gray-50 rounded-lg p-3 border border-gray-200">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-semibold text-gray-700">{c.user.login}</span>
                      <span className="text-xs text-gray-400">{formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}</span>
                    </div>
                    <div className="prose prose-sm max-w-none text-gray-700 text-xs">
                      <ReactMarkdown>{c.body}</ReactMarkdown>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="border-t p-4 flex-shrink-0 space-y-3">
          <Textarea
            placeholder="Add a comment..."
            value={newComment}
            onChange={e => setNewComment(e.target.value)}
            className="resize-none text-sm"
            rows={2}
          />
          <div className="flex items-center justify-between">
            <Button
              variant="outline"
              size="sm"
              onClick={toggleState}
              disabled={closing || isMerged}
              className={isOpen ? "text-red-600 border-red-200 hover:bg-red-50" : "text-green-600 border-green-200 hover:bg-green-50"}
            >
              {closing ? <RefreshCw className="w-4 h-4 animate-spin mr-1" /> :
                isOpen ? <XCircle className="w-4 h-4 mr-1" /> : <CircleDot className="w-4 h-4 mr-1" />}
              {isOpen ? "Close" : "Reopen"} {isPR ? "PR" : "Issue"}
            </Button>
            <Button size="sm" onClick={submitComment} disabled={submitting || !newComment.trim()}>
              {submitting ? <RefreshCw className="w-4 h-4 animate-spin mr-1" /> : <Send className="w-4 h-4 mr-1" />}
              Comment
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}