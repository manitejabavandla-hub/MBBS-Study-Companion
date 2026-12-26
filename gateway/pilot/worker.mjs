import {DurableObject} from "cloudflare:workers";
import {accountStore} from "./store.mjs";
import {serve} from "./service.mjs";
import {bundle} from "./generated.mjs";

export class PilotAccount extends DurableObject {
  constructor(ctx,env){
    super(ctx,env);
    this.store=accountStore(ctx.storage);
  }
  perform(action,input){return this.store(action,input);}
}
export default {fetch(request,env){
  if(!/^[a-f0-9]{40}$/.test(bundle.release))
    return new Response("Pilot build unavailable.",{status:503,headers:{"Cache-Control":"no-store"}});
  return serve(request,env,bundle);
}};
