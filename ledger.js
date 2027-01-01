// Each company owns its records and material checklist. No company data goes into a URL.
const ledger=(()=>{
 const prefix='qince:xian:ledger:1:';
 const kinds={year:'年度',quarter:'季度',month:'月度',project:'项目'};
 // Key, label, statistical basis, suggested evidence, unit.
 const metrics={
  year:[
   ['revenue','营业收入','全年营业收入合计','年度利润表','元'],
   ['research','研发费用','全年研发费用合计','研发费用明细账','元'],
   ['profit','利润总额','全年税前利润，可为负','年度利润表','元'],
   ['tax','实缴税额','全年实际缴纳税款','完税证明','元']
  ],
  quarter:[
   ['paid','实付金额','当季实际付款合计','发票及付款凭证','元'],
   ['equipment','设备投入','当季购置设备不含税金额','设备发票明细','元'],
   ['interest','贷款利息','当季实际支付利息','银行付息回单','元']
  ],
  month:[
   ['insured','社保人数','月末参保人数','参保缴费明细','人'],
   ['staff','用工人数','月末在岗人数','月末人员名册','人'],
   ['wages','实发工资','当月实际发放工资合计','工资发放表','元']
  ],
  project:[
   ['contract','合同金额','项目签约金额合计','合同及补充协议','元'],
   ['invoice','不含税发票额','项目发票不含税合计','发票明细','元'],
   ['payment','付款金额','项目实际付款合计','银行付款回单','元'],
   ['accepted','验收日期','实际通过验收的日期','项目验收报告','日期']
  ]
 };
 const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const two=n=>String(n).padStart(2,'0');
 const chinaTime=ms=>new Date(ms+8*3600000).toISOString();
 const periodLabel=key=>key.includes('-Q')?`${key.slice(0,4)} 年第${'一二三四'[key.at(-1)-1]}季度`:
  key.includes('-')?`${key.slice(0,4)} 年 ${+key.slice(5)} 月`:`${key} 年度`;
 function bounds(key){
  const year=+key.slice(0,4),quarter=key.includes('Q'),annual=key.length===4;
  const first=annual?1:quarter?3*(key.at(-1)-1)+1:+key.slice(5);
  const last=annual?12:quarter?first+2:first;
  return {from:`${year}-${two(first)}-01`,to:new Date(Date.UTC(year,last,0)).toISOString().slice(0,10)};
 }
 function defaultKey(kind){
  const today=chinaTime(Date.now()),year=+today.slice(0,4),month=+today.slice(5,7),quarter=Math.ceil(month/3);
  if(kind==='year')return String(year-1);
  if(kind==='quarter')return `${quarter===1?year-1:year}-Q${quarter===1?4:quarter-1}`;
  if(kind==='month')return `${month===1?year-1:year}-${two(month===1?12:month-1)}`;
  return '';
 }
 function formatted(entry){
  if(entry.unit==='日期')return entry.value;
  const [whole,fraction]=entry.value.split('.');
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g,',')+(fraction?'.'+fraction:'')+' '+entry.unit;
 }
 const latest=record=>record?.versions.at(-1);
 const books=new Map(),stored=new Map();
 let storageWarning='';
 try{
  for(let i=0;i<localStorage.length;i++){
   const key=localStorage.key(i);
   if(!key?.startsWith(prefix))continue;
   try{
    const raw=localStorage.getItem(key),item=JSON.parse(raw);
    if(!item.id||key!==prefix+item.id||!item.name||!Array.isArray(item.prep)||!Array.isArray(item.records)||
       !item.records.every(r=>Object.hasOwn(metrics,r.kind)&&Array.isArray(r.versions)&&r.versions.length&&
        r.versions.every(v=>v.values&&Object.values(v.values).every(x=>typeof x?.value==='string'))))throw Error();
    books.set(item.id,item);
    stored.set(item.id,raw);
   }catch{storageWarning='有本机台账无法读取，已保留原数据。'}
  }
 }catch{storageWarning='当前浏览器不允许本机保存，台账仅本次有效。'}
 let book=books.size===1?[...books.values()][0]:null;
 let kind='year',key=defaultKey('year'),pending=null,reveal=false,dirty=false;
 const recordFor=id=>book?.records.find(r=>r.key===id);
 const persistent=()=>book&&stored.has(book.id);
 // Commit in memory only once the requested storage operation has succeeded.
 function commit(next,keep){
  const id=next?.id??book.id;
  if(keep||stored.has(id)){
   try{
    const path=prefix+id;
    if(localStorage.getItem(path)!==(stored.get(id)??null))return '本机台账已在其他页面变更，请刷新后核对再录入。';
    if(keep){
     const raw=JSON.stringify(next);
     localStorage.setItem(path,raw);
     stored.set(id,raw);
    }else{
     localStorage.removeItem(path);
     stored.delete(id);
    }
   }catch{return '本机存储不可用或空间不足，操作未生效。请检查浏览器设置，或取消本机保存后重试。'}
  }
  if(next)books.set(id,next);
  else books.delete(id);
  if(book?.id!==next?.id)reveal=false;
  book=next;
  return '';
 }
 function setPrep(items){
  return commit({...book,prep:[...items]},persistent());
 }
 function renderPlan(needs){
  const box=$('#plan-ledger');
  const items=needs.map(({period,metric,optional})=>{
   const record=recordFor(period),entry=latest(record)?.values[metric];
   const group=period.includes('Q')?'quarter':'year';
   const [,label,,proof,unit]=metrics[group].find(m=>m[0]===metric);
   return {group,period,metric,entry,label,proof,unit,optional};
  });
  box.innerHTML=`<div class="ledger-line">
   <button class="textlink" data-ledger aria-haspopup="dialog">${icon('bill')}企业台账 ${icon('right')}</button>
   <span class="ledger-owner">${book?esc(book.name):books.size?'请选择企业':'未选择企业'}</span>
   ${items.some(i=>i.entry)?`<button class="textlink" id="toggle-values">${reveal?'隐藏数值':'显示数值'}</button>`:''}
   ${!items.length?'<span class="ledger-empty">本事项暂无经营指标取数</span>':''}
  </div>
  <div class="ledger-needs">${items.map((item,i)=>`<div class="ledger-need">
   <span>${periodLabel(item.period)} · ${item.label}（${item.unit}）${item.optional?' · 划型可选':''}
   <small>${item.entry?'企业填报 · 未核验':'凭证参考：'+item.proof}</small></span>
   <strong class="${item.entry?'recorded':'missing'}">${item.entry?(reveal?esc(formatted(item.entry)):'已录入'):'缺数据'}</strong>
   <button class="textlink" data-need="${i}" aria-label="${periodLabel(item.period)}${item.label}${item.entry?'查看':'补录'}">${item.entry?'查看':'补录'}</button>
  </div>`).join('')}</div>`;
  if($('#toggle-values'))$('#toggle-values').onclick=()=>{reveal=!reveal;renderPlan(needs)};
  for(const b of $$('[data-need]'))b.onclick=()=>{
   const {group,period,metric}=items[+b.dataset.need];
   open({group,period,metric});
  };
 }
 function frame(title,body){
  dirty=false;
  show('秦策　/　企业台账',title,`<div id="ledger">${storageWarning?`<p class="ledger-alert">${storageWarning}</p>`:''}${body}</div>`);
 }
 function error(message,field){
  $('#ledger-message').textContent=message;
  $('#ledger-message').className='ledger-alert';
  if(field)field.focus();
  else $('#ledger-message').scrollIntoView({block:'nearest'});
 }
 function discard(){
  if(dirty&&!confirm('还有未保存的台账内容，确定放弃修改吗？'))return false;
  dirty=false;
  return true;
 }
 panel.addEventListener('cancel',e=>{if(!discard())e.preventDefault()});
 panel.addEventListener('click',e=>{
  if(!dirty)return;
  const r=panel.getBoundingClientRect();
  if((e.target.closest('#close')||e.target===panel&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))&&!discard()){
   e.stopImmediatePropagation();
  }
 },true);
 panel.addEventListener('close',()=>{
  if(!panel.open&&$('#ledger')){dirty=false;content.replaceChildren()}
 });
 window.addEventListener('beforeunload',e=>{
  if(dirty){e.preventDefault();e.returnValue=true}
 });
 function selectCompany(){
  const select=$('#ledger-company');
  select.add(new Option('访客 · 未选择企业',''));
  for(const item of books.values())select.add(new Option(item.name,item.id));
  select.value=book?.id||'';
  select.onchange=()=>{
   if(!discard()){select.value=book?.id||'';return}
   book=books.get(select.value)||null;
   reveal=false;
   profile={};
   drawPlan();
   open(kind==='project'?{group:kind,period:''}:{group:kind,period:key,metric:pending?.period===key?pending.metric:null});
  };
 }
 const companyPicker='<select id="ledger-company" aria-label="选择企业"></select>';
 function open(need=null){
  pending=need;
  kind=need?.group||'year';
  key=need?.period||defaultKey(kind);
  if(!book){companyForm(false);return}
  editor('',need?.metric);
 }
 function companyForm(manage){
  const saved=manage&&persistent();
  frame(manage?'管理企业':book?'新增企业':'企业台账',`
   ${!book&&books.size?`<div class="ledger-bar">${companyPicker}</div>`:''}
   ${!book?`<p>按期间整理经营数据，政策日历会告诉你每个批次还缺什么。</p>
   <div class="ledger-intro">${Object.entries(kinds).map(([id,name])=>
    `<div><strong>${name}</strong><small>${metrics[id].map(m=>m[1]).join('、')}</small></div>`).join('')}</div>`:''}
   <form id="company-form" autocomplete="off">
    <label class="ledger-input">企业名称或简称<input id="ledger-name" maxlength="60" required placeholder="输入企业名称，方便区分不同台账"></label>
    <label class="ledger-consent"><input type="checkbox" id="ledger-keep" ${saved?'checked':''}>同意将这家企业的台账、历史版本和备料勾选保存在本机</label>
    <p class="hint">不勾选时，刷新或关闭页面后数据将丢失。勾选后，本浏览器使用者可以查看，清除网站数据会丢失记录。可在「管理企业」取消保存或删除企业。数据不上传。</p>
    <p id="ledger-message" role="alert"></p>
    <div class="actions"><button class="primary" id="company-save">${manage?'保存设置':'创建台账'}</button>
    ${book?'<button type="button" class="secondary" id="cancel-company">返回台账</button>':''}
    ${manage?'<button type="button" class="ledger-danger" id="delete-company">删除企业</button>':''}</div>
   </form>`);
  if($('#ledger-company'))selectCompany();
  const name=$('#ledger-name'),keep=$('#ledger-keep');
  if(manage)name.value=book.name;
  $('#company-form').oninput=()=>dirty=true;
  if(book)$('#cancel-company').onclick=()=>{if(discard())editor()};
  if(manage)$('#delete-company').onclick=()=>{
   if(!confirm(`确定删除「${book.name}」的全部台账、历史版本及备料勾选吗？删除后无法恢复。`))return;
   const problem=commit(null,false);
   if(problem)return error(problem);
   profile={};
   drawPlan();
   open();
  };
  $('#company-form').onsubmit=e=>{
   e.preventDefault();
   const title=name.value.trim();
   if(!title)return error('请填写企业名称。',name);
   if([...books.values()].some(b=>b.name===title&&(!manage||b!==book)))return error('已有同名企业，请选择现有台账或使用其他名称。',name);
   if(saved&&!keep.checked&&!confirm('取消保存会立即删除本机副本。当前页面的数据仍可使用，刷新后将丢失。确定继续吗？'))return;
   const next=manage?{...book,name:title}:{id:crypto.randomUUID(),name:title,records:[],prep:[]};
   const problem=commit(next,keep.checked);
   if(problem)return error(problem);
   drawPlan();
   if(!manage){profile={};open(pending)}
   else editor('企业设置已更新');
  };
 }
 function periodControls(records){
  const dates=kind==='project'?'':`<select aria-label="台账年份" id="ledger-year"></select>
   ${kind==='year'?'':'<select aria-label="台账分期" id="ledger-part"></select>'}`;
  return `<div class="ledger-period">${dates}
   ${records.length?`<button type="button" class="textlink" id="ledger-saved">已录${kind==='project'?'项目':'期间'} (${records.length}) ${icon('right')}</button>`:''}
   ${kind==='project'&&key?'<button type="button" id="new-project" class="textlink">＋ 新项目</button>':''}
   ${kind!=='project'?'<span id="ledger-span"></span>':''}</div>`;
 }
 function bindPeriod(records){
  const year=$('#ledger-year'),part=$('#ledger-part'),list=$('#ledger-saved');
  function changePeriod(){
   if(!discard()){bindPeriod(records);return}
   key=year.value+(part?'-'+part.value:'');
   editor();
  }
  if(year){
   year.replaceChildren();
   for(let i=+chinaTime(Date.now()).slice(0,4)+1;i>=1990;i--)year.add(new Option(i+' 年',i));
   year.value=key.slice(0,4);
   year.onchange=changePeriod;
   if(part){
    part.replaceChildren();
    const qtr=kind==='quarter';
    for(let i=1;i<=(qtr?4:12);i++)part.add(new Option(qtr?`第${'一二三四'[i-1]}季度`:i+' 月',qtr?'Q'+i:two(i)));
    part.value=key.slice(5);
    part.onchange=changePeriod;
   }
   const {from,to}=bounds(key);
   $('#ledger-span').textContent=`${from} 至 ${to}`;
  }
  if(list)list.onclick=()=>{if(discard())recordList(records)};
  if($('#new-project'))$('#new-project').onclick=()=>{if(discard()){key='';editor()}};
 }
 function editor(message='',focus=''){
  const record=recordFor(key),previous=latest(record),project=kind==='project';
  const records=book.records.filter(r=>r.kind===kind).sort((a,b)=>latest(b).from.localeCompare(latest(a).from));
  const count=Object.keys(previous?.values||{}).length;
  frame('企业台账',`
   <div class="ledger-bar">${companyPicker}
    <button class="textlink" id="add-company">＋ 新增企业</button>
    <button class="textlink" id="manage-company">管理企业</button>
   </div>
   <div class="ledger-tabs" role="group" aria-label="台账类型">${Object.entries(kinds).map(([id,name])=>
    `<button aria-pressed="${kind===id}" data-book-kind="${id}">${name}</button>`).join('')}</div>
   ${periodControls(records)}
   <form id="ledger-form" autocomplete="off">
    ${project?`<div class="project-meta">
     <label class="ledger-input">项目名称<input required maxlength="80" id="project-name" placeholder="输入项目名称"></label>
     <label class="ledger-input">起始日<input required type="date" id="project-from"></label>
     <label class="ledger-input">截止日<input required type="date" id="project-to"></label>
    </div>`:''}
    <div class="ledger-grid ledger-head"><span>指标与口径 · 已录 ${count}/${metrics[kind].length}</span><span>数值</span><span>来源凭证名称或编号</span></div>
    ${metrics[kind].map(([id,label,basis,proof,unit])=>`
     <div class="ledger-grid ledger-row${focus===id?' ledger-focus':''}">
      <label for="v-${id}"><strong>${label}</strong><small>${basis}</small></label>
      <div class="ledger-value"><input id="v-${id}" aria-label="${label}（${unit}）" ${unit==='日期'?'type="date"':`inputmode="${unit==='人'?'numeric':'decimal'}" maxlength="18" placeholder="未录入"`}>
       ${unit==='日期'?'':`<span>${unit}</span>`}</div>
      <input id="s-${id}" aria-label="${label}来源凭证" placeholder="如：${proof}" maxlength="140">
     </div>`).join('')}
    <p class="hint">只填有凭证的项目，留空表示缺数据，0 表示确认为零。${previous?'清空数值和凭证可撤销该项，原版本仍保留。':''}</p>
    ${previous?`<label class="ledger-input" id="reason-label" hidden>更正原因<input id="ledger-reason" maxlength="140" placeholder="请说明为何修改或撤销原记录"></label>`:''}
    <p id="ledger-message" role="status" class="ledger-success">${message}</p>
    <div class="actions">
     <button class="primary" id="save-ledger">保存记录</button>
     <button class="secondary" type="button" id="back-calendar">返回日历</button>
     ${previous?`<button type="button" class="textlink" id="ledger-history">历史版本 (${record.versions.length})</button>`:''}
     ${project&&previous?'<button type="button" class="textlink" id="ledger-calc">试算第四批</button>':''}
    </div>
   </form>
   <div class="ledger-foot">${icon('shield')}<span>${persistent()?'已授权本机保存，可在「管理企业」中删除':'仅本次使用，刷新后丢失。可在「管理企业」中开启本机保存'} · 不上传</span></div>`);
  selectCompany();
  $('#add-company').onclick=()=>{if(discard()){pending=null;companyForm(false)}};
  $('#manage-company').onclick=()=>{if(discard())companyForm(true)};
  for(const b of $$('[data-book-kind]'))b.onclick=()=>{
   if(kind===b.dataset.bookKind||!discard())return;
   kind=b.dataset.bookKind;
   key=kind==='project'?book.records.find(r=>r.kind==='project')?.key||'':defaultKey(kind);
   editor();
  };
  bindPeriod(records);
  if(previous){
   if(project)for(const field of ['name','from','to'])$('#project-'+field).value=previous[field];
   for(const [id] of metrics[kind]){
    const entry=previous.values[id];
    if(entry){
     $('#v-'+id).value=entry.value;
     $('#s-'+id).value=entry.proof;
    }
   }
   $('#ledger-history').onclick=()=>{if(discard())historyView(record)};
   if(project)$('#ledger-calc').onclick=()=>{
    if(discard())calc({key,name:previous.name,version:record.versions.length,values:previous.values});
   };
  }
  $('#back-calendar').onclick=()=>{
   if(discard()){panel.close();$('#calendar').scrollIntoView()}
  };
  $('#ledger-form').oninput=e=>{
   dirty=true;
   $('#ledger-message').textContent='';
   if(previous&&e.target.id!=='ledger-reason')$('#reason-label').hidden=false;
  };
  $('#ledger-form').onsubmit=e=>{e.preventDefault();saveRecord(record)};
  if(focus)$('#v-'+focus).focus();
 }
 function saveRecord(record){
  const previous=latest(record),project=kind==='project';
  const period=project?{
   name:$('#project-name').value.trim(),from:$('#project-from').value,to:$('#project-to').value
  }:bounds(key);
  if(project){
   if(!period.name)return error('请填写项目名称。',$('#project-name'));
   if(period.from>period.to)return error('截止日不能早于起始日。',$('#project-to'));
   if(book.records.some(r=>r.kind==='project'&&r.key!==key&&latest(r).name===period.name))
    return error('已有同名项目，请从已录项目中选择，或使用其他名称。',$('#project-name'));
  }
  const values={};
  for(const [id,label,basis,,unit] of metrics[kind]){
   const input=$('#v-'+id),source=$('#s-'+id),proof=source.value.trim();
   let value=input.value.trim();
   if(!value&&!proof)continue;
   if(!value)return error(`请填写${label}，或同时清空来源凭证。`,input);
   if(unit==='人'){
    if(!/^\d{1,9}$/.test(value))return error(`${label}须为非负整数，最多 9 位。`,input);
    value=String(+value);
   }else if(unit==='元'){
    if(!/^-?\d{1,13}(\.\d{1,2})?$/.test(value)||id!=='profit'&&value.startsWith('-'))
     return error(`${label}须填写${id==='profit'?'':'非负'}金额，整数最多 13 位，最多两位小数。`,input);
    const [whole,fraction='']=value.replace('-','').split('.');
    value=(value.startsWith('-')&&Number(value)!==0?'-':'')+Number(whole)+'.'+fraction.padEnd(2,'0');
   }else if(value<period.from||value>period.to)return error('验收日期须在项目起止期间内。',input);
   if(!proof)return error(`请填写${label}的来源凭证名称或编号。`,source);
   values[id]={value,proof,unit,basis};
  }
  if(!previous&&!Object.keys(values).length)return error('请至少填写一项指标及其来源凭证。');
  const reason=$('#ledger-reason')?.value.trim()||'';
  if(previous){
   const periodChanged=Object.keys(period).some(k=>period[k]!==previous[k]);
   if(!periodChanged&&JSON.stringify(values)===JSON.stringify(previous.values))return error('记录没有变化。');
   const corrected=periodChanged||Object.keys(previous.values).some(id=>JSON.stringify(values[id])!==JSON.stringify(previous.values[id]));
   if(corrected&&!reason){
    $('#reason-label').hidden=false;
    return error('修改或撤销原记录时请填写更正原因。',$('#ledger-reason'));
   }
  }
  const snapshot={...period,values,reason:reason||(previous?'补充指标':'首次录入'),at:Date.now()};
  const next={kind,key:key||'project:'+crypto.randomUUID(),versions:[...(record?.versions||[]),snapshot]};
  const problem=commit({...book,records:[next,...book.records.filter(r=>r.key!==next.key)]},persistent());
  if(problem)return error(problem);
  key=next.key;
  drawPlan();
  editor(`已保存第 ${next.versions.length} 版 · ${persistent()?'保存在本机':'仅本次有效'}`);
  $('#ledger-message').scrollIntoView({block:'nearest'});
 }
 function recordList(records){
  frame(kinds[kind]+'台账',`<div class="ledger-bar"><strong>${esc(book.name)} · ${records.length} 条记录</strong>
   <button class="textlink" id="list-back">返回录入</button></div>
   <p class="hint">各期间只显示最新版本，点「查看」可核对凭证和更正记录。</p>
   ${records.map((record,i)=>{
    const v=latest(record);
    return `<section class="ledger-version">
     <div class="ledger-bar"><strong>${esc(v.name||periodLabel(record.key))} · 第 ${record.versions.length} 版</strong>
     <button class="textlink" data-open-row="${i}">查看 ${icon('right')}</button></div>
     <p class="hint">${esc(v.from)} 至 ${esc(v.to)}</p>
     <div class="ledger-columns">${metrics[kind].map(([id,label])=>
      `<div><small>${label}</small>${v.values[id]?`<strong>${esc(formatted(v.values[id]))}</strong>`:'未录入'}</div>`).join('')}</div>
    </section>`;
   }).join('')}`);
  $('#list-back').onclick=()=>editor();
  for(const b of $$('[data-open-row]'))b.onclick=()=>{key=records[+b.dataset.openRow].key;editor()};
 }
 function historyView(record){
  frame('历史版本',`<div class="ledger-bar"><strong>${esc(book.name)} · ${kinds[kind]}台账</strong>
   <button class="textlink" id="history-back">返回记录</button></div>
   ${record.versions.map((v,i)=>`<section class="ledger-version">
    <h3>第 ${i+1} 版 · ${esc(v.name||periodLabel(key))}</h3>
    <p>${esc(v.from)} 至 ${esc(v.to)} · ${esc(v.reason)}</p>
    <p class="hint">${chinaTime(v.at).slice(0,19).replace('T',' ')}（北京时间）</p>
    ${metrics[kind].map(([id,label])=>{
     const entry=v.values[id];
     return `<div class="ledger-grid ledger-row"><span>${label}<small>${entry?esc(entry.basis):''}</small></span>
      <strong>${entry?esc(formatted(entry)):'未录入'}</strong><span>${entry?esc(entry.proof):'—'}</span></div>`;
    }).join('')}</section>`).reverse().join('')}`);
  $('#history-back').onclick=()=>editor();
 }
 for(const button of $$('[data-ledger]'))button.onclick=()=>open();
 $('#plan-ledger').addEventListener('click',e=>{if(e.target.closest('[data-ledger]'))open()});
 return {open,renderPlan,setPrep,get company(){return book},persistent};
})();
