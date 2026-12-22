import { flattenText, scanText } from '../src/scanner.js';

const issue = {
  key: 'KAN-4',
  description: {
    type: 'doc',
    content: [
      { type: 'paragraph', content: [{ type: 'text', text: 'AWS key: AKIAIOSFODNN7EXAMPLE' }] },
      { type: 'paragraph', content: [{ type: 'text', text: 'GitHub token: ghp_abcdefghijklmnopqrstuvwxyz123456' }] },
      { type: 'paragraph', content: [{ type: 'text', text: 'JWT: eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJkZW1vIn0.signaturevalue12345678901234567890' }] },
      { type: 'paragraph', content: [{ type: 'text', text: 'Email: sentinel-demo@example.invalid' }] },
      { type: 'paragraph', content: [{ type: 'text', text: 'Random test value: Q8v2L9p3X7m4K1s6D0w5B2n9' }] },
    ],
  },
  comments: [
    { id: 'demo-comment-1', body: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Private key: -----BEGIN RSA PRIVATE KEY----- fake-private-key-material-only -----END RSA PRIVATE KEY-----' }] }] } },
  ],
};

const findings = scanText(flattenText(issue.description), 'description');
for (const comment of issue.comments) {
  findings.push(...scanText(flattenText(comment.body), `comment ${comment.id}`));
}

console.log(`Sentinel local scanner preview — ${issue.key}`);
console.log(`${findings.length} masked finding(s); all input values are synthetic.`);
console.table(findings);
console.log('No LLM or external service used by this local preview.');
console.log('Rovo/Jira live action is not available in the current Atlassian site.');
