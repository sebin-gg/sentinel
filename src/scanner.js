const SECRET_PATTERNS = [
  { category: 'AWS access key', regex: /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g },
  { category: 'GitHub personal access token', regex: /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{20,})\b/g },
  { category: 'JWT', regex: /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g },
  { category: 'Private key', regex: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/g },
  { category: 'Email address', regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi },
];

const ENTROPY_CANDIDATE = /\b[A-Za-z0-9_+/=-]{24,}\b/g;

export function flattenText(value) {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.map(flattenText).filter(Boolean).join(' ');
  if (!value || typeof value !== 'object') return '';
  if (typeof value.text === 'string') return value.text;
  return Array.isArray(value.content) ? flattenText(value.content) : '';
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
    const [name] = value.split('@');
    return `${name.slice(0, 1)}***@***`;
  }
  if (category === 'Private key') return '[REDACTED PRIVATE KEY]';
  const prefix = value.slice(0, Math.min(4, value.length));
  const suffix = value.slice(-4);
  return `${prefix}…${suffix}`;
}

export function scanText(text, location) {
  if (typeof text !== 'string' || text.length === 0) return [];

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
