# 项目稿与生成器

优先让代理准备数据，用户只需给项目或素材。以下命令从项目目录运行。将 S 设为本次载入的技能目录。通常如下。

```sh
S="${CODEX_HOME:-$HOME/.codex}/skills/ux-casebook"
node "$S/scripts/render.cjs" work/case.json work/check-v1 --preview
node "$S/scripts/render.cjs" work/case.json work/export-v1 --full
```

选择新的目录，避免覆盖已确认稿。检查后只把需要的成品复制到项目交付目录。修改后保留 case.json、相对素材与自定义样式，便于复现。脚本不联网，不安装依赖。独立示例可直接把第一个参数换为 "$S/assets/example/case.json"。示例是虚构阅读工具，用杏色示范主题替换。移除 theme 即恢复默认深青、薄荷绿与雾白。

## 输入约定

项目稿用 UTF-8 JSON。完整示例见 [case.json](../assets/example/case.json)，每个对象可单独取用。默认用真实界面与经确认的局部图，图片按原比例展示。不要传给用户示例数据或要求用户自行填表。

- 根对象需要 project、media、pages。brand 可选，适合短字标。theme 可选，day 是亮背景上的强调色，night 是暗背景上的强调色，均用六位十六进制色值。
- media 用短 ID 映射到相对 case.json 的本地文件路径。只列可交付的 PNG、JPEG、WebP、MP4 或 WebM。图像和视频会嵌入交互 HTML。不要用不可信项目稿直接决定读取哪些本地文件。先核对授权路径与内容。
- pages 为顺序数组。每页必填 type、label（短章节名）、title（标题）。category 覆盖右上角栏目名，tone 用 dark 或 light，footer 用一条依据或补充，tag 为可选英文页脚。lead 是页首短引言，style 和 flow 不用 lead。accent 是标题中要强调的原文片段，flow 中匹配 conclusion。标题与短文用 JSON 转义的换行符按意群断行，别填 HTML。
- notes 是供 TXT 用的可选详述，代替该页 items 逐项拼接，保留标题、lead、轨道、数字、footer 和 conclusion。写完整复盘时推荐给每页填独立的 notes，细节要与短文一致。证据来源或个人路径留在内部记录里。
- 图片项一般用 label、image（素材 ID）。full 可另指一张用于点击放大的完整截图。video 是页面级可选的回放 ID，必须有对应真实视频。full 和视频是交互功能，静态页要能独立读懂。图少时删模块，不要把无关截图重复塞满。

|type|组成|
|---|---|
|cover|hero 指向主视觉 ID，alt 为可选图名，lead 约三行。可放 0–3 个图片项展示任务路径|
|style|hero 指向主界面，items 由两组 label、text 组成，每组约两行。可放 2–4 个 palette 色样，每个有 color 和 label|
|sequence|2–3 个图片项，各带 text。适合横向步骤、两版比较、状态说明|
|decisions|2–3 个图片项。ai 写实现动作，choice 写个人取舍。没有 AI 证据时用 text 代替 ai|
|timeline|2–5 个关键帧图片项。tracks 用 1–5 个对象，每个有 label、start、duration，时间单位是秒，起点非负，持续时间为正数，轨道总长自动推算|
|compare|恰好 3 个图片项，前两项为备选，末项为定稿。text 是单行短评，备选建议 13 字以内|
|flow|3–5 个图片项。ai 写动作短语，渲染器自动加 AI 前缀，或用 text 说明普通步骤。choice 写个人判断。conclusion 为一句收尾。stats 可加最多三组有依据的 value 和 label|

## 制作方式

- --text 只导出 TXT，允许不提供图片。--html 导出离线 HTML 与 TXT。两者只需 Node.js 18+，不会打开浏览器。
- --preview 加 1200 × 675 的分图用于走查。--full 是默认模式，导出 2880 × 1620 分图、无间隔长图、图片 ZIP、带书签的文字 PDF、离线 HTML、TXT。每 12 页拆一张长图。只提供用户要的文件，制作过程留在工作区。
- 预览与完整导出需 Playwright 或 playwright-core 及 Chrome / Chromium。完整导出还需 pngjs、jszip、pdf-lib。脚本会查项目与本机 Codex 缓存。可用 NODE_PATH 指向含模块的目录，CASEBOOK_CHROME 指向浏览器。缺少环境时先检查可用的本机运行时，优先采用已有依赖。需要新依赖时遵循当前项目权限。能生成一部分就先保留已有成果，说明哪些格式还需环境支持。
- 正式交付前查看预览。固定版心适用于短句。排不下时删重复、重写标题、减少同页项数或换构图。窄图按内容选细节，建议给 full 保留原图。浏览器会检查一部分越界与交互。仍需复看实际输出，尤其是字体、截图内容、视频能否解码、动效关键时刻和深色页的对比度。
- 返修时只改对应页数据，必要时调整相关文案。保持已批准的选项与素材。页面顺序更改后再导出全套，核对页数、文件名、封面、书签、移动端、尾页步骤与回放。手工拼图、改文案后仍应确保各版本同步。

若执行环境只能生成静态文件，核对页数和顺序、素材引用、HTML 内嵌图片与原图是否一致，检查 TXT 是否保留验证范围。说明尚未核对的视觉或播放效果。交互图里不要通过列表长度、进度条、按钮颜色推断缺少记录的真实操作或业务结果。
