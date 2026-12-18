import fs from 'node:fs';
import path from 'node:path';
import { load } from 'js-yaml';

const root = path.resolve(process.cwd(), 'content');

/** Read a YAML file under content/ at build time. */
export function readYaml<T>(relative: string): T {
  const file = path.join(root, relative);
  return load(fs.readFileSync(file, 'utf8')) as T;
}
