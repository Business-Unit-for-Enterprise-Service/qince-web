"""Exercise the built ledger with isolated browser data, without calling live services."""
from datetime import datetime
from playwright.sync_api import sync_playwright
from build import folder

document=folder/'index.html'
errors=[]
url='https://qince.test/?plan=quarter'
keys="Object.keys(localStorage).filter(k=>k.startsWith('qince:xian:ledger:'))"

def run(browser,width):
    page=browser.new_page(viewport={'width':width,'height':850},reduced_motion='reduce')
    page.set_default_timeout(2500)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('https://qince.test/**',lambda route:route.fulfill(path=document,content_type='text/html; charset=utf-8'))
    page.route('**/site/latest.json',lambda route:route.abort())
    page.clock.set_fixed_time(datetime.fromisoformat('2027-01-01T09:00:00+08:00'))
    page.goto(url)
    loc=page.locator
    click=page.click
    fill=page.fill
    choose=page.select_option
    def fits():
        assert page.evaluate('document.body.scrollWidth<=innerWidth && (!panel.open || panel.scrollWidth<=panel.clientWidth)'),width
    def enter(metric,value,proof):
        fill('#v-'+metric,value)
        fill('#s-'+metric,proof)
    def save():
        click('#save-ledger')
        assert '已保存第' in loc('#ledger-message').inner_text(),loc('#ledger-message').inner_text()
    def reject(text):
        click('#save-ledger')
        assert text in loc('#ledger-message').inner_text()
    def prep():
        click('#open-prep')
        loc('.prep-list input').first.check()
        click('#prep-done')
    def approve():
        page.once('dialog',lambda d:d.accept())
    # Visitor progress is not attributed to the first company.
    prep()
    click('#late')
    click('[data-need="1"]')
    fits()
    assert not loc('#ledger-keep').is_checked()
    name='测试企业甲 <em>文本</em>'
    fill('#ledger-name',name)
    click('#company-save')
    fits()
    assert loc('#ledger-year').input_value()=='2026' and loc('#ledger-part').input_value()=='Q4'
    assert '0 / 5' in loc('#prep-count').inner_text()
    assert loc('#plan-ledger em').count()==0
    # A year-earlier quarter cannot satisfy the active request.
    choose('#ledger-year','2025')
    enter('paid','9360.25','上年同期')
    save()
    click('#back-calendar')
    assert loc('.missing').count()==2
    assert '2026 年第四季度' in loc('.ledger-needs').inner_text()
    assert '发票及付款凭证' in loc('.ledger-needs').inner_text()
    click('[data-need="1"]')
    assert not loc('#v-paid').input_value()
    enter('paid','1.123','付款回单')
    reject('两位小数')
    enter('paid','-12','付款回单')
    reject('非负')
    enter('paid','0','')
    reject('来源凭证')
    fill('#s-paid','银行对账单')
    save()
    click('#back-calendar')
    assert loc('#late').is_checked() and loc('.missing').count()==1
    assert '0.00 元' not in loc('#plan-ledger').inner_text()
    click('#toggle-values')
    assert '0.00 元' in loc('#plan-ledger').inner_text()
    assert not page.evaluate(keys)
    click('[data-need="1"]')
    click('#ledger-saved')
    fits()
    assert loc('.ledger-version').count()==2 and '9,360.25 元' in loc('#ledger').inner_text()
    click('[data-open-row="1"]')
    assert loc('#ledger-year').input_value()=='2025' and loc('#v-paid').input_value()=='9360.25'
    click('#back-calendar')
    click('[data-need="0"]')
    enter('revenue','123456.78','<b>年度利润表</b>')
    enter('profit','-100.09','利润表')
    save()
    fill('#v-revenue','188800')
    reject('更正原因')
    fill('#ledger-reason','年报调整')
    save()
    click('#ledger-history')
    fits()
    history=loc('#ledger').inner_text()
    assert all(t in history for t in ['年报调整','-100.09 元','123,456.78 元','188,800.00 元','<b>年度利润表</b>'])
    click('#history-back')
    click('#back-calendar')
    assert not loc('.missing').count()
    choose('#period',label='2027 年第二季度')
    assert loc('.missing').count()==1 and '188,800.00 元' in loc('#plan-ledger').inner_text()
    assert '2027 年第一季度' in loc('.ledger-needs').inner_text()
    fits()
    prep()
    click('#plan-ledger [data-ledger]')
    click('[data-book-kind=month]')
    choose('#ledger-year','2024')
    choose('#ledger-part','02')
    assert '2024-02-29' in loc('#ledger-span').inner_text()
    enter('staff','2.5','人员名册')
    reject('非负整数')
    fill('#v-staff','3')
    save()
    click('[data-book-kind=project]')
    fits()
    fill('#project-name','设备测试项目')
    fill('#project-from','2026-01-01')
    fill('#project-to','2026-09-15')
    enter('contract','1200000','合同')
    enter('invoice','1000000','发票')
    enter('accepted','2026-09-16','验收报告')
    reject('起止期间')
    fill('#v-accepted','2026-09-15')
    save()
    click('#ledger-calc')
    assert '请完整' in loc('#estimate').inner_text() and not loc('#payment').input_value()
    assert '虚构算例' not in loc('#content').inner_text()
    click('#content .actions button:first-child')
    enter('payment','600000.02','回单')
    save()
    click('#ledger-calc')
    assert '待确认' in loc('#estimate').inner_text()
    choose('#level','50')
    assert '30.000001 万元' in loc('#estimate').inner_text()
    click('#content .actions button:first-child')
    assert not page.evaluate(keys)
    click('#manage-company')
    page.check('#ledger-keep')
    click('#company-save')
    assert len(page.evaluate(keys))==1
    click('#add-company')
    fill('#ledger-name','测试企业乙')
    click('#company-save')
    assert loc('#v-revenue').input_value()=='' and loc('#ledger-history').count()==0
    assert '0 / 5' in loc('#prep-count').inner_text() and loc('.missing').count()==2
    click('[data-book-kind=project]')
    assert loc('#project-name').input_value()==''
    choose('#ledger-company',label=name)
    click('[data-book-kind=year]')
    assert '1 / 5' in loc('#prep-count').inner_text() and loc('#v-revenue').input_value()=='188800.00'
    assert len(page.evaluate(keys))==1
    page.reload()
    assert name in loc('.ledger-owner').text_content()
    assert '1 / 4' in loc('#prep-count').inner_text()
    click('[data-need="1"]')
    assert loc('#v-paid').input_value()=='0.00' and loc('#ledger-company option').count()==2
    enter('paid','','')
    fill('#ledger-reason','撤销误录')
    save()
    assert loc('.missing').count()==1
    click('#manage-company')
    fill('#ledger-name','企业甲改名')
    click('#company-save')
    assert '企业甲改名' in loc('.ledger-owner').text_content()
    click('#manage-company')
    approve()
    click('#delete-company')
    assert not page.evaluate(keys)
    page.reload()
    assert loc('.missing').count()==2 and '1 / 4' in loc('#prep-count').inner_text()
    page.close()
    print('OK periods, versions, calculator, storage and companies:',width)

def storage_failure(browser):
    page=browser.new_page()
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new Error('disabled')}})")
    page.goto(document.as_uri()+'?ledger=1')
    page.fill('#ledger-name','临时企业')
    page.check('#ledger-keep')
    page.click('#company-save')
    assert '操作未生效' in page.inner_text('#ledger-message')
    page.uncheck('#ledger-keep')
    page.click('#company-save')
    page.fill('#v-tax','0')
    page.fill('#s-tax','税票')
    page.click('#save-ledger')
    assert '仅本次有效' in page.inner_text('#ledger-message')
    page.reload()
    assert page.is_visible('#ledger-name') and not page.input_value('#ledger-name')
    page.close()
    print('OK disabled storage and direct link')

if __name__=='__main__':
    with sync_playwright() as p:
        browser=p.chromium.launch()
        for width in (1360,390,320):
            run(browser,width)
        storage_failure(browser)
        browser.close()
    assert not errors,errors
