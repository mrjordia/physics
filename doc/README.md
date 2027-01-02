**@fubojiao/physics API文档**

***

# @fubojiao/physics

基于 Bullet 实现的轻量级 3D TypeScript 物理引擎，零运行时依赖，适用于支持 ES2020 的浏览器、Node.js、小程序等 JavaScript 环境。
### [网站(www.fubojiao.site)](https://fubojiao.site/)

## 特性

### 物理模拟

- **刚体系统**：支持 `DYNAMIC` / `STATIC` / `KINEMATIC` 三种刚体类型，多形状组合、密度质量与惯性张量计算、线性/角阻尼、自动休眠，以及力、力矩和冲量施加
- **碰撞检测**：内置 BVH（默认）与暴力宽相位，支持 GJK-EPA 凸体检测，以及盒-盒、球-球、球-盒、球-胶囊、胶囊-胶囊、凸体-地形等专用检测器
- **碰撞形状**：盒体、球体、胶囊体、圆柱体、圆锥体、凸包和高度场地形（`TerrainGeometry`）
- **约束与关节**：球关节、旋转关节、圆柱关节、棱柱关节、万向关节、通用关节、布娃娃关节，支持旋转/平移限位、马达和弹簧阻尼
- **物理查询**：射线检测、精确射线检测（`PreciseRayCaster`）、凸体投射和 AABB 区域检测
- **碰撞事件与过滤**：基于 `collisionGroup` / `collisionMask` 的碰撞分层，以及 `beginContact` / `preSolve` / `postSolve` / `endContact` 接触回调
- **角色控制器**：`CharacterController` 封装胶囊刚体、移动/停止/跳跃状态机、地面与坡度检测、事件监听及外部变换同步
- **性能监控**：`InfoDisplay` 可统计 FPS、刚体/接触/岛屿数量及各阶段耗时

### 工程集成

- 纯 TypeScript 实现，类型完整，无第三方运行时依赖
- 同时提供 ESM、CommonJS 与全量 bundle 产物
- 支持完整引用与按需模块引用，便于控制打包体积
- 支持自定义模拟循环，可接入不同平台或渲染循环

## 主要版本变化
- 1.2.5 新增 `samples/` 物理核心功能示例与浏览器 smoke 校验，补充示例运行说明（示例依赖 `@fubojiao/render`、`@fubojiao/addons`，仅用于示例开发，不增加运行时依赖）
- 1.2.4 修复高度场地形（地面）的碰撞、射线检测与动态高度更新缺陷
- 1.2.0 增加角色控制器；包名由 `wuli.js` 变更为 `@fubojiao/physics`，GitHub 仓库更名为 `physics`，引用路径需同步更新为 `@fubojiao/physics`
- 1.1.0 刚体配置增加三维对象过滤函数参数
- 1.0.9 发布包含src目录
- 1.0.8 增加精确射线检测组件
- 1.0.6 增加注释、文档
- 1.0.4 增加heightmap地形组件
- 1.0.1 修复shape中density死循环
- 1.0.0 初始版本

## 安装

```bash
npm install @fubojiao/physics
# 或
pnpm add @fubojiao/physics
# 或
yarn add @fubojiao/physics
```

## 引用方式

### 完整引用

```ts
import {
  World,
  Vec3,
  RigidBody,
  RigidBodyConfig,
  RIGID_BODY_TYPE,
  BoxGeometry,
  Shape,
  ShapeConfig,
} from '@fubojiao/physics';
```

### 按需引用

按需引用路径与 `src` 目录结构一致，只打包使用到的模块：

```ts
import { World } from '@fubojiao/physics/modules/world';
import { Vec3 } from '@fubojiao/physics/modules/common/vec3';
import { RigidBody } from '@fubojiao/physics/modules/rigid-body/rigid-body';
import { RigidBodyConfig } from '@fubojiao/physics/modules/rigid-body/rigid-body-config';
```

### 目录聚合引用

各目录 barrel 可直接按目录引用：

