// Dedicated private pilot entry point. Never bind the synthetic or public database.
import pack from './.private/reader.json';
import {serve} from './reader-service.mjs';
export default {
  fetch(request,env){
    const ref=pack.catalog.ref;
    if(!/^[a-f0-9]{40}$/.test(ref)||env.REVIEWED_BETA_REF!==ref||
       !env.BETA_DB||(!env.BETA_UIDS&&!env.BETA_EMAILS)||!env.ASSETS||env.TEST_ONLY||
       !/^https:\/\/mbbs-reader-beta\.[a-z0-9-]+\.workers\.dev$/.test(env.READER_ORIGIN))
      return new Response(null,{status:503,headers:{'Cache-Control':'no-store'}});
    return serve(request,{...env,PRIVATE_BETA:true,STUDY_DB:env.BETA_DB,
      STUDY_PILOT:'enabled',READER_LEASES:'enabled',FRIENDS_PILOT:'disabled'},pack);
  }
};
