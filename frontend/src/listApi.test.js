import assert from "node:assert/strict";
import test from "node:test";
import { listScreenConfig, toListRows } from "./listApi.js";

test("listScreenConfig maps role screens to list endpoints", () => {
  assert.equal(listScreenConfig.branches.endpoint, "/branches");
  assert.equal(listScreenConfig.users.endpoint, "/users");
  assert.equal(listScreenConfig.projects.endpoint, "/projects");
  assert.equal(listScreenConfig.schedules.endpoint, "/schedules");
  assert.equal(listScreenConfig.my_schedules.endpoint, "/schedules/my");
});

test("toListRows formats project and schedule rows for display", () => {
  assert.deepEqual(
    toListRows("projects", [
      {
        storeName: "Seoul Store",
        branchId: "branch-1",
        constructionTypeId: "type-1",
        status: "active"
      }
    ]),
    [["Seoul Store", "branch-1", "type-1", "active"]]
  );

  assert.deepEqual(
    toListRows("my_schedules", [
      {
        scheduleItemTypeId: "item-1",
        projectId: "project-1",
        startAt: "2026-08-06 09:00:00",
        endAt: null,
        status: "scheduled"
      }
    ]),
    [["item-1", "project-1", "2026-08-06 09:00:00", "scheduled"]]
  );
});