```ts
import { RigidBody, RigidBodyConfig } from '@fubojiao/physics/modules/rigid-body';
import { BvhBroadPhase } from '@fubojiao/physics/modules/broad-phase/bvh-broad-phase';
import { RevoluteJoint } from '@fubojiao/physics/modules/constraint/joint';
```

### 全量 bundle

```ts
import { World, Vec3 } from '@fubojiao/physics/bundle';
```

### 浏览器 CDN 直接引用

```html
<script src="https://unpkg.com/@fubojiao/physics/dist/bundle/physics.global.js"></script>
<script>
  const { World, Vec3 } = Physics;

  const world = new World({ gravity: new Vec3(0, -9.8, 0) });
  world.step();
</script>
```

## 快速开始

```ts
import {
  World,
  Vec3,
  RigidBody,
  RigidBodyConfig,
  RIGID_BODY_TYPE,
  BoxGeometry,
  Shape,
  ShapeConfig,
} from '@fubojiao/physics';

// 1. 创建物理世界（默认使用 BVH 宽相位，步进间隔默认约 60 FPS）
const world = new World({
  gravity: new Vec3(0, -9.8, 0),
  intervalInSecond: 1 / 60,
});

// 2. 添加静态地面
const ground = new RigidBody(new RigidBodyConfig({
  type: RIGID_BODY_TYPE.STATIC,
  position: new Vec3(0, -0.5, 0),
}));
ground.addShape(new Shape(new ShapeConfig({
  geometry: new BoxGeometry(20, 1, 20),
  friction: 0.8,
})));
world.addRigidBody(ground);

// 3. 添加动态盒体
const box = new RigidBody(new RigidBodyConfig({
  type: RIGID_BODY_TYPE.DYNAMIC,
  position: new Vec3(0, 4, 0),
}));
box.addShape(new Shape(new ShapeConfig({
  geometry: new BoxGeometry(1, 1, 1),
  density: 1,
  friction: 0.5,
  restitution: 0.2,
})));
world.addRigidBody(box);

// 4. 驱动物理模拟
const timer = setInterval(() => {
  world.step();
}, 1000 / 60);

// 不再需要时停止模拟
// clearInterval(timer);
```

## 自定义模拟循环

通过实现 `ISimulateAnimation`，可以将物理步进接入平台提供的帧循环或渲染循环：

```ts
import { World, Vec3, ISimulateAnimation, SIMULATE_STATE } from '@fubojiao/physics';

class CustomSimulationLoop implements ISimulateAnimation {
  public callback: () => void = () => {};

  private timer?: ReturnType<typeof setInterval>;

  constructor(private readonly intervalInMs: number) {}

  public start(): void {
    this.timer = setInterval(() => this.callback(), this.intervalInMs);
  }

  public stop(): void {
    if (this.timer !== undefined) clearInterval(this.timer);
    this.timer = undefined;
  }
}

const world = new World({
  gravity: new Vec3(0, -9.8, 0),
  intervalInSecond: 1 / 60,
  simulateAnimation: (intervalInMs) => new CustomSimulationLoop(intervalInMs),
});

world.simulate = SIMULATE_STATE.START;       // 启动模拟
// world.simulate = SIMULATE_STATE.STOP;       // 停止模拟
// world.simulate = SIMULATE_STATE.IMMEDIATELY; // 立即步进一次
```

## 角色控制器

```ts
import { World, Vec3, CharacterController } from '@fubojiao/physics';

const world = new World({ gravity: new Vec3(0, -9.8, 0) });

const character = new CharacterController({
  physicsWorld: world,
  characterPosition: { x: 0, y: 2, z: 0 },
  capsuleRadius: 0.4,
  capsuleHalfHeight: 0.8,
  moveSpeed: 5,
  jumpForce: 5,
  listener: {
    onJump: () => console.log('jump'),
    onLand: (event) => console.log('land', event.impactSpeed),
    onGroundChanged: (event) => console.log('grounded', event.grounded),
  },
});

// 每帧更新角色状态
world.afterCall = () => character.update();

// 输入力度范围 0~1，方向取水平面方向
character.move(1, { x: 0, y: 0, z: -1 });
// character.jump();

// 不再使用时释放
// world.afterCall = null;
// character.dispose();
```

