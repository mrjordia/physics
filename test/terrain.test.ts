/// <reference types="node" />
/**
 * 地形（高度场地面）回归测试。
 *
 * 覆盖：射线检测（法线方向/跨界命中/细密网格/性能）、表面采样与射线的一致性、
 * 凸体-地形接触（沉陷、尺寸无关、斜坡、多点稳定性）、updateHeight 的包围盒同步、非法高度输入。
 */
import { strict as assert } from 'node:assert';
import { describe, test } from '@jest/globals';
import TerrainGeometry from '../src/shape/terrain-geometry';
import RayCastHit from '../src/shape/ray-cast-hit';
import RayCastClosest from '../src/common/ray-cast-closest';
import { World } from '../src/world';
import RigidBody from '../src/rigid-body/rigid-body';
import RigidBodyConfig from '../src/rigid-body/rigid-body-config';
import Shape from '../src/shape/shape';
import ShapeConfig from '../src/shape/shape-config';
import BoxGeometry from '../src/shape/box-geometry';
import SphereGeometry from '../src/shape/sphere-geometry';
import CapsuleGeometry from '../src/shape/capsule-geometry';
import { CONSTANT } from '../src/constant';

const SLOP = CONSTANT.SETTING_LINEAR_SLOP;

function close(actual: number, expected: number, message: string, epsilon = 1e-4): void {
    assert.ok(
        Math.abs(actual - expected) < epsilon,
        `${message}：期望 ${expected}，实际 ${actual}`
    );
}

/** 生成 n×n 段的平坦高度数据 */
function flatHeights(n: number, height = 0): number[][] {
    const data: number[][] = [];
    for (let i = 0; i <= n; i++) {
        data[i] = [];
        for (let j = 0; j <= n; j++) data[i][j] = height;
    }
    return data;
}

/** 生成沿 X 方向倾斜的坡面高度数据（世界坐标 y = x * tan(angleDeg)） */
function slopeHeights(n: number, size: number, angleDeg: number): number[][] {
    const k = Math.tan(angleDeg * Math.PI / 180);
    const step = size / n;
    const half = size / 2;
    const data: number[][] = [];
    for (let i = 0; i <= n; i++) {
        data[i] = [];
        for (let j = 0; j <= n; j++) data[i][j] = (-half + i * step) * k;
    }
    return data;
}

function createTerrainWorld(terrain: TerrainGeometry): World {
    const world = new World({});
    const body = new RigidBody(new RigidBodyConfig({}));
    body.addShape(new Shape(new ShapeConfig({ geometry: terrain })));
    world.addRigidBody(body);
    return world;
}

function createBox(world: World, size: number, x: number, y: number, z: number): RigidBody {
    const body = new RigidBody(new RigidBodyConfig({ position: { x, y, z } }));
    body.addShape(new Shape(new ShapeConfig({ geometry: new BoxGeometry(size, size, size) })));
    world.addRigidBody(body);
    return body;
}

/** 统计与地形接触的接触点数量（仅统计 touching 的接触） */
function countContactPoints(world: World): number {
    let total = 0;
    let c = world.contactManager.contactList;
    while (c) {
        if (c.touching) total += c.manifold.numPoints;
        c = c.next;
    }
    return total;
}

/** 射线与地形局部表面的一致性（碰撞采样与射线命中必须是同一个表面） */
function testSurfaceConsistency(): void {
    const terrain = new TerrainGeometry(2, 2, 1, 1, [[0, 1], [1, 0]]);
    close(terrain.sampleSurfaceLocal(0, 0), 0, '单格鞍点中心采样高度（三角化）');
    close(terrain.sampleHeightLocal(1, 1), 0, '角点 (1,1) 高度');
    close(terrain.sampleHeightLocal(-1, 1), 1, '角点 (-1,1) 高度', 1e-6);

    const hit = new RayCastHit();
    const ok = terrain.rayCastLocal(0, 5, 0, 0, -1, 0, hit);
    assert.ok(ok, '射线应命中单格地形中心');
    close(hit.position.elements[1], terrain.sampleSurfaceLocal(0, 0), '射线命中高度与表面采样高度一致', 1e-6);

    // 斜坡法线解析解：y = x → n = (-1, 1, 0)/√2
    const slope = new TerrainGeometry(20, 20, 20, 20, slopeHeights(20, 20, 45));
    const out = new Float64Array(3);
    slope.sampleNormalLocal(3.3, -2.1, out);
    close(out[0], -Math.SQRT1_2, '45° 坡法线 x', 1e-6);
    close(out[1], Math.SQRT1_2, '45° 坡法线 y', 1e-6);
    close(out[2], 0, '45° 坡法线 z', 1e-6);
    const hit2 = new RayCastHit();
    assert.ok(slope.rayCastLocal(0, 10, 0, 0, -10, 0, hit2), '射线应命中 45° 坡');
    close(hit2.normal.elements[0], -Math.SQRT1_2, '射线法线与坡面法线一致 x', 1e-6);
    close(hit2.normal.elements[1], Math.SQRT1_2, '射线法线与坡面法线一致 y', 1e-6);
}

