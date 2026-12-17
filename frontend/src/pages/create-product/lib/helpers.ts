import { PRODUCT_CATEGORIES, PRODUCT_STATUSES } from '../model/config';

/* ═══════════════════════════════════════════════════════════════════
   HELPERS
   ═══════════════════════════════════════════════════════════════════ */
export const getCategoryLabel = (value: string): string =>
  PRODUCT_CATEGORIES.find(
    category => category.value === value
  )?.label || value;

export const getStatusLabel = (value: string): string =>
  PRODUCT_STATUSES.find(
    status => status.value === value
  )?.label || value;

export const getInitialAttributes = (
  schemaResponse: any,
): Record<string, any> => {
  const properties = schemaResponse?.schema?.properties || {};
  const result: Record<string, any> = {};

  Object.entries(properties).forEach(([key, raw]) => {
    const property = raw as any;

    if (property.default !== undefined) {
      result[key] = property.default;
    } else if (property.anyOf) {
      result[key] = null;
    } else if (property.type === 'boolean') {
      result[key] = false;
    } else if (property.type === 'array') {
      result[key] = [];
    } else {
      result[key] = null;
    }
  });

  return result;
};

export const cleanAttributes = (
  attributes: Record<string, any>,
  required: string[],
): Record<string, any> => {
  const requiredSet = new Set(required);
  const result: Record<string, any> = {};

  Object.entries(attributes).forEach(([key, value]) => {
    const empty =
      value === null ||
      value === undefined ||
      value === '' ||
      (Array.isArray(value) && value.length === 0);

    if (empty && !requiredSet.has(key)) {
      return;
    }

    result[key] = value;
  });

  return result;
};

export const isAttributeFilled = (value: any): boolean => {
  if (value === null || value === undefined) {
    return false;
  }

  if (typeof value === 'string') {
    return value.trim().length > 0;
  }

  if (Array.isArray(value)) {
    return value.length > 0;
  }

  return true;
};
