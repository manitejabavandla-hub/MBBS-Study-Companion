// Production serves only the login shell and known build output formats.
// Never forward arbitrary paths to storage, even if the asset directory changes.
const shell=/^\/app\/(?:(?:app|account|offline|notes|workspace)-[a-f0-9]{16}\.js|app-[a-f0-9]{16}\.css|notes-[a-f0-9]{16}\.ttf|(?:180|192|512)\.png|icon\.svg|sw\.js|manifest\.webmanifest|font-license\.txt)$/;
export function publicAsset(path){
  return ['/','/index.html','/app','/app/','/app/index.html'].includes(path)||shell.test(path);
}
