# CourtSide 官网发布

官网首页和历史页共用 `release-history.json`。GitHub Actions 每次部署时从本仓库的正式 iOS Releases 生成这份文件，每个版本号保留最高 Build，并检查保留版本的 IPA 和 OTA 安装清单。历史页展示 Release 的更新说明和安装入口。日期按北京时间显示。

## 发布一个 iPhone 安装包

1. 在 App 工程确认版本号和 Build，导出对应的已签名 IPA。
2. 在官网仓库准备 `releases/ios/<版本>-build-<Build>/manifest.plist`，将安装包链接指向本次 Release 的 IPA。把清单合入 `codex/site`。
3. 在本仓库新建 Release，使用标签 `ios-<版本>-build-<Build>`，上传 `CourtSide-iOS-<版本>-build-<Build>.ipa`，用项目符号填写功能更新，每项一行。正式发布会触发官网部署，草稿和预发行版不会进入官网列表。
4. 在 Actions 确认 **Publish CourtSide website** 成功，再打开官网首页和历史页核对版本及链接。部署检查失败时，在运行日志中查看具体的版本和文件。

## 本地预览

运行 `bash scripts/preview.sh`，然后打开 [本地下载页](http://127.0.0.1:8000/)。可以在脚本名后指定其他端口。需要已配置的 GitHub CLI 和 Python 3。脚本先重新读取正式 Release 并校验安装清单，成功后才替换本地版本数据并启动服务。请勿直接双击 HTML 文件，浏览器可能禁止读取版本数据。

- 电脑上的安装窗口提供二维码与复制链接。二维码指向正式版官网，预览阶段扫码仍打开线上页面。安装旧版时，复制链接直接定位历史页对应版本。
- iPhone 上的「开始安装」调用选中版本的 HTTPS 安装清单。安装指南、首页和历史页都不提供 IPA 直链。网页不分发独立的手机预览包。
- 首页与历史页共用 `history.js` 和 `site.css`。如调整安装弹窗或登记说明，请同步检查两页。在小屏上核对弹窗滚动，并在桌面端验证二维码目标。更新网站域名时，同时更新 `history.js` 的 `publicSite` 和 `assets/iphone.svg`。
