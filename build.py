import json
from pathlib import Path
from skyline import skyline
root=Path(__file__).resolve().parent
folder=root/'docs'
folder.mkdir(parents=True,exist_ok=True)
get=lambda f:(root/f).read_text(encoding='utf-8')
ps=json.loads(get('records.json'))
feed=json.loads(get('snapshot.json'))
assert feed['counts']['total']==len(feed['policies'])>0
assert len(set(p['id'] for p in ps))==len(ps)
for p in ps:
    assert p['url'].startswith('https://') and 'gov.cn/' in p['url']
text=get('page.html')
def embedded(obj):
    return json.dumps(obj,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
for key,val in [('style','\n'.join(get(f) for f in ['design.css','planner.css','ledger.css'])),('scene',skyline()),
                ('feed',get('feed.js')),('script',get('app.js')),('ledger',get('ledger.js')),('planner',get('planner.js')),
                ('news',get('news.js')),('records',embedded(ps)),('snapshot',embedded(feed))]:
    text=text.replace('%%%'+key+'%%%',val)
(folder/'index.html').write_text(text,encoding='utf-8')
print('guides:',len(ps),'news:',len(feed['policies']),'characters:',len(text))
