const feedURL='https://raw.githubusercontent.com/Business-Unit-for-Enterprise-Service/shaanxi-policy-monitor/xian-data/site/latest.json';
const feedKey='qince:xian:news:1', pageSize=6;
const kind=$('#kind'),source=$('#source'),jump=$('#jump');
const types={apply:'申报与征集',result:'公示与认定',policy:'政策文件',consult:'征求意见',repeal:'废止通知',notice:'其他通知'};
function typeOf(p){
 if(/关于废止/.test(p.title))return 'repeal';
 if(/关于认定.*智库的通知|关于确定.*公益服务机构及特派员的通知/.test(p.title))return 'result';
 if(p.category==='申报与征集')return 'apply';
 if(p.category==='结果公示与认定')return 'result';
 if(p.category==='政策征求意见')return 'consult';
 if(/办法|条例|方案|规定|意见|措施|细则|指引|规程/.test(p.title))return 'policy';
 return 'notice';
}
let feed=publicFeed(initialFeed),newsPage=1,newsRows=[],offline=false;
function newer(report){
 if(report.generated_at<=feed.generated_at || Date.parse(report.generated_at)>Date.now()+300000)return false;
 const candidate=publicFeed(report);
 if(candidate.policies.length<feed.policies.length)return false;
 feed=candidate;
 return true;
}
function loadNews(){
 const agencies=new Map(feed.sources.map(s=>[s.id,s.name.split(' · ')[0]]));
 newsRows=feed.policies.map(p=>({...p,agency:agencies.get(p.source_id),type:typeOf(p)}));
 const fill=(select,options)=>{
  const old=select.value;
  select.length=1;
  for(const [value,name] of options)select.add(new Option(name,value));
  select.value=old;
  if(select.selectedIndex<0)select.selectedIndex=0;
 };
 fill(kind,Object.entries(types).filter(([type])=>newsRows.some(p=>p.type===type)));
 fill(source,[...new Set(newsRows.map(p=>p.agency))].map(name=>[name,name]));
 $('#total').textContent=`${newsRows.length} 条`;
 showCoverage();
 render();
}
function showCoverage(){
 const stamp=feed.generated_at.slice(0,16).replace('T',' ');
 const suffix=offline?'已保存数据':feed.counts.healthy<feed.counts.sources?'部分栏目沿用上次记录':'来源与更新';
 $('#coverage span').textContent=`${stamp} 采集 · ${suffix}`;
}
$('#coverage').onclick=()=>{
 const {healthy,sources}=feed.counts;
 show('西安政策动态','来源与更新',`
 <p>${feed.generated_at.slice(0,16).replace('T',' ')}（北京时间）完成 ${healthy} / ${sources} 个栏目的采集。${healthy<sources?'其余栏目保留此前收录的内容。':''}${offline?'暂时无法获取最新数据，正在显示已保存的记录。':''}</p>
 <div class="box"><p>按原文发布日期排序，点击标题可查看政府网站原文和附件。“申报与征集”是通知类型，办理时间以当期通知为准。</p></div>
 <ul class="columns"></ul>`);
 for(const column of feed.sources){
  const li=document.createElement('li'),a=document.createElement('a'),status=document.createElement('span');
  a.textContent=column.name;a.href=column.url;a.target='_blank';a.rel='noopener noreferrer';
  status.textContent={ok:'已更新',partial:'部分更新',failed:'沿用上次记录'}[column.status];
  li.append(a,status);$('.columns').append(li);
 }
};
function newsItem(p){
 const li=document.createElement('li');
 li.innerHTML=`<a target="_blank" rel="noopener noreferrer"><span class="kind"></span><strong></strong><small></small><time></time>${icon('link')}</a>`;
 const a=li.firstChild;
 a.href=p.url;
 const tag=a.querySelector('.kind');
 tag.classList.add(p.type);tag.textContent=types[p.type];
 a.querySelector('strong').textContent=p.title;
 a.querySelector('small').textContent=p.agency;
 const time=a.querySelector('time');
 time.dateTime=time.textContent=p.published_date;
 time.title='发布日期';
 const plan=planForArticle(p.url);
 if(plan){
  const button=document.createElement('button');
  Object.assign(button.dataset,plan);
  button.className='cal-link';
  button.setAttribute('aria-label',`查看申报日历：${p.title}`);
  button.innerHTML=icon('calendar')+'申报日历';
  li.append(button);
 }
 return li;
}
function renderNews(guideCount){
 const terms=term.toLowerCase().split(/\s+/);
 const matches=newsRows.filter(p=>(!kind.value||kind.value===p.type) && (!source.value||source.value===p.agency) &&
  terms.every(t=>[p.title.replace(/\s+/g,''),p.agency,types[p.type],p.published_date].join(' ').toLowerCase().includes(t)));
 $('#search-summary').hidden=!term;
 $('#search-summary span').textContent=`“${term}” · ${matches.length} 条动态，${guideCount} 项解读`;
 $('#news').hidden=onlySaved || (!!term && !matches.length && guideCount>0 && !kind.value && !source.value);
 $('#news a.textlink').hidden=$('#guides').hidden;
 const pages=Math.ceil(matches.length/pageSize);
 newsPage=Math.max(1,Math.min(newsPage,pages));
 const start=(newsPage-1)*pageSize;
 $('#updates').replaceChildren(...matches.slice(start,start+pageSize).map(newsItem));
 $('#news-empty').hidden=!!matches.length;
 $('.pager').hidden=pages<2;
 $('#range').textContent=`${start+1}–${Math.min(start+pageSize,matches.length)} / ${matches.length} 条`;
 $('#prev').disabled=newsPage===1;$('#next').disabled=newsPage>=pages;
 if(jump.length!==pages){
  jump.length=0;
  for(let i=1;i<=pages;i++)jump.add(new Option(`第 ${i} 页`,i));
 }
 jump.value=newsPage;
}
function turnPage(n){
 newsPage=n;render();
 $('#news').scrollIntoView();
}
kind.onchange=source.onchange=()=>{newsPage=1;render()};
$('#prev').onclick=()=>turnPage(newsPage-1);
$('#next').onclick=()=>turnPage(newsPage+1);
jump.onchange=()=>turnPage(+jump.value);
async function refreshNews(){
 const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),10000);
 try{
  const response=await fetch(feedURL,{signal:abort.signal,cache:'no-cache',credentials:'omit',referrerPolicy:'no-referrer'});
  if(!response.ok)throw new Error('无法读取更新');
  const report=await response.json();
  if(newer(report)){
   loadNews();
   try{localStorage.setItem(feedKey,JSON.stringify(feed))}catch{}
  }else if(report.generated_at!==feed.generated_at){
   offline=true;
  }
 }catch{offline=true}
 finally{clearTimeout(timer);showCoverage()}
}
try{newer(JSON.parse(localStorage.getItem(feedKey)||'{}'))}catch{}
loadNews();
if(/^https?:$/.test(location.protocol))refreshNews();
