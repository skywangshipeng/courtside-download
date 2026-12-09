# CourtSide 官网发布

官网首页和历史页共用 `release-history.json`。GitHub Actions 每次部署时从本仓库的正式 iOS Releases 生成这份文件，每个版本号保留最高 Build，并检查保留版本的 IPA 和 OTA 安装清单。历史页展示 Release 的更新说明和安装入口。日期按北京时间显示。

## 发布一个 iPhone 安装包

1. 在 App 工程确认版本号和 Build，导出对应的已签名 IPA。
2. 在官网仓库准备 `releases/ios/<版本>-build-<Build>/manifest.plist`，将安装包链接指向本次 Release 的 IPA。把清单合入 `codex/site`。
3. 在本仓库新建 Release，使用标签 `ios-<版本>-build-<Build>`，上传 `CourtSide-iOS-<版本>-build-<Build>.ipa`，用项目符号填写功能更新，每项一行。正式发布会触发官网部署，草稿和预发行版不会进入官网列表。
4. 在 Actions 确认 **Publish CourtSide website** 成功，再打开官网首页和历史页核对版本及链接。部署检查失败时，在运行日志中查看具体的版本和文件。

本地预览可先运行以下命令生成同一份清单，再用本地 HTTP 服务打开网页。

```sh
gh api --paginate --slurp 'repos/skywangshipeng/courtside-download/releases?per_page=100' \
  | python3 scripts/generate-release-history.py > release-history.json
python3 -m http.server 8000
```