/** 射线法线朝上（与其它几何体外法线语义一致），且 world.rayCast 同样朝上 */
function testRayCastNormalUp(): void {
    const terrain = new TerrainGeometry(10, 10, 4, 4, flatHeights(4));
    const hit = new RayCastHit();
    assert.ok(terrain.rayCastLocal(0.5, 5, 0.5, 0.5, -1, 0.5, hit), '平地射线应命中');
    close(hit.normal.elements[0], 0, '平地射线法线 x', 1e-9);
    close(hit.normal.elements[1], 1, '平地射线法线 y（朝上）', 1e-9);
    close(hit.normal.elements[2], 0, '平地射线法线 z', 1e-9);
    close(hit.position.elements[1], 0, '平地射线命中高度');
    close(hit.fraction, 5 / 6, '平地射线命中比例');

    const world = createTerrainWorld(terrain);
    world.step();
    const closest = new RayCastClosest();
    world.rayCast({ x: 0.5, y: 5, z: 0.5 }, { x: 0.5, y: -1, z: 0.5 }, closest);
    assert.ok(closest.hit, 'world.rayCast 应命中地形');
    close(closest.normal.y, 1, 'world.rayCast 命中地形法线朝上', 1e-9);
}

/** 两端点都在地形范围外、但线段穿过地形的射线必须命中 */
function testRayCastCrossing(): void {
    const terrain = new TerrainGeometry(10, 10, 4, 4, flatHeights(4));
    const hit = new RayCastHit();
    const ok = terrain.rayCastLocal(-20, -1, 0.5, 20, 1, 0.5, hit);
    assert.ok(ok, '跨越地形的射线应命中');
    close(hit.position.elements[0], 0, '跨界射线命中点 x', 1e-6);
    close(hit.position.elements[1], 0, '跨界射线命中点 y', 1e-6);
    close(hit.position.elements[2], 0.5, '跨界射线命中点 z', 1e-6);

    const miss = new RayCastHit();
    assert.equal(terrain.rayCastLocal(-20, 5, 0.5, 20, 5, 0.5, miss), false, '高于地形的平行射线不命中');
    assert.equal(terrain.rayCastLocal(30, 5, 30, 40, -1, 30, miss), false, '完全在地形外的射线不命中');
}

/** 高分辨率地形（单元格面积远小于线性容差）的射线不能漏检 */
function testRayCastFineTerrain(): void {
    const terrain = new TerrainGeometry(20, 20, 400, 400, flatHeights(400));
    const hit = new RayCastHit();
    assert.ok(terrain.rayCastLocal(5, 5, 5, 5, -1, 5, hit), '细密网格（cell=0.05）射线应命中');
    close(hit.position.elements[1], 0, '细密网格命中高度', 1e-6);
}

/** 射线检测性能：裁剪后只遍历命中的网格区间 */
function testRayCastPerformance(): void {
    const terrain = new TerrainGeometry(20, 20, 64, 64, flatHeights(64));
    const hit = new RayCastHit();
    const start = Date.now();
    let hits = 0;
    for (let k = 0; k < 2000; k++) {
        const x = ((k % 20) - 10) + 0.3;
        const z = (((k * 7) % 20) - 10) + 0.3;
        if (terrain.rayCastLocal(x, 5, z, x, -1, z, hit)) hits++;
    }
    const cost = Date.now() - start;
    assert.equal(hits, 2000, '2000 条竖直射线应全部命中');
    assert.ok(cost < 60, `2000 条射线耗时应低于 60ms，实际 ${cost}ms`);
}

