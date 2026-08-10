import bcrypt from 'bcryptjs';
import { pathToFileURL } from 'node:url';

import { closePool, getPool } from './pool.js';

const ids = {
  branches: {
    seoul: '10000000-0000-4000-8000-000000000001',
    busan: '10000000-0000-4000-8000-000000000002',
  },
  users: {
    headAdmin: '20000000-0000-4000-8000-000000000001',
    branchManagerSeoul: '20000000-0000-4000-8000-000000000002',
    branchManagerBusan: '20000000-0000-4000-8000-000000000003',
    fieldStaffSeoul: '20000000-0000-4000-8000-000000000004',
    fieldStaffBusan: '20000000-0000-4000-8000-000000000005',
    developerAdmin: '20000000-0000-4000-8000-000000000006',
  },
  constructionTypes: {
    newStore: '30000000-0000-4000-8000-000000000001',
    remodel: '30000000-0000-4000-8000-000000000002',
  },
  scheduleItemTypes: {
    survey: '40000000-0000-4000-8000-000000000001',
    briefing: '40000000-0000-4000-8000-000000000002',
    kickoff: '40000000-0000-4000-8000-000000000003',
    localConstruction: '40000000-0000-4000-8000-000000000004',
  },
  projects: {
    seoul: '50000000-0000-4000-8000-000000000001',
    busan: '50000000-0000-4000-8000-000000000002',
  },
  schedules: {
    seoulSurvey: '60000000-0000-4000-8000-000000000001',
    seoulConstruction: '60000000-0000-4000-8000-000000000002',
    busanBriefing: '60000000-0000-4000-8000-000000000003',
  },
  assignees: {
    seoulSurvey: '70000000-0000-4000-8000-000000000001',
    seoulConstruction: '70000000-0000-4000-8000-000000000002',
    busanBriefing: '70000000-0000-4000-8000-000000000003',
  },
};

export const seedAccounts = [
  {
    role: 'head_admin',
    email: 'head@ccpda.test',
    password: 'Passw0rd!',
    name: 'Head Admin',
  },
  {
    role: 'branch_manager',
    email: 'seoul.manager@ccpda.test',
    password: 'Passw0rd!',
    name: 'Seoul Manager',
  },
  {
    role: 'branch_manager',
    email: 'busan.manager@ccpda.test',
    password: 'Passw0rd!',
    name: 'Busan Manager',
  },
  {
    role: 'field_staff',
    email: 'seoul.staff@ccpda.test',
    password: 'Passw0rd!',
    name: 'Seoul Staff',
  },
  {
    role: 'field_staff',
    email: 'busan.staff@ccpda.test',
    password: 'Passw0rd!',
    name: 'Busan Staff',
  },
  {
    role: 'developer_admin',
    email: 'dev@ccpda.test',
    password: 'Passw0rd!',
    name: 'Developer Admin',
  },
];

const addDaysAt = (days, hour, minute = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, minute, 0, 0);

  const pad = (value) => String(value).padStart(2, '0');
  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
  ].join('-') + ` ${pad(date.getHours())}:${pad(date.getMinutes())}:00`;
};

async function upsertBranch(connection, branch) {
  await connection.query(
    `INSERT INTO branches (id, name, region, status)
     VALUES (?, ?, ?, 'active')
     ON DUPLICATE KEY UPDATE
       name = VALUES(name),
       region = VALUES(region),
       status = 'active'`,
    [branch.id, branch.name, branch.region],
  );
}

async function upsertUser(connection, user) {
  await connection.query(
    `INSERT INTO users (id, branch_id, role, name, email, phone, password_hash, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'active')
     ON DUPLICATE KEY UPDATE
       branch_id = VALUES(branch_id),
       role = VALUES(role),
       name = VALUES(name),
       phone = VALUES(phone),
       password_hash = VALUES(password_hash),
       status = 'active'`,
    [
      user.id,
      user.branchId ?? null,
      user.role,
      user.name,
      user.email,
      user.phone ?? null,
      user.passwordHash,
    ],
  );
}

async function upsertConstructionType(connection, constructionType) {
  await connection.query(
    `INSERT INTO construction_types (id, name, description, is_active, sort_order)
     VALUES (?, ?, ?, TRUE, ?)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name),
       description = VALUES(description),
       is_active = TRUE,
       sort_order = VALUES(sort_order)`,
    [
      constructionType.id,
      constructionType.name,
      constructionType.description,
      constructionType.sortOrder,
    ],
  );
}

async function upsertScheduleItemType(connection, itemType) {
  await connection.query(
    `INSERT INTO schedule_item_types (
       id, construction_type_id, name, color, default_duration_minutes,
       is_range, is_active, sort_order
     )
     VALUES (?, ?, ?, ?, ?, ?, TRUE, ?)
     ON DUPLICATE KEY UPDATE
       construction_type_id = VALUES(construction_type_id),
       name = VALUES(name),
       color = VALUES(color),
       default_duration_minutes = VALUES(default_duration_minutes),
       is_range = VALUES(is_range),
       is_active = TRUE,
       sort_order = VALUES(sort_order)`,
    [
      itemType.id,
      itemType.constructionTypeId,
      itemType.name,
      itemType.color,
      itemType.defaultDurationMinutes,
      itemType.isRange,
      itemType.sortOrder,
    ],
  );
}

