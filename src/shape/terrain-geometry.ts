import Geometry from "./geometry";
import { GEOMETRY_TYPE } from '../constant';
import Aabb from "../common/aabb";
import Transform from "../common/transform";
import RayCastHit from "./ray-cast-hit";
import { CONSTANT } from "../constant";
import Method from "../common/method";

/** 射线与三角面平行的判定容差，相对 |edge1|×|edge2|（与三角形面积同量纲，避免细密网格被误判为平行） */
const RAY_DETERMINANT_EPS = 1e-9;
/** 射线方向分量为 0 的判定阈值（slab 裁剪用） */
const RAY_AXIS_EPS = 1e-12;
/** 射线三角形重心坐标越界容差（射线正好落在共享边上时避免两侧三角形都拒绝） */
const RAY_BARY_EPS = 1e-9;
/** 射线命中参数 t 的最小有效值（世界距离），避免起点处自相交 */
const RAY_T_EPS = 1e-9;

/**
 * 地形几何体类。
 * 实现基于网格的高度场地形几何体，支持自定义X/Z轴尺寸、分段数和高度数据，
 * 是物理引擎中用于地面、山坡、不规则地形碰撞检测的核心类。内部以二维网格存储高度数据，
 * 实现高精度的射线-地形相交检测（逐三角形检测），支持动态更新地形高度。
 *
 * 地表约定：
 * - 每个网格单元沿对角线 v0-v2 拆分为两个三角形，射线检测（rayCastLocal）与表面采样
 *   （sampleSurfaceLocal/sampleHeightLocal/sampleNormalLocal）共用同一套剖分，保证物理接触、
 *   射线命中、高度查询得到的是同一个表面；
 * - 地形是单值高度场，表面法线恒朝 +Y（无悬垂），且不支持旋转/缩放（刚体与形状层均会拒绝）。
 */
export default class TerrainGeometry extends Geometry {
    /**
     * 地形X轴总尺寸（宽度）。
     * 地形在X轴方向的总长度，地形范围为 [-xSize/2, xSize/2]
     */
    public xSize: number;

    /**
     * 地形Z轴总尺寸（长度）。
     * 地形在Z轴方向的总长度，地形范围为 [-zSize/2, zSize/2]
     */
    public zSize: number;

    /**
     * X轴方向的分段数。
     * 将X轴总尺寸划分为xSegments个等分，每个分段宽度 = xSize/xSegments
     */
    public xSegments: number;

    /**
     * Z轴方向的分段数。
     * 将Z轴总尺寸划分为zSegments个等分，每个分段长度 = zSize/zSegments
     */
    public zSegments: number;

    /**
     * 地形高度数据数组（Float64Array）。
     * 存储地形网格每个顶点的高度值，索引计算规则：index = x*(zSegments+1) + z，
     * 其中x∈[0,xSegments]，z∈[0,zSegments]，总长度 = (xSegments+1)*(zSegments+1)
     */
    public heights: Float64Array;

    /**
     * 最小/最大高度缓存（私有）。
     * 高度数据变更后不会立即重算，等首次读取 minHeight/maxHeight 时再刷新，
     * 保证批量改高度时不会退化成 O(N²)。
     */
    private _minHeight = 0;
    private _maxHeight = 0;
    /** minHeight/maxHeight 缓存是否已失效 */
    private _minMaxDirty = true;
    /** 高度数据是否发生变更且尚未同步到碰撞包围盒 */
    private _boundsDirty = false;

    /**
     * 地形最小高度值（只读）。
     * 从高度数据中计算出的最小高度；高度变更后首次访问时会自动重算缓存。
     */
    public get minHeight(): number {
        if (this._minMaxDirty) this._calcMinMaxHeight();
        return this._minHeight;
    }

    /**
     * 地形最大高度值（只读）。
     * 从高度数据中计算出的最大高度；高度变更后首次访问时会自动重算缓存。
     */
    public get maxHeight(): number {
        if (this._minMaxDirty) this._calcMinMaxHeight();
        return this._maxHeight;
    }

