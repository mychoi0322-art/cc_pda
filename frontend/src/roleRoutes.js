export const roleConfig = {
  head_admin: {
    label: "본사 관리자",
    path: "/head-admin",
    title: "본사 관리자 홈",
    menuItems: [
      { label: "지사", path: "/head-admin/branches", view: "branches" },
      { label: "사용자", path: "/head-admin/users", view: "users" },
      { label: "공사/점포", path: "/head-admin/projects", view: "projects" },
      { label: "일정", path: "/head-admin/schedules", view: "schedules" }
    ]
  },
  branch_manager: {
    label: "지사장",
    path: "/branch-manager",
    title: "지사장 홈",
    menuItems: [
      { label: "자기 지사 사용자", path: "/branch-manager/users", view: "users" },
      { label: "공사/점포", path: "/branch-manager/projects", view: "projects" },
      { label: "일정", path: "/branch-manager/schedules", view: "schedules" }
    ]
  },
  field_staff: {
    label: "현장직원",
    path: "/field-staff",
    title: "현장직원 홈",
    menuItems: [{ label: "내 일정", path: "/field-staff/schedules", view: "my_schedules" }]
  },
  developer_admin: {
    label: "개발자 관리자",
    path: "/developer-admin",
    title: "개발자 관리자 홈",
    menuItems: [
      { label: "지사", path: "/developer-admin/branches", view: "branches" },
      { label: "사용자", path: "/developer-admin/users", view: "users" },
      { label: "공사/점포", path: "/developer-admin/projects", view: "projects" },
      { label: "일정", path: "/developer-admin/schedules", view: "schedules" }
    ]
  }
};

export function getRoleMenuItem(role, path) {
  return roleConfig[role]?.menuItems.find((item) => item.path === path) ?? null;
}

export function isRolePathAllowed(role, path) {
  const config = roleConfig[role];

  return Boolean(config && (path === "/" || path === config.path || config.menuItems.some((item) => item.path === path)));
}
