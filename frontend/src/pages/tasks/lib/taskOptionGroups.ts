import type { DDOpt } from '../model/types';

// Preserve the directory order (including stage execution order) inside each group.
export function taskOptionGroups(options: DDOpt[], counts: Map<string,number> | null) {
  if (!counts) return { ordered:options, split:0 };
  const linked: DDOpt[] = [];
  const empty: DDOpt[] = [];
  for (const option of options) {
    (counts.has(option.value) ? linked : empty).push(option);
  }
  return {ordered:[...linked,...empty], split:linked.length};
}