async function upsertProject(connection, project) {
  await connection.query(
    `INSERT INTO projects (
       id, construction_type_id, branch_id, store_name, address,
       site_manager_name, site_manager_phone, memo, status, created_by
     )
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)
     ON DUPLICATE KEY UPDATE
       construction_type_id = VALUES(construction_type_id),
       branch_id = VALUES(branch_id),
       store_name = VALUES(store_name),
       address = VALUES(address),
       site_manager_name = VALUES(site_manager_name),
       site_manager_phone = VALUES(site_manager_phone),
       memo = VALUES(memo),
       status = 'active',
       created_by = VALUES(created_by)`,
    [
      project.id,
      project.constructionTypeId,
      project.branchId,
      project.storeName,
      project.address,
      project.siteManagerName,
      project.siteManagerPhone,
      project.memo,
      project.createdBy,
    ],
  );
}

async function upsertSchedule(connection, schedule) {
  await connection.query(
    `INSERT INTO schedules (
       id, project_id, schedule_item_type_id, branch_id, start_at, end_at,
       status, memo, created_by, updated_by
     )
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       project_id = VALUES(project_id),
       schedule_item_type_id = VALUES(schedule_item_type_id),
       branch_id = VALUES(branch_id),
       start_at = VALUES(start_at),
       end_at = VALUES(end_at),
       status = VALUES(status),
       memo = VALUES(memo),
       created_by = VALUES(created_by),
       updated_by = VALUES(updated_by)`,
    [
      schedule.id,
      schedule.projectId,
      schedule.scheduleItemTypeId,
      schedule.branchId,
      schedule.startAt,
      schedule.endAt,
      schedule.status,
      schedule.memo,
      schedule.createdBy,
      schedule.updatedBy ?? null,
    ],
  );
}

async function upsertAssignee(connection, assignee) {
  await connection.query(
    `INSERT INTO schedule_assignees (id, schedule_id, user_id, assigned_by)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE assigned_by = VALUES(assigned_by)`,
    [assignee.id, assignee.scheduleId, assignee.userId, assignee.assignedBy],
  );
}

