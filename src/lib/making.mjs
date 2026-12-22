import { readdirSync, readFileSync } from 'node:fs';

/**
 * Every *.json in the folders, latest start first; the file name is the id. A mistake stops the build and names the file.
 * @param {string[]} folders @param {{ safeParse: (data: unknown) => any }} schema @returns {any[]}
 */
export function readMaking(folders, schema) {
  const files = folders.flatMap(folder => readdirSync(folder).filter(name => name.endsWith('.json')).map(name => [`${folder}/${name}`, name.slice(0, -5)]));
  return files.map(([file, id]) => {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) throw new Error(`${file}: use lowercase letters, digits and hyphens in the file name`);
    let data;
    try { data = JSON.parse(readFileSync(file, 'utf8')); } catch (error) { throw new Error(`${file}: ${error.message}`); }
    const result = schema.safeParse(data);
    if (!result.success) throw new Error(`${file}: ${result.error.issues.map(issue => `${issue.path.join('.')} ${issue.message}`.trim()).join('; ')}`);
    return { id, ...result.data };
  }).sort((a, b) => b.started.localeCompare(a.started) || a.id.localeCompare(b.id));
}
