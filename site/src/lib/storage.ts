/** localStorage that never throws: private mode, blocked cookies and full quotas are all normal. */
export function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Not persisting is acceptable: the page keeps working from memory.
  }
}
