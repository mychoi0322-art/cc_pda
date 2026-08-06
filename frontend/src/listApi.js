import { request } from "./authApi.js";

const fallback = "-";

export const listScreenConfig = {
  branches: {
    endpoint: "/branches",
    responseKey: "branches",
    toRow: (branch) => [
      branch.name,
      branch.region,
      branch.managerName ?? fallback,
      branch.status
    ]
  },
  users: {
    endpoint: "/users",
    responseKey: "users",
    toRow: (user) => [
      user.name,
      user.email,
      user.role,
      user.status
    ]
  },
  projects: {
    endpoint: "/projects",
    responseKey: "projects",
    toRow: (project) => [
      project.storeName,
      project.branchName ?? project.branchId,
      project.constructionTypeName ?? project.constructionTypeId,
      project.status
    ]
  },
  schedules: {
    endpoint: "/schedules",
    responseKey: "schedules",
    toRow: (schedule) => [
      schedule.memo ?? schedule.scheduleItemTypeName ?? schedule.scheduleItemTypeId,
      schedule.storeName ?? schedule.projectId,
      formatPeriod(schedule.startAt, schedule.endAt),
      schedule.status
    ]
  },
  my_schedules: {
    endpoint: "/schedules/my",
    responseKey: "schedules",
    toRow: (schedule) => [
      schedule.memo ?? schedule.scheduleItemTypeName ?? schedule.scheduleItemTypeId,
      schedule.storeName ?? schedule.projectId,
      formatPeriod(schedule.startAt, schedule.endAt),
      schedule.confirmedAt ? "confirmed" : schedule.status
    ]
  }
};

export async function fetchListScreenData(view, accessToken) {
  const config = listScreenConfig[view];
  if (!config) {
    throw new Error("지원하지 않는 목록 화면입니다.");
  }

  const body = await request(config.endpoint, {
    method: "GET",
    token: accessToken
  });

  return body[config.responseKey] ?? [];
}

export function toListRows(view, items) {
  const config = listScreenConfig[view];
  if (!config) {
    return [];
  }

  return items.map((item) => config.toRow(item).map((value) => value ?? fallback));
}

function formatPeriod(startAt, endAt) {
  if (!startAt && !endAt) {
    return fallback;
  }

  if (!endAt) {
    return startAt;
  }

  return `${startAt} ~ ${endAt}`;
}
