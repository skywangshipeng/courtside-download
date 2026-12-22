# CourtSide 官网发布

官网首页和历史页共用 `release-history.json`。GitHub Actions 每次部署时从本仓库的正式 Releases 生成这份文件，按平台和版本号保留最高 Build，检查 iPhone 的 IPA 和 OTA 安装清单、Mac 的套件下载地址及文件状态。历史页展示 Release 的更新说明和安装入口。日期按北京时间显示。

## 发布一个 iPhone 安装包

1. 在 App 工程确认版本号和 Build，导出对应的已签名 IPA。
2. 在官网仓库准备 `releases/ios/<版本>-build-<Build>/manifest.plist`，将安装包链接指向本次 Release 的 IPA。把清单合入 `codex/site`。
3. 在本仓库新建 Release，使用标签 `ios-<版本>-build-<Build>`，上传 `CourtSide-iOS-<版本>-build-<Build>.ipa`，用项目符号填写功能更新，每项一行。正式发布会触发官网部署，草稿和预发行版不会进入官网列表。
4. 在 Actions 确认 **Publish CourtSide website** 成功，再打开官网首页和历史页核对版本及链接。部署检查失败时，在运行日志中查看具体的版本和文件。

## 发布 Mac 版和配套 Skill

1. 在 App 工程构建并签名 `dist/Mac/CourtSideDesk.app`。运行 `Tools/package-mac-intake.sh` 和 `Tools/test-mac-intake-package.sh`，验证同包的应用、安装脚本、文档和 Skill。对外分发前核对签名、公证、安装说明和版本号。本机签名的公开试用包须在 Release 正文中说明未经 Apple 公证，并单独添加 `<!-- courtside:mac-signing=adhoc -->`，以便下载区、安装指南和历史版本同步显示提示。
2. 正式 Release 的标签采用 `macos-<版本>-build-<Build>`，与应用 Info.plist 中的版本号和 Build 对齐。上传 `CourtSide-Mac-Intake.zip`，把 App 和 Skill 的变化一起写进 Release 说明。官网不会将本地预览说明用于正式版本。
3. 部署后检查首页 `#mac`、`#skill` 和历史页 `history.html#mac`，下载并验证实际安装包。iPhone 入口为 `#iphone`，历史页继续支持 `history.html#v0.2.0` 形式的旧地址。

## 本地预览

运行 `bash scripts/preview.sh`，然后打开 [本地下载页](http://127.0.0.1:8000/)。可以在脚本名后指定其他端口。需要已配置的 GitHub CLI 和 Python 3。脚本先重新读取正式 Release 并校验安装清单，成功后在临时目录里启动只监听本机的预览服务。请勿直接双击 HTML 文件，浏览器可能禁止读取版本数据。

- 预览本地 Mac 套件时，在官网仓库执行 `bash scripts/preview.sh 8426 ../courtside-personal/dist/Mac/CourtSide-Mac-Intake.zip`。版本和 Build 从 ZIP 里的应用读取，说明来自 `scripts/mac-preview-notes.json`。仅本机地址允许下载本地试用包。正式部署不传此参数。重新启动预览服务可加载源文件修改。
- 电脑上的安装窗口提供二维码与复制链接。二维码指向正式版官网，预览阶段扫码仍打开线上页面。安装旧版时，复制链接直接定位历史页对应版本。
- iPhone 上的「开始安装」调用选中版本的 HTTPS 安装清单。安装指南、首页和历史页都不提供 IPA 直链。网页不分发独立的手机预览包。
- 首页与历史页共用 `history.js` 和 `site.css`。如调整安装弹窗或登记说明，请同步检查两页。在小屏上核对弹窗滚动，并在桌面端验证二维码目标。更新网站域名时，同时更新 `history.js` 的 `publicSite` 和 `assets/iphone.svg`。
