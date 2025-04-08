[English](README_EN.md)

# 3D霓虹贪吃蛇

一个基于Three.js开发的3D霓虹风格贪吃蛇游戏，具有现代感的视觉效果和流畅的游戏体验。

## 特色功能

- 🎮 3D游戏环境，提供沉浸式游戏体验
- 🌈 霓虹风格的视觉效果，包括发光材质和粒子特效
- 💫 动态的蛇身轨迹效果
- 🎯 碰撞特效和食物吃到特效
- 🎵 随着得分提升的游戏难度
- 📱 响应式设计，支持不同屏幕尺寸

## 安装步骤

1. 克隆项目到本地：
```bash
git clone https://github.com/zym9863/3d-snake-game.git
cd 3d-snake-game
```

2. 安装依赖：
```bash
npm install
```

3. 启动开发服务器：
```bash
npm run dev
```

4. 在浏览器中访问 `http://localhost:5173` 即可开始游戏

## 游戏操作

- ⬆️ 向上箭头：蛇向上移动
- ⬇️ 向下箭头：蛇向下移动
- ⬅️ 向左箭头：蛇向左移动
- ➡️ 向右箭头：蛇向右移动

## 游戏规则

- 使用方向键控制蛇的移动方向
- 吃到食物可以增加分数
- 每得50分会提升游戏速度
- 撞到墙壁或自己的身体会导致游戏结束

## 技术栈

- Three.js - 3D图形渲染
- Vite - 构建工具和开发服务器
- 现代JavaScript (ES6+)

## 开发环境

- Node.js >= 14.0.0
- npm >= 6.0.0

## 构建部署

构建生产版本：
```bash
npm run build
```

预览生产版本：
```bash
npm run preview
```

## 许可证

MIT License