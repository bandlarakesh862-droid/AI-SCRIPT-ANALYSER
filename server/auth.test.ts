import test from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, verifyPassword, createSession, getSessionUser, revokeSession } from './auth';

test('hashPassword produces salted scrypt hash verified by verifyPassword', () => {
  const h1 = hashPassword('StudioPass!2026');
  const h2 = hashPassword('StudioPass!2026');
  assert.notEqual(h1, h2);
  assert.equal(verifyPassword('StudioPass!2026', h1), true);
  assert.equal(verifyPassword('WrongPassword', h1), false);
  assert.equal(verifyPassword('StudioPass!2026', 'malformed-hash'), false);
});

test('session tokens authenticate valid users and revoke cleanly', () => {
  const token = createSession({
    id: 'usr-test',
    name: 'Alex Morgan',
    email: 'alex@studio.example',
    role: 'user',
  });
  assert.equal(getSessionUser(token)?.email, 'alex@studio.example');
  const [payload, sig] = token.split('.');
  const tampered = `${payload}a.${sig}`;
  assert.equal(getSessionUser(tampered), null);
  revokeSession(token);
  assert.equal(getSessionUser(token), null);
});