    /**
     * 构造函数：创建地形几何体实例。
     * 核心逻辑：
     * 1. 验证输入参数合法性，尺寸和分段数必须为正数；
     * 2. 标准化高度数据为Float64Array格式，自动补全缺失数据或截断过长数据；
     * 3. 计算地形最小/最大高度，初始化物理质量属性。
     * 注意：高度数据为空或格式错误时会抛出异常，非有限数值会被替换为0。
     * @param {number} xSize - X轴总尺寸（必须>0）
     * @param {number} zSize - Z轴总尺寸（必须>0）
     * @param {number} xSegments - X轴分段数（必须>0）
     * @param {number} zSegments - Z轴分段数（必须>0）
     * @param {number[][] | Float64Array} heights - 地形高度数据
     */
    constructor(xSize: number, zSize: number, xSegments: number, zSegments: number, heights: number[][] | Float64Array) {
        super(GEOMETRY_TYPE.TERRAIN);

        if (xSize <= 0 || zSize <= 0 || xSegments <= 0 || zSegments <= 0) {
            throw new Error("Terrain size and segment count must be positive numbers.");
        }
        this.xSize = xSize;
        this.zSize = zSize;
        this.xSegments = xSegments;
        this.zSegments = zSegments;

        const totalLength = (xSegments + 1) * (zSegments + 1);

        if (!heights || (heights instanceof Float64Array && heights.length === 0) ||
            (Array.isArray(heights) && heights.length === 0)) {
            throw new Error("Terrain height data cannot be empty.");
        }

        if (heights instanceof Float64Array) {
            if (heights.length !== totalLength) {
                console.warn(`Terrain height data length(${heights.length}) does not match (${totalLength}). Default values will be automatically filled.`);
            }
            this.heights = new Float64Array(totalLength);
            const copyLen = Math.min(heights.length, totalLength);
            for (let i = 0; i < copyLen; i++) {
                const h = heights[i];
                this.heights[i] = isFinite(h) ? h : 0;
            }
        } else {
            this.heights = new Float64Array(totalLength).fill(0);
            const maxX = Math.min(heights.length, xSegments + 1);
            for (let x = 0; x < maxX; x++) {
                const row = heights[x] || [];
                const maxZ = Math.min(row.length, zSegments + 1);
                for (let z = 0; z < maxZ; z++) {
                    const h = isFinite(row[z]) ? row[z] : 0;
                    const index = x * (zSegments + 1) + z;
                    this.heights[index] = h;
                }
            }
        }

        this._calcMinMaxHeight();
        this.updateMass();
    }

    /**
     * 重算地形的最小/最大高度缓存。
     * 遍历所有高度数据刷新 _minHeight/_maxHeight，是计算AABB和射线检测快速剔除的基础。
     * 仅由 minHeight/maxHeight 的读取或高度变更后的首次访问触发。
     * @returns {void}
     */
    private _calcMinMaxHeight(): void {
        let min = Number.POSITIVE_INFINITY;
        let max = Number.NEGATIVE_INFINITY;

        for (let i = 0; i < this.heights.length; i++) {
            const h = this.heights[i];
            if (h < min) min = h;
            if (h > max) max = h;
        }
        this._minHeight = min;
        this._maxHeight = max;
        this._minMaxDirty = false;
    }

    /**
     * 更新地形的物理质量属性。
     * 地形作为静态几何体，体积和转动惯量系数均设为0，
     * 无需参与物理模拟的质量计算。
     * @returns {void}
     */
    public updateMass(): void {
        this.volume = 0;
        this.inertiaCoeff.fill(0);
    }

    /**
     * 计算地形在指定变换下的世界坐标系AABB。
     * 核心逻辑：
     * 1. X/Z轴范围基于地形尺寸和变换矩阵平移分量计算；
     * 2. Y轴范围基于地形最小/最大高度和变换矩阵平移分量计算；
     * 3. 将计算结果同步到aabbComputed属性。
     * 注意：高度场只支持平移，变换矩阵的旋转/缩放分量会被忽略
     * （刚体层禁止地形旋转，形状层 setLocalTransform 也会拒绝地形旋转/缩放）。
     * @param {Aabb} _aabb - 输出参数，存储计算后的世界AABB
     * @param {Transform} _tf - 地形的变换矩阵（仅使用平移分量）
     * @returns {void}
     */
    public computeAabb(_aabb: Aabb, _tf: Transform): void {
        const aabb = _aabb.elements;
        const tf = _tf.elements;

        const halfX = this.xSize / 2;
        const halfZ = this.zSize / 2;

        aabb[0] = tf[0] - halfX;
        aabb[1] = tf[1] + this.minHeight;
        aabb[2] = tf[2] - halfZ;
        aabb[3] = tf[0] + halfX;
        aabb[4] = tf[1] + this.maxHeight;
        aabb[5] = tf[2] + halfZ;
        Method.copyElements(aabb, this.aabbComputed.elements);
    }

