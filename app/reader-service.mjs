import {firebaseIdentity} from './identity.mjs';

const reply=(status,body=null)=>new Response(body,{status,headers:{
  'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store',
  'Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY',
  'Cross-Origin-Resource-Policy':'same-origin','X-Robots-Tag':'noindex, noarchive',
  'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'; sandbox"
}});
export async function serve(request,assets,pack,transport=fetch){
  try{
    const url=new URL(request.url),path=url.pathname;
    if(!path.startsWith('/reader/')){
      if(!['GET','HEAD'].includes(request.method))return reply(405);
      // The public build contains only the login document and UI assets.
      return assets.fetch(request);
    }
    if(request.method!=='POST')return reply(405);
    if(request.headers.get('origin')!==url.origin||url.search||request.headers.has('transfer-encoding')||Number(request.headers.get('content-length')||0)!==0)return reply(403);
    const key=path.slice('/reader/'.length);
    if(key!=='open'&&key!=='pulse'&&!Object.hasOwn(pack.pages,key))return reply(404);
    const identity=await firebaseIdentity(request.headers.get('authorization'),pack.apiKey,transport);
    if(!identity)return reply(401);
    if(key==='pulse')return reply(204);
    if(key==='open')return reply(200,JSON.stringify(pack.catalog));
    return reply(200,pack.pages[key]);
  }catch{return reply(503)}
}
