import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { base44 } from "@/api/base44Client";
import { Plus, RefreshCw } from "lucide-react";

const LABELS = ["bug", "enhancement", "documentation", "question", "help wanted", "good first issue", "priority: high", "priority: medium", "priority: low"];

export default function CreateIssueModal({ open, onClose, onCreated }) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [selectedLabels, setSelectedLabels] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const toggleLabel = (label) => {
    setSelectedLabels(prev => prev.includes(label) ? prev.filter(l => l !== label) : [...prev, label]);
  };

  const submit = async () => {
    if (!title.trim()) return;
    setSubmitting(true);
    const res = await base44.functions.invoke("githubIssues", {
      action: "createIssue",
      title: title.trim(),
      body: body.trim(),
      labels: selectedLabels,
    });
    setSubmitting(false);
    if (res.data.success) {
      setTitle(""); setBody(""); setSelectedLabels([]);
      onCreated(res.data.issue);
      onClose();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plus className="w-5 h-5" /> New Issue
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 mt-2">
          <div>
            <label className="text-xs font-semibold text-gray-600 mb-1 block">Title *</label>
            <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Short, descriptive title" />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-600 mb-1 block">Description (Markdown supported)</label>
            <Textarea value={body} onChange={e => setBody(e.target.value)} placeholder="Describe the issue..." rows={5} className="resize-none" />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-600 mb-2 block">Labels</label>
            <div className="flex flex-wrap gap-2">
              {LABELS.map(label => (
                <button
                  key={label}
                  onClick={() => toggleLabel(label)}
                  className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                    selectedLabels.includes(label)
                      ? "bg-gray-900 text-white border-gray-900"
                      : "bg-white text-gray-600 border-gray-300 hover:border-gray-500"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button onClick={submit} disabled={!title.trim() || submitting}>
              {submitting ? <RefreshCw className="w-4 h-4 animate-spin mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
              Create Issue
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}