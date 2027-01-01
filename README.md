# 秦策 · 西安企业政策顾问

**[打开秦策](https://business-unit-for-enterprise-service.github.io/qince-web/)** · [西安政策动态数据源](https://github.com/Business-Unit-for-Enterprise-Service/shaanxi-policy-monitor/tree/xian-data/site) · [解读依据](https://github.com/Business-Unit-for-Enterprise-Service/shaanxi-policy-monitor/blob/main/showcase/qince/SOURCES.md)

首页按发布日期展示西安政府网站的政策动态。按来源和类型筛选，点击标题直达原文，点击采集时间查看各栏目的更新情况。申报与征集是文件类型，不代表仍在受理。

[政策日历](https://business-unit-for-enterprise-service.github.io/qince-web/#calendar)可按批次查看数据期间、材料、企业提交和部门办理节点。切换数字化改造第四至第六批可核对往期要求；中国专利奖展示西安高新区属地渠道。相同企业同年度的财务报告可以跨批次复用，信用报告等按批次单独准备。

[企业台账](https://business-unit-for-enterprise-service.github.io/qince-web/?ledger=1)可分企业录入年度、季度、月度和项目数据。金额以元录入，每个指标填写凭证名称或编号。在「已录期间」对照不同期间的记录，在「历史版本」查看更正原因和原值。项目记录可带入数字化改造第四批往期试算，金额换算为万元，缺项不会用示例填补。

台账初始为空，经营数据由使用者填写。默认刷新后丢失；每家企业可单独选择本机保存，企业切换时备料勾选也随之切换。访客清单独立保留。数据不上传、不跨设备同步，同一浏览器的使用者可以查看已保存的数据。可在「管理企业」取消本机保存或删除企业及其历史版本。清除站点数据会清空本机记录。

[季度补贴示例](https://business-unit-for-enterprise-service.github.io/qince-web/?plan=quarter#calendar)使用虚构规则：用上年度营收判断资格、上季度实付额测算，允许次季补报。补报不改变原批次取数期间。该例不对应真实申报项目。

搜索同时覆盖动态和政策解读。六项解读支持收藏和智能匹配，选择「智能匹配 → 查看制造业示例 → 试算往期补助」可查看示例。企业信息仅在本机使用，示例企业和金额为虚构数据。

![秦策首页](preview.png)

产品需求：[问问秦策 · 企业政策对话顾问](requirements/policy-advisor.md)（待评审，尚未开发）。

## 维护网页

网页先显示内置快照或本机保存的较新版本。在线打开时，`news.js` 会读取采集仓库 `xian-data` 分支上由 GitHub Actions 更新的 `site/latest.json`。`feed.js` 检查栏目、官方原文地址、发布日期及数量，仅保留展示所需字段。网络异常、数据过旧、收录量异常减少或所有栏目均未更新时，沿用上次有效版本。动态和解读分别计数，同一文件可同时有原文和解读。

更新内置快照时，用 Node.js 运行 `node snapshot.js <下载的latest.json路径>`。日常在线更新无需重新打包。解读维护在 `records.json` 中。

`planner.js` 单独维护有原文依据的日历条目和季度示例。新增批次前对照该批通知确认数据期间、线下与线上报送、补正及拨付要求。每日动态不会自动生成申报日历。

`ledger.js` 按当前企业、指标和指定期间查询最新记录。年度和自然季度的对应关系由 `planner.js` 声明。缺失不等于零，已填报不等于已核验。台账不会把其他期间、其他项目或其他企业的值当作所需数据。

修改后在仓库根目录用 Python 3.11+ 运行 `python build.py`。安装 Python Playwright 与 Chromium 后可运行 `python checkpage.py` 检查交互、数据更新和离线回退并更新预览图；运行 `python checkledger.py` 检查台账、期间匹配、企业隔离、存储授权及项目试算。将源码和生成的 `docs/index.html` 一并提交到 main，GitHub Pages 从 docs 目录发布。
