import assert from "node:assert/strict";
import test from "node:test";
import { getRoleMenuItem, isRolePathAllowed, roleConfig } from "./roleRoutes.js";

test("roleConfig maps each user role to its dashboard path", () => {
  assert.equal(roleConfig.head_admin.path, "/head-admin");
  assert.equal(roleConfig.branch_manager.path, "/branch-manager");
  assert.equal(roleConfig.field_staff.path, "/field-staff");
  assert.equal(roleConfig.developer_admin.path, "/developer-admin");
});

test("isRolePathAllowed allows only root or the matching role dashboard", () => {
  assert.equal(isRolePathAllowed("head_admin", "/"), true);
  assert.equal(isRolePathAllowed("head_admin", "/head-admin"), true);
  assert.equal(isRolePathAllowed("head_admin", "/head-admin/projects"), true);
  assert.equal(isRolePathAllowed("head_admin", "/branch-manager"), false);
  assert.equal(isRolePathAllowed("head_admin", "/branch-manager/projects"), false);
  assert.equal(isRolePathAllowed("field_staff", "/field-staff"), true);
  assert.equal(isRolePathAllowed("field_staff", "/field-staff/schedules"), true);
  assert.equal(isRolePathAllowed("field_staff", "/developer-admin"), false);
});

test("getRoleMenuItem returns the matching screen for a role path", () => {
  assert.equal(getRoleMenuItem("branch_manager", "/branch-manager/users").label, "자기 지사 사용자");
  assert.equal(getRoleMenuItem("developer_admin", "/developer-admin/schedules").view, "schedules");
  assert.equal(getRoleMenuItem("field_staff", "/field-staff/users"), null);
});
