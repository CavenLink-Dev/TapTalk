import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CircleDot, GitPullRequest, Plus, RefreshCw } from "lucide-react";
import IssueList from "@/components/github/IssueList";
import PRList from "@/components/github/PRList";
import IssueDetail from "@/components/github/IssueDetail";
import CreateIssueDialog from "@/components/github/CreateIssueDialog";
import StatsBar from "@/components/github/StatsBar";

const invoke = (action, params = {}) =>
  base44.functions.invoke("githubIssues", { action, ...params }).then(r => r.data);

export default function IssueTracker() {
  const qc = useQueryClient();
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [selectedPR, setSelectedPR] = useState(null);
  const [issueFilter, setIssueFilter] = useState("open");
  const [prFilter, setPRFilter] = useState("open");
  const [showCreate, setShowCreate] = useState(false);

  const { data: issuesData, isLoading: loadingIssues, refetch: refetchIssues } = useQuery({
    queryKey: ["issues", issueFilter],
    queryFn: () => invoke("listIssues", { filter: issueFilter }),
  });

  const { data: prsData, isLoading: loadingPRs, refetch: refetchPRs } = useQuery({
    queryKey: ["prs", prFilter],
    queryFn: () => invoke("listPRs", { filter: prFilter }),
  });

  const { data: statsData } = useQuery({
    queryKey: ["ghStats"],
    queryFn: () => invoke("getStats"),
    staleTime: 60000,
  });

  const createMutation = useMutation({
    mutationFn: (data) => invoke("createIssue", data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["issues"] });
      setShowCreate(false);
    },
  });

  const refresh = () => {
    refetchIssues();
    refetchPRs();
    qc.invalidateQueries({ queryKey: ["ghStats"] });
  };

  // If an issue/PR is selected, show its detail panel
  if (selectedIssue) {
    return (
      <IssueDetail
        number={selectedIssue}
        type="issue"
        onBack={() => setSelectedIssue(null)}
        onUpdate={() => qc.invalidateQueries({ queryKey: ["issues"] })}
      />
    );
  }

  if (selectedPR) {
    return (
      <IssueDetail
        number={selectedPR}
        type="pr"
        onBack={() => setSelectedPR(null)}
        onUpdate={() => qc.invalidateQueries({ queryKey: ["prs"] })}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gray-900 rounded-lg flex items-center justify-center">
              <CircleDot className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-gray-900">CavenLink Issues & PRs</h1>
              <p className="text-xs text-gray-500">CavenLink-Dev/CavenLink</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={refresh}>
              <RefreshCw className="w-4 h-4" />
            </Button>
            <Button size="sm" onClick={() => setShowCreate(true)} className="gap-1.5">
              <Plus className="w-4 h-4" /> New Issue
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-6 space-y-5">
        {statsData && <StatsBar stats={statsData} />}

        <Tabs defaultValue="issues">
          <TabsList className="bg-white border border-gray-200">
            <TabsTrigger value="issues" className="gap-2">
              <CircleDot className="w-4 h-4" />
              Issues
              {issuesData?.issues && (
                <Badge variant="secondary" className="ml-1 text-xs">{issuesData.issues.length}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="prs" className="gap-2">
              <GitPullRequest className="w-4 h-4" />
              Pull Requests
              {prsData?.prs && (
                <Badge variant="secondary" className="ml-1 text-xs">{prsData.prs.length}</Badge>
              )}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="issues" className="mt-4">
            <IssueList
              issues={issuesData?.issues || []}
              loading={loadingIssues}
              filter={issueFilter}
              onFilterChange={setIssueFilter}
              onSelect={setSelectedIssue}
            />
          </TabsContent>

          <TabsContent value="prs" className="mt-4">
            <PRList
              prs={prsData?.prs || []}
              loading={loadingPRs}
              filter={prFilter}
              onFilterChange={setPRFilter}
              onSelect={setSelectedPR}
            />
          </TabsContent>
        </Tabs>
      </div>

      <CreateIssueDialog
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onSubmit={(data) => createMutation.mutate(data)}
        loading={createMutation.isPending}
      />
    </div>
  );
}