更多配置项及事件类型见 API 文档。

## 物理查询

```ts
import { PreciseRayCaster } from '@fubojiao/physics';

const caster = new PreciseRayCaster(world);
const result = caster.rayCast(
  { x: 0, y: 10, z: 0 },
  { x: 0, y: -10, z: 0 }
);

if (result.hit) {
  console.log(result.rigidBody, result.shape, result.hitPoint, result.hitNormal);
}
```

## 示例

仓库内置 `samples/` 物理核心功能示例，使用 `@fubojiao/render` + `@fubojiao/addons` 提供渲染与相机交互，覆盖主要物理能力。

- 示例依赖仅安装于 `devDependencies`，不改变物理库的零运行时依赖。
- `samples/` 与 `test/smoke/` 不会进入 npm 发布包（`files` 仅包含 `dist`、`src`、`doc`）。
- 示例通过 Vite 别名直接引用当前工作区 `src/`，修改源码后无需先构建库即可调试。

### 运行示例

```bash
# 开发模式
npm run sample:dev

# 类型检查 / 构建 / 预览构建产物（samples/dist）
npm run sample:typecheck
npm run sample:build
npm run sample:preview

# 浏览器 smoke 校验（需先 npm run sample:build，或追加参数 -- --build）
npm run smoke:samples
```

启动后通过地址参数 `?test=N` 选择示例（不传默认索引 0），例如：

- `http://localhost:5173/?test=2`：关节与约束
- `http://localhost:5173/?test=9&brute=1&count=120`：宽相位性能对比（`BRUTE_FORCE`，120 个动态刚体）

### 示例列表

| 索引 | 示例 | 说明 |
| --- | --- | --- |
| 0 | 基础刚体与碰撞形状 | 盒体、球体、胶囊体、圆柱体、圆锥体与静态/动态刚体碰撞 |
| 1 | 接触事件与碰撞过滤 | `collisionGroup` / `collisionMask` 分组过滤与接触回调高亮 |
| 2 | 关节与约束 | 旋转关节链、限位/马达、球关节摆锤、棱柱关节滑块 |
| 3 | 高度场地形 | `TerrainGeometry` 渲染网格、坡面滚动与 `updateHeight` 动态更新 |
| 4 | 角色控制器 | `CharacterController` 移动、跳跃、坡面检测与跟随相机 |
| 5 | 物理查询与射线检测 | `PreciseRayCaster` 射线检测与命中点/法线可视化 |
| 6 | 凸包刚体与 GJK/EPA | `ConvexHullGeometry` 自定义凸多面体碰撞与翻滚 |
| 7 | 运动学刚体与施力 | `KINEMATIC` 平台、`applyForceToCenter`、`applyLinearImpulse`、`applyTorque` |
| 8 | 布娃娃关节 | `RagdollJoint` 扭转/摆动限位与弹簧阻尼人体瘫倒 |
| 9 | 宽相位与性能监控 | `InfoDisplay` 统计，BVH 与 `BRUTE_FORCE` 对比（`?brute=1`、`?count=120`） |

### 示例环境要求

- 渲染基于 WebGPU，需要支持 WebGPU 的浏览器（如 Chrome / Edge 113+）与显卡；不可用时页面会显示初始化错误遮罩。
- 示例开发需较新 Node.js（建议 Node 20+，Vite 6 要求）；物理库本身仍支持 `engines.node >= 14.13.0`。
- `smoke:samples` 使用 `playwright-core` 驱动本地 Edge / Chrome；无 WebGPU 的环境默认跳过并成功退出（`--strict` 下视为失败），完整参数见 `node test/smoke/run-smoke.cjs --help`。

## API 文档

[@fubojiao/physics API文档](https://github.com/mrjordia/physics/blob/main/doc/modules.md)
