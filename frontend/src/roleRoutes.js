export const roleConfig = {
  head_admin: {
    label: "본사 관리자",
    path: "/head-admin",
    title: "본사 관리자 홈",
    menuItems: ["지사 관리", "지사장 계정", "공사/점포", "전체 일정"]
  },
  branch_manager: {
    label: "지사장",
    path: "/branch-manager",
    title: "지사장 홈",
    menuItems: ["직원 계정", "공사/점포", "지사 일정", "직원 배정"]
  },
  field_staff: {
    label: "현장직원",
    path: "/field-staff",
    title: "현장직원 홈",
    menuItems: ["내 일정", "일정 확인", "현장 메모"]
  },
  developer_admin: {
    label: "개발자 관리자",
    path: "/developer-admin",
    title: "개발자 관리자 홈",
    menuItems: ["공사 종류", "일정 항목", "지사 관리", "시스템 점검"]
  }
};

export function isRolePathAllowed(role, path) {
  const rolePath = roleConfig[role]?.path;

  return path === "/" || path === rolePath;
}