    /**
     * 计算地形高度数据的索引。
     * 转换二维网格坐标为一维数组索引，公式：index = x*(zSegments+1) + z。
     * @param {number} x - X轴网格索引（0~xSegments）
     * @param {number} z - Z轴网格索引（0~zSegments）
     * @returns {number} 高度数组的一维索引
     */
    private _getIndex(x: number, z: number): number {
        return x * (this.zSegments + 1) + z;
    }

    /**
     * 局部坐标系下的射线-地形相交检测。
     * 核心逻辑：
     * 1. 快速剔除：射线沿Y方向与地形高度范围无交集的直接返回false；
     * 2. 线段裁剪：把射线参数区间裁剪到地形包围盒（X/Z 范围 + 高度范围）内，
     *    再由裁剪后的线段换算出需要遍历的网格区间（避免遍历整个网格，
     *    也修正了“两端点都在范围外但线段穿过地形”的漏检）；
     * 3. 网格遍历：将网格单元拆分为两个三角形（对角线 v0-v2），逐三角形检测相交；
     * 4. 结果筛选：记录最近命中，输出命中点、朝上的表面法线与参数比例。
     * 说明：法线恒朝 +Y（高度场无悬垂），与其它几何体“外法线”的语义一致。
     * @param {number} beginX - 射线起点X坐标（局部坐标系）
     * @param {number} beginY - 射线起点Y坐标（局部坐标系）
     * @param {number} beginZ - 射线起点Z坐标（局部坐标系）
     * @param {number} endX - 射线终点X坐标（局部坐标系）
     * @param {number} endY - 射线终点Y坐标（局部坐标系）
     * @param {number} endZ - 射线终点Z坐标（局部坐标系）
     * @param {RayCastHit} hit - 输出参数，存储射线检测结果
     * @returns {boolean} 射线是否与地形相交（true：相交，false：未相交）
     */
    public rayCastLocal(beginX: number, beginY: number, beginZ: number, endX: number, endY: number, endZ: number, hit: RayCastHit): boolean {
        const dy = endY - beginY;
        if (dy > 0 && beginY > this.maxHeight) {
            return false;
        }
        if (dy < 0 && beginY < this.minHeight) {
            return false;
        }

        const dx = endX - beginX;
        const dz = endZ - beginZ;
        const rayLen = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (rayLen < CONSTANT.SETTING_LINEAR_SLOP) return false;

        const invLen = 1 / rayLen;
        const dirX = dx * invLen;
        const dirY = dy * invLen;
        const dirZ = dz * invLen;

        const halfX = this.xSize / 2;
        const halfZ = this.zSize / 2;

        // 线段-AABB 裁剪：tMin/tMax 为世界距离参数，仅保留落在 X/Z 范围内的有效区间
        // （Y 方向不参与裁剪：平坦地形的 AABB 在 Y 上是零厚度，裁剪会把命中区间压缩成一个点）
        let tMin = 0;
        let tMax = rayLen;
        if (Math.abs(dirX) > RAY_AXIS_EPS) {
            const inv = 1 / dirX;
            const a = (-halfX - beginX) * inv;
            const b = (halfX - beginX) * inv;
            const lo = a < b ? a : b;
            const hi = a < b ? b : a;
            if (lo > tMin) tMin = lo;
            if (hi < tMax) tMax = hi;
        } else if (beginX < -halfX || beginX > halfX) {
            return false;
        }
        if (Math.abs(dirZ) > RAY_AXIS_EPS) {
            const inv = 1 / dirZ;
            const a = (-halfZ - beginZ) * inv;
            const b = (halfZ - beginZ) * inv;
            const lo = a < b ? a : b;
            const hi = a < b ? b : a;
            if (lo > tMin) tMin = lo;
            if (hi < tMax) tMax = hi;
        } else if (beginZ < -halfZ || beginZ > halfZ) {
            return false;
        }
        if (tMin > tMax) return false;

        const xStep = this.xSize / this.xSegments;
        const zStep = this.zSize / this.zSegments;
        const clipBeginX = beginX + dirX * tMin;
        const clipEndX = beginX + dirX * tMax;
        const clipBeginZ = beginZ + dirZ * tMin;
        const clipEndZ = beginZ + dirZ * tMax;

        let x0 = Math.floor((Math.min(clipBeginX, clipEndX) + halfX) / xStep);
        let x1 = Math.floor((Math.max(clipBeginX, clipEndX) + halfX) / xStep);
        let z0 = Math.floor((Math.min(clipBeginZ, clipEndZ) + halfZ) / zStep);
        let z1 = Math.floor((Math.max(clipBeginZ, clipEndZ) + halfZ) / zStep);
        if (x0 < 0) x0 = 0;
        else if (x0 > this.xSegments - 1) x0 = this.xSegments - 1;
        if (z0 < 0) z0 = 0;
        else if (z0 > this.zSegments - 1) z0 = this.zSegments - 1;
        if (x1 < 0) x1 = 0;
        else if (x1 > this.xSegments - 1) x1 = this.xSegments - 1;
        if (z1 < 0) z1 = 0;
        else if (z1 > this.zSegments - 1) z1 = this.zSegments - 1;

        let closestT = Number.POSITIVE_INFINITY;
        let hitNormalX = 0, hitNormalY = 0, hitNormalZ = 0;
        let hitPosX = 0, hitPosY = 0, hitPosZ = 0;

        for (let x = x0; x <= x1; x++) {
            for (let z = z0; z <= z1; z++) {
                const v0x = -halfX + x * xStep;
                const v0z = -halfZ + z * zStep;
                const v1x = v0x + xStep;
                const v1z = v0z;
                const v2x = v1x;
                const v2z = v0z + zStep;
                const v3x = v0x;
                const v3z = v2z;

                const h0 = this.heights[this._getIndex(x, z)];
                const h1 = this.heights[this._getIndex(x + 1, z)];
                const h2 = this.heights[this._getIndex(x + 1, z + 1)];
                const h3 = this.heights[this._getIndex(x, z + 1)];

                const t1 = this._rayIntersectsTriangle(
                    beginX, beginY, beginZ, dirX, dirY, dirZ,
                    v0x, h0, v0z, v1x, h1, v1z, v2x, h2, v2z
                );

                const t2 = this._rayIntersectsTriangle(
                    beginX, beginY, beginZ, dirX, dirY, dirZ,
                    v0x, h0, v0z, v2x, h2, v2z, v3x, h3, v3z
                );

                if (t1 > RAY_T_EPS && t1 >= tMin - RAY_T_EPS && t1 <= tMax + RAY_T_EPS && t1 < closestT) {
                    closestT = t1;
                    [hitPosX, hitPosY, hitPosZ] = this._getRayPoint(beginX, beginY, beginZ, dirX, dirY, dirZ, t1);
                    [hitNormalX, hitNormalY, hitNormalZ] = this._calcTriangleNormal(v0x, h0, v0z, v1x, h1, v1z, v2x, h2, v2z);
                }
                if (t2 > RAY_T_EPS && t2 >= tMin - RAY_T_EPS && t2 <= tMax + RAY_T_EPS && t2 < closestT) {
                    closestT = t2;
                    [hitPosX, hitPosY, hitPosZ] = this._getRayPoint(beginX, beginY, beginZ, dirX, dirY, dirZ, t2);
                    [hitNormalX, hitNormalY, hitNormalZ] = this._calcTriangleNormal(v0x, h0, v0z, v2x, h2, v2z, v3x, h3, v3z);
                }
            }
        }

        if (closestT < Number.POSITIVE_INFINITY) {
            hit.fraction = closestT / rayLen;
            hit.position.elements[0] = hitPosX;
            hit.position.elements[1] = hitPosY;
            hit.position.elements[2] = hitPosZ;
            hit.normal.elements[0] = hitNormalX;
            hit.normal.elements[1] = hitNormalY;
            hit.normal.elements[2] = hitNormalZ;
            return true;
        }

        return false;
    }

