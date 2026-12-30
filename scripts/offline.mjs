import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
const output = await build({
  entryPoints: ['src/main.tsx'], bundle: true, format: 'iife', minify: true, write: false,
  outfile: 'demo.js', jsx: 'automatic', define: {'process.env.NODE_ENV': '"production"'},
});
let js, css;
for (const file of output.outputFiles) {
  if (file.path.endsWith('.js')) js = file.text.replace(/<\/script/gi, '<\\/script');
  if (file.path.endsWith('.css')) css = file.text.replace(/<\/style/gi, '<\\/style');
}
if (!js || !css) throw new Error('Bundle incomplete');
const index = await readFile('index.html','utf8');
const notices = await Promise.all(['react', 'react-dom', 'scheduler'].map(async name => name + '\n' + await readFile('node_modules/' + name + '/LICENSE', 'utf8')));
const licenseComment = '<!-- Third-party notices\n' + notices.join('\n\n').replace(/--/g, '—') + '\n-->\n';
await mkdir('artifacts', { recursive:true });
await writeFile('artifacts/form-reset-contract.html', index.replace('</head>', () => licenseComment + '<style>' + css + '</style>\n</head>').replace('<script type="module" src="/src/main.tsx"></script>', () => '<script>' + js + '</script>'));
