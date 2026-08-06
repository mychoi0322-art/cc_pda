import { HttpError } from '../../utils/http-error.js';

const allowedStatuses = new Set(['active', 'inactive']);

const normalizeText = (value) => {
  if (typeof value !== 'string') {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
};

export function createBranchesService({ repository }) {
  return {
    async listBranches() {
      return repository.listBranches();
    },

    async createBranch(input) {
      const name = normalizeText(input?.name);
      const region = normalizeText(input?.region) ?? null;

      if (!name) {
        throw new HttpError(400, 'Branch name is required');
      }

      return repository.createBranch({ name, region });
    },

    async updateBranch(branchId, input) {
      const branch = await repository.findBranchById(branchId);
      if (!branch) {
        throw new HttpError(404, 'Branch not found');
      }

      const name = normalizeText(input?.name);
      const region = input && Object.hasOwn(input, 'region')
        ? normalizeText(input.region) ?? null
        : branch.region;

      if (input && Object.hasOwn(input, 'name') && !name) {
        throw new HttpError(400, 'Branch name cannot be empty');
      }

      return repository.updateBranch(branchId, {
        name: name ?? branch.name,
        region,
      });
    },

    async updateBranchStatus(branchId, status) {
      const branch = await repository.findBranchById(branchId);
      if (!branch) {
        throw new HttpError(404, 'Branch not found');
      }

      if (!allowedStatuses.has(status)) {
        throw new HttpError(400, 'Invalid branch status');
      }

      return repository.updateBranchStatus(branchId, status);
    },
  };
}
