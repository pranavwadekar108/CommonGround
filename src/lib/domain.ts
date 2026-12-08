import type { OrganizationInvitation, Task } from '../types/database';

export interface InitiativeProgressResult {
  completedCount: number;
  eligibleCount: number;
  percentage: number | null;
}

/**
 * Calculates initiative progress strictly from completed tasks divided by
 * eligible non-cancelled tasks. Returns percentage: null when zero eligible tasks exist.
 */
export function calculateInitiativeProgress(
  tasks: ReadonlyArray<Pick<Task, 'status'>>
): InitiativeProgressResult {
  const eligible = tasks.filter((task) => task.status !== 'cancelled');
  const completedCount = eligible.filter((task) => task.status === 'completed').length;
  const eligibleCount = eligible.length;

  if (eligibleCount === 0) {
    return { completedCount: 0, eligibleCount: 0, percentage: null };
  }

  return {
    completedCount,
    eligibleCount,
    percentage: Math.round((completedCount / eligibleCount) * 100),
  };
}

export function isTaskOverdue(
  task: Pick<Task, 'due_date' | 'status'>,
  referenceDateIso = new Date().toISOString().slice(0, 10)
): boolean {
  if (!task.due_date) return false;
  if (task.status === 'completed' || task.status === 'cancelled') return false;
  return task.due_date < referenceDateIso;
}

export function formatReferenceCode(prefix: 'ISS' | 'TASK', sequence: number): string {
  const safeSeq = Math.max(1, Math.floor(sequence));
  return `${prefix}-${String(safeSeq).padStart(3, '0')}`;
}

export function slugifyOrganizationName(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
}

export type UploadKind = 'avatar' | 'logo' | 'attachment';

const IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ATTACHMENT_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

export function validateUploadFile(
  kind: UploadKind,
  file: { name: string; type: string; size: number }
): { valid: boolean; error?: string } {
  if (file.size <= 0) {
    return { valid: false, error: 'File cannot be empty.' };
  }

  if (kind === 'avatar' || kind === 'logo') {
    if (!IMAGE_MIME_TYPES.has(file.type)) {
      return { valid: false, error: 'Only JPEG, PNG, or WebP images are allowed.' };
    }
    if (file.size > 2 * 1024 * 1024) {
      return { valid: false, error: 'File exceeds the 2 MB limit.' };
    }
    return { valid: true };
  }

  if (!ATTACHMENT_MIME_TYPES.has(file.type)) {
    return { valid: false, error: 'Only JPEG, PNG, WebP, and PDF files are allowed.' };
  }

  const maxBytes = file.type === 'application/pdf' ? 10 * 1024 * 1024 : 5 * 1024 * 1024;
  if (file.size > maxBytes) {
    return {
      valid: false,
      error:
        file.type === 'application/pdf'
          ? 'PDF attachments cannot exceed 10 MB.'
          : 'Image attachments cannot exceed 5 MB.',
    };
  }

  return { valid: true };
}

export function validateInvitationAcceptance(
  invitation: Pick<OrganizationInvitation, 'status' | 'expires_at' | 'email'>,
  authenticatedUserEmail: string,
  nowMs = Date.now()
): { valid: boolean; reason?: string } {
  if (invitation.status !== 'pending') {
    return { valid: false, reason: 'Invitation has already been used or revoked.' };
  }
  const expiresMs = Date.parse(invitation.expires_at);
  if (Number.isNaN(expiresMs) || expiresMs < nowMs) {
    return { valid: false, reason: 'Invitation has expired.' };
  }
  if (invitation.email.trim().toLowerCase() !== authenticatedUserEmail.trim().toLowerCase()) {
    return {
      valid: false,
      reason: 'Signed-in email address does not match the invitation recipient.',
    };
  }
  return { valid: true };
}

export function sanitizeSafeUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function generateCryptographicToken(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function sha256Hex(rawToken: string): Promise<string> {
  const data = new TextEncoder().encode(rawToken);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
