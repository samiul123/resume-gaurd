import { createInterface } from 'readline';
import { spawnSync } from 'child_process';

const rl = createInterface({ input: process.stdin, output: process.stdout });

rl.question('Document path (leave blank to open a new document): ', (answer) => {
  rl.close();

  const args = ['office-addin-dev-settings', 'sideload', 'manifest.xml', '--app', 'Word'];
  if (answer.trim()) args.push('--document', answer.trim());

  spawnSync('npx', args, { stdio: 'inherit', shell: true });
});
