/**
 * GrapheneForms-compatible field JSON export.
 * Keep in sync with FormBuilder UI state → descriptor mapping.
 *
 * Type matrix (palette → Graphene min keys):
 * - text/textarea/email/tel/url/date/number/currency/password/color/hidden/output:
 *   name, label, type, columns; optional placeholder/value/help/info/show/edit/parse/required/validate
 * - select/combobox/radio: + options, optional multiple
 * - range: optional min/max/step when non-default
 * - checkbox/switch: options (2), showColumn, value
 * - fieldset: fields[] always; optional array{min,max,duplicate,remove,add?,append?}
 */

export function exportConditionValue(mode, groups) {
  if (mode === 'true' || mode === true) {
    return undefined;
  }
  if (mode === 'false' || mode === false) {
    return false;
  }
  if (mode === 'conditional' && groups) {
    return groups;
  }
  if (mode !== undefined && mode !== null && mode !== '') {
    return mode;
  }
  return undefined;
}

export function getFieldJson(field) {
  if (!field) return {};

  const base = {
    name: field.name,
    label: field.label,
    type: field.type,
  };

  if (field.placeholder && field.placeholder.trim() !== '') {
    base.placeholder = field.placeholder;
  }
  if (field.value !== null && field.value !== undefined && field.value !== '') {
    base.value = field.value;
  }
  if (field.help && field.help.trim() !== '') {
    base.help = field.help;
  }
  if (field.info && field.info.trim() !== '') {
    base.info = field.info;
  }

  const columns = parseInt(field.width ?? field.columns ?? '12', 10);
  base.columns = Number.isNaN(columns) ? 12 : columns;

  const offset = parseInt(field.offset ?? '0', 10);
  if (!Number.isNaN(offset) && offset !== 0) {
    base.offset = offset;
  }

  if (field.forceRow) {
    base.forceRow = field.forceRow;
  }

  const duplicationEnabled =
    field.allowDuplication === true ||
    field.allowDuplication === 'true' ||
    field.type === 'array';
  if (duplicationEnabled) {
    base.array = {
      min: field.arrayMin ?? 1,
      max: field.arrayMax ?? 5,
      duplicate: field.arrayDuplicate ?? {
        enable: field.duplicateEnable || 'auto',
        label: '',
        clone: field.duplicateClone !== undefined ? field.duplicateClone : false,
      },
      remove: field.arrayRemove ?? {
        enable: field.removeEnable || 'auto',
        label: '',
      },
    };
    if (field.arrayAdd) {
      base.array.add = field.arrayAdd;
    }
    if (field.arrayAppend) {
      base.array.append = field.arrayAppend;
    }
  }

  switch (field.type) {
    case 'select':
    case 'combobox':
    case 'radio':
      base.options = field.options || [];
      if (field.multiple) {
        base.multiple = field.multiple;
      }
      break;
    case 'range':
      if (field.min !== undefined && field.min !== 0) {
        base.min = field.min;
      }
      if (field.max !== undefined && field.max !== 100) {
        base.max = field.max;
      }
      if (field.step !== undefined && field.step !== 1) {
        base.step = field.step;
      }
      break;
    case 'fieldset':
      base.fields = Array.isArray(field.fields)
        ? field.fields.map(getFieldJson).filter((f) => f && Object.keys(f).length > 0)
        : [];
      break;
    case 'array':
      break;
    case 'checkbox':
    case 'switch':
      base.type = field.booleanType || field.type || 'checkbox';
      base.value = field.value || 'false';
      base.showColumn = true;
      base.options =
        field.options && field.options.length === 2
          ? [
              { label: field.options[0].label, value: field.options[0].value },
              { label: field.options[1].label, value: field.options[1].value },
            ]
          : [
              { label: 'false', value: 'false' },
              { label: 'true', value: 'true' },
            ];
      break;
    case 'text':
    case 'textarea':
    case 'email':
    case 'tel':
    case 'url':
    case 'date':
    case 'number':
    case 'currency':
    case 'password':
    case 'color':
    case 'hidden':
    case 'output':
      break;
    default:
      break;
  }

  const showVal = exportConditionValue(field.show, field.showGroups);
  if (showVal !== undefined) base.show = showVal;
  const editVal = exportConditionValue(field.edit, field.editGroups);
  if (editVal !== undefined) base.edit = editVal;
  const parseVal = exportConditionValue(field.parse, field.parseGroups);
  if (parseVal !== undefined) base.parse = parseVal;

  if (field.required === 'true' || field.required === true) {
    base.required = true;
  } else if (field.required === 'conditional' && field.requiredGroups) {
    base.required = field.requiredGroups;
  } else if (
    field.required !== undefined &&
    field.required !== 'false' &&
    field.required !== false
  ) {
    base.required = field.required;
  }

  if (field.enableValidate && field.validate && field.validate.length > 0) {
    const validationRules = field.validate
      .map((rule) => {
        let ruleType = rule.type || 'none';
        const validationRule = {};

        if (ruleType === 'matchesfieldvalue') {
          ruleType = 'matches';
          validationRule.type = 'matches';
          if (rule.name) validationRule.name = rule.name;
          const values = (rule.values || rule.value || []).filter((v) => v !== '');
          if (values.length > 0) {
            validationRule.value = values;
          }
        } else {
          validationRule.type = ruleType;
        }

        switch (ruleType) {
          case 'pattern': {
            const regex = rule.regex || rule.pattern;
            if (regex) {
              validationRule.regex = regex;
            }
            if (rule.flags) {
              validationRule.flags = rule.flags;
            }
            break;
          }
          case 'length':
          case 'numeric':
            if (rule.min !== undefined) validationRule.min = rule.min;
            if (rule.max !== undefined) validationRule.max = rule.max;
            break;
          case 'matches':
            if (rule.name) validationRule.name = rule.name;
            if (rule.value !== undefined) validationRule.value = rule.value;
            break;
          default:
            break;
        }

        if (rule.conditions !== undefined) {
          validationRule.conditions = rule.conditions;
        }
        if (rule.message) {
          validationRule.message = rule.message;
        }

        return validationRule;
      })
      .filter((rule) => rule.type && rule.type !== 'none');

    if (validationRules.length > 0) {
      base.validate = validationRules;
    }
  }

  if (field.minLength !== undefined) {
    base.minLength = field.minLength;
  }
  if (field.maxLength !== undefined) {
    base.maxLength = field.maxLength;
  }
  if (field.limit !== undefined) {
    base.limit = field.limit;
  }

  return base;
}

export function buildFormJson(name, fields) {
  return {
    name: name || 'my-form',
    files: false,
    fields: (fields || []).map(getFieldJson).filter((field) => field && Object.keys(field).length > 0),
  };
}
