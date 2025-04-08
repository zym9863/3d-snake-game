import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass';

// 自定义着色器
const CustomShader = {
    uniforms: {
        "tDiffuse": { value: null },
        "time": { value: 0 }
    },
    vertexShader: `
        varying vec2 vUv;
        void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
    `,
    fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform float time;
        varying vec2 vUv;
        
        void main() {
            vec2 uv = vUv;
            vec4 color = texture2D(tDiffuse, uv);
            
            // 添加扫描线效果
            float scanline = sin(uv.y * 200.0 + time) * 0.1;
            color.rgb += vec3(0.0, 0.2, 0.3) * scanline;
            
            gl_FragColor = color;
        }
    `
};

// 初始化场景、相机和渲染器
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0f0f0f); // 暗夜黑背景
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);

// 初始化后期处理
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);

// 添加辉光效果
const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    1.5, // 强度
    0.4, // 半径
    0.85 // 阈值
);
composer.addPass(bloomPass);

// 添加自定义着色器效果
const customPass = new ShaderPass(CustomShader);
composer.addPass(customPass);
document.body.appendChild(renderer.domElement);

// 设置相机位置
camera.position.set(15, 15, 15);
camera.lookAt(0, 0, 0);

// 添加环境光和平行光
const ambientLight = new THREE.AmbientLight(0x1a1a1a);
scene.add(ambientLight);

// 添加点光源
const pointLight1 = new THREE.PointLight(0x3498db, 2, 50); // 科技蓝
pointLight1.position.set(10, 10, 10);
scene.add(pointLight1);

const pointLight2 = new THREE.PointLight(0x2ecc71, 2, 50); // 数据流绿
pointLight2.position.set(-10, 10, -10);
scene.add(pointLight2);

// 添加动态网格背景
const gridHelper = new THREE.GridHelper(100, 50, 0x3498db, 0x2ecc71);
gridHelper.position.y = -5;
scene.add(gridHelper);

// 添加粒子系统
const particlesGeometry = new THREE.BufferGeometry();
const particlesCount = 1000;
const posArray = new Float32Array(particlesCount * 3);
for(let i = 0; i < particlesCount * 3; i++) {
    posArray[i] = (Math.random() - 0.5) * 100;
}
particlesGeometry.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
const particlesMaterial = new THREE.PointsMaterial({
    size: 0.1,
    color: 0x3498db,
    transparent: true,
    opacity: 0.8
});
const particlesMesh = new THREE.Points(particlesGeometry, particlesMaterial);
scene.add(particlesMesh);

// 创建游戏场地
const gridSize = 20;
const gridGeometry = new THREE.PlaneGeometry(gridSize, gridSize);
const gridMaterial = new THREE.MeshBasicMaterial({ 
  color: 0x808080,
  side: THREE.DoubleSide,
  transparent: true,
  opacity: 0.5
});
const grid = new THREE.Mesh(gridGeometry, gridMaterial);
grid.rotation.x = Math.PI / 2;
scene.add(grid);

// 蛇的初始设置
const snakePartSize = 1;
const snakeGeometry = new THREE.BoxGeometry(snakePartSize, snakePartSize, snakePartSize);
const snakeMaterial = new THREE.MeshPhongMaterial({
    color: 0x00ff9d, // 更亮的霓虹绿
    emissive: 0x00ff9d,
    emissiveIntensity: 0.7,
    transparent: true,
    opacity: 0.9,
    shininess: 150,
    wireframe: false
});

// 蛇头部材质 - 与身体区分
const snakeHeadMaterial = new THREE.MeshPhongMaterial({
    color: 0x00b8ff, // 霓虹蓝
    emissive: 0x00b8ff,
    emissiveIntensity: 0.8,
    transparent: true,
    opacity: 0.95,
    shininess: 200
});

let snake = [];
let snakeDirection = new THREE.Vector3(1, 0, 0);
let snakeTrail = [];

// 创建蛇的轨迹效果
function createTrailPart(position) {
    const trailGeometry = new THREE.BoxGeometry(snakePartSize, snakePartSize, snakePartSize);
    const trailMaterial = new THREE.MeshPhongMaterial({
        color: 0x00ff9d, // 霓虹绿
        emissive: 0x00ff9d,
        emissiveIntensity: 0.3,
        transparent: true,
        opacity: 0.3,
        wireframe: Math.random() > 0.5 // 随机线框效果增加视觉变化
    });
    const trail = new THREE.Mesh(trailGeometry, trailMaterial);
    trail.position.copy(position);
    trail.scale.set(0.8, 0.8, 0.8);
    scene.add(trail);
    return trail;
}

// 初始化蛇的身体
function initSnake() {
  const initialPos = new THREE.Vector3(0, 0.5, 0);
  const head = new THREE.Mesh(snakeGeometry, snakeHeadMaterial);
  head.position.copy(initialPos);
  scene.add(head);
  snake.push(head);
}

// 食物设置
const foodGeometry = new THREE.DodecahedronGeometry(0.5, 1);
const foodMaterial = new THREE.MeshPhongMaterial({
    color: 0xff71ce, // 霓虹粉色
    emissive: 0xff71ce,
    emissiveIntensity: 0.8,
    transparent: true,
    opacity: 0.9,
    shininess: 200,
    wireframe: false
});

// 添加食物光环效果
const foodHaloGeometry = new THREE.TorusGeometry(0.8, 0.05, 16, 32);
const foodHaloMaterial = new THREE.MeshBasicMaterial({
    color: 0xff71ce,
    transparent: true,
    opacity: 0.6,
    side: THREE.DoubleSide
});
const foodHalo = new THREE.Mesh(foodHaloGeometry, foodHaloMaterial);
let food = new THREE.Mesh(foodGeometry, foodMaterial);

// 食物旋转动画
function animateFood() {
    food.rotation.x += 0.02;
    food.rotation.y += 0.02;
    
    // 更新食物光环位置和旋转
    foodHalo.position.copy(food.position);
    foodHalo.rotation.x = Math.PI/2;
    foodHalo.rotation.z += 0.03;
    
    // 脉动效果
    const pulseFactor = Math.sin(Date.now() * 0.005) * 0.1 + 0.9;
    food.scale.set(pulseFactor, pulseFactor, pulseFactor);
    
    // 光环颜色变化
    const hue = (Date.now() * 0.0005) % 1;
    foodHaloMaterial.color.setHSL(hue, 1, 0.5);
}

// 生成随机食物位置
function generateFood() {
  const x = Math.floor(Math.random() * gridSize - gridSize/2);
  const z = Math.floor(Math.random() * gridSize - gridSize/2);
  food.position.set(x, 0.5, z);
  foodHalo.position.copy(food.position);
  foodHalo.rotation.x = Math.PI/2;
  scene.add(food);
  scene.add(foodHalo);
}

// 游戏状态
let score = 0;
let gameOver = false;
let gameStarted = false;
let moveInterval = 200; // 移动间隔（毫秒）
let lastMoveTime = 0;

// 游戏启动界面控制
document.getElementById('startButton').addEventListener('click', () => {
  document.getElementById('startScreen').style.display = 'none';
  gameStarted = true;
  init();
});

// 重新开始游戏
document.getElementById('restartButton').addEventListener('click', () => {
  resetGame();
});

// 重置游戏状态
function resetGame() {
  // 清除蛇的身体
  snake.forEach(part => scene.remove(part));
  snake = [];
  
  // 清除轨迹
  snakeTrail.forEach(item => scene.remove(item.mesh));
  snakeTrail = [];
  
  // 重置游戏状态
  score = 0;
  gameOver = false;
  document.getElementById('score').textContent = `分数: ${score}`;
  document.getElementById('gameOver').style.display = 'none';
  
  // 重新初始化
  snakeDirection = new THREE.Vector3(1, 0, 0);
  initSnake();
  generateFood();
}

// 键盘控制
document.addEventListener('keydown', (event) => {
  if (gameOver) return;
  
  switch(event.key) {
    case 'ArrowUp':
      if (snakeDirection.z !== 1) snakeDirection.set(0, 0, -1);
      break;
    case 'ArrowDown':
      if (snakeDirection.z !== -1) snakeDirection.set(0, 0, 1);
      break;
    case 'ArrowLeft':
      if (snakeDirection.x !== 1) snakeDirection.set(-1, 0, 0);
      break;
    case 'ArrowRight':
      if (snakeDirection.x !== -1) snakeDirection.set(1, 0, 0);
      break;
  }
});

// 检查碰撞
function checkCollision() {
  const head = snake[0];
  
  // 检查是否撞墙
  if (
    Math.abs(head.position.x) > gridSize/2 ||
    Math.abs(head.position.z) > gridSize/2
  ) {
    return true;
  }
  
  // 检查是否撞到自己
  for (let i = 1; i < snake.length; i++) {
    if (
      head.position.x === snake[i].position.x &&
      head.position.z === snake[i].position.z
    ) {
      return true;
    }
  }
  
  return false;
}

// 添加碰撞特效
function createCollisionEffect(position) {
  // 创建爆炸粒子
  const particlesCount = 30;
  const explosionGeometry = new THREE.BufferGeometry();
  const posArray = new Float32Array(particlesCount * 3);
  const colorArray = new Float32Array(particlesCount * 3);
  
  // 设置粒子位置和颜色
  for(let i = 0; i < particlesCount; i++) {
    // 位置 - 从中心点向外扩散
    posArray[i * 3] = position.x;
    posArray[i * 3 + 1] = position.y;
    posArray[i * 3 + 2] = position.z;
    
    // 颜色 - 随机选择霓虹色
    const colors = [
      [0, 1, 0.61], // 霓虹绿
      [1, 0.44, 0.81], // 霓虹粉
      [0, 0.72, 1], // 霓虹蓝
      [1, 0.6, 0.2] // 霓虹橙
    ];
    const color = colors[Math.floor(Math.random() * colors.length)];
    colorArray[i * 3] = color[0];
    colorArray[i * 3 + 1] = color[1];
    colorArray[i * 3 + 2] = color[2];
  }
  
  explosionGeometry.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
  explosionGeometry.setAttribute('color', new THREE.BufferAttribute(colorArray, 3));
  
  const explosionMaterial = new THREE.PointsMaterial({
    size: 0.2,
    vertexColors: true,
    transparent: true,
    opacity: 1,
    blending: THREE.AdditiveBlending
  });
  
  const explosion = new THREE.Points(explosionGeometry, explosionMaterial);
  scene.add(explosion);
  
  // 粒子动画
  const velocities = [];
  for(let i = 0; i < particlesCount; i++) {
    velocities.push({
      x: (Math.random() - 0.5) * 0.3,
      y: (Math.random() - 0.5) * 0.3,
      z: (Math.random() - 0.5) * 0.3
    });
  }
  
  // 动画更新函数
  function updateExplosion() {
    const positions = explosion.geometry.attributes.position.array;
    
    for(let i = 0; i < particlesCount; i++) {
      positions[i * 3] += velocities[i].x;
      positions[i * 3 + 1] += velocities[i].y;
      positions[i * 3 + 2] += velocities[i].z;
    }
    
    explosion.geometry.attributes.position.needsUpdate = true;
    explosionMaterial.opacity -= 0.02;
    
    if(explosionMaterial.opacity <= 0) {
      scene.remove(explosion);
      return;
    }
    
    requestAnimationFrame(updateExplosion);
  }
  
  updateExplosion();
}

// 移动蛇
function moveSnake() {
    if (gameOver) return;
    
    const head = snake[0];
    const newHead = new THREE.Mesh(snakeGeometry, snakeMaterial);
    newHead.position.copy(head.position);
    newHead.position.add(snakeDirection);
    
    // 添加轨迹效果
    const trail = createTrailPart(head.position);
    snakeTrail.push({
        mesh: trail,
        createdTime: Date.now()
    });
    
    // 移除旧的轨迹
    const currentTime = Date.now();
    snakeTrail = snakeTrail.filter(item => {
        if (currentTime - item.createdTime > 500) {
            scene.remove(item.mesh);
            return false;
        }
        item.mesh.material.opacity *= 0.95;
        return true;
    });
    
    // 检查是否吃到食物
    if (
        Math.abs(newHead.position.x - food.position.x) < 0.5 &&
        Math.abs(newHead.position.z - food.position.z) < 0.5
    ) {
        score += 10;
        document.getElementById('score').textContent = `分数: ${score}`;
        document.getElementById('finalScore').textContent = `最终分数: ${score}`;
        
        // 食物吃到特效
        const foodEffect = createCollisionEffect(food.position);
        
        generateFood();
        
        // 加速游戏
        if (score % 50 === 0 && moveInterval > 80) {
            moveInterval -= 10;
        }
    } else {
        const tail = snake.pop();
        scene.remove(tail);
    }
    
    snake.unshift(newHead);
    scene.add(newHead);
    
    // 检查碰撞
    if (checkCollision()) {
        gameOver = true;
        document.getElementById('gameOver').style.display = 'flex';
        document.getElementById('finalScore').textContent = `最终分数: ${score}`;
        
        // 添加碰撞特效
        createCollisionEffect(snake[0].position);
    }
}

// 初始化游戏
function init() {
  initSnake();
  generateFood();
  // 重置游戏状态
  score = 0;
  gameOver = false;
  document.getElementById('score').textContent = `分数: ${score}`;
  document.getElementById('finalScore').textContent = `最终分数: ${score}`;
}

// 游戏循环
function animate(currentTime) {
    requestAnimationFrame(animate);
    
    // 更新粒子系统
    particlesMesh.rotation.y += 0.001;
    
    // 更新网格背景
    gridHelper.rotation.y += 0.001;
    
    // 更新自定义着色器时间
    customPass.uniforms.time.value = currentTime * 0.001;
    
    // 只有在游戏开始后才更新蛇的移动和食物动画
    if (gameStarted) {
        // 更新食物动画
        animateFood();
        
        if (!gameOver && currentTime - lastMoveTime > moveInterval) {
            moveSnake();
            lastMoveTime = currentTime;
        }
    }
    
    // 使用composer进行渲染
    composer.render();
}

// 启动动画循环，但不立即开始游戏
animate();

// 游戏场景初始化，但不生成蛇和食物
// 只有在点击开始按钮后才会完全初始化游戏

// 窗口大小调整
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});