<h3 align="center">中文东方人气投票 第十一回</h3>

<p align="center">
  <img alt="Commit activity" src="https://img.shields.io/github/commit-activity/m/PatchyVideo/Touhou-Vote" />
  <img alt="Version" src="https://img.shields.io/github/package-json/v/PatchyVideo/Touhou-Vote" />
  <img alt="Lines of code" src="https://tokei.rs/b1/github/PatchyVideo/Touhou-Vote?category=code" />
  <img alt="License" src="https://img.shields.io/github/license/PatchyVideo/Touhou-Vote" />
</p>

由 [THBWiki](https://thwiki.cc) 与 [VoileLabs](https://github.com/PatchyVideo) 共同开发的 “中文东方人气投票 第十一回” 前端部分。

## 网址

[touhou.vote](https://touhou.vote)

## 新功能

比起旧的系统，本届多出了以下功能：

- 全新设计的 UI，支持全响应式布局，更好的兼容手机端
- 精简的登陆逻辑，支持邮箱/手机号登陆和旧版邮箱密码登陆
- 深度拆分的问卷，问卷变短，针对性变强的同时，也将问卷数据实时存入本地，防止意外退出/刷新界面的时候还得重新填写问卷
- 图形化的投票界面，更多丰富的图形效果，规避了文字过多导致的杂乱，看起来更加简洁直观
- 更广泛的搜索系统，即使不知道名字也可以通过出场作品和外号来搜索到自己喜欢的角色/曲目，甚至支持拼音搜索（如“mls”可以搜索到魔理沙）

## 开发资料

当前维护入口：[项目状态](PROJECT_STATUS.md)、[前端文档索引](doc/ai-generated/explain.md)、[本地启动与排障](doc/LOCAL_DEV.md)。
问卷定义来源、V2 提交回填及缓存边界见[当前问卷指南](doc/ai-generated/questionnaire-v2-notes.md)；旧状态和迁移建议见[历史归档](docs/archive/frontend/README.md)。
以下需求文档和大纲保留原文，当前实现进展请从上述入口查看。

需求文档: <https://github.com/PatchyVideo/Touhou-Vote/blob/dev/doc/VoileLabs-人气投票项目-需求文档.docx>

需求文档（投票结果页面）:<https://github.com/PatchyVideo/Touhou-Vote/blob/dev/doc/VoileLabs-人气投票项目-需求文档-投票结果页面.docx>

路线图: <https://github.com/PatchyVideo/Touhou-Vote/blob/dev/doc/ROADMAP.md>

调查问卷大纲: <https://github.com/PatchyVideo/Touhou-Vote/blob/dev/doc/OUTLINE-Questionnaire.md>

范围一览: <https://github.com/PatchyVideo/Touhou-Vote/blob/dev/doc/VOTEDETAIL.md>

## 如何在本地启动项目

> 完整版（含 500 白屏 / 无报错白屏 / API 404 等坑的排查表）见
> **[doc/LOCAL_DEV.md](./doc/LOCAL_DEV.md)**。下面是速览。

```bash
# 拉取项目
$ git clone https://github.com/PatchyVideo/Touhou-Vote.git
$ cd Touhou-Vote

# 安装依赖（pnpm workspace，勿用 npm/yarn install）
$ pnpm i
```

### 投票页

```bash
# 生成 GraphQL Schema —— 必须先于 dev，否则 500 白屏
# （产物被 gitignore；默认使用测试机 schema，可用 GRAPHQL_SCHEMA_URL 覆盖）
$ pnpm vote:codegen

# 启动本地调试 —— 端口 5175，务必访问 http://localhost:5175/v11/ （带 /v11/）
$ pnpm vote:dev

# 构建 & 运行
$ pnpm vote:build
$ pnpm vote:serve

# 按需生成构建体积分析报告（仅本地开发生效，产物输出到 packages/vote/stats.html，
# 不会写入 dist/，线上/CI 构建默认不生成也不部署）
$ pnpm vote:build:analyze
# 如需结合其他 mode（如 test）分析，可通过环境变量触发：
$ ANALYZE=true pnpm vote:build:test
```

### 导航页

```bash
# 启动本地调试
$ pnpm nav:dev

# 构建 & 运行
$ pnpm nav:build
$ pnpm nav:serve
```

### 结果页

```bash
# 生成 GraphQL Schema
$ pnpm result:codegen

# 启动本地调试
$ pnpm result:dev

# 构建 & 运行
$ pnpm result:build
$ pnpm result:serve
```
