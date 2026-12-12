import { copyFile } from 'node:fs/promises';
await copyFile('dist-admin/admin/index.html', 'dist-admin/index.html');

