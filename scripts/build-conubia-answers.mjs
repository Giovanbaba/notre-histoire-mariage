import {build} from 'esbuild';
await build({entryPoints:[new URL('../shared/conubia-answers.ts',import.meta.url).pathname],outfile:new URL('../public/conubia/answers.js',import.meta.url).pathname,bundle:true,platform:'browser',format:'iife',globalName:'ConubiaAnswers',target:'es2022',banner:{js:'// Generated from shared/conubia-answers.ts. Run npm run build:conubia-answers.'}});
