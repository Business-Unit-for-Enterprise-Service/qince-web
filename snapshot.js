const fs=require('node:fs');
const path=require('node:path');
const publicFeed=require('./feed.js');
const feed=publicFeed(JSON.parse(fs.readFileSync(process.argv[2],'utf8')));
fs.writeFileSync(path.join(__dirname,'snapshot.json'),JSON.stringify(feed,null,2)+'\n');
console.log(feed.generated_at,feed.counts);
