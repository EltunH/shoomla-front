// Transpile the backend's pure RBAC files (no deps) to CJS and print effectivePermissions(role) per role as JSON.
// argv[2] = backend clone root, argv[3] = frontend root (for its typescript), argv[4] = out dir.
const fs = require('node:fs');
const path = require('node:path');
const [, , beRoot, feRoot, outDir] = process.argv;
const ts = require(path.join(feRoot, 'node_modules', 'typescript'));
const files = [
  'src/modules/users/models/user/user-role.enum.ts',
  'src/modules/auth/models/rbac/action.enum.ts',
  'src/modules/auth/models/rbac/nav-module.enum.ts',
  'src/modules/auth/models/rbac/permission-subject.ts',
  'src/modules/auth/models/rbac/permission-level.enum.ts',
  'src/modules/auth/models/rbac/grant-rules.ts',
  'src/modules/auth/models/rbac/rbac-matrix.ts',
  'src/modules/auth/models/rbac/effective-permissions.ts',
];
for (const file of files) {
  const source = fs.readFileSync(path.join(beRoot, file), 'utf8');
  const out = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const target = path.join(outDir, file.replace(/\.ts$/, '.js'));
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, out);
}
const eff = require(path.join(outDir, 'src/modules/auth/models/rbac/effective-permissions.js'));
const subjects = require(path.join(outDir, 'src/modules/auth/models/rbac/permission-subject.js'));
const roles = ['OWNER', 'ACCOUNTANT', 'MANAGER', 'AGRONOMIST', 'OPERATOR', 'VIEWER'];
const result = {};
for (const role of roles) {
  const row = eff.effectivePermissions(role);
  result[role] = subjects.PERMISSION_SUBJECTS.map((subject) => ({ subject, actions: [...row[subject]] }));
}
console.log(JSON.stringify({ count: subjects.PERMISSION_SUBJECTS.length, rows: result }));
