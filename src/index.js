import api, { route } from '@forge/api';

const SECRET_PATTERNS = [
  { category: 'AWS access key', regex: /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g },
  { category: 'GitHub personal access token', regex: /\bgh[pousr]_[A-Za-z0-9]{30,}\b/g },
  { category: 'JWT', regex: /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g },
  { category: 'Private key', regex: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/g },
  { category: 'Email address', regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi },
];

const ENTROPY_CANDIDATE = /\b[A-Za-z0-9_+/=-]{24,}\b/g;

function flattenText(value) {
  if (typeof value === 'string') return value;
  if (!value || typeof value !== 'object') return '';
  if (value.type === 'text' && typeof value.text === 'string') return value.text;
  return Object.values(value).map(flattenText).filter(Boolean).join(' ');
}

function shannonEntropy(value) {
  const counts = new Map();
  for (const character of value) counts.set(character, (counts.get(character) || 0) + 1);
  let entropy = 0;
  for (const count of counts.values()) {
    const probability = count / value.length;
    entropy -= probability * Math.log2(probability);
  }
  return entropy;
}

function maskValue(category, value) {
  if (category === 'Email address') {
    const [name, domain] = value.split('@');
    return `${name.slice(0, 1)}***@${domain}`;
  }
  if (category === 'Private key') return '[REDACTED PRIVATE KEY]';
  const prefix = value.slice(0, Math.min(4, value.length));
  const suffix = value.slice(-4);
  return `${prefix}…${suffix}`;
}

function scanText(text, location) {
  const found = [];
  const occupied = [];

  for (const { category, regex } of SECRET_PATTERNS) {
    regex.lastIndex = 0;
    for (const match of text.matchAll(regex)) {
      occupied.push([match.index, match.index + match[0].length]);
      found.push({ category, maskedValue: maskValue(category, match[0]), location });
    }
  }

  ENTROPY_CANDIDATE.lastIndex = 0;
  for (const match of text.matchAll(ENTROPY_CANDIDATE)) {
    const start = match.index;
    const end = start + match[0].length;
    if (occupied.some(([left, right]) => start < right && end > left)) continue;
    if (shannonEntropy(match[0]) >= 4.2) {
      found.push({ category: 'High-entropy string', maskedValue: maskValue('High-entropy string', match[0]), location });
    }
  }

  return found;
}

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