    /**
     * 射线-三角形相交检测（Möller-Trumbore算法）。
     * 实现经典的Möller-Trumbore射线三角形相交算法，
     * 检测射线是否与三角形相交，并返回相交点的射线参数t（沿射线方向的距离）。
     *
     * 容差说明：
     * - 行列式 a 与三角形面积同量纲（≈|edge1|·|edge2|·|dir·n|），必须使用相对容差判定“射线与面平行”，
     *   若用线性容差（如 SETTING_LINEAR_SLOP），细密网格的小三角形会被一律判为平行而漏检；
     * - 重心坐标使用极小容差，避免射线正好落在两个三角形的共享边上时两侧都被拒绝；
     * - t 的最小值使用世界距离容差，避免射线起点处的自相交。
     * @param {number} rayOriginX - 射线起点X
     * @param {number} rayOriginY - 射线起点Y
     * @param {number} rayOriginZ - 射线起点Z
     * @param {number} rayDirX - 射线方向X（归一化）
     * @param {number} rayDirY - 射线方向Y（归一化）
     * @param {number} rayDirZ - 射线方向Z（归一化）
     * @param {number} v0x - 三角形顶点0 X
     * @param {number} v0y - 三角形顶点0 Y
     * @param {number} v0z - 三角形顶点0 Z
     * @param {number} v1x - 三角形顶点1 X
     * @param {number} v1y - 三角形顶点1 Y
     * @param {number} v1z - 三角形顶点1 Z
     * @param {number} v2x - 三角形顶点2 X
     * @param {number} v2y - 三角形顶点2 Y
     * @param {number} v2z - 三角形顶点2 Z
     * @returns {number} 相交参数t（>0表示相交，-1表示不相交）
     */
    private _rayIntersectsTriangle(rayOriginX: number, rayOriginY: number, rayOriginZ: number, rayDirX: number, rayDirY: number, rayDirZ: number, v0x: number, v0y: number, v0z: number, v1x: number, v1y: number, v1z: number, v2x: number, v2y: number, v2z: number): number {
        const edge1x = v1x - v0x;
        const edge1y = v1y - v0y;
        const edge1z = v1z - v0z;
        const edge2x = v2x - v0x;
        const edge2y = v2y - v0y;
        const edge2z = v2z - v0z;

        const e1Len2 = edge1x * edge1x + edge1y * edge1y + edge1z * edge1z;
        const e2Len2 = edge2x * edge2x + edge2y * edge2y + edge2z * edge2z;
        if (e1Len2 <= 0 || e2Len2 <= 0) return -1;

        const hx = rayDirY * edge2z - rayDirZ * edge2y;
        const hy = rayDirZ * edge2x - rayDirX * edge2z;
        const hz = rayDirX * edge2y - rayDirY * edge2x;

        const a = edge1x * hx + edge1y * hy + edge1z * hz;
        const detEps = RAY_DETERMINANT_EPS * Math.sqrt(e1Len2 * e2Len2);
        if (a > -detEps && a < detEps) return -1;

        const f = 1 / a;
        const sx = rayOriginX - v0x;
        const sy = rayOriginY - v0y;
        const sz = rayOriginZ - v0z;

        const u = f * (sx * hx + sy * hy + sz * hz);
        if (u < -RAY_BARY_EPS || u > 1 + RAY_BARY_EPS) return -1;

        const qx = sy * edge1z - sz * edge1y;
        const qy = sz * edge1x - sx * edge1z;
        const qz = sx * edge1y - sy * edge1x;

        const v = f * (rayDirX * qx + rayDirY * qy + rayDirZ * qz);
        if (v < -RAY_BARY_EPS || u + v > 1 + RAY_BARY_EPS) return -1;

        const t = f * (edge2x * qx + edge2y * qy + edge2z * qz);
        return t > RAY_T_EPS ? t : -1;
    }

