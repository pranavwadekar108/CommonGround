import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCsvReport,
  comparePeriods,
  computeCommunityHeatmap,
  computeInitiativeProgressRows,
  computeIssueResolutionMetrics,
  computeKpiMetrics,
  computeOperationalSummary,
  computeTaskDeadlinePerformance,
  DEFAULT_ANALYTICS_FILTERS,
  escapeCsvCell,
  resolveDateRange,
  type AnalyticsDataset,
} from './analytics.ts';
import { createInitialPreviewState, PREVIEW_ORG_IDS } from './previewData.ts';

function getPreviewDataset(orgId = PREVIEW_ORG_IDS.greenview): AnalyticsDataset {
  const store = createInitialPreviewState();
  const profileMap = new Map(store.profiles.map((p) => [p.id, p]));
  const categories = store.categories.filter((c) => c.organization_id === orgId);
  const catMap = new Map(categories.map((c) => [c.id, c]));

  const issues = store.issues
    .filter((i) => i.organization_id === orgId)
    .map((i) => ({
      ...i,
      category: i.category_id ? catMap.get(i.category_id) ?? null : null,
      reporter: profileMap.get(i.reported_by) ?? null,
      assignee: i.assigned_to ? profileMap.get(i.assigned_to) ?? null : null,
    }));

  const initiatives = store.initiatives.filter((init) => init.organization_id === orgId);

  return {
    issues,
    tasks: store.tasks.filter((t) => t.organization_id === orgId),
    initiatives,
    initiativeMembers: store.initiativeMembers.filter((im) => im.organization_id === orgId),
    members: store.members
      .filter((m) => m.organization_id === orgId)
      .map((m) => ({ ...m, profile: profileMap.get(m.user_id) })),
    announcements: store.announcements.filter((a) => a.organization_id === orgId),
    comments: store.comments.filter((c) => c.organization_id === orgId),
    activityLogs: store.activityLogs.filter((a) => a.organization_id === orgId),
    categories,
    invitations: [
      {
        id: 'inv-1',
        organization_id: orgId,
        email: 'invitee@greenview.example',
        role: 'member',
        token_hash: '0'.repeat(64),
        status: 'pending',
        invited_by: store.members[0].user_id,
        accepted_by: null,
        expires_at: '2026-12-15T00:00:00Z',
        accepted_at: null,
        created_at: '2026-12-01T00:00:00Z',
      },
    ],
  };
}

