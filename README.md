# UX Casebook · 设计作品集

一个把项目对话、界面截图和动效原型整理成中文 UX 作品集的 Codex Skill。围绕一条用户任务，对照尝试过的方案，讲清 AI 协助完成了什么、设计师为什么这样选，以及哪些结果还需要验证。

![虚构案例「页间」中三种文章归档方式的比较](.github/preview.png)

图中是随仓库提供的「页间」阅读清单练习。打开[示例项目稿](assets/example/case.json)可以看到九页内容如何组织。实际项目可按材料增减页面、更换主题色。

## 在 Codex 里使用

在已获仓库访问权限的新设备上，先登录 GitHub CLI，再将仓库克隆到技能目录。已有同名技能时请先核对本地版本。

```sh
gh repo clone Peach-Po/ux-casebook "${CODEX_HOME:-$HOME/.codex}/skills/ux-casebook"
```

在目标项目中开启新会话，输入下面这样的请求。

> 用 $ux-casebook 整理这个项目的设计复盘。结合截图和迭代记录，挑出两个能看出取舍的设计决定，说明 AI 做了什么、我为什么保留这一版。先给我看文案和两页试排。

## 在本地试跑

在仓库根目录执行以下命令。使用 Node.js 18 或更高版本即可生成离线 HTML 和纯文本。每次导出使用新的目录，避免覆盖已有稿件。

```sh
node scripts/render.cjs assets/example/case.json output/demo --html
```

仅导出文字用 `--text`。需要逐页检查排版时用 `--preview`。用 `--full` 可再导出高清分图、长图、图片压缩包和带书签的 PDF。预览与完整导出所需的浏览器和依赖见[排版与导出](references/render.md)。

## 继续定制

- [技能入口](SKILL.md)定义从资料核对到交付的工作步骤。
- [案例编排](references/story.md)说明如何组织设计问题、取舍和验证依据。
- [视觉规范](references/style.md)说明版心、配色和素材的用法。

实际项目稿和素材请放在各自的项目目录中。分享前检查截图、视频和导出文件是否含有个人或业务信息。
