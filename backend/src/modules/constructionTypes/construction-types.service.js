import { HttpError } from '../../utils/http-error.js';

const normalizeText = (value) => {
  if (typeof value !== 'string') {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
};

const parseInteger = (value, fallback = 0) => {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isNaN(parsed) ? fallback : parsed;
};

const parseNullableInteger = (value) => {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? undefined : parsed;
};

const parseBoolean = (value, fallback = false) =>
  typeof value === 'boolean' ? value : fallback;

function requireBoolean(value, message) {
  if (typeof value !== 'boolean') {
    throw new HttpError(400, message);
  }

  return value;
}

export function createConstructionTypesService({ repository }) {
  return {
    async listConstructionTypes() {
      return repository.listConstructionTypes();
    },

    async createConstructionType(input) {
      const name = normalizeText(input?.name);
      if (!name) {
        throw new HttpError(400, 'Construction type name is required');
      }

      return repository.createConstructionType({
        name,
        description: normalizeText(input?.description) ?? null,
        sortOrder: parseInteger(input?.sortOrder, 0),
      });
    },

    async updateConstructionType(typeId, input) {
      const existing = await repository.findConstructionTypeById(typeId);
      if (!existing) {
        throw new HttpError(404, 'Construction type not found');
      }

      const name = input && Object.hasOwn(input, 'name')
        ? normalizeText(input.name)
        : existing.name;
      if (!name) {
        throw new HttpError(400, 'Construction type name cannot be empty');
      }

      return repository.updateConstructionType(typeId, {
        name,
        description: input && Object.hasOwn(input, 'description')
          ? normalizeText(input.description) ?? null
          : existing.description,
        sortOrder: input && Object.hasOwn(input, 'sortOrder')
          ? parseInteger(input.sortOrder, existing.sortOrder)
          : existing.sortOrder,
      });
    },

    async setConstructionTypeActive(typeId, isActive) {
      const existing = await repository.findConstructionTypeById(typeId);
      if (!existing) {
        throw new HttpError(404, 'Construction type not found');
      }

      return repository.updateConstructionTypeActive(
        typeId,
        requireBoolean(isActive, 'isActive must be boolean'),
      );
    },

    async listScheduleItemTypes(typeId) {
      const existing = await repository.findConstructionTypeById(typeId);
      if (!existing) {
        throw new HttpError(404, 'Construction type not found');
      }

      return repository.listScheduleItemTypes(typeId);
    },

    async createScheduleItemType(typeId, input) {
      const constructionType = await repository.findConstructionTypeById(typeId);
      if (!constructionType) {
        throw new HttpError(404, 'Construction type not found');
      }

      const name = normalizeText(input?.name);
      if (!name) {
        throw new HttpError(400, 'Schedule item type name is required');
      }

      const defaultDurationMinutes = parseNullableInteger(input?.defaultDurationMinutes);
      if (defaultDurationMinutes === undefined) {
        throw new HttpError(400, 'defaultDurationMinutes must be an integer');
      }

      return repository.createScheduleItemType({
        constructionTypeId: typeId,
        name,
        color: normalizeText(input?.color) ?? null,
        defaultDurationMinutes,
        isRange: parseBoolean(input?.isRange, false),
        sortOrder: parseInteger(input?.sortOrder, 0),
      });
    },

    async updateScheduleItemType(itemTypeId, input) {
      const existing = await repository.findScheduleItemTypeById(itemTypeId);
      if (!existing) {
        throw new HttpError(404, 'Schedule item type not found');
      }

      const name = input && Object.hasOwn(input, 'name')
        ? normalizeText(input.name)
        : existing.name;
      if (!name) {
        throw new HttpError(400, 'Schedule item type name cannot be empty');
      }

      const defaultDurationMinutes = input && Object.hasOwn(input, 'defaultDurationMinutes')
        ? parseNullableInteger(input.defaultDurationMinutes)
        : existing.defaultDurationMinutes;
      if (defaultDurationMinutes === undefined) {
        throw new HttpError(400, 'defaultDurationMinutes must be an integer');
      }

      return repository.updateScheduleItemType(itemTypeId, {
        name,
        color: input && Object.hasOwn(input, 'color')
          ? normalizeText(input.color) ?? null
          : existing.color,
        defaultDurationMinutes,
        isRange: input && Object.hasOwn(input, 'isRange')
          ? parseBoolean(input.isRange, existing.isRange)
          : existing.isRange,
        sortOrder: input && Object.hasOwn(input, 'sortOrder')
          ? parseInteger(input.sortOrder, existing.sortOrder)
          : existing.sortOrder,
      });
    },

    async setScheduleItemTypeActive(itemTypeId, isActive) {
      const existing = await repository.findScheduleItemTypeById(itemTypeId);
      if (!existing) {
        throw new HttpError(404, 'Schedule item type not found');
      }

      return repository.updateScheduleItemTypeActive(
        itemTypeId,
        requireBoolean(isActive, 'isActive must be boolean'),
      );
    },
  };
}
