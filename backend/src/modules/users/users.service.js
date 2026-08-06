import bcrypt from 'bcryptjs';

import { HttpError } from '../../utils/http-error.js';
import { roles } from '../auth/roles.js';

const allowedStatuses = new Set(['active', 'inactive']);

const publicUser = (user) => ({
  id: user.id,
  branchId: user.branchId,
  role: user.role,
  name: user.name,
  email: user.email,
  phone: user.phone,
  status: user.status,
  lastLoginAt: user.lastLoginAt,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

const normalizeText = (value) => {
  if (typeof value !== 'string') {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
};

const normalizeEmail = (value) => normalizeText(value)?.toLowerCase();

function ensureActorCanManageTarget(actor, target) {
  if (actor.role === roles.headAdmin || actor.role === roles.developerAdmin) {
    if (target.role !== roles.branchManager) {
      throw new HttpError(403, 'Forbidden');
    }
    return;
  }

  if (actor.role === roles.branchManager) {
    if (target.role !== roles.fieldStaff || target.branchId !== actor.branchId) {
      throw new HttpError(403, 'Forbidden');
    }
    return;
  }

  throw new HttpError(403, 'Forbidden');
}

function listScopeForActor(actor) {
  if (actor.role === roles.headAdmin || actor.role === roles.developerAdmin) {
    return { roles: [roles.branchManager] };
  }

  if (actor.role === roles.branchManager) {
    return { roles: [roles.fieldStaff], branchId: actor.branchId };
  }

  throw new HttpError(403, 'Forbidden');
}

export function createUsersService({ repository }) {
  return {
    async listUsers(actor) {
      const users = await repository.listUsers(listScopeForActor(actor));
      return users.map(publicUser);
    },

    async getUser(actor, userId) {
      const user = await repository.findUserById(userId);
      if (!user) {
        throw new HttpError(404, 'User not found');
      }

      ensureActorCanManageTarget(actor, user);
      return publicUser(user);
    },

    async createUser(actor, input) {
      const role = normalizeText(input?.role);
      const branchId = normalizeText(input?.branchId) ?? null;
      const name = normalizeText(input?.name);
      const email = normalizeEmail(input?.email);
      const phone = normalizeText(input?.phone) ?? null;
      const password = normalizeText(input?.password);

      if (!role || !name || !email || !password) {
        throw new HttpError(400, 'Role, name, email, and password are required');
      }

      const target = { role, branchId };
      ensureActorCanManageTarget(actor, target);

      if (role === roles.fieldStaff && !branchId) {
        throw new HttpError(400, 'Branch is required for field staff');
      }

      if (role === roles.branchManager && !branchId) {
        throw new HttpError(400, 'Branch is required for branch managers');
      }

      const passwordHash = await bcrypt.hash(password, 10);

      const user = await repository.createUser({
        branchId,
        role,
        name,
        email,
        phone,
        passwordHash,
        status: 'active',
      });

      return publicUser(user);
    },

    async updateUser(actor, userId, input) {
      const existing = await repository.findUserById(userId);
      if (!existing) {
        throw new HttpError(404, 'User not found');
      }

      ensureActorCanManageTarget(actor, existing);

      const branchId = input && Object.hasOwn(input, 'branchId')
        ? normalizeText(input.branchId) ?? null
        : existing.branchId;
      const candidate = { ...existing, branchId };
      ensureActorCanManageTarget(actor, candidate);

      const name = input && Object.hasOwn(input, 'name')
        ? normalizeText(input.name)
        : existing.name;
      if (!name) {
        throw new HttpError(400, 'User name cannot be empty');
      }

      const user = await repository.updateUser(userId, {
        branchId,
        name,
        email: input && Object.hasOwn(input, 'email')
          ? normalizeEmail(input.email) ?? null
          : existing.email,
        phone: input && Object.hasOwn(input, 'phone')
          ? normalizeText(input.phone) ?? null
          : existing.phone,
      });

      return publicUser(user);
    },

    async updateUserStatus(actor, userId, status) {
      const existing = await repository.findUserById(userId);
      if (!existing) {
        throw new HttpError(404, 'User not found');
      }

      ensureActorCanManageTarget(actor, existing);

      if (!allowedStatuses.has(status)) {
        throw new HttpError(400, 'Invalid user status');
      }

      const user = await repository.updateUserStatus(userId, status);
      return publicUser(user);
    },

    async deactivateUser(actor, userId) {
      return this.updateUserStatus(actor, userId, 'inactive');
    },
  };
}
