# GitHub 推送指南

## 项目已准备完成

您的零售数据分析大师项目已初始化完成，代码位于：
`/sessions/6a018dae0ccb35b8d053a435/workspace/retail-analytics`

## 方法一：在终端中完成推送

### 1. 登录 GitHub
```bash
cd /sessions/6a018dae0ccb35b8d053a435/workspace/retail-analytics
gh auth login
```
按照提示选择：
- GitHub.com
- HTTPS
- Yes
- Login with web browser

### 2. 创建仓库并推送
```bash
gh repo create retail-analytics-pro --public --push --source=.
```

## 方法二：手动推送到已有仓库

### 1. 在 GitHub 网站上创建仓库
1. 访问 https://github.com/new
2. 仓库名称：`retail-analytics-pro`
3. 选择 Private（私有）或 Public（公开）
4. 不要勾选 "Initialize this repository with a README"
5. 点击 "Create repository"

### 2. 获取仓库 URL 后执行
```bash
cd /sessions/6a018dae0ccb35b8d053a435/workspace/retail-analytics

# 添加远程仓库（将 YOUR_USERNAME 替换为您的GitHub用户名）
git remote add origin https://github.com/YOUR_USERNAME/retail-analytics-pro.git

# 推送代码
git push -u origin master
```

## 创建 Personal Access Token（推荐）

1. 访问 https://github.com/settings/tokens
2. 点击 "Generate new token (classic)"
3. 设置名称，选择 `repo` 权限
4. 复制生成的 Token

然后在终端：
```bash
git remote set-url origin https://YOUR_TOKEN@github.com/YOUR_USERNAME/retail-analytics-pro.git
git push -u origin master
```

## 推送后

1. 仓库地址示例：`https://github.com/您的用户名/retail-analytics-pro`
2. 可使用 Vercel 按钮一键部署

---

如需帮助，请发送仓库URL，我可以协助完成部署！
