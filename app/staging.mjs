import pack from './.synthetic/fixture.json';
import {serve} from './reader-service.mjs';
export default {
  fetch(request,env){
    if(!env.STAGING_UID||!env.STUDY_DB||env.READER_ORIGIN!=='https://mbbs-reader-staging.manitejabavandla.workers.dev')
      return new Response(null,{status:503});
    return serve(request,{...env,STUDY_PILOT:'enabled',READER_LEASES:'enabled',TEST_ONLY:true},pack);
  }
};
