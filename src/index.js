import api, { route } from '@forge/api';
import { flattenText, scanText } from './scanner.js';

async function readIssue(issueKey) {
  const response = await api.asUser().requestJira(
    route`/rest/api/3/issue/${issueKey}?fields=description`,
    { headers: { Accept: 'application/json' } },
  );
  if (!response.ok) throw new Error(`Jira returned ${response.status} while reading ${issueKey}.`);
  return response.json();
}

async function readComments(issueKey) {
  const comments = [];
  let startAt = 0;

  while (true) {
    const response = await api.asUser().requestJira(
      route`/rest/api/3/issue/${issueKey}/comment?startAt=${startAt}&maxResults=100`,
      { headers: { Accept: 'application/json' } },
    );
    if (!response.ok) throw new Error(`Jira returned ${response.status} while reading comments for ${issueKey}.`);
    const page = await response.json();
    const pageComments = page.comments ?? [];
    comments.push(...pageComments);
    startAt += pageComments.length;
    if (page.isLast || pageComments.length === 0 || startAt >= page.total) break;
  }

  return comments;
}

async function collectFindings(issueKey, issue) {
  const findings = scanText(flattenText(issue.fields.description), 'description');
  const comments = await readComments(issueKey);
  for (const comment of comments) {
    findings.push(...scanText(flattenText(comment.body), `comment ${comment.id}`));
  }
  return findings;
}

export async function scanIssue({ issueKey }) {
  if (typeof issueKey !== 'string' || !/^[A-Z][A-Z0-9_]*-\d+$/i.test(issueKey.trim())) {
    throw new Error('Enter a valid Jira issue key, such as PROJ-123.');
  }
  const key = issueKey.trim().toUpperCase();
  const issue = await readIssue(key);
  const findings = await collectFindings(key, issue);
  return {
    issueKey: key,
    findingCount: findings.length,
    findings,
    note: 'Deterministic pattern scan. Unusual secrets can be missed and high-entropy strings can be false positives.',
  };
}

export async function commentFindings({ issueKey }) {
  const result = await scanIssue({ issueKey });
  const summary = result.findingCount === 0
    ? `Sentinel scan: no matching secrets or PII found in ${result.issueKey}.`
    : `Sentinel scan found ${result.findingCount} possible item(s) in ${result.issueKey}:\n` +
      result.findings.map(({ category, location }) => `• ${category} in ${location}`).join('\n') +
      '\nValues are masked in the scan result. Review the issue and rotate any exposed credentials.';
  const response = await api.asUser().requestJira(route`/rest/api/3/issue/${result.issueKey}/comment`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      body: {
        type: 'doc',
        version: 1,
        content: summary.split('\n').map((line) => ({
          type: 'paragraph',
          content: [{ type: 'text', text: line || ' ' }],
        })),
      },
    }),
  });
  if (!response.ok) throw new Error(`Jira returned ${response.status} while commenting on ${result.issueKey}.`);
  return { issueKey: result.issueKey, findingCount: result.findingCount, commentPosted: true };
}
