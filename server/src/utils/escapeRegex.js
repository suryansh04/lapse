// User search text goes into a RegExp; escaping stops patterns like ".*" or "(a+)+".
export function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
