import { useState, useEffect, useCallback } from "react";
import { base44 } from "@/api/base44Client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import {
  AlertCircle, GitPullRequest, Plus, RefreshCw, ExternalLink,
  GitMerge, Circle, CheckCircle2, XCircle, Clock, Tag
} from "lucide-react";

const invoke = (fn, payload) => base44.functions.invoke(fn, payload);

const LABEL_COLORS = {
  bug: "bg-red-100 text-red-700 border-red-200",
  enhancement: "bg-blue-100 text-blue-700 border-blue-200",
  documentation: "bg-yellow-100 text-yellow-700 border-yellow-200",
  question: "bg-purple-100 text-purple-700 border-purple-200",
  default: "bg-gray-100 text-gray-700 border-gray-200",
};

function LabelBadge({ label }) {
  const colorClass = LABEL_COLORS[label.name?.toLowerCase()] || LABEL_COLORS.default;
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${colorClass}`}>
      {label.name}
    </span>
  );
}

function StatCard({ icon: Icon, label, value, color }) { // eslint-disable-line
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-3">
      <div className={`p-2 rounded-lg ${color}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-900">{value ?? "—"}</p>
        <p className="text-xs text-gray-500">{label}</p>
      </div>
    </div>
  );
}

function IssueRow({ issue, onClose, onReopen, onComment }) {
  const [showComment, setShowComment] = useState(false);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleComment = async () => {
    setSubmitting(true);
    await onComment(issue.number, comment);
    setComment("");
    setShowComment(false);
    setSubmitting(false);
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4 hover:border-gray-300 transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          {issue.state === "open"
            ? <AlertCircle className="w-5 h-5 text-green-500 mt-0.5 shrink-0" />
            : <CheckCircle2 className="w-5 h-5 text-purple-500 mt-0.5 shrink-0" />
          }
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-gray-900 text-sm truncate">{issue.title}</span>
              <span className="text-xs text-gray-400">#{issue.number}</span>
            </div>
            <div className="flex flex-wrap gap-1 mt-1.5">
              {issue.labels?.map(l => <LabelBadge key={l.id} label={l} />)}
            </div>
            <p className="text-xs text-gray-400 mt-1">
              Opened by <span className="font-medium text-gray-600">{issue.user?.login}</span>
              {" · "}{new Date(issue.created_at).toLocaleDateString()}
              {issue.comments > 0 && <span> · 💬 {issue.comments}</span>}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button variant="ghost" size="sm" onClick={() => setShowComment(!showComment)}>
            Comment
          </Button>
          {issue.state === "open"
            ? <Button variant="outline" size="sm" onClick={() => onClose(issue.number)}>Close</Button>
            : <Button variant="outline" size="sm" onClick={() => onReopen(issue.number)}>Reopen</Button>
          }
          <a href={issue.html_url} target="_blank" rel="noopener noreferrer">
            <Button variant="ghost" size="sm"><ExternalLink className="w-4 h-4" /></Button>
          </a>
        </div>
      </div>
      {showComment && (
        <div className="mt-3 space-y-2">
          <Textarea
            placeholder="Write a comment..."
            value={comment}
            onChange={e => setComment(e.target.value)}
            className="text-sm"
            rows={2}
          />
          <div className="flex gap-2">
            <Button size="sm" onClick={handleComment} disabled={submitting || !comment.trim()}>
              {submitting ? "Posting..." : "Post Comment"}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setShowComment(false)}>Cancel</Button>
          </div>
        </div>
      )}
    </div>
  );
}

