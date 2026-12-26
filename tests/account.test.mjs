import {readFileSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {runTests} from "./account-harness.mjs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const baseline=execFileSync("git",["show","b8972fc500a61a64f51131f96f6b766628bc4628:index.html"],{encoding:"utf8"});
for(const name of await runTests(read("account.mjs"),read("index.html"),baseline))console.log("PASS "+name);