/** 箱体在平地静置：沉陷必须在容差内，且与尺寸无关 */
function testBoxRestDepth(): void {
    const restDepth = (size: number, rotation?: { x: number, y: number, z: number, w: number }): number => {
        const world = createTerrainWorld(new TerrainGeometry(40, 40, 64, 64, flatHeights(64)));
        const body = new RigidBody(new RigidBodyConfig({ position: { x: 0, y: size / 2 + 1, z: 0 }, rotation }));
        body.addShape(new Shape(new ShapeConfig({ geometry: new BoxGeometry(size, size, size) })));
        world.addRigidBody(body);
        for (let i = 0; i < 1200; i++) world.step();
        return body.transform.elements[1] - size / 2;
    };

    for (const size of [0.5, 1, 2, 4]) {
        const depth = restDepth(size);
        assert.ok(
            depth > -(SLOP * 4),
            `尺寸 ${size} 的箱体静置沉陷过大：底面 y=${depth.toFixed(4)}`
        );
    }

    // 旋转 45° 的箱体（最底角为 √2/2 半对角线）
    const halfDiag = Math.SQRT2 / 2;
    const rotated = restDepth(1, { x: 0, y: 0, z: Math.sin(Math.PI / 8), w: Math.cos(Math.PI / 8) }) - (halfDiag - 0.5);
    assert.ok(
        rotated > -(SLOP * 4),
        `旋转 45° 的箱体静置沉陷过大：最底角 y=${rotated.toFixed(4)}`
    );
}

/** 箱体静置：多点接触、无残余角速度、无位置漂移 */
function testBoxRestStability(): void {
    const world = createTerrainWorld(new TerrainGeometry(40, 40, 64, 64, flatHeights(64)));
    const body = createBox(world, 1, 0.3, 0.7, 0.2);
    for (let i = 0; i < 1200; i++) world.step();

    const points = countContactPoints(world);
    assert.ok(points >= 3, `静置箱体应生成多点接触流形，实际接触点数 ${points}`);

    const angVel = Math.hypot(body.angVel[0], body.angVel[1], body.angVel[2]);
    assert.ok(angVel < 1e-3, `静置箱体不应有残余角速度，实际 ${angVel}`);

    const dx = body.transform.elements[0] - 0.3;
    const dz = body.transform.elements[2] - 0.2;
    assert.ok(Math.hypot(dx, dz) < 1e-2, `静置箱体不应水平漂移，实际漂移 ${Math.hypot(dx, dz)}`);
}

/** 球体在斜坡上滑行：沿法线的穿透必须保持在容差内（不得因为“竖直距离”判据陷入坡面） */
function testSphereOnSlope(): void {
    const angle = 20;
    const k = Math.tan(angle * Math.PI / 180);
    const N = Math.sqrt(1 + k * k);
    const ny = 1 / N;
    const world = createTerrainWorld(new TerrainGeometry(40, 40, 40, 40, slopeHeights(40, 40, angle)));
    const radius = 0.5;
    // 起始就贴住坡面（法向间距 = 半径 + 2mm），避免把落地冲击的瞬时穿透算进最大值
    const body = new RigidBody(new RigidBodyConfig({ position: { x: -10, y: -10 * k + (radius + 0.002) * N, z: 0 } }));
    body.addShape(new Shape(new ShapeConfig({ geometry: new SphereGeometry(radius) })));
    world.addRigidBody(body);

    // 先让其落稳，再统计稳态阶段
    for (let i = 0; i < 30; i++) world.step();

    let maxPenetration = 0;
    let inRangeFrames = 0;
    let touchingFrames = 0;
    for (let i = 0; i < 240; i++) {
        world.step();
        const x = body.transform.elements[0];
        const y = body.transform.elements[1];
        if (x < -19 || x > 19) break;
        inRangeFrames++;
        const dist = (y - x * k) * ny;
        const penetration = radius - dist;
        if (penetration > maxPenetration) maxPenetration = penetration;
        if (countContactPoints(world) > 0) touchingFrames++;
    }
    assert.ok(
        maxPenetration < SLOP * 4,
        `球体在 ${angle}° 坡面上的最大法向穿透过大：${maxPenetration.toFixed(4)}`
    );
    assert.ok(
        touchingFrames === inRangeFrames && inRangeFrames > 10,
        `球体在坡面上应持续保持接触，实际接触帧数 ${touchingFrames}/${inRangeFrames}`
    );
}

