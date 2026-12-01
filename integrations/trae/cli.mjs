import { runTraeCli } from '../../src/adapters/trae/cli.ts';
try { runTraeCli(process.argv.slice(2)); }
catch (error) { console.error(error.message); process.exitCode = 1; }
