import Detector from "./detector";
import DetectorResult from "./detector-result";
import CachedDetectorData from "./cached-detector-data";
import TerrainGeometry from "../shape/terrain-geometry";
import SphereGeometry from '../shape/sphere-geometry';
import CapsuleGeometry from '../shape/capsule-geometry';
import ConvexGeometry from "../shape/convex-geometry";
import Transform from "../common/transform";
import Vec3 from "../common/vec3";
import { CONSTANT, GEOMETRY_TYPE } from "../constant";

/** 胶囊体沿轴线采样球心的数量上限（采样间距不超过一个网格单元） */
const CAPSULE_SAMPLE_MAX = 8;
/** 接触候选点去重阈值（占网格最小单元边长的比例） */
const DEDUPE_CELL_RATIO = 0.25;

/**
 * 构建凸体支撑方向种子集。
 * 覆盖下球面 13 个方向：正下方 1 个、斜下角 4 个（±1,-1,±1）、斜下边 4 个（±1,-1,0 与 0,-1,±1）、
 * 水平 4 个（±1,0,0 与 0,0,±1）。水平方向用于陡坡/悬崖法线，其余方向用于覆盖箱体底面四角等极值点。
 * @returns {Float64Array} 归一化后的方向数组，每 3 个分量为一个方向
 */
function createSupportDirections(): Float64Array {
    const dirs: number[] = [0, -1, 0];
    for (const sx of [-1, 0, 1]) {
        for (const sz of [-1, 0, 1]) {
            if (sx === 0 && sz === 0) continue;
            dirs.push(sx, -1, sz);
        }
    }
    dirs.push(1, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, -1);
    const out = new Float64Array(dirs.length);
    for (let i = 0; i < dirs.length; i += 3) {
        const len = Math.sqrt(dirs[i] * dirs[i] + dirs[i + 1] * dirs[i + 1] + dirs[i + 2] * dirs[i + 2]);
        out[i] = dirs[i] / len;
        out[i + 1] = dirs[i + 1] / len;
        out[i + 2] = dirs[i + 2] / len;
    }
    return out;
}

/** 凸体支撑方向种子集（模块级常量，所有检测器实例共享） */
const SUPPORT_DIRECTIONS = createSupportDirections();

/**
 * 凸几何体-地形碰撞检测器类。
 * 检测凸几何体（球体、胶囊体、通用凸体）与高度场地形（TerrainGeometry）之间的碰撞；
 *
 * 核心约定（地形表面定义参见 {@link TerrainGeometry}）：
 * 1. 高度与法线一律通过 TerrainGeometry.sampleSurfaceLocal 采样，与射线检测共用同一套三角剖分；
 * 2. 支撑点取几何体真实表面（computeLocalSupportingVertexExact），不扣除 gjkMargin，避免固定穿透；
 * 3. 穿透深度沿地形法线方向计算，不是竖直方向，避免斜坡上陷入与接触抖动；
 * 4. 接触点严格满足 pos2 = pos1 + normal × depth，与 Manifold.updateDepthsAndPositions 的复算结果一致；
 * 5. 每对接触最多输出 SETTING_MAX_MANIFOLD_POINTS 个接触点（最深点 + 最大分散度选点），
 *    每个接触点带稳定 id，供接触流形按 id 继承冲量（热启动）。
 */
export default class ConvexTerrainDetector extends Detector<ConvexGeometry, TerrainGeometry> {
    /** 复用：世界方向变换到局部方向的临时向量 */
    private _localDir = new Vec3();
    /** 复用：局部支撑点 */
    private _support = new Vec3();
    /** 复用：采样到的地形法线 */
    private _normal = new Float64Array(3);

    /** 接触候选点容量（凸体路径最多 13 个种子 + 1 个精确补点，胶囊路径最多 8 个采样球） */
    private readonly MAX_CANDIDATES = 40;
    /** 候选点形状表面位置（世界坐标，紧密排列 3 分量） */
    private _candPos = new Float64Array(this.MAX_CANDIDATES * 3);
    /** 候选点处的地形法线（世界坐标） */
    private _candNormal = new Float64Array(this.MAX_CANDIDATES * 3);
    /** 候选点沿自身法线的穿透深度 */
    private _candDepth = new Float64Array(this.MAX_CANDIDATES);
    /** 候选点的稳定标识（方向索引/采样索引），用于接触流形热启动匹配 */
    private _candId = new Int32Array(this.MAX_CANDIDATES);
    /** 当前候选点数量 */
    private _numCandidates = 0;
    /** 复用：选中的候选点索引 */
    private _selected = new Int32Array(CONSTANT.SETTING_MAX_MANIFOLD_POINTS);
    /** 复用：候选点已选中标记 */
    private _selectedMark = new Uint8Array(this.MAX_CANDIDATES);

