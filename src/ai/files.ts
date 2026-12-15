import fs from 'node:fs/promises';
import path from 'node:path';

export async function pathExists(file: string): Promise<boolean> {
  try {
    await fs.lstat(file);

    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return false;
    }

    throw error;
  }
}

export async function isProjectPath(file: string, projectRoot: string): Promise<boolean> {
  try {
    const root = await fs.realpath(projectRoot);

    let existing = file;

    while (!(await pathExists(existing))) {
      existing = path.dirname(existing);
    }

    if ((await fs.lstat(existing)).isSymbolicLink()) {
      return false;
    }

    const relative = path.relative(root, await fs.realpath(existing));

    return (
      relative === '' ||
      (!relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative))
    );
  } catch {
    return false;
  }
}
