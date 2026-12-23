// This module and the compiled answers must stay OUTSIDE the static asset directory.
import pack from './.private/reader.json';
import {serve} from './reader-service.mjs';

export default {
  fetch(request,env){
    return serve(request,env.ASSETS,pack);
  }
};