    /**
     * 凸几何体-地形检测器构造函数。
     * 初始化父类Detector，传入swapped标记，适配不同的检测对象顺序。
     * @param {boolean} swapped - 是否交换检测对象顺序（true=地形-凸几何体，false=凸几何体-地形）
     */
    constructor(swapped: boolean) {
        super(swapped);
    }

    /**
     * 凸几何体-地形碰撞检测核心实现。
     * 按凸几何体类型分发：球体与胶囊体走解析路径（单球/沿轴线多点采样球的法线投影），
     * 其余凸体走“支撑点采样 + 法线投影”的通用路径。
     * @param {DetectorResult} result - 碰撞检测结果容器，存储法线、碰撞点、穿透深度等数据
     * @param {ConvexGeometry} geom1 - 凸几何体对象（球体/胶囊体/通用凸体）
     * @param {TerrainGeometry} geom2 - 地形几何对象
     * @param {Transform} tf1 - 凸几何体的世界变换
     * @param {Transform} tf2 - 地形的世界变换（只支持平移）
     * @param {CachedDetectorData} cachedData - 检测器缓存数据（当前算法未使用，预留扩展）
     * @returns {void}
     */
    protected detectImpl(result: DetectorResult, geom1: ConvexGeometry, geom2: TerrainGeometry, tf1: Transform, tf2: Transform, cachedData: CachedDetectorData): void {
        switch (geom1.type) {
            case GEOMETRY_TYPE.SPHERE:
                this._detectSphereTerrain(result, geom1 as SphereGeometry, geom2, tf1, tf2);
                break;
            case GEOMETRY_TYPE.CAPSULE:
                this._detectCapsuleTerrain(result, geom1 as CapsuleGeometry, geom2, tf1, tf2);
                break;
            default:
                this._detectConvexTerrain(result, geom1, geom2, tf1, tf2);
                break;
        }
    }

    /**
     * 球体-地形碰撞检测。
     * 核心逻辑：采样球心正下方的地形表面（高度 + 法线），把球心沿法线投影到该三角面所在平面上，
     * 穿透深度 = 半径 - 球心到该平面的有符号距离（正值为球心在面上方）。
     * @param {DetectorResult} result - 碰撞检测结果容器
     * @param {SphereGeometry} sphere - 球体几何对象
     * @param {TerrainGeometry} terrain - 地形几何对象
     * @param {Transform} sphereTf - 球体变换矩阵
     * @param {Transform} terrainTf - 地形变换矩阵
     * @returns {void}
     */
    private _detectSphereTerrain(result: DetectorResult, sphere: SphereGeometry, terrain: TerrainGeometry, sphereTf: Transform, terrainTf: Transform): void {
        const center = sphereTf.elements;
        const terrainPos = terrainTf.elements;
        this._numCandidates = 0;
        this._gatherSphereCandidate(center[0], center[1], center[2], sphere.radius, terrain, terrainPos, 0);
        this._finalizeCandidates(result, terrain, terrainPos);
    }

    /**
     * 胶囊体-地形碰撞检测。
     * 核心逻辑：沿胶囊轴线（首尾端点之间）按网格单元尺度采样若干球心，每个采样球按球体逻辑生成候选点，
     * 采样点数量随胶囊长度自适应（上限 CAPSULE_SAMPLE_MAX），避免长胶囊跨过山脊时不产生接触。
     * @param {DetectorResult} result - 碰撞检测结果容器
     * @param {CapsuleGeometry} capsule - 胶囊体几何对象
     * @param {TerrainGeometry} terrain - 地形几何对象
     * @param {Transform} capsuleTf - 胶囊体变换矩阵
     * @param {Transform} terrainTf - 地形变换矩阵
     * @returns {void}
     */
    private _detectCapsuleTerrain(result: DetectorResult, capsule: CapsuleGeometry, terrain: TerrainGeometry, capsuleTf: Transform, terrainTf: Transform): void {
        const tf = capsuleTf.elements;
        const terrainPos = terrainTf.elements;
        const half = capsule.halfHeight;
        const radius = capsule.radius;
        this._numCandidates = 0;

        // 轴线半向量（局部 (0, ±half, 0) 变换到世界，只取旋转部分）
        const axisX = tf[4] * half;
        const axisY = tf[7] * half;
        const axisZ = tf[10] * half;
        const axisLength = 2 * half;

        const cellSize = Math.min(terrain.xSize / terrain.xSegments, terrain.zSize / terrain.zSegments);
        let sampleCount = 1;
        if (axisLength > 0) {
            // 采样间距不超过一个网格单元，保证单元尺度的凸起不会从采样点之间漏掉
            sampleCount = Math.ceil(axisLength / cellSize) + 1;
            if (sampleCount < 2) sampleCount = 2;
            if (sampleCount > CAPSULE_SAMPLE_MAX) sampleCount = CAPSULE_SAMPLE_MAX;
        }

        for (let i = 0; i < sampleCount; i++) {
            const t = sampleCount > 1 ? i / (sampleCount - 1) : 0;
            const offset = t * 2 - 1; // [-1, 1]
            this._gatherSphereCandidate(
                tf[0] + axisX * offset,
                tf[1] + axisY * offset,
                tf[2] + axisZ * offset,
                radius, terrain, terrainPos, i
            );
        }
        this._finalizeCandidates(result, terrain, terrainPos);
    }

