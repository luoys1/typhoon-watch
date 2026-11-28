# 沿海台风信息站 · Typhoon Watch

网站：https://luoys1.github.io/typhoon-watch/

从[浙江省台风路径实时发布系统](https://typhoon.slt.zj.gov.cn/)获取真实数据，用 GitHub Actions 定时构建并部署到 GitHub Pages。无需前端框架和第三方 Python 依赖。

## 数据与展示

- 使用官方网页本身使用的公开接口 `/Api/TyhoonActivity`、`/Api/TyphoonList/{year}`、`/Api/TyphoonInfo/{id}`。注意活动接口原始拼写是 `TyhoonActivity`。
- 展示活动台风的名称、中心位置、移动方向和速度、中心最大风力、风速及实况轨迹；中国机构预报单独用虚线显示。
- 无活动台风时，显示源站检查结果，并可查看当年最近一条真实历史记录，明确标注“历史记录”，不会将其当成当前台风。
- 图表按真实经纬度绘制，是坐标示意图，不是地理地图，不提供导航或行政边界。
- 地区官方预警**尚未接入**。接口 `warnlevel` 不转换成地区预警。蓝黄橙红仅为颜色图例，页面不再使用任何虚构台风、虚构预警。
- 来源主办单位、官方入口、观测时间、最近成功抓取与尝试时间均在页面展示。公开可读接口不是稳定性或转载许可承诺，未发现正式 API 服务协议；后续扩大服务应联系来源单位确认使用范围。

## 每15分钟抓取及部署

工作流：`.github/workflows/pages.yml`，支持 main 分支推送、手动触发和 `7,22,37,52 * * * *`（UTC，每15分钟）。避开整点；GitHub 调度可能延迟，不承诺严格准点。公开仓库长期无活动时 GitHub 可能暂停定时任务，应定期检查 Actions。

抓取脚本验证 TLS、字段与范围，每个接口超时25秒，失败最多重试3次。仅在无活动台风时补取当年一条最近历史详情。通过 Actions cache 保留上次快照；故障保留原成功时间，设置 error 状态，仍部署带异常提示的页面。缓存不可用且抓取失败时展示“不可用”，不填演示值。成功快照超过45分钟也会被页面标为过期。

工作流只上传 HTML、CSS、JavaScript 与 JSON 到 Pages，不上传文档、脚本或 Git 元数据，不需要额外密钥。`GITHUB_TOKEN` 仅有 contents:read、actions:read（部署任务）、pages:write 和 id-token:write 权限；不自动提交抓取结果，避免频繁产生 Git 提交。

首次部署需在仓库 Settings → Pages 选择 GitHub Actions（本项目已配置）。Actions → Fetch typhoons and deploy Pages → Run workflow 可手动更新。网页每5分钟检查最新快照。

## 本地开发

```sh
python3 scripts/fetch_typhoons.py
python3 -m unittest discover -s tests
node --check app.js
python3 -m http.server 4173 --bind 127.0.0.1
```

浏览器打开 `http://127.0.0.1:4173`。使用 fetch 加载 JSON，需要 HTTP 服务，不能直接双击 HTML。数据写入 `data/latest.json`；首次抓取失败会写入明确的不可用状态。

## 文件

- `index.html` / `styles.css` / `app.js`：响应式网页、台风切换、路径节点详情、预报开关、大字模式。
- `scripts/fetch_typhoons.py`：抓取与标准化。
- `tests/test_fetch.py`：缺失字段、坐标、空列表、预报和状态等测试。
- `data/latest.json`：本地初始真实快照，部署时重新抓取。
- [项目计划书](docs/项目计划书.md)：最初产品规划，实际接入范围以上述说明为准。

维护：查看 Actions 的最近一次执行结果与网站数据时间。接口结构变化时更新适配器。抓取失败时工作流会发出 warning 并部署明确错误状态，不能仅凭部署成功认定上游正常。居民防灾行动始终以当地官方通知为准。
