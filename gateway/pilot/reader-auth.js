// Credentials stay in the normal Firebase web SDK. Never persist the token in
// Worker storage, the device registration, a URL, an export or a log.
(() => {
  let ready;
  async function initialize(){
    const F=await import(SDK_BASE+"firebase-app.js");
    const A=await import(SDK_BASE+"firebase-auth.js");
    const auth=A.getAuth(F.initializeApp(WEB_CONFIG));
    await auth.authStateReady();
    return {auth,A};
  }
  globalThis.pilotRequest=async (path,options)=>{
    if(!["/session/pulse","/session/profile"].includes(path))throw Error("Unknown sync request");
    const signal=options.signal;
    let timer;
    const identity=async()=>{
      const {auth,A}=await (ready??=initialize());
      const user=auth.currentUser;
      if(!user?.emailVerified)throw Error("Sign in again");
      const token=await A.getIdToken(user);
      if(user!==auth.currentUser)throw Error("Account changed");
      return token;
    };
    try{
      const token=await Promise.race([identity(),new Promise((_,reject)=>{
        timer=setTimeout(()=>reject(Error("Sign-in timed out")),7000);
      })]);
      signal.throwIfAborted();
      return fetch(path,{...options,redirect:"error",credentials:"same-origin",
        headers:{...options.headers,Authorization:"Bearer "+token}});
    }finally{clearTimeout(timer);}
  };
})();