    /**
     * 通用凸体-地形碰撞检测（箱体/圆柱/圆锥/凸包）。
     * 核心逻辑：
     * 1. 沿支撑方向种子集取几何体真实表面的极值点（computeLocalSupportingVertexExact），
     *    每组种子方向对应一个候选点，保证同一平地上能拿到多个支撑点（箱体底面四角等）；
     * 2. 每个极值点处采样地形法线，并沿该法线计算穿透深度（不是竖直距离）；
     * 3. 再用当前最深候选点的地形法线做一次精确补点（支撑方向 = -法线）：
     *    种子方向集是固定离散的，可能漏掉沿真实法线方向的最深极值点（凸包/圆柱尤其明显）。
     * @param {DetectorResult} result - 碰撞检测结果容器
     * @param {ConvexGeometry} convex - 凸几何体对象
     * @param {TerrainGeometry} terrain - 地形几何对象
     * @param {Transform} convexTf - 凸几何体变换矩阵
     * @param {Transform} terrainTf - 地形变换矩阵
     * @returns {void}
     */
    private _detectConvexTerrain(result: DetectorResult, convex: ConvexGeometry, terrain: TerrainGeometry, convexTf: Transform, terrainTf: Transform): void {
        const tf = convexTf.elements;
        const terrainPos = terrainTf.elements;
        const dirs = SUPPORT_DIRECTIONS;
        const dirCount = dirs.length / 3;
        this._numCandidates = 0;

        for (let d = 0; d < dirCount; d++) {
            this._gatherConvexSupportCandidate(
                convex, tf, terrain, terrainPos,
                dirs[d * 3], dirs[d * 3 + 1], dirs[d * 3 + 2], d
            );
        }

        // 精确补点：沿“最深候选点处的地形法线”再取一次支撑点
        if (this._numCandidates > 0) {
            let deepest = 0;
            for (let i = 1; i < this._numCandidates; i++) {
                if (this._candDepth[i] > this._candDepth[deepest]) deepest = i;
            }
            const d3 = deepest * 3;
            this._gatherConvexSupportCandidate(
                convex, tf, terrain, terrainPos,
                -this._candNormal[d3], -this._candNormal[d3 + 1], -this._candNormal[d3 + 2], dirCount
            );
        }
        this._finalizeCandidates(result, terrain, terrainPos);
    }