export async function runSeeds(pool = getPool()) {
  const connection = await pool.getConnection();
  const passwordHash = await bcrypt.hash('Passw0rd!', 12);

  try {
    await connection.beginTransaction();

    await upsertBranch(connection, {
      id: ids.branches.seoul,
      name: 'Seoul Branch',
      region: 'Seoul',
    });
    await upsertBranch(connection, {
      id: ids.branches.busan,
      name: 'Busan Branch',
      region: 'Busan',
    });

    await upsertUser(connection, {
      id: ids.users.headAdmin,
      role: 'head_admin',
      name: 'Head Admin',
      email: 'head@ccpda.test',
      phone: '010-0000-0001',
      passwordHash,
    });
    await upsertUser(connection, {
      id: ids.users.branchManagerSeoul,
      branchId: ids.branches.seoul,
      role: 'branch_manager',
      name: 'Seoul Manager',
      email: 'seoul.manager@ccpda.test',
      phone: '010-0000-0002',
      passwordHash,
    });
    await upsertUser(connection, {
      id: ids.users.branchManagerBusan,
      branchId: ids.branches.busan,
      role: 'branch_manager',
      name: 'Busan Manager',
      email: 'busan.manager@ccpda.test',
      phone: '010-0000-0003',
      passwordHash,
    });
    await upsertUser(connection, {
      id: ids.users.fieldStaffSeoul,
      branchId: ids.branches.seoul,
      role: 'field_staff',
      name: 'Seoul Staff',
      email: 'seoul.staff@ccpda.test',
      phone: '010-0000-0004',
      passwordHash,
    });
    await upsertUser(connection, {
      id: ids.users.fieldStaffBusan,
      branchId: ids.branches.busan,
      role: 'field_staff',
      name: 'Busan Staff',
      email: 'busan.staff@ccpda.test',
      phone: '010-0000-0005',
      passwordHash,
    });
    await upsertUser(connection, {
      id: ids.users.developerAdmin,
      role: 'developer_admin',
      name: 'Developer Admin',
      email: 'dev@ccpda.test',
      phone: '010-0000-0006',
      passwordHash,
    });

    await upsertConstructionType(connection, {
      id: ids.constructionTypes.newStore,
      name: 'New Store',
      description: 'New store opening construction',
      sortOrder: 10,
    });
    await upsertConstructionType(connection, {
      id: ids.constructionTypes.remodel,
      name: 'Remodel',
      description: 'Existing store remodeling construction',
      sortOrder: 20,
    });

    await upsertScheduleItemType(connection, {
      id: ids.scheduleItemTypes.survey,
      constructionTypeId: ids.constructionTypes.newStore,
      name: 'Site Survey',
      color: '#2563eb',
      defaultDurationMinutes: 60,
      isRange: false,
      sortOrder: 10,
    });
    await upsertScheduleItemType(connection, {
      id: ids.scheduleItemTypes.briefing,
      constructionTypeId: ids.constructionTypes.newStore,
      name: 'Site Briefing',
      color: '#0891b2',
      defaultDurationMinutes: 90,
      isRange: false,
      sortOrder: 20,
    });
    await upsertScheduleItemType(connection, {
      id: ids.scheduleItemTypes.kickoff,
      constructionTypeId: ids.constructionTypes.newStore,
      name: 'Kickoff Meeting',
      color: '#7c3aed',
      defaultDurationMinutes: 60,
      isRange: false,
      sortOrder: 30,
    });
    await upsertScheduleItemType(connection, {
      id: ids.scheduleItemTypes.localConstruction,
      constructionTypeId: ids.constructionTypes.remodel,
      name: 'Local Construction',
      color: '#16a34a',
      defaultDurationMinutes: null,
      isRange: true,
      sortOrder: 40,
    });

    await upsertProject(connection, {
      id: ids.projects.seoul,
      constructionTypeId: ids.constructionTypes.newStore,
      branchId: ids.branches.seoul,
      storeName: 'Starbucks Gangnam Demo',
      address: 'Gangnam-daero, Seoul',
      siteManagerName: 'Seoul Site Manager',
      siteManagerPhone: '010-1000-1000',
      memo: 'Seed project for local API testing.',
      createdBy: ids.users.headAdmin,
    });
    await upsertProject(connection, {
      id: ids.projects.busan,
      constructionTypeId: ids.constructionTypes.remodel,
      branchId: ids.branches.busan,
      storeName: 'Starbucks Haeundae Demo',
      address: 'Haeundae, Busan',
      siteManagerName: 'Busan Site Manager',
      siteManagerPhone: '010-2000-2000',
      memo: 'Seed project for branch filtering checks.',
      createdBy: ids.users.headAdmin,
    });

    await upsertSchedule(connection, {
      id: ids.schedules.seoulSurvey,
      projectId: ids.projects.seoul,
      scheduleItemTypeId: ids.scheduleItemTypes.survey,
      branchId: ids.branches.seoul,
      startAt: addDaysAt(0, 10),
      endAt: addDaysAt(0, 11),
      status: 'scheduled',
      memo: 'Today schedule for head, branch, and field staff checks.',
      createdBy: ids.users.branchManagerSeoul,
    });
    await upsertSchedule(connection, {
      id: ids.schedules.seoulConstruction,
      projectId: ids.projects.seoul,
      scheduleItemTypeId: ids.scheduleItemTypes.localConstruction,
      branchId: ids.branches.seoul,
      startAt: addDaysAt(3, 9),
      endAt: addDaysAt(5, 18),
      status: 'scheduled',
      memo: 'Range schedule for weekly and monthly list checks.',
      createdBy: ids.users.branchManagerSeoul,
    });
    await upsertSchedule(connection, {
      id: ids.schedules.busanBriefing,
      projectId: ids.projects.busan,
      scheduleItemTypeId: ids.scheduleItemTypes.briefing,
      branchId: ids.branches.busan,
      startAt: addDaysAt(1, 14),
      endAt: addDaysAt(1, 15, 30),
      status: 'scheduled',
      memo: 'Busan branch schedule for permission checks.',
      createdBy: ids.users.branchManagerBusan,
    });

    await upsertAssignee(connection, {
      id: ids.assignees.seoulSurvey,
      scheduleId: ids.schedules.seoulSurvey,
      userId: ids.users.fieldStaffSeoul,
      assignedBy: ids.users.branchManagerSeoul,
    });
    await upsertAssignee(connection, {
      id: ids.assignees.seoulConstruction,
      scheduleId: ids.schedules.seoulConstruction,
      userId: ids.users.fieldStaffSeoul,
      assignedBy: ids.users.branchManagerSeoul,
    });
    await upsertAssignee(connection, {
      id: ids.assignees.busanBriefing,
      scheduleId: ids.schedules.busanBriefing,
      userId: ids.users.fieldStaffBusan,
      assignedBy: ids.users.branchManagerBusan,
    });

    await connection.commit();

    return {
      branches: 2,
      users: seedAccounts.length,
      constructionTypes: 2,
      scheduleItemTypes: 4,
      projects: 2,
      schedules: 3,
      assignees: 3,
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const result = await runSeeds();
    console.log('Seed data ready:', result);
    console.log('Test password for every account: Passw0rd!');
    for (const account of seedAccounts) {
      console.log(`${account.role}: ${account.email}`);
    }
  } finally {
    await closePool();
  }
}
