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
export default {fetch(request,env){return serve(request,env,bundle);}};
