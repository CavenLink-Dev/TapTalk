import { useState, useEffect, useCallback } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import {
  CircleDot, GitPullRequest, GitMerge, RefreshCw, Plus,
  Search, Filter, CheckCircle2, XCircle, AlertCircle
} from "lucide-react";
import IssueCard from "@/components/github/IssueCard";
import IssueDetailModal from "@/components/github/IssueDetailModal";
import CreateIssueModal from "@/components/github/CreateIssueModal";

const FILTERS = [
  { label: "Open", value: "open" },
  { label: "Closed", value: "closed" },
];

export default function GitHubTracker() {
  const [issues, setIssues] = useState([]);
  const [prs, setPRs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stateFilter, setStateFilter] = useState("open");
  const [search, setSearch] = useState("");
  const [selectedItem, setSelectedItem] = useState(null);
  const [selectedType, setSelectedType] = useState("issue");
  const [showCreate, setShowCreate] = useState(false);
  const [activeTab, setActiveTab] = useState("issues");
  const [stats, setStats] = useState({ openIssues: 0, closedIssues: 0, openPRs: 0, closedPRs: 0 });

  const loadData = useCallback(async () => {
    setLoading(true);
    const [issuesRes, prsRes] = await Promise.all([
      base44.functions.invoke("githubIssues", { action: "listIssues", state: stateFilter, per_page: 50 }),
      base44.functions.invoke("githubIssues", { action: "listPRs", state: stateFilter, per_page: 50 }),
    ]);
    setIssues(issuesRes.data.issues || []);
    setPRs(issuesRes.data.prs || [...(prsRes.data.prs || [])]);
    setLoading(false);
  }, [stateFilter]);

  useEffect(() => { loadData(); }, [loadData]);

  const filtered = (list) => {
    if (!search.trim()) return list;
    return list.filter(i => i.title.toLowerCase().includes(search.toLowerCase()) || String(i.number).includes(search));
  };

  const openItem = (item, type) => { setSelectedItem(item); setSelectedType(type); };

  const StatBadge = ({ count, label, color }) => (
    <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium ${color}`}>
      <span className="font-bold">{count}</span>
      <span className="font-normal text-xs opacity-80">{label}</span>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <img src="https://github.com/favicon.ico" className="w-5 h-5" alt="" />
                CavenLink Issues & PRs
              </h1>
              <p className="text-xs text-gray-500 mt-0.5">CavenLink-Dev/CavenLink</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={loadData} disabled={loading}>
                <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              </Button>
              <Button size="sm" onClick={() => setShowCreate(true)} className="gap-1.5">
                <Plus className="w-4 h-4" /> New Issue
              </Button>
            </div>
          </div>

          {/* State filter tabs */}
          <div className="flex items-center gap-2 mt-3">
            {FILTERS.map(f => (
              <button
                key={f.value}
                onClick={() => setStateFilter(f.value)}
                className={`text-sm px-3 py-1 rounded-full transition-colors ${
                  stateFilter === f.value
                    ? "bg-gray-900 text-white"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                {f.value === "open" ? <CircleDot className="w-3.5 h-3.5 inline mr-1" /> : <CheckCircle2 className="w-3.5 h-3.5 inline mr-1" />}
                {f.label}
              </button>
            ))}
            <div className="ml-auto relative w-56">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <Input
                className="pl-9 h-8 text-sm"
                placeholder="Search..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-5xl mx-auto px-6 py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-4">
            <TabsTrigger value="issues" className="gap-1.5">
              <CircleDot className="w-4 h-4" />
              Issues
              <span className="ml-1 bg-gray-200 text-gray-700 text-xs rounded-full px-1.5 py-0.5 font-medium">
                {filtered(issues).length}
              </span>
            </TabsTrigger>
            <TabsTrigger value="prs" className="gap-1.5">
              <GitPullRequest className="w-4 h-4" />
              Pull Requests
              <span className="ml-1 bg-gray-200 text-gray-700 text-xs rounded-full px-1.5 py-0.5 font-medium">
                {filtered(prs).length}
              </span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="issues">
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <RefreshCw className="w-6 h-6 animate-spin text-gray-400" />
              </div>
            ) : filtered(issues).length === 0 ? (
              <div className="text-center py-20 text-gray-400">
                <CircleDot className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="text-sm">No {stateFilter} issues found</p>
              </div>
            ) : (
              <div className="space-y-2">
                {filtered(issues).map(issue => (
                  <IssueCard key={issue.id} item={issue} type="issue" onClick={(i) => openItem(i, "issue")} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="prs">
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <RefreshCw className="w-6 h-6 animate-spin text-gray-400" />
              </div>
            ) : filtered(prs).length === 0 ? (
              <div className="text-center py-20 text-gray-400">
                <GitPullRequest className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="text-sm">No {stateFilter} pull requests found</p>
              </div>
            ) : (
              <div className="space-y-2">
                {filtered(prs).map(pr => (
                  <IssueCard key={pr.id} item={pr} type="pr" onClick={(i) => openItem(i, "pr")} />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Modals */}
      <IssueDetailModal
        item={selectedItem}
        type={selectedType}
        open={!!selectedItem}
        onClose={() => setSelectedItem(null)}
        onUpdated={loadData}
      />
      <CreateIssueModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={loadData}
      />
    </div>
  );
}