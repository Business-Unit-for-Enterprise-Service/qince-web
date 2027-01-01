// Dates and evidence belong to individual notices, not every record in a category.
const digitalBatches={
 6:{article:'2122615631776862209',name:'第六批',credit:'11 月 1 日',paper:'11 月 27 日',online:'11 月 27 日',refer:'12 月 2 日',amend:'12 月 8 日',finish:'申报时已完成改造并自评达到二级及以上'},
 5:{article:'2113181218544603138',name:'第五批',credit:'10 月 1 日',paper:'10 月 30 日',online:'11 月 3 日',refer:'11 月 3 日',amend:'11 月 10 日',finish:'10 月 25 日前完成改造并自评达到二级及以上'},
 4:{article:'2098358849019383809',name:'第四批',credit:'9 月 1 日',paper:'9 月 25 日',online:'9 月 25 日',refer:'9 月 28 日',amend:'10 月 8 日',finish:'9 月 15 日前完成改造并自评达到二级及以上'}
};
const patentURL='https://xdz.xa.gov.cn/xwzx/tzgg/2138536101599588353.html';
const patentCityURL='https://scjg.xa.gov.cn/xwzx/tzgg/2137441251440009217.html';
const batchForArticle=new Map(Object.entries(digitalBatches).map(([n,d])=>[d.article+'.html',n]));
function planForArticle(url){
 const number=url.split('/').pop(),batch=batchForArticle.get(number);
 if(batch)return {plan:'digital',batch};
 if(url===patentURL)return {plan:'patent'};
}
const periodSelect=$('#period'),late=$('#late');
const prepKey='qince:xian:prep:1';
let planName,plan,prepared=new Set(),ephemeral=false;
try{
 const items=JSON.parse(localStorage.getItem(prepKey)||'[]');
 if(Array.isArray(items))prepared=new Set(items.filter(k=>typeof k==='string'));
}catch{ephemeral=true}
function digitalPlan(n){
 const d=digitalBatches[n],prefix=`digital-2026-${n}`;
 return {
  name:`数字化改造补助 · 2026 年${d.name}`,status:'往期 · 已截止',
  needs:[{period:'2025',metric:'revenue',optional:true}],
  links:link(`https://www.xa.gov.cn/gk/czzj/zxzjgl/${d.article}.html`,'市工信局原文'),
  steps:[
   ['企业划型','2025 年度','上年度营收，或按从业人数判断'],
   ['财务报告','2024、2025 年','两年财务审计报告或财务报告'],
   ['企业线下提交',d.paper+'前',d.paper===d.online?'线上填报同日截止':`线上填报：${d.online}前`],
   ['资金拨付','公示无异议后','通过审核后按政策奖补，未列到账日']
  ],
  note:`${d.finish}。${d.refer}前由主管部门推荐，${d.amend}前仅按反馈补正。`,
  materials:[
   ['digital-report-2024','2024 年财务审计报告或财务报告'],
   ['digital-report-2025','2025 年财务审计报告或财务报告'],
   [prefix+'-credit',`信用中国报告（2026 年 ${d.credit}以后查询）`],
   [prefix+'-contract','项目合同、不含税发票及付款凭证'],
   [prefix+'-assessment','评测验收申请书、数字化水平自评佐证及项目自验收报告'],
   [prefix+'-commit','营业执照、申报资料真实性承诺书']
  ]
 };
}
const quarterNames=['一','二','三','四'];
const quarterLabel=i=>`${Math.floor(i/4)} 年第${quarterNames[i%4]}季度`;
const quarterSpan=i=>`${Math.floor(i/4)} 年 ${1+3*(i%4)}–${3+3*(i%4)} 月`;
function quarterPlan(index){
 const year=Math.floor(index/4)-1,prev=index-1,submit=index+Number(late.checked);
 return {
  name:`季度补贴示例 · ${quarterLabel(index)}`,status:'虚构规则',links:'',
  needs:[{period:String(year),metric:'revenue'},{period:`${Math.floor(prev/4)}-Q${prev%4+1}`,metric:'paid'}],
  steps:[
   ['资格判断',`${year} 年度`,'上年度营业收入 · 1–12 月'],
   ['补贴测算',quarterSpan(prev),'上一自然季度实付金额'],
   [late.checked?'次季补报':'当季申报',quarterSpan(submit),late.checked?'沿用原申报批次的取数期间':'按所选季度提交材料'],
   ['资金发放','按季拨付','实际到账日另行通知']
  ],
  note:'仅演示按季申报和次季补报。实际政策是否允许补报、按什么周期申报，须另查通知。',
  materials:[
   [`example-sales-${year}`,`${year} 年 1–12 月营业收入明细`],
   [`example-pay-${prev}`,`${quarterSpan(prev)}实付费用台账`],
   [`example-proof-${prev}`,`${quarterSpan(prev)}发票和付款凭证`],
   [`example-form-${index}`,`${quarterLabel(index)}申报表`],
   ...(late.checked?[[`example-late-${index}`,'原批次补报说明']]:[])
  ]
 };
}
function patentPlan(){
 const ended=Date.now()>=Date.parse('2027-01-22T17:00:00+08:00');
 return {
  name:'第二十七届中国专利奖 · 西安高新区',status:ended?'已过报送时间':'高新区报送',
  links:link(patentURL,'高新区原文')+link(patentCityURL,'市局原文'),
  steps:[
   ['单位内部公示','不少于 5 个工作日','无异议后按属地要求报送'],
   ['高新区报送','1 月 22 日 17:00 前','2027 年 · 北京时间'],
   ['部门推荐','2027 年 1 月 25 日前','辖区部门向市局集中报送'],
   ['后续安排','等候评审结果','推荐通知未列资金发放安排']
  ],
  note:'仅适用于西安高新区属地渠道。纸质及电子材料交高新区分局知识产权管理科，部门推荐时间不是企业截止时间。',
  materials:[
   ['patent27-application','参评申报书、专利文本和佐证附件'],
   ['patent27-proof','参评声明、公示证明和项目简介'],
   ['patent27-opinion','征求意见表与相关考察材料'],
   ['patent27-copy','核对纸质件、电子文件及扫描件要求']
  ]
 };
}
const chosenBatch={digital:'6',quarter:String(2027*4),patent:'27'};
function selectPlan(name,batch){
 planName=name;
 if(batch)chosenBatch[name]=batch;
 for(const b of $$('.plan-switch button'))b.setAttribute('aria-pressed',b.dataset.plan===name);
 periodSelect.replaceChildren();
 if(name==='quarter'){
  const today=new Date(Date.now()+8*3600000);
  const first=Math.min(2026,today.getUTCFullYear()-1),last=Math.max(2027,today.getUTCFullYear()+1);
  for(let i=first*4;i<(last+1)*4;i++)periodSelect.add(new Option(quarterLabel(i),i));
 }else if(name==='digital'){
  for(const n of [6,5,4])periodSelect.add(new Option(`2026 年${digitalBatches[n].name}`,n));
 }else periodSelect.add(new Option('第二十七届','27'));
 periodSelect.value=chosenBatch[name];
 periodSelect.disabled=name==='patent';
 $('#late-field').hidden=name!=='quarter';
 drawPlan();
}
function drawPlan(){
 const batch=periodSelect.value;
 chosenBatch[planName]=batch;
 plan=planName==='digital'?digitalPlan(batch):planName==='quarter'?quarterPlan(+batch):patentPlan();
 $('#plan-status').textContent=plan.status;
 $('#plan-links').innerHTML=plan.links;
 $('#timeline').innerHTML=plan.steps.map(([label,date,desc])=>`<li><span>${label}</span><strong>${date}</strong><small>${desc}</small></li>`).join('');
 $('#plan-note').textContent=plan.note;
 ledger.renderPlan(plan.needs||[]);
 updatePrep();
}
const activePrep=()=>ledger.company?new Set(ledger.company.prep):prepared;
function updatePrep(){
 const current=activePrep();
 const count=plan.materials.filter(([id])=>current.has(id)).length,total=plan.materials.length;
 $('#prep-meter').max=total;$('#prep-meter').value=count;
 $('#prep-count').textContent=`已备 ${count} / ${total} 项`;
 const s=$('#prep-summary');
 const temporary=ledger.company?!ledger.persistent():ephemeral;
 if(s)s.textContent=`${ledger.company?.name||'访客'} · 已备 ${count} / ${total} 项 · ${temporary?'勾选仅本次有效':'仅在本机保存勾选状态'}`;
}
periodSelect.onchange=late.onchange=drawPlan;
$('#open-prep').onclick=()=>{
 show('政策日历　/　备料清单',plan.name,`
 <p id="prep-summary" role="status"></p>
 <div class="prep-list">${plan.materials.map(([id,label])=>
  `<label><input type="checkbox" value="${id}" ${activePrep().has(id)?'checked':''}><span>${label}</span></label>`
 ).join('')}</div>
 <p class="hint">${planName==='quarter'?'示例仅用于理解取数期间，不代表实际发布的补贴。':'本清单列出重点材料，完整要求及格式请查原文和附件。'}
 ${planName==='digital'?'同年度的财务报告可跨批次复用，其余材料按批次勾选。':''}</p>
 <div class="links">${plan.links}</div>
 <div class="actions"><button class="primary" id="prep-done">返回日历</button>
 ${planName==='digital'&&periodSelect.value==='4'?'<button class="secondary" data-calc>试算第四批补助</button>':''}</div>`);
 updatePrep();
 $('#prep-done').onclick=()=>panel.close();
 $('.prep-list').onchange=e=>{
  const {value,checked}=e.target;
  const current=activePrep();
  checked?current.add(value):current.delete(value);
  if(ledger.company){
   const problem=ledger.setPrep(current);
   if(problem){e.target.checked=!checked;$('#prep-summary').textContent=problem;return}
  }else{
   try{localStorage.setItem(prepKey,JSON.stringify([...prepared]));ephemeral=false}catch{ephemeral=true}
  }
  updatePrep();
 };
};
const initialPlan=new URLSearchParams(location.search).get('plan');
selectPlan(['quarter','patent'].includes(initialPlan)?initialPlan:'digital');
if(new URLSearchParams(location.search).get('ledger')==='1')ledger.open();
