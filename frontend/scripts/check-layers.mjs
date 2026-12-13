import path from 'node:path';
import ts from 'typescript';

const layers = ['app', 'pages', 'widgets', 'features', 'entities', 'shared'];
const root = path.resolve('src');
const config = ts.getParsedCommandLineOfConfigFile('tsconfig.json', {}, ts.sys);

function report(file, message) {
  console.error(path.relative(root, file), message);
  process.exitCode = 1;
}

for (const file of ts.sys.readDirectory(root, ['.ts', '.tsx'])) {
  const [layer, slice] = path.relative(root, file).split(path.sep);
  if (!layers.includes(layer)) report(file, 'Unknown layer');

  const { importedFiles } = ts.preProcessFile(ts.sys.readFile(file));
  for (const { fileName: name } of importedFiles) {
    if (!name.startsWith('@/') && !name.startsWith('.')) continue;
    const target = path.resolve(name.startsWith('@/') ? root : path.dirname(file), name.replace(/^@\//, ''));
    const [dependency, targetSlice] = path.relative(root, target).split(path.sep);
    if (layers.indexOf(dependency) < layers.indexOf(layer)) {
      report(file, 'Invalid dependency ' + name);
    }
    if (layer === dependency && slice === targetSlice && name.startsWith('@/')) {
      report(file, 'Use a relative import within the slice ' + name);
    }
    if (!ts.sys.fileExists(target) && !ts.resolveModuleName(name, file, config.options, ts.sys).resolvedModule) {
      report(file, 'Unresolved import ' + name);
    }
  }
}