function PRRow({ pr }) {
  const stateIcon = pr.merged_at
    ? <GitMerge className="w-5 h-5 text-purple-500 mt-0.5 shrink-0" />
    : pr.draft
    ? <Circle className="w-5 h-5 text-gray-400 mt-0.5 shrink-0" />
    : pr.state === "open"
    ? <GitPullRequest className="w-5 h-5 text-green-500 mt-0.5 shrink-0" />
    : <XCircle className="w-5 h-5 text-red-400 mt-0.5 shrink-0" />;

  const stateBadge = pr.merged_at ? "merged" : pr.draft ? "draft" : pr.state;
  const badgeColor = {
    open: "bg-green-100 text-green-700",
    closed: "bg-red-100 text-red-700",
    merged: "bg-purple-100 text-purple-700",
    draft: "bg-gray-100 text-gray-600",
  }[stateBadge] || "bg-gray-100 text-gray-600";

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4 hover:border-gray-300 transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          {stateIcon}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-gray-900 text-sm truncate">{pr.title}</span>
              <span className="text-xs text-gray-400">#{pr.number}</span>
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${badgeColor}`}>{stateBadge}</span>
            </div>
            <p className="text-xs text-gray-400 mt-1">
              by <span className="font-medium text-gray-600">{pr.user?.login}</span>
              {" · "}<span className="font-mono text-gray-500">{pr.head?.ref}</span>
              {" → "}<span className="font-mono text-gray-500">{pr.base?.ref}</span>
              {" · "}{new Date(pr.created_at).toLocaleDateString()}
            </p>
            {pr.labels?.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-1.5">
                {pr.labels.map(l => <LabelBadge key={l.id} label={l} />)}
              </div>
            )}
          </div>
        </div>
        <a href={pr.html_url} target="_blank" rel="noopener noreferrer">
          <Button variant="ghost" size="sm"><ExternalLink className="w-4 h-4" /></Button>
        </a>
      </div>
    </div>
  );
}

export default function IssuesTracker() {
  const [issues, setIssues] = useState([]);
  const [prs, setPRs] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [issueState, setIssueState] = useState("open");
  const [prState, setPrState] = useState("open");
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [newIssue, setNewIssue] = useState({ title: "", body: "", labels: "" });
  const [creating, setCreating] = useState(false);
  const [tab, setTab] = useState("issues");

  const loadAll = useCallback(async () => {
    setLoading(true);
    const [issuesRes, prsRes, statsRes] = await Promise.all([
      invoke("githubIssues", { action: "listIssues", state: issueState }),
      invoke("githubIssues", { action: "listPRs", state: prState }),
      invoke("githubIssues", { action: "getStats" }),
    ]);
    setIssues(issuesRes.data?.issues || []);
    setPRs(prsRes.data?.prs || []);
    setStats(statsRes.data || null);
    setLoading(false);
  }, [issueState, prState]);

  useEffect(() => { loadAll(); }, [loadAll]);

  const handleClose = async (num) => {
    await invoke("githubIssues", { action: "updateIssue", issueNumber: num, state: "closed" });
    loadAll();
  };
  const handleReopen = async (num) => {
    await invoke("githubIssues", { action: "updateIssue", issueNumber: num, state: "open" });
    loadAll();
  };
  const handleComment = async (num, comment) => {
    await invoke("githubIssues", { action: "addComment", issueNumber: num, comment });
  };
  const handleCreateIssue = async () => {
    setCreating(true);
    const labels = newIssue.labels ? newIssue.labels.split(",").map(l => l.trim()).filter(Boolean) : [];
    await invoke("githubIssues", { action: "createIssue", title: newIssue.title, body: newIssue.body, labels });
    setNewIssue({ title: "", body: "", labels: "" });
    setShowCreate(false);
    setCreating(false);
    loadAll();
  };

  const filteredIssues = issues.filter(i =>
    i.title?.toLowerCase().includes(search.toLowerCase()) ||
    `#${i.number}`.includes(search)
  );
  const filteredPRs = prs.filter(p =>
    p.title?.toLowerCase().includes(search.toLowerCase()) ||
    `#${p.number}`.includes(search)
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <GitPullRequest className="w-5 h-5 text-gray-700" />
              CavenLink Issues & PRs
            </h1>
            <p className="text-xs text-gray-400 mt-0.5">CavenLink-Dev/CavenLink</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={loadAll} disabled={loading}>
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </Button>
            <Button size="sm" onClick={() => setShowCreate(true)}>
              <Plus className="w-4 h-4 mr-1" /> New Issue
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-6 space-y-6">
        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <StatCard icon={AlertCircle} label="Open Issues" value={stats.openIssues} color="bg-green-50 text-green-600" />
            <StatCard icon={CheckCircle2} label="Closed Issues" value={stats.closedIssues} color="bg-purple-50 text-purple-600" />
            <StatCard icon={GitPullRequest} label="Open PRs" value={stats.openPRs} color="bg-blue-50 text-blue-600" />
            <StatCard icon={Clock} label="Draft PRs" value={stats.draftPRs} color="bg-gray-100 text-gray-600" />
            <StatCard icon={GitMerge} label="Merged PRs" value={stats.mergedPRs} color="bg-indigo-50 text-indigo-600" />
          </div>
        )}

        {/* Search */}
        <Input
          placeholder="Search issues or PRs by title or #number..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="bg-white"
        />

        {/* Tabs */}
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="issues">
              Issues {filteredIssues.length > 0 && <span className="ml-1.5 bg-gray-200 text-gray-700 text-xs px-1.5 py-0.5 rounded-full">{filteredIssues.length}</span>}
            </TabsTrigger>
            <TabsTrigger value="prs">
              Pull Requests {filteredPRs.length > 0 && <span className="ml-1.5 bg-gray-200 text-gray-700 text-xs px-1.5 py-0.5 rounded-full">{filteredPRs.length}</span>}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="issues" className="mt-4 space-y-4">
            <div className="flex items-center gap-2">
              <Select value={issueState} onValueChange={v => { setIssueState(v); }}>
                <SelectTrigger className="w-32 bg-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                  <SelectItem value="all">All</SelectItem>
                </SelectContent>
              </Select>
              <span className="text-sm text-gray-500">{filteredIssues.length} issues</span>
            </div>
            {loading ? (
              <div className="text-center py-12 text-gray-400">Loading issues...</div>
            ) : filteredIssues.length === 0 ? (
              <div className="text-center py-12 text-gray-400">No issues found</div>
            ) : (
              <div className="space-y-2">
                {filteredIssues.map(issue => (
                  <IssueRow key={issue.id} issue={issue} onClose={handleClose} onReopen={handleReopen} onComment={handleComment} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="prs" className="mt-4 space-y-4">
            <div className="flex items-center gap-2">
              <Select value={prState} onValueChange={v => { setPrState(v); }}>
                <SelectTrigger className="w-32 bg-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                  <SelectItem value="all">All</SelectItem>
                </SelectContent>
              </Select>
              <span className="text-sm text-gray-500">{filteredPRs.length} pull requests</span>
            </div>
            {loading ? (
              <div className="text-center py-12 text-gray-400">Loading pull requests...</div>
            ) : filteredPRs.length === 0 ? (
              <div className="text-center py-12 text-gray-400">No pull requests found</div>
            ) : (
              <div className="space-y-2">
                {filteredPRs.map(pr => (
                  <PRRow key={pr.id} pr={pr} />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Create Issue Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Create New Issue</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <Input
              placeholder="Issue title"
              value={newIssue.title}
              onChange={e => setNewIssue(p => ({ ...p, title: e.target.value }))}
            />
            <Textarea
              placeholder="Describe the issue... (supports markdown)"
              value={newIssue.body}
              onChange={e => setNewIssue(p => ({ ...p, body: e.target.value }))}
              rows={5}
            />
            <div className="flex items-center gap-2">
              <Tag className="w-4 h-4 text-gray-400 shrink-0" />
              <Input
                placeholder="Labels (comma-separated, e.g. bug, enhancement)"
                value={newIssue.labels}
                onChange={e => setNewIssue(p => ({ ...p, labels: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleCreateIssue} disabled={creating || !newIssue.title.trim()}>
              {creating ? "Creating..." : "Create Issue"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}