    /**
     * 计算射线参数t对应的三维坐标。
     * 公式：P = O + t*D，其中O为起点，D为归一化方向向量，t为距离。
     * @param {number} ox - 射线起点X
     * @param {number} oy - 射线起点Y
     * @param {number} oz - 射线起点Z
     * @param {number} dx - 射线方向X（归一化）
     * @param {number} dy - 射线方向Y（归一化）
     * @param {number} dz - 射线方向Z（归一化）
     * @param {number} t - 射线参数t
     * @returns {[number, number, number]} 射线t参数对应的三维坐标
     */
    private _getRayPoint(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, t: number): [number, number, number] {
        return [ox + dx * t, oy + dy * t, oz + dz * t];
    }

    /**
     * 计算三角形的归一化法向量（朝上）。
     * 通过三角形两条边的叉乘计算法向量并归一化。
     * 说明：网格三角形的顶点在 XZ 平面上是顺时针绕序，直接叉乘得到的是朝下的法线；
     * 高度场是单值曲面、外法线恒朝 +Y，因此这里统一翻转为朝上，与其它几何体“外法线”语义保持一致。
     * @param {number} v0x - 三角形顶点0 X
     * @param {number} v0y - 三角形顶点0 Y
     * @param {number} v0z - 三角形顶点0 Z
     * @param {number} v1x - 三角形顶点1 X
     * @param {number} v1y - 三角形顶点1 Y
     * @param {number} v1z - 三角形顶点1 Z
     * @param {number} v2x - 三角形顶点2 X
     * @param {number} v2y - 三角形顶点2 Y
     * @param {number} v2z - 三角形顶点2 Z
     * @returns {[number, number, number]} 归一化的三角形法向量（y 分量恒为正）
     */
    private _calcTriangleNormal(v0x: number, v0y: number, v0z: number, v1x: number, v1y: number, v1z: number, v2x: number, v2y: number, v2z: number): [number, number, number] {
        const ex1 = v1x - v0x;
        const ey1 = v1y - v0y;
        const ez1 = v1z - v0z;
        const ex2 = v2x - v0x;
        const ey2 = v2y - v0y;
        const ez2 = v2z - v0z;

        let nx = ey1 * ez2 - ez1 * ey2;
        let ny = ez1 * ex2 - ex1 * ez2;
        let nz = ex1 * ey2 - ey1 * ex2;

        const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
        if (len <= 0) return [0, 1, 0];
        const invLen = 1 / len;
        nx *= invLen; ny *= invLen; nz *= invLen;
        if (ny < 0) {
            nx = -nx; ny = -ny; nz = -nz;
        }
        return [nx, ny, nz];
    }

