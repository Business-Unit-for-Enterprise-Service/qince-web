# 秦策 · 西安企业政策顾问

**[打开体验版](https://business-unit-for-enterprise-service.github.io/qince-web/)** · [政策出处与核对说明](https://github.com/Business-Unit-for-Enterprise-Service/shaanxi-policy-monitor/blob/main/showcase/qince/SOURCES.md)

搜索政策，或选择「智能匹配 → 体验制造业示例 → 试算往期补助」。页面仅在浏览器内筛选，不提交企业资料。六项政策摘要待人工复核，示例企业和金额为虚构数据，不代表正在受理或实际获批。

![秦策首页](preview.png)

产品需求：[问问秦策 · 企业政策对话顾问](requirements/policy-advisor.md)（待评审，尚未开发）。

## 维护网页

编辑 `records.json`、`page.html`、`design.css` 或 `app.js`，在仓库根目录用 Python 3.11+ 运行 `python build.py`。安装 Python Playwright 与 Chromium 后可运行 `python checkpage.py` 检查交互并更新预览图。将源码和生成的 `docs/index.html` 一并提交到 main，GitHub Pages 从 docs 目录发布。
