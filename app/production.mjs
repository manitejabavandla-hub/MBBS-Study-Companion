// Dedicated full release. Public account registration, authenticated reading.
import pack from './.private/reader.json';
import {serve} from './reader-service.mjs';
export default {
  fetch(request,env){
    if(!/^[a-f0-9]{40}$/.test(pack.catalog.ref)||env.REVIEWED_READER_REF!==pack.catalog.ref||
       env.READER_ORIGIN!=='https://mbbs-reader.manitejabavandla.workers.dev'||
       !env.READER_DB||!env.ASSETS||!env.LOOKUP_LIMIT||!env.STUDENT_LIMIT||
       env.TEST_ONLY||env.PRIVATE_BETA||env.BETA_DB||env.STAGING_UID)
      return new Response(null,{status:503,headers:{'Cache-Control':'no-store'}});
    return serve(request,{...env,FULL_READER:true,STUDY_DB:env.READER_DB,
      STUDY_PILOT:'enabled',READER_LEASES:'enabled',FRIENDS_PILOT:'disabled'},pack);
  }
};