    /**
     * 采样地形表面（局部坐标系）。
     * 核心逻辑：
     * 1. 将局部坐标换算为网格浮点索引（越界按边界值收敛）；
     * 2. 判断落在单元的哪个三角形内（对角线 v0-v2 剖分，与 rayCastLocal 完全一致）；
     * 3. 按该三角形所在平面插值出高度；若传入 outNormal，同时输出该平面的单位法线（恒朝 +Y）。
     * 说明：射线检测与物理接触采样共用本方法，保证两者描述的是同一个表面
     * （旧实现用双线性插值，与三角化射线表面在鞍点单元上最大可差半个高度差）。
     * @param {number} localX - 地形局部坐标 X
     * @param {number} localZ - 地形局部坐标 Z
     * @param {Float64Array | null} [outNormal] - 可选输出参数，接收单位法线（长度至少 3）
     * @returns {number} 该位置的地形表面高度（局部 Y）
     */
    public sampleSurfaceLocal(localX: number, localZ: number, outNormal: Float64Array | null = null): number {
        const xStep = this.xSize / this.xSegments;
        const zStep = this.zSize / this.zSegments;
        const halfX = this.xSize / 2;
        const halfZ = this.zSize / 2;

        let gx = (localX + halfX) / xStep;
        let gz = (localZ + halfZ) / zStep;
        if (gx < 0) gx = 0;
        else if (gx > this.xSegments) gx = this.xSegments;
        if (gz < 0) gz = 0;
        else if (gz > this.zSegments) gz = this.zSegments;

        let x0 = Math.floor(gx);
        let z0 = Math.floor(gz);
        if (x0 > this.xSegments - 1) x0 = this.xSegments - 1;
        if (z0 > this.zSegments - 1) z0 = this.zSegments - 1;
        const tx = gx - x0;
        const tz = gz - z0;

        const h00 = this.heights[this._getIndex(x0, z0)];
        const h10 = this.heights[this._getIndex(x0 + 1, z0)];
        const h11 = this.heights[this._getIndex(x0 + 1, z0 + 1)];
        const h01 = this.heights[this._getIndex(x0, z0 + 1)];

        if (tx >= tz) {
            // 三角形 (v0, v1, v2)
            if (outNormal) {
                this._writeNormal(outNormal, -(h10 - h00) * zStep, xStep * zStep, -(h11 - h10) * xStep);
            }
            return h00 + (h10 - h00) * tx + (h11 - h10) * tz;
        }
        // 三角形 (v0, v2, v3)
        if (outNormal) {
            this._writeNormal(outNormal, -(h11 - h01) * zStep, xStep * zStep, -(h01 - h00) * xStep);
        }
        return h00 + (h11 - h01) * tx + (h01 - h00) * tz;
    }

