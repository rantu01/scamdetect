const SENSITIVE_CONFIG_KEY = /(?:api[_-]?key|secret|token|password|credential)/i;
const REDACTED_VALUE = '[REDACTED]';

export function redactConfigValue(key, value) {
  if (value == null) return null;
  return SENSITIVE_CONFIG_KEY.test(key) ? REDACTED_VALUE : value;
}

export function redactConfigItem(item) {
  return { ...item, value: redactConfigValue(item.key, item.value) };
}