/** 长胶囊体横跨两个凸台：必须在凸台上获得接触，不能穿模（旧实现只采样首尾+中点，会漏掉中间凸起） */
function testCapsuleAcrossRidge(): void {
    const n = 20;
    const heights = flatHeights(n);
    // 世界坐标 x∈[-2,-1] 与 x∈[1,2]、z∈[-1,1] 的两块 2m 高平台（位于胶囊轴线采样点之间的位置）
    for (const i of [8, 9, 11, 12]) {
        for (const j of [9, 10, 11]) heights[i][j] = 2;
    }
    const world = createTerrainWorld(new TerrainGeometry(20, 20, n, n, heights));
    const capsule = new CapsuleGeometry(0.2, 3);
    const body = new RigidBody(new RigidBodyConfig({
        position: { x: 0, y: 1.5, z: 0 },
        rotation: { x: 0, y: 0, z: Math.sin(Math.PI / 4), w: Math.cos(Math.PI / 4) } // 绕 Z 转 90°，胶囊水平沿 X
    }));
    body.addShape(new Shape(new ShapeConfig({ geometry: capsule })));
    world.addRigidBody(body);
    for (let i = 0; i < 600; i++) world.step();

    const bottom = body.transform.elements[1] - capsule.radius;
    assert.ok(bottom > 2 - SLOP * 4, `胶囊体应停在 2m 高凸台上，实际底面 y=${bottom.toFixed(4)}`);
}

/** updateHeight 后必须刷新碰撞包围盒并唤醒接触刚体 */
function testUpdateHeightRefreshesAabb(): void {
    const terrain = new TerrainGeometry(20, 20, 64, 64, flatHeights(64));
    const world = createTerrainWorld(terrain);
    const body = createBox(world, 1, 8, 6, 8);
    world.step();

    for (let i = 48; i <= 62; i++) {
        for (let j = 48; j <= 62; j++) terrain.updateHeight(i, j, 8);
    }
    assert.equal(terrain.maxHeight, 8, '高度变更后 maxHeight 应按需刷新');
    assert.ok(terrain.boundsDirty, '高度变更后应置脏标记');

    for (let i = 0; i < 600; i++) world.step();
    close(body.transform.elements[1], 8.5, '箱体应停在新抬高的地面上', 0.05);
    assert.equal(terrain.boundsDirty, false, '物理步进后应清空地形脏标记');
}

/** 非法高度输入：构造时清洗为 0，updateHeight 直接拒绝 */
function testInvalidHeightInput(): void {
    const n = 4;
    const total = (n + 1) * (n + 1);
    const data = new Float64Array(total).fill(1);
    data[0] = NaN;
    data[1] = Number.POSITIVE_INFINITY;
    const terrain = new TerrainGeometry(10, 10, n, n, data);
    assert.equal(terrain.getHeight(0, 0), 0, 'NaN 高度应被清洗为 0');
    assert.equal(terrain.getHeight(0, 1), 0, 'Infinity 高度应被清洗为 0');
    assert.equal(terrain.maxHeight, 1, '清洗后 maxHeight 应正确');

    assert.throws(() => terrain.updateHeight(0, 0, NaN), 'updateHeight 应拒绝 NaN');
    assert.throws(() => terrain.updateHeight(0, 0, Number.POSITIVE_INFINITY), 'updateHeight 应拒绝 Infinity');
    assert.throws(() => terrain.updateHeight(-1, 0, 1), 'updateHeight 应拒绝越界索引');
    assert.equal(terrain.getHeight(-5, 999), 1, 'getHeight 越界应按边界收敛');
}

const tests: Array<[string, () => void]> = [
    ['rayCast/sample 表面与法线一致性', testSurfaceConsistency],
    ['rayCast 法线朝上 + world.rayCast 一致', testRayCastNormalUp],
    ['rayCast 线段跨界命中', testRayCastCrossing],
    ['rayCast 细密网格命中', testRayCastFineTerrain],
    ['rayCast 性能', testRayCastPerformance],
    ['箱体平地静置沉陷（尺寸无关）', testBoxRestDepth],
    ['箱体静置稳定性（多点/无漂移）', testBoxRestStability],
    ['球体斜坡法向穿透', testSphereOnSlope],
    ['胶囊跨脊不穿模', testCapsuleAcrossRidge],
    ['updateHeight 刷新包围盒', testUpdateHeightRefreshesAabb],
    ['非法高度输入', testInvalidHeightInput],
];

describe('地形（高度场地面）回归', () => {
    for (const [name, fn] of tests) {
        test(name, () => {
            fn();
        });
    }
});