    /**
     * 按指定支撑方向（世界坐标）生成一个凸体接触候选点。
     * 核心逻辑：世界方向 → 局部方向 → 真实表面支撑点 → 世界坐标 → 采样该点处地形法线与高度
     * → 沿法线计算穿透深度。
     * @param {ConvexGeometry} convex - 凸几何体对象
     * @param {Float64Array} tf - 凸几何体世界变换矩阵元素
     * @param {TerrainGeometry} terrain - 地形几何对象
     * @param {Float64Array} terrainPos - 地形变换的平移分量
     * @param {number} sx - 支撑方向 X（世界坐标）
     * @param {number} sy - 支撑方向 Y（世界坐标）
     * @param {number} sz - 支撑方向 Z（世界坐标）
     * @param {number} id - 该方向对应的稳定标识
     * @returns {void}
     */
    private _gatherConvexSupportCandidate(convex: ConvexGeometry, tf: Float64Array, terrain: TerrainGeometry, terrainPos: Float64Array, sx: number, sy: number, sz: number, id: number): void {
        // 世界方向 → 局部方向（旋转矩阵的转置）
        const localDir = this._localDir.elements;
        localDir[0] = sx * tf[3] + sy * tf[6] + sz * tf[9];
        localDir[1] = sx * tf[4] + sy * tf[7] + sz * tf[10];
        localDir[2] = sx * tf[5] + sy * tf[8] + sz * tf[11];
        convex.computeLocalSupportingVertexExact(this._localDir, this._support);

        // 局部支撑点 → 世界坐标
        const support = this._support.elements;
        const px = support[0] * tf[3] + support[1] * tf[4] + support[2] * tf[5] + tf[0];
        const py = support[0] * tf[6] + support[1] * tf[7] + support[2] * tf[8] + tf[1];
        const pz = support[0] * tf[9] + support[1] * tf[10] + support[2] * tf[11] + tf[2];

        const localX = px - terrainPos[0];
        const localZ = pz - terrainPos[2];
        if (!this._insideTerrainXZ(localX, localZ, terrain)) return;

        const normal = this._normal;
        const height = terrain.sampleSurfaceLocal(localX, localZ, normal);
        const depth = (terrainPos[1] + height - py) * normal[1];
        this._addCandidate(px, py, pz, normal[0], normal[1], normal[2], depth, id);
    }

    /**
     * 生成单个采样球的接触候选点。
     * 核心逻辑：把球心沿采样点处的地形法线投影到地表三角面所在平面，
     * 穿透深度 = 半径 - 球心到该平面的有符号距离，形状侧接触点 = 球心 - 法线 × 半径。
     * @param {number} cx - 球心 X（世界坐标）
     * @param {number} cy - 球心 Y（世界坐标）
     * @param {number} cz - 球心 Z（世界坐标）
     * @param {number} radius - 球半径
     * @param {TerrainGeometry} terrain - 地形几何对象
     * @param {Float64Array} terrainPos - 地形变换的平移分量
     * @param {number} id - 该采样点的稳定标识
     * @returns {void}
     */
    private _gatherSphereCandidate(cx: number, cy: number, cz: number, radius: number, terrain: TerrainGeometry, terrainPos: Float64Array, id: number): void {
        const localX = cx - terrainPos[0];
        const localZ = cz - terrainPos[2];
        if (!this._insideTerrainXZ(localX, localZ, terrain)) return;

        const normal = this._normal;
        const height = terrain.sampleSurfaceLocal(localX, localZ, normal);
        const terrainY = terrainPos[1] + height;
        // 球心到过 (cx, terrainY, cz) 的切平面（该点所在三角面）沿法线方向的有符号距离（正值表示球心在面上方）
        const signedDistance = (cy - terrainY) * normal[1];
        const depth = radius - signedDistance;
        this._addCandidate(
            cx - normal[0] * radius,
            cy - normal[1] * radius,
            cz - normal[2] * radius,
            normal[0], normal[1], normal[2],
            depth, id
        );
    }

    /**
     * 判断地形局部 XZ 坐标是否落在地形水平范围内（带线性容差，避免边缘外侧跳变）。
     * @param {number} localX - 地形局部 X
     * @param {number} localZ - 地形局部 Z
     * @param {TerrainGeometry} terrain - 地形几何对象
     * @returns {boolean} 是否在地形范围内
     */
    private _insideTerrainXZ(localX: number, localZ: number, terrain: TerrainGeometry): boolean {
        const slop = CONSTANT.SETTING_LINEAR_SLOP;
        const halfX = terrain.xSize / 2;
        const halfZ = terrain.zSize / 2;
        return localX >= -halfX - slop && localX <= halfX + slop && localZ >= -halfZ - slop && localZ <= halfZ + slop;
    }

    /**
     * 记录一个接触候选点（未穿透的候选直接丢弃）。
     * 注意：判定阈值是 0 而不是 SETTING_LINEAR_SLOP —— 求解器会把静置物体维持在“穿透量=容差”的
     * 平衡态上，若这里用容差过滤，同一平面上的其余接触点都会被丢弃，导致箱体只剩单点接触而不稳定。
     * @param {number} px - 形状表面点 X（世界坐标）
     * @param {number} py - 形状表面点 Y（世界坐标）
     * @param {number} pz - 形状表面点 Z（世界坐标）
     * @param {number} nx - 该点处地形法线 X
     * @param {number} ny - 该点处地形法线 Y
     * @param {number} nz - 该点处地形法线 Z
     * @param {number} depth - 沿地形法线的穿透深度
     * @param {number} id - 接触点稳定标识
     * @returns {void}
     */
    private _addCandidate(px: number, py: number, pz: number, nx: number, ny: number, nz: number, depth: number, id: number): void {
        if (depth <= 0) return;
        if (this._numCandidates >= this.MAX_CANDIDATES) return;
        const i = this._numCandidates++;
        const i3 = i * 3;
        this._candPos[i3] = px;
        this._candPos[i3 + 1] = py;
        this._candPos[i3 + 2] = pz;
        this._candNormal[i3] = nx;
        this._candNormal[i3 + 1] = ny;
        this._candNormal[i3 + 2] = nz;
        this._candDepth[i] = depth;
        this._candId[i] = id;
    }