    /**
     * 采样地形表面高度（局部坐标系）。
     * 等价于 sampleSurfaceLocal(localX, localZ, null)，仅返回高度。
     * @param {number} localX - 地形局部坐标 X
     * @param {number} localZ - 地形局部坐标 Z
     * @returns {number} 该位置的地形表面高度（局部 Y）
     */
    public sampleHeightLocal(localX: number, localZ: number): number {
        return this.sampleSurfaceLocal(localX, localZ, null);
    }

    /**
     * 采样地形表面法线（局部坐标系）。
     * 地形不支持旋转，因此局部法线与世界法线一致；返回值恒为单位向量且朝 +Y。
     * @param {number} localX - 地形局部坐标 X
     * @param {number} localZ - 地形局部坐标 Z
     * @param {Float64Array} out - 输出参数（长度至少 3）
     * @returns {Float64Array} 归一化后的法线（即 out）
     */
    public sampleNormalLocal(localX: number, localZ: number, out: Float64Array): Float64Array {
        this.sampleSurfaceLocal(localX, localZ, out);
        return out;
    }

    /**
     * 归一化并写入法线向量。
     * @param {Float64Array} out - 输出参数
     * @param {number} nx - 法线 X
     * @param {number} ny - 法线 Y
     * @param {number} nz - 法线 Z
     * @returns {void}
     */
    private _writeNormal(out: Float64Array, nx: number, ny: number, nz: number): void {
        const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
        if (len <= 0) {
            out[0] = 0; out[1] = 1; out[2] = 0;
            return;
        }
        const inv = 1 / len;
        out[0] = nx * inv; out[1] = ny * inv; out[2] = nz * inv;
    }

    /**
     * 更新地形指定网格顶点的高度。
     * 核心逻辑：
     * 1. 校验网格索引合法性与高度值的有限性，非法时抛出异常；
     * 2. 写入高度数据；
     * 3. 只置脏标记：minHeight/maxHeight 在下次读取时按需重算，碰撞包围盒在下一次物理步进时由
     *    World 统一刷新（见 boundsDirty），因此单点更新是 O(1)，批量改高度也不会退化成 O(N²)。
     * @param {number} x - X轴网格索引（0~xSegments）
     * @param {number} z - Z轴网格索引（0~zSegments）
     * @param {number} height - 新高度值（必须为有限数值）
     * @returns {void}
     * @throws {Error} 网格索引越界，或 height 不是有限数值
     */
    public updateHeight(x: number, z: number, height: number): void {
        if (x < 0 || x > this.xSegments || z < 0 || z > this.zSegments) {
            throw new Error(`Terrain index out of bounds:x=${x}, z=${z}(maximum:${this.xSegments}, ${this.zSegments})`);
        }
        if (!isFinite(height)) {
            throw new Error(`Terrain height must be a finite number:x=${x}, z=${z}, height=${height}`);
        }
        this.heights[this._getIndex(x, z)] = height;
        this._minMaxDirty = true;
        this._boundsDirty = true;
    }

    /**
     * 高度数据是否发生变更、且尚未同步到碰撞包围盒。
     * World 在步进前检查该标记，重算地形形状的 AABB 并唤醒与之接触的刚体。
     */
    public get boundsDirty(): boolean {
        return this._boundsDirty;
    }

    /**
     * 手动标记高度数据已变更。
     * 直接改写 heights 数组（绕过 updateHeight）后调用，使 min/max 缓存失效，
     * 并在下一次物理步进时刷新碰撞包围盒。
     * @returns {void}
     */
    public markHeightChanged(): void {
        this._minMaxDirty = true;
        this._boundsDirty = true;
    }

    /**
     * 清空包围盒脏标记（由 Shape/World 在重算 AABB 后调用）。
     * @returns {void}
     */
    public clearBoundsDirty(): void {
        this._boundsDirty = false;
    }

    /**
     * 获取地形指定网格顶点的高度。
     * 索引越界时按边界索引收敛（与 sampleSurfaceLocal 的边界行为一致），不会抛异常。
     * @param {number} x - X轴网格索引（0~xSegments）
     * @param {number} z - Z轴网格索引（0~zSegments）
     * @returns {number} 对应网格顶点的高度值
     */
    public getHeight(x: number, z: number): number {
        if (x < 0) x = 0;
        else if (x > this.xSegments) x = this.xSegments;
        if (z < 0) z = 0;
        else if (z > this.zSegments) z = this.zSegments;
        return this.heights[this._getIndex(x, z)];
    }
}

export { TerrainGeometry };