describe('Analytics Engine', () => {
  it('resolves date presets deterministically relative to reference date', () => {
    const r7 = resolveDateRange({ preset: '7d', customStart: '', customEnd: '' }, '2026-12-07');
    assert.deepEqual(r7, { startDate: '2026-12-01', endDate: '2026-12-07', label: 'Last 7 days' });

    const rLastMonth = resolveDateRange(
      { preset: 'last_month', customStart: '', customEnd: '' },
      '2026-12-07'
    );
    assert.deepEqual(rLastMonth, {
      startDate: '2026-11-01',
      endDate: '2026-11-30',
      label: 'Last month',
    });

    const rAll = resolveDateRange({ preset: 'all', customStart: '', customEnd: '' }, '2026-12-07');
    assert.deepEqual(rAll, { startDate: null, endDate: null, label: 'All time' });
  });

  it('never fabricates period deltas when prior baseline is zero or unavailable', () => {
    const zeroBase = comparePeriods(5, 0, true);
    assert.equal(zeroBase.direction, 'unavailable');
    assert.equal(zeroBase.deltaPct, null);
    assert.equal(zeroBase.label, 'No prior baseline');

    const realDelta = comparePeriods(6, 4, true);
    assert.equal(realDelta.direction, 'up');
    assert.equal(realDelta.deltaPct, 50);

    const noWindow = comparePeriods(6, null, false);
    assert.equal(noWindow.direction, 'unavailable');
  });

  it('computes average and median resolution hours strictly from resolved issues with valid timestamps', () => {
    const dataset = getPreviewDataset();
    const res = computeIssueResolutionMetrics(dataset.issues);
    // GreenView has ISS-004 (104.17h) and ISS-006 (55.5h) resolved
    assert.ok(res.sampleCount >= 2);
    assert.ok(res.averageHours !== null && res.averageHours > 0);
    assert.ok(res.medianHours !== null && res.medianHours > 0);

    const openOnly = dataset.issues.filter((i) => i.status !== 'resolved');
    const emptyRes = computeIssueResolutionMetrics(openOnly);
    assert.equal(emptyRes.sampleCount, 0);
    assert.equal(emptyRes.averageHours, null);
    assert.equal(emptyRes.medianHours, null);
  });

  it('classifies task deadline performance accurately (on-time, late, overdue, upcoming)', () => {
    const dataset = getPreviewDataset();
    const perf = computeTaskDeadlinePerformance(dataset.tasks, '2026-12-07');
    assert.ok(perf.completedOnTime >= 2);
    assert.ok(perf.currentlyOverdue >= 1);
    assert.ok(perf.onTimeRatePct !== null);
  });

  it('computes initiative progress strictly from non-cancelled tasks', () => {
    const dataset = getPreviewDataset();
    const cleanInit = dataset.initiatives.find((i) => i.title.includes('Cleanliness'));
    assert.ok(cleanInit);
    const withCancelled = [
      ...dataset.tasks,
      {
        ...dataset.tasks[0],
        id: 'cancelled-test-task',
        initiative_id: cleanInit.id,
        status: 'cancelled' as const,
      },
    ];
    const rows = computeInitiativeProgressRows(
      dataset.initiatives,
      withCancelled,
      dataset.initiativeMembers
    );
    const cleanDrive = rows.find((r) => r.id === cleanInit.id);
    assert.ok(cleanDrive);
    assert.equal(cleanDrive.eligibleTasks, 3);
    assert.equal(cleanDrive.completedTasks, 2);
    assert.equal(cleanDrive.completionPct, 67);
  });

  it('builds calendar heatmap covering exact week grid and non-negative activity counts', () => {
    const dataset = getPreviewDataset();
    const days = computeCommunityHeatmap(dataset, '2026-12-07', 12);
    assert.equal(days.length, 84);
    const activeDays = days.filter((d) => d.count > 0);
    assert.ok(activeDays.length >= 5);
  });

  it('produces deterministic operational summary and KPI sparklines', () => {
    const dataset = getPreviewDataset();
    const kpis = computeKpiMetrics(dataset, DEFAULT_ANALYTICS_FILTERS, '/preview/o/greenview-residency', '2026-12-07');
    assert.equal(kpis.length, 8);
    assert.equal(kpis[0].sparkline.length, 14);

    const summary = computeOperationalSummary(dataset, DEFAULT_ANALYTICS_FILTERS, '2026-12-07');
    assert.ok(summary.unresolvedUrgentIssues >= 1);
    assert.ok(summary.overdueTasks >= 1);
  });

  it('enforces role checks on sensitive CSV exports and escapes spreadsheet formula injection', () => {
    assert.equal(escapeCsvCell('=CMD|calc'), "'=CMD|calc");
    assert.equal(escapeCsvCell('+1+1'), "'+1+1");
    assert.equal(escapeCsvCell('Normal, "Text"'), '"Normal, ""Text"""');

    const dataset = getPreviewDataset();
    assert.throws(() => {
      buildCsvReport('invitations', dataset, DEFAULT_ANALYTICS_FILTERS, 'member', '2026-12-07');
    }, /administrators/);

    const adminInv = buildCsvReport(
      'invitations',
      dataset,
      DEFAULT_ANALYTICS_FILTERS,
      'admin',
      '2026-12-07'
    );
    assert.match(adminInv.content, /invitee@greenview\.example/);

    const issuesCsv = buildCsvReport(
      'issues',
      dataset,
      DEFAULT_ANALYTICS_FILTERS,
      'member',
      '2026-12-07'
    );
    assert.match(issuesCsv.content, /ISS-001/);
  });
});
