import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateInitiativeProgress,
  formatReferenceCode,
  generateCryptographicToken,
  isTaskOverdue,
  sanitizeSafeUrl,
  sha256Hex,
  slugifyOrganizationName,
  validateInvitationAcceptance,
  validateUploadFile,
} from './domain';

test('initiative progress uses completed / non-cancelled tasks and never fabricates when empty', () => {
  assert.deepEqual(calculateInitiativeProgress([]), {
    completedCount: 0,
    eligibleCount: 0,
    percentage: null,
  });

  assert.deepEqual(calculateInitiativeProgress([{ status: 'cancelled' }]), {
    completedCount: 0,
    eligibleCount: 0,
    percentage: null,
  });

  assert.deepEqual(
    calculateInitiativeProgress([
      { status: 'completed' },
      { status: 'in_progress' },
      { status: 'todo' },
      { status: 'cancelled' },
    ]),
    {
      completedCount: 1,
      eligibleCount: 3,
      percentage: 33,
    }
  );
});

test('overdue task indicator respects completion status and date comparison', () => {
  assert.equal(isTaskOverdue({ due_date: '2026-12-01', status: 'todo' }, '2026-12-06'), true);
  assert.equal(isTaskOverdue({ due_date: '2026-12-01', status: 'completed' }, '2026-12-06'), false);
  assert.equal(isTaskOverdue({ due_date: '2026-12-01', status: 'cancelled' }, '2026-12-06'), false);
  assert.equal(isTaskOverdue({ due_date: '2026-12-10', status: 'in_progress' }, '2026-12-06'), false);
  assert.equal(isTaskOverdue({ due_date: null, status: 'todo' }, '2026-12-06'), false);
});

test('reference codes and organization slugs format deterministically', () => {
  assert.equal(formatReferenceCode('ISS', 1), 'ISS-001');
  assert.equal(formatReferenceCode('TASK', 42), 'TASK-042');
  assert.equal(slugifyOrganizationName('GreenView Residency (Pune)'), 'greenview-residency-pune');
});

test('upload validation enforces file type and byte limits', () => {
  assert.equal(
    validateUploadFile('avatar', { name: 'a.png', type: 'image/png', size: 1024 }).valid,
    true
  );
  assert.equal(
    validateUploadFile('avatar', { name: 'a.png', type: 'image/png', size: 3 * 1024 * 1024 }).valid,
    false
  );
  assert.equal(
    validateUploadFile('avatar', { name: 'doc.pdf', type: 'application/pdf', size: 1024 }).valid,
    false
  );
  assert.equal(
    validateUploadFile('attachment', {
      name: 'notice.pdf',
      type: 'application/pdf',
      size: 8 * 1024 * 1024,
    }).valid,
    true
  );
  assert.equal(
    validateUploadFile('attachment', {
      name: 'photo.jpg',
      type: 'image/jpeg',
      size: 6 * 1024 * 1024,
    }).valid,
    false
  );
});

test('invitation validation enforces single-use, 7-day expiry, and email match', () => {
  const now = Date.parse('2026-12-06T12:00:00Z');
  const validInv = {
    status: 'pending' as const,
    expires_at: '2026-12-10T12:00:00Z',
    email: 'priya@commonground.example',
  };
  assert.equal(
    validateInvitationAcceptance(validInv, 'Priya@CommonGround.example', now).valid,
    true
  );
  assert.equal(
    validateInvitationAcceptance(validInv, 'other@commonground.example', now).valid,
    false
  );
  assert.equal(
    validateInvitationAcceptance({ ...validInv, status: 'accepted' }, 'priya@commonground.example', now)
      .valid,
    false
  );
  assert.equal(
    validateInvitationAcceptance(
      { ...validInv, expires_at: '2026-12-05T12:00:00Z' },
      'priya@commonground.example',
      now
    ).valid,
    false
  );
});

test('cryptographic token hashing and safe URL sanitization', async () => {
  const token = generateCryptographicToken(32);
  assert.equal(token.length, 64);
  const hash1 = await sha256Hex(token);
  const hash2 = await sha256Hex(token);
  assert.equal(hash1.length, 64);
  assert.equal(hash1, hash2);
  assert.notEqual(hash1, token);

  assert.equal(sanitizeSafeUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeSafeUrl('https://commonground.app/invite/abc'), 'https://commonground.app/invite/abc');
  assert.equal(sanitizeSafeUrl('/app/o/greenview/dashboard'), '/app/o/greenview/dashboard');
});
