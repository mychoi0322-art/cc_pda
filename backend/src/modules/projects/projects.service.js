import { HttpError } from '../../utils/http-error.js';
import { roles } from '../auth/roles.js';

const projectManagerRoles = new Set([roles.headAdmin, roles.developerAdmin, roles.branchManager]);
const unrestrictedRoles = new Set([roles.headAdmin, roles.developerAdmin]);
const allowedStatuses = new Set(['active', 'completed', 'cancelled']);

const normalizeText = (value) => {
  if (typeof value !== 'string') {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
};

function ensureProjectManager(actor) {
  if (!projectManagerRoles.has(actor.role)) {
    throw new HttpError(403, 'Forbidden');
  }
}

function ensureActorCanAccessBranch(actor, branchId) {
  ensureProjectManager(actor);

  if (actor.role === roles.branchManager && actor.branchId !== branchId) {
    throw new HttpError(403, 'Forbidden');
  }
}

function listScopeForActor(actor) {
  ensureProjectManager(actor);

  if (unrestrictedRoles.has(actor.role)) {
    return {};
  }

  return { branchId: actor.branchId };
}

function publicProject(project) {
  return {
    id: project.id,
    constructionTypeId: project.constructionTypeId,
    branchId: project.branchId,
    storeName: project.storeName,
    address: project.address,
    siteManagerName: project.siteManagerName,
    siteManagerPhone: project.siteManagerPhone,
    memo: project.memo,
    status: project.status,
    createdBy: project.createdBy,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  };
}

function validateStatus(status) {
  if (!allowedStatuses.has(status)) {
    throw new HttpError(400, 'Invalid project status');
  }

  return status;
}

export function createProjectsService({ repository }) {
  return {
    async listProjects(actor) {
      const projects = await repository.listProjects(listScopeForActor(actor));
      return projects.map(publicProject);
    },

    async getProject(actor, projectId) {
      const project = await repository.findProjectById(projectId);
      if (!project) {
        throw new HttpError(404, 'Project not found');
      }

      ensureActorCanAccessBranch(actor, project.branchId);
      return publicProject(project);
    },

    async createProject(actor, input) {
      ensureProjectManager(actor);

      const branchId = normalizeText(input?.branchId);
      const constructionTypeId = normalizeText(input?.constructionTypeId);
      const storeName = normalizeText(input?.storeName);
      const address = normalizeText(input?.address);

      if (!branchId || !constructionTypeId || !storeName || !address) {
        throw new HttpError(400, 'Branch, construction type, store name, and address are required');
      }

      ensureActorCanAccessBranch(actor, branchId);

      const status = input?.status ? validateStatus(input.status) : 'active';
      const project = await repository.createProject({
        branchId,
        constructionTypeId,
        storeName,
        address,
        siteManagerName: normalizeText(input?.siteManagerName) ?? null,
        siteManagerPhone: normalizeText(input?.siteManagerPhone) ?? null,
        memo: normalizeText(input?.memo) ?? null,
        status,
        createdBy: actor.id,
      });

      return publicProject(project);
    },

    async updateProject(actor, projectId, input) {
      const existing = await repository.findProjectById(projectId);
      if (!existing) {
        throw new HttpError(404, 'Project not found');
      }

      ensureActorCanAccessBranch(actor, existing.branchId);

      const branchId = input && Object.hasOwn(input, 'branchId')
        ? normalizeText(input.branchId)
        : existing.branchId;
      if (!branchId) {
        throw new HttpError(400, 'Branch is required');
      }

      ensureActorCanAccessBranch(actor, branchId);

      const constructionTypeId = input && Object.hasOwn(input, 'constructionTypeId')
        ? normalizeText(input.constructionTypeId)
        : existing.constructionTypeId;
      const storeName = input && Object.hasOwn(input, 'storeName')
        ? normalizeText(input.storeName)
        : existing.storeName;
      const address = input && Object.hasOwn(input, 'address')
        ? normalizeText(input.address)
        : existing.address;

      if (!constructionTypeId || !storeName || !address) {
        throw new HttpError(400, 'Construction type, store name, and address are required');
      }

      const project = await repository.updateProject(projectId, {
        branchId,
        constructionTypeId,
        storeName,
        address,
        siteManagerName: input && Object.hasOwn(input, 'siteManagerName')
          ? normalizeText(input.siteManagerName) ?? null
          : existing.siteManagerName,
        siteManagerPhone: input && Object.hasOwn(input, 'siteManagerPhone')
          ? normalizeText(input.siteManagerPhone) ?? null
          : existing.siteManagerPhone,
        memo: input && Object.hasOwn(input, 'memo')
          ? normalizeText(input.memo) ?? null
          : existing.memo,
        status: input && Object.hasOwn(input, 'status')
          ? validateStatus(input.status)
          : existing.status,
      });

      return publicProject(project);
    },

    async updateProjectStatus(actor, projectId, status) {
      const existing = await repository.findProjectById(projectId);
      if (!existing) {
        throw new HttpError(404, 'Project not found');
      }

      ensureActorCanAccessBranch(actor, existing.branchId);

      const project = await repository.updateProjectStatus(projectId, validateStatus(status));
      return publicProject(project);
    },

    async cancelProject(actor, projectId) {
      return this.updateProjectStatus(actor, projectId, 'cancelled');
    },
  };
}
