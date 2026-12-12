/** Trim separator runs in one pass, including names with no usable characters. */
export function trimFilenameSeparators(name: string) {
  let start = 0;
  let end = name.length;
  while (start < end && name[start] === '-') start++;
  while (end > start && name[end - 1] === '-') end--;
  return name.slice(start, end);
}
