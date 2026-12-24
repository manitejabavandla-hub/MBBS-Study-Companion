// Generate a private configuration next to the root template for relative paths.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const cfg=require('../wrangler.staging.example.json');
const id=process.env.STAGING_DATABASE_ID;
if(!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id||''))throw Error('Set STAGING_DATABASE_ID to the dedicated staging D1 UUID');
if(cfg.name!=='mbbs-reader-staging'||cfg.main!=='app/staging.mjs'||cfg.assets.directory!=='./app/.synthetic/public'||
  cfg.d1_databases.length!==1||cfg.d1_databases[0].database_name!==cfg.name||cfg.d1_databases[0].binding!=='STUDY_DB')throw Error('Unexpected staging target');
require('./build-staging.cjs')();
cfg.d1_databases[0].database_id=id;
fs.writeFileSync(path.join(root,'.staging.private.json'),JSON.stringify(cfg),{mode:0o600});
