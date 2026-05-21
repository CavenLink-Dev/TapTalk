import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

const GITHUB_PAT = Deno.env.get("GITHUB_PAT");
const REPO = "CavenLink-Dev/CavenLink";
const BRANCH = "master";
const BASE_URL = `https://api.github.com/repos/${REPO}`;

const headers = {
  "Authorization": `Bearer ${GITHUB_PAT}`,
  "Accept": "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
  "Content-Type": "application/json",
};

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const { action, path: filePath, content, commitMessage } = body;

    if (action === "getCommits") {
      const res = await fetch(`${BASE_URL}/commits?sha=${BRANCH}&per_page=20`, { headers });
      const data = await res.json();
      return Response.json({ commits: data });
    }

    if (action === "getFile") {
      const res = await fetch(`${BASE_URL}/contents/${filePath}?ref=${BRANCH}`, { headers });
      const data = await res.json();
      if (data.content) {
        const decoded = atob(data.content.replace(/\n/g, ""));
        return Response.json({ content: decoded, sha: data.sha, path: filePath });
      }
      return Response.json({ error: "File not found", details: data }, { status: 404 });
    }

    if (action === "listDir") {
      const res = await fetch(`${BASE_URL}/contents/${filePath}?ref=${BRANCH}`, { headers });
      const data = await res.json();
      return Response.json({ files: data });
    }

    if (action === "commitFile") {
      // Get current SHA first
      const getRes = await fetch(`${BASE_URL}/contents/${filePath}?ref=${BRANCH}`, { headers });
      const existing = await getRes.json();
      const sha = existing.sha;

      const encoded = btoa(unescape(encodeURIComponent(content)));
      const payload = {
        message: commitMessage || `Update ${filePath}`,
        content: encoded,
        branch: BRANCH,
        ...(sha ? { sha } : {}),
      };

      const putRes = await fetch(`${BASE_URL}/contents/${filePath}`, {
        method: "PUT",
        headers,
        body: JSON.stringify(payload),
      });
      const result = await putRes.json();
      return Response.json({ success: putRes.ok, commit: result?.commit?.sha, result });
    }

    if (action === "getRepoInfo") {
      const [repoRes, branchRes, workflowRes] = await Promise.all([
        fetch(`${BASE_URL}`, { headers }),
        fetch(`${BASE_URL}/branches/${BRANCH}`, { headers }),
        fetch(`${BASE_URL}/actions/runs?per_page=5`, { headers }),
      ]);
      const [repo, branch, workflows] = await Promise.all([
        repoRes.json(), branchRes.json(), workflowRes.json()
      ]);
      return Response.json({ repo, branch, workflows: workflows.workflow_runs || [] });
    }

    return Response.json({ error: "Unknown action" }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});