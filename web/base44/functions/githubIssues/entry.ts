import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

const REPO = "CavenLink-Dev/CavenLink";
const BASE_URL = `https://api.github.com/repos/${REPO}`;

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { accessToken } = await base44.asServiceRole.connectors.getConnection("github");

    const headers = {
      "Authorization": `Bearer ${accessToken}`,
      "Accept": "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    };

    const body = await req.json();
    const { action, number, title, body: issueBody, labels, state, comment } = body;

    if (action === "listIssues") {
      const { filter = "open" } = body;
      const res = await fetch(`${BASE_URL}/issues?state=${filter}&per_page=50&sort=updated`, { headers });
      const data = await res.json();
      // Separate issues from PRs
      const issues = data.filter(i => !i.pull_request);
      return Response.json({ issues });
    }

    if (action === "listPRs") {
      const { filter = "open" } = body;
      const res = await fetch(`${BASE_URL}/pulls?state=${filter}&per_page=50&sort=updated`, { headers });
      const data = await res.json();
      return Response.json({ prs: data });
    }

    if (action === "getIssue") {
      const res = await fetch(`${BASE_URL}/issues/${number}`, { headers });
      const data = await res.json();
      const commentsRes = await fetch(`${BASE_URL}/issues/${number}/comments`, { headers });
      const comments = await commentsRes.json();
      return Response.json({ issue: data, comments });
    }

    if (action === "getPR") {
      const res = await fetch(`${BASE_URL}/pulls/${number}`, { headers });
      const data = await res.json();
      const commentsRes = await fetch(`${BASE_URL}/issues/${number}/comments`, { headers });
      const reviewsRes = await fetch(`${BASE_URL}/pulls/${number}/reviews`, { headers });
      const [comments, reviews] = await Promise.all([commentsRes.json(), reviewsRes.json()]);
      return Response.json({ pr: data, comments, reviews });
    }

    if (action === "createIssue") {
      const res = await fetch(`${BASE_URL}/issues`, {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ title, body: issueBody, labels: labels || [] }),
      });
      const data = await res.json();
      return Response.json({ issue: data, success: res.ok });
    }

    if (action === "updateIssue") {
      const payload = {};
      if (title) payload.title = title;
      if (issueBody !== undefined) payload.body = issueBody;
      if (state) payload.state = state;
      if (labels) payload.labels = labels;

      const res = await fetch(`${BASE_URL}/issues/${number}`, {
        method: "PATCH",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      return Response.json({ issue: data, success: res.ok });
    }

    if (action === "addComment") {
      const res = await fetch(`${BASE_URL}/issues/${number}/comments`, {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ body: comment }),
      });
      const data = await res.json();
      return Response.json({ comment: data, success: res.ok });
    }

    if (action === "mergePR") {
      const res = await fetch(`${BASE_URL}/pulls/${number}/merge`, {
        method: "PUT",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ merge_method: "squash" }),
      });
      const data = await res.json();
      return Response.json({ result: data, success: res.ok });
    }

    if (action === "getLabels") {
      const res = await fetch(`${BASE_URL}/labels?per_page=50`, { headers });
      const data = await res.json();
      return Response.json({ labels: data });
    }

    if (action === "getStats") {
      const [openIssues, closedIssues, openPRs, closedPRs] = await Promise.all([
        fetch(`${BASE_URL}/issues?state=open&per_page=1`, { headers }),
        fetch(`${BASE_URL}/issues?state=closed&per_page=1`, { headers }),
        fetch(`${BASE_URL}/pulls?state=open&per_page=1`, { headers }),
        fetch(`${BASE_URL}/pulls?state=closed&per_page=1`, { headers }),
      ]);
      const parseCount = (res) => {
        const link = res.headers.get("link") || "";
        const match = link.match(/page=(\d+)>; rel="last"/);
        return match ? parseInt(match[1]) : 1;
      };
      return Response.json({
        openIssues: parseCount(openIssues),
        closedIssues: parseCount(closedIssues),
        openPRs: parseCount(openPRs),
        closedPRs: parseCount(closedPRs),
      });
    }

    return Response.json({ error: "Unknown action" }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});