import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const local = createRequire(import.meta.url);
const paths = ['../', './'].map(dir => fileURLToPath(new URL(dir, import.meta.url)));
export const resolveDependency = name => local.resolve(name, { paths });
export const dependency = name => import(pathToFileURL(resolveDependency(name)));
