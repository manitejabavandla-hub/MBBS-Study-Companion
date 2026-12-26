// The pinned private release, not a manually maintained Paper II list, is authoritative.
export function paperRoutes(index, files) {
  const actual = files.filter(name => name.endsWith(".html") && name !== "index.html");
  const found = [...new Set([...index.matchAll(/href="(?:\.\/)?([a-z0-9-]+\.html)(?:#[^"]*)?"/g)]
    .map(match => match[1]).filter(name => name !== "index.html"))];
  if (!found.length || actual.some(name=>!/^[a-z0-9-]+\.html$/.test(name)) ||
      found.length !== actual.length || found.some(name=>!actual.includes(name)) ||
      !files.includes("index.html")) throw Error("Private Paper II release is incomplete or has unlisted chapters");
  return ["index.html",...found].map(name=>"paper2/"+name.slice(0,-5));
}
