// Only these public fields go into the page and its local cache.
function publicFeed(report){
 const check=ok=>{if(!ok)throw new Error('西安政策数据校验失败')};
 const text=(v,n)=>typeof v==='string' && v.trim().length>0 && v.length<=n;
 const date=d=>/^\d{4}-\d\d-\d\d$/.test(d) && Number.isFinite(Date.parse(d)) &&
  new Date(d).toISOString().slice(0,10)===d;
 const {schema_version,report_type,generated_at}=report;
 check(schema_version===1 && report_type==='xian-policy-daily');
 check(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\+08:00$/.test(generated_at) &&
  date(generated_at.slice(0,10)) && Number.isFinite(Date.parse(generated_at)));
 const sources=report.sources.filter(s=>s.status!=='disabled').map(({id,name,url,status})=>{
  check(/^xian-[a-z0-9-]+$/.test(id) && text(name,90) && ['ok','partial','failed'].includes(status));
  check(/^https:\/\/[a-z0-9-]+\.xa\.gov\.cn\/(?:[a-z0-9]+\/)+1\.html$/.test(url));
  return {id,name,url,status};
 });
 const columns=new Map(sources.map(s=>[s.id,s]));
 const healthy=sources.filter(s=>s.status==='ok').length;
 check(healthy>0 && columns.size===sources.length && sources.length===report.counts.sources &&
  healthy===report.counts.healthy && report.policies.length===report.counts.total);
 const seen=new Set(), policies=[];
 for(const {id,source_id,url,title,category,published_date} of report.policies){
  const source=columns.get(source_id);
  const article=typeof url==='string' && url.match(/\/(\d{12,24})\.html$/);
  check(source && article && url===source.url.slice(0,-6)+article[1]+'.html');
  check(/^[a-f0-9]{20}$/.test(id) && text(title,280) && text(category,40));
  check(date(published_date) && published_date<=generated_at.slice(0,10));
  const key=article[1]+':'+title.replace(/\s+/g,'');
  if(seen.has(key) || seen.has(url) || seen.has(id))continue;
  seen.add(key);seen.add(url);seen.add(id);
  policies.push({id,source_id,url,title,category,published_date});
 }
 check(policies.length>0);
 policies.sort((a,b)=>b.published_date.localeCompare(a.published_date));
 return {schema_version,report_type,generated_at,counts:{total:policies.length,sources:sources.length,healthy},sources,policies};
}
if(typeof module!=='undefined')module.exports=publicFeed;
