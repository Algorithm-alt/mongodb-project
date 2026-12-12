export const passwordRequirements = 'Use 8–256 characters. Avoid common passwords and repeated characters.';

const common = new Set(['password', 'password1', 'password123', 'password123!', 'p@ssw0rd', 'qwertyuiop', 'qwerty123', 'letmein!', 'iloveyou', 'abcdefgh', 'abcdefghij', 'admin123', 'welcome1', 'welcome123', 'changeme', 'changeme123!', 'inventra']);

export function passwordProblem(value) {
  const length = Array.from(value).length;
  if (length < 8 || length > 256 || !value.isWellFormed()) return 'Use between 8 and 256 characters.';
  const key = value.trim().toLowerCase();
  if (common.has(key) || new Set(key).size < 3 || /^(?:1234567890?|12345678|0123456789|87654321)$/.test(key)) {
    return 'Choose a less predictable password or a longer passphrase.';
  }
  return '';
}
