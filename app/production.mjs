import {publicAsset} from './public-assets.mjs';
// Dedicated full release. Public account registration, authenticated reading.
import pack from './.private/reader.json' with {type:'json'};
import {serve} from './reader-service.mjs';
export default {
  fetch(request,env){
    const validRelease=env.STUDENT_EDITION
      ? !env.PLANNER_ONLY&&!env.REVIEWED_READER_REF&&!env.PERSONAL_READER&&/^[a-f0-9]{40}$/.test(pack.catalog.ref)&&env.STUDENT_EDITION===pack.catalog.ref&&pack.catalog.studentEdition===true
      : env.PERSONAL_READER==='1'
      ? !env.REVIEWED_READER_REF&&!env.PLANNER_ONLY&&/^[a-f0-9]{40}$/.test(pack.catalog.ref)
      : env.PLANNER_ONLY==='1'
      ? pack.catalog.planner===true&&pack.catalog.ref==='planner-only-v1'&&pack.catalog.chapters.length===0&&!Object.keys(pack.pages).length
      : /^[a-f0-9]{40}$/.test(pack.catalog.ref)&&env.REVIEWED_READER_REF===pack.catalog.ref;
    if(!validRelease||
       env.READER_ORIGIN!=='https://mbbs-reader.manitejabavandla.workers.dev'||
       !env.READER_DB||!env.ASSETS||!env.LOOKUP_LIMIT||!env.STUDENT_LIMIT||
       env.TEST_ONLY||env.PRIVATE_BETA||env.BETA_DB||env.STAGING_UID)
      return new Response(null,{status:503,headers:{'Cache-Control':'no-store'}});
    const path=new URL(request.url).pathname;
    if(!path.startsWith("/reader/")&&!publicAsset(path))return new Response(null,{status:404,headers:{"Cache-Control":"no-store"}});
    return serve(request,{...env,FULL_READER:true,UNLIMITED_BROWSERS:true,
      FOUNDER_UID:undefined,FOUNDER_DIGEST:'17f3dd76fa7a5732ec0b2c2036dde278add6fd83051b84d00a5c0ce84a30fea0',
      READER_INSIGHTS:pack.catalog.studentEdition?'enabled':'disabled',STUDY_DB:env.READER_DB,
      STUDY_PILOT:pack.catalog.planner?'disabled':'enabled',READER_LEASES:'enabled',FRIENDS_PILOT:'disabled'},pack);
  }
};
