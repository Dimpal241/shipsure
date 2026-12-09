import assert from "node:assert/strict";
import test from "node:test";
import { computeDashboardMetrics } from "../src/lib/dashboard/metrics.ts";
import { isProtectedPath } from "../src/lib/supabase/routes.ts";
import {
  createProjectSchema,
  isValidUuid,
  updateProjectSchema,
} from "../src/lib/validations/project.ts";

test("createProjectSchema validates required name, URL, and defaults", () => {
  const minimal = createProjectSchema.safeParse({ name: "ShipSure App" });
  assert.equal(minimal.success, true);
  if (minimal.success) {
    assert.equal(minimal.data.status, "active");
    assert.equal(minimal.data.description, "");
    assert.equal(minimal.data.app_url, "");
  }

  const full = createProjectSchema.safeParse({
    name: "Checkout Service",
    description: "Payment flow",
    app_url: "https://checkout.example.com",
    status: "archived",
  });
  assert.equal(full.success, true);

  const missingName = createProjectSchema.safeParse({ name: "   " });
  assert.equal(missingName.success, false);

  const invalidUrl = createProjectSchema.safeParse({
    name: "Test",
    app_url: "ftp://invalid.local",
  });
  assert.equal(invalidUrl.success, false);

  const invalidStatus = createProjectSchema.safeParse({
    name: "Test",
    status: "deleted",
  });
  assert.equal(invalidStatus.success, false);
});

test("updateProjectSchema requires at least one field and validates inputs", () => {
  const emptyUpdate = updateProjectSchema.safeParse({});
  assert.equal(emptyUpdate.success, false);

  const validPartial = updateProjectSchema.safeParse({
    status: "archived",
  });
  assert.equal(validPartial.success, true);

  const emptyName = updateProjectSchema.safeParse({
    name: "  ",
  });
  assert.equal(emptyName.success, false);
});

test("isValidUuid validates UUIDs and rejects malformed IDs", () => {
  assert.equal(
    isValidUuid("550e8400-e29b-41d4-a716-446655440000"),
    true
  );
  assert.equal(isValidUuid("not-a-uuid"), false);
  assert.equal(isValidUuid(""), false);
});

test("isProtectedPath protects /projects routes", () => {
  assert.equal(isProtectedPath("/projects"), true);
  assert.equal(isProtectedPath("/projects/123"), true);
});

test("computeDashboardMetrics handles empty dataset without fabricated values", () => {
  const metrics = computeDashboardMetrics({
    projects: [],
    testCases: [],
    executions: [],
    bugs: [],
    qualityReports: [],
  });

  assert.equal(metrics.totalProjects, 0);
  assert.equal(metrics.activeProjects, 0);
  assert.equal(metrics.totalTestCases, 0);
  assert.equal(metrics.passedExecutions, 0);
  assert.equal(metrics.failedExecutions, 0);
  assert.equal(metrics.openBugs, 0);
  assert.equal(metrics.averageReadinessScore, null);
  assert.equal(metrics.totalReportsCount, 0);
  assert.deepEqual(metrics.recentActivity, []);
});

test("computeDashboardMetrics aggregates multi-table records accurately", () => {
  const metrics = computeDashboardMetrics({
    projects: [
      {
        id: "p1",
        user_id: "u1",
        name: "Alpha",
        description: null,
        app_url: null,
        status: "active",
        created_at: "2026-12-01T10:00:00Z",
        updated_at: "2026-12-02T10:00:00Z",
      },
      {
        id: "p2",
        user_id: "u1",
        name: "Beta",
        description: null,
        app_url: null,
        status: "archived",
        created_at: "2026-12-01T09:00:00Z",
        updated_at: "2026-12-01T09:00:00Z",
      },
    ],
    testCases: [
      {
        id: "tc1",
        project_id: "p1",
        title: "Login works",
        created_at: "2026-12-03T10:00:00Z",
      },
      {
        id: "tc2",
        project_id: "p1",
        title: "Signup validates email",
        created_at: "2026-12-03T11:00:00Z",
      },
    ],
    executions: [
      {
        id: "e1",
        test_case_id: "tc1",
        status: "passed",
        executed_at: "2026-12-04T10:00:00Z",
      },
      {
        id: "e2",
        test_case_id: "tc2",
        status: "failed",
        executed_at: "2026-12-04T11:00:00Z",
      },
      {
        id: "e3",
        test_case_id: "tc2",
        status: "blocked",
        executed_at: "2026-12-04T12:00:00Z",
      },
    ],
    bugs: [
      {
        id: "b1",
        project_id: "p1",
        title: "Email error unclear",
        severity: "high",
        status: "open",
        created_at: "2026-12-05T10:00:00Z",
      },
      {
        id: "b2",
        project_id: "p1",
        title: "Old typo",
        severity: "low",
        status: "closed",
        created_at: "2026-12-05T09:00:00Z",
      },
    ],
    qualityReports: [
      {
        id: "q1",
        project_id: "p1",
        readiness_score: 80,
        decision: "GO",
        created_at: "2026-12-06T10:00:00Z",
      },
      {
        id: "q2",
        project_id: "p2",
        readiness_score: 50,
        decision: "NO_GO",
        created_at: "2026-12-06T11:00:00Z",
      },
    ],
  });

  assert.equal(metrics.totalProjects, 2);
  assert.equal(metrics.activeProjects, 1);
  assert.equal(metrics.totalTestCases, 2);
  assert.equal(metrics.passedExecutions, 1);
  assert.equal(metrics.failedExecutions, 1);
  assert.equal(metrics.blockedExecutions, 1);
  assert.equal(metrics.totalExecutions, 3);
  assert.equal(metrics.openBugs, 1);
  assert.equal(metrics.averageReadinessScore, 65);
  assert.equal(metrics.goReportsCount, 1);
  assert.equal(metrics.noGoReportsCount, 1);
  assert.equal(metrics.totalReportsCount, 2);
  assert.equal(metrics.recentActivity.length, 8);
  assert.equal(metrics.recentActivity[0]?.id, "qr-q2");
});
