from copy import deepcopy
from datetime import datetime,timedelta
from playwright.sync_api import sync_playwright,expect as check
from build import folder,root,feed
errors=[]
document=folder/'index.html'
assert not any(word in document.read_text(encoding='utf-8') for word in ('体验版','人工复核','人工审核','人工待复核','review_status'))
with sync_playwright() as p:
    browser=p.chromium.launch()
    for width in [1440,390,320,768,1024,1280,1920]:
        page=browser.new_page(viewport={'width':width,'height':970 if width>900 else 850},reduced_motion='reduce')
        page.set_default_timeout(2200)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(document.as_uri())
        loc=page.locator
        def click(css): loc(css).first.click()
        def count():return loc('article').count()
        assert count()==6 and loc('#total').inner_text()==f"{len(feed['policies'])} 条"
        assert loc('#updates a').first.get_attribute('href')==feed['policies'][0]['url']
        assert page.evaluate('document.body.scrollWidth<=innerWidth'),width
        if width==1440:page.screenshot(path=str(root/'preview.png'))
        if width in (390,768):page.screenshot(path=str(root/f'view{width}.png'))
        if width not in (1440,390,320):
            page.close()
            continue
        click('#coverage')
        assert loc('.columns a').count()==feed['counts']['sources']
        assert loc('#panel').evaluate('(e)=>e.scrollWidth<=e.clientWidth')
        click('#close')
        click('#next')
        assert loc('#updates a').first.get_attribute('href')==feed['policies'][6]['url']
        loc('#jump').select_option(index=loc('#jump option').count()-1)
        assert loc('#updates a').last.get_attribute('href')==feed['policies'][-1]['url']
        assert loc('#next').is_disabled()
        loc('#kind').select_option('repeal')
        assert all('废止' in t for t in loc('#updates strong').all_text_contents())
        loc('#source').select_option('西安市商务局')
        assert loc('#news-empty').is_visible()
        loc('#q').fill('现代商贸流通体系试点城市')
        click('#find button')
        assert loc('#updates a').count()==2 and loc('#guides').is_hidden()
        assert len(set(loc('#updates time').all_text_contents()))==2
        click('#search-summary button')
        click('footer [data-about]')
        assert '政策动态' in loc('#content').inner_text()
        click('#close')
        click('.tools [data-match]')
        click('[data-result]')
        assert '请补选' in loc('#need').inner_text()
        click('[data-sample]')
        assert '已结束' in loc('#content').inner_text()
        click('button[data-from]')
        assert '10 月 8 日' in loc('#content').inner_text()
        click('[data-back]')
        click('#content [data-calc]')
        expect=lambda text: text in loc('#estimate').inner_text()
        assert expect('40 万元') and '虚构算例' in loc('#content').inner_text()
        if width in (390,1440):page.screenshot(path=str(root/f'example{width}.png'))
        loc('#level').select_option('30')
        assert expect('30 万元')
        loc('#invoice').fill('20')
        assert expect('10 万元')
        loc('#invoice').fill('')
        assert expect('完整')
        loc('#invoice').fill('0')
        assert expect('0 万元')
        loc('#level').select_option('')
        assert expect('待确认')
        click('#close')
        click('.tools [data-match]')
        click('[data-group="0"][data-n="2"]')
        click('[data-result]')
        assert '注册地' in loc('#content').inner_text()
        assert loc('#content [data-calc]').count()==0
        click('#content [data-match]')
        click('[data-group="1"][data-n="2"]')
        click('[data-group="2"][data-n="1"]')
        click('[data-result]')
        assert '负面清单' in loc('#content').inner_text()
        page.keyboard.press('Escape')
        loc('#q').fill('数字化改造')
        click('#find button')
        assert count()==1 and loc('#updates a').count()>0
        click('.bookmark')
        page.reload()
        click('[data-saved]')
        assert count()==1 and loc('#news').is_hidden()
        click('.bookmark')
        assert count()==0
        click('.blank [data-reset]')
        click('[data-cat="税收优惠"]')
        assert count()==2
        loc('#area').select_option('陕西省')
        assert count()==0
        click('.blank [data-reset]')
        click('#list')
        assert page.evaluate('document.body.scrollWidth<=innerWidth'),width
        for i in range(6):
            loc('article h3 button').nth(i).click()
            assert loc('.links a').count()>=1 and '官方依据' in loc('#content').inner_text()
            assert loc('#panel').evaluate('(e)=>e.scrollWidth<=e.clientWidth')
            click('#close')
        print('OK',width)
        page.close()
    # Serve the built page with a controlled feed to check refresh and recovery.
    page=browser.new_page()
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('https://qince.test/',lambda route:route.fulfill(path=document,content_type='text/html; charset=utf-8'))
    page.route('**/site/latest.json',lambda route:route.fulfill(json=response,headers={'Access-Control-Allow-Origin':'*'}) if response else route.abort())
    instant=datetime.fromisoformat(feed['generated_at'])
    page.clock.set_fixed_time(instant+timedelta(hours=1))
    response=deepcopy(feed)
    response['generated_at']=(instant+timedelta(minutes=1)).isoformat()
    response['policies'].insert(0,dict(response['policies'][0],id='a'*20,title='更新测试 <b>标题</b>',
        url=response['policies'][0]['url'].rsplit('/',1)[0]+'/1234567890123456789.html',review_status='internal'))
    response['counts']['total']+=1
    page.goto('https://qince.test/')
    check(page.locator('#total')).to_have_text(f"{len(feed['policies'])+1} 条")
    check(page.locator('#updates strong').first).to_have_text('更新测试 <b>标题</b>')
    assert 'internal' not in page.evaluate('localStorage.getItem(feedKey)')
    bad=deepcopy(response)
    bad['generated_at']=(instant+timedelta(minutes=2)).isoformat()
    bad['policies'][0]['url']='https://invalid.example/1234567890123456789.html'
    down=deepcopy(bad)
    down['policies']=[]
    down['counts']['total']=0
    for response in (bad,down,feed,None):
        page.reload()
        check(page.locator('#coverage')).to_contain_text('已保存数据')
        check(page.locator('#updates strong').first).to_have_text('更新测试 <b>标题</b>')
        assert page.locator('#updates a').first.get_attribute('href').endswith('/1234567890123456789.html')
    print('OK refresh and offline cache')
    browser.close()
assert not errors,errors
