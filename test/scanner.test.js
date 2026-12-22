import test from 'node:test';
import assert from 'node:assert/strict';
import { flattenText, scanText } from '../src/scanner.js';

test('flattenText extracts Jira document text and ignores node metadata', () => {
  const document = {
    type: 'doc',
    content: [
      { type: 'paragraph', content: [{ type: 'text', text: 'first line' }] },
      { type: 'paragraph', content: [{ type: 'text', text: 'second line' }] },
      { type: 'inlineCard', attrs: { url: 'https://example.invalid' } },
    ],
  };

  assert.equal(flattenText(document), 'first line second line');
});

test('scanText detects supported credentials and masks email domains', () => {
  const source = [
    'AWS AKIAIOSFODNN7EXAMPLE',
    'GitHub classic ghp_abcdefghijklmnopqrstuvwxyz123456',
    'GitHub fine-grained github_pat_abcdefghijklmnopqrstuvwxyz123456',
    'JWT eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJkZW1vIn0.signaturevalue12345678901234567890',
    'Email sentinel-demo@example.invalid',
    'Private key -----BEGIN RSA PRIVATE KEY----- fake-material -----END RSA PRIVATE KEY-----',
  ].join(' ');

  const findings = scanText(source, 'description');

  assert.equal(findings.filter(({ category }) => category === 'GitHub personal access token').length, 2);
  assert.equal(findings.find(({ category }) => category === 'Email address').maskedValue, 's***@***');
  assert.ok(findings.some(({ category }) => category === 'Private key'));
  assert.ok(findings.every(({ location }) => location === 'description'));
  assert.ok(findings.every(({ maskedValue }) => !source.includes(maskedValue)));
});

test('scanText detects high-entropy strings and ignores low-entropy candidates', () => {
  const findings = scanText('random Q8v2L9p3X7m4K1s6D0w5B2n9 repeated AAAAAAAAAAAAAAAAAAAAAAAAAAAA', 'comment 7');

  assert.equal(findings.length, 1);
  assert.equal(findings[0].category, 'High-entropy string');
  assert.equal(findings[0].maskedValue, 'Q8v2…B2n9');
});

test('scanText safely handles missing or non-string input', () => {
  assert.deepEqual(scanText(undefined, 'description'), []);
  assert.deepEqual(scanText(null, 'description'), []);
  assert.deepEqual(scanText('', 'description'), []);
});

test('scanText resets global regex state between calls', () => {
  const value = 'AKIAIOSFODNN7EXAMPLE';

  assert.equal(scanText(value, 'description').length, 1);
  assert.equal(scanText(value, 'comment 9').length, 1);
});
