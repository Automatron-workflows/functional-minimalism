import { readFile } from 'node:fs/promises';
import { loadPilotMedia } from '../src/design-references.mjs';

export function readPilotMedia() {
  return loadPilotMedia(async name => {
    const bytes = await readFile(new URL('../references/pilot/' + name, import.meta.url));
    return 'data:image/webp;base64,' + bytes.toString('base64');
  });
}