    /**
     * 把候选点整理成最终的接触流形输出。
     * 核心逻辑：
     * 1. 整组接触共用一个法线：取最深候选点处的地形法线；
     * 2. 选点：以最深点为起点，依次挑选“到已选点集合最小 XZ 距离最大”的候选点，最多 SETTING_MAX_MANIFOLD_POINTS 个，
     *    距离小于去重阈值的候选被视为同一接触点（同一平面上的多个支撑点会被分散保留）；
     * 3. 用公共法线重算各选中点的深度（depth = (地形高度 - 点高度) × 法线.y）并输出，
     *    保证 pos2 = pos1 + normal × depth，与流形按 (pos1 - pos2)·normal 复算的深度完全一致。
     * @param {DetectorResult} result - 碰撞检测结果容器
     * @param {TerrainGeometry} terrain - 地形几何对象
     * @param {Float64Array} terrainPos - 地形变换的平移分量
     * @returns {void}
     */
    private _finalizeCandidates(result: DetectorResult, terrain: TerrainGeometry, terrainPos: Float64Array): void {
        const num = this._numCandidates;
        if (num === 0) return;

        // 1. 公共法线取自最深候选点
        let deepest = 0;
        for (let i = 1; i < num; i++) {
            if (this._candDepth[i] > this._candDepth[deepest]) deepest = i;
        }
        const d3 = deepest * 3;
        const nx = this._candNormal[d3];
        const ny = this._candNormal[d3 + 1];
        const nz = this._candNormal[d3 + 2];

        // 2. 最大分散度选点
        const maxPoints = CONSTANT.SETTING_MAX_MANIFOLD_POINTS;
        const cellSize = Math.min(terrain.xSize / terrain.xSegments, terrain.zSize / terrain.zSegments);
        const dedupe = cellSize * DEDUPE_CELL_RATIO;
        const dedupeSq = dedupe * dedupe;
        const selected = this._selected;
        const mark = this._selectedMark;
        for (let i = 0; i < num; i++) mark[i] = 0;
        selected[0] = deepest;
        mark[deepest] = 1;
        let count = 1;
        while (count < maxPoints) {
            let best = -1;
            let bestScore = -1;
            for (let i = 0; i < num; i++) {
                if (mark[i]) continue;
                const i3 = i * 3;
                let minDistSq = Number.POSITIVE_INFINITY;
                for (let k = 0; k < count; k++) {
                    const k3 = selected[k] * 3;
                    const dx = this._candPos[i3] - this._candPos[k3];
                    const dz = this._candPos[i3 + 2] - this._candPos[k3 + 2];
                    const distSq = dx * dx + dz * dz;
                    if (distSq < minDistSq) minDistSq = distSq;
                }
                if (minDistSq > bestScore) {
                    bestScore = minDistSq;
                    best = i;
                }
            }
            if (best < 0 || bestScore <= dedupeSq) break;
            selected[count++] = best;
            mark[best] = 1;
        }

        // 3. 以公共法线重算深度并写入结果
        let added = 0;
        for (let k = 0; k < count; k++) {
            const i = selected[k];
            const i3 = i * 3;
            const px = this._candPos[i3];
            const py = this._candPos[i3 + 1];
            const pz = this._candPos[i3 + 2];
            const height = terrain.sampleHeightLocal(px - terrainPos[0], pz - terrainPos[2]);
            const depth = (terrainPos[1] + height - py) * ny;
            if (depth <= 0) continue;
            this.addPoint(result,
                px, py, pz,
                px + nx * depth, py + ny * depth, pz + nz * depth,
                depth, this._candId[i]
            );
            added++;
        }
        if (added > 0) {
            this.setNormal(result, nx, ny, nz);
        }
    }
}

export { ConvexTerrainDetector };
