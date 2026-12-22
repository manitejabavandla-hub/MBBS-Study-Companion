// Run only with a privately generated build and private review record.
// Use the same loaded byte snapshot as the actual server.
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {loadNative} from "./native.mjs";
import {reviewRelease} from "./release-review.mjs";
const [rootArg,recordPath]=process.argv.slice(2);
if(!rootArg||!recordPath)throw Error("Usage: node gateway/release-preflight.mjs <compiled-app-directory> <private-review.json>");
const inventory=loadNative(resolve(rootArg)).releaseInventory;
const record=JSON.parse(readFileSync(recordPath,"utf8"));
const outcome=reviewRelease(inventory,record);
console.log(JSON.stringify({inventory,...outcome},null,2));
if(!outcome.ready)process.exitCode=1;
