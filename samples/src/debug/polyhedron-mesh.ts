import {
    AbstractMeshGeometry,
    Algebra,
} from '@fubojiao/render';
import type { AbstractMeshGeometryConfig } from '@fubojiao/render';

export interface PolyhedronVertex {
    x: number;
    y: number;
    z: number;
}

interface PolyhedronMeshGeometryConfig extends Partial<AbstractMeshGeometryConfig> {
    vertices: PolyhedronVertex[];
    faces: number[][];
}

/**
 * 将凸包顶点与多边形面转为平直着色的渲染网格。
 * 面顶点顺序任意，会按「面质心相对原点朝外」自动修正法线与绕序（CCW）。
 */
export class PolyhedronMeshGeometry extends AbstractMeshGeometry {
    constructor(vertices: PolyhedronVertex[], faces: number[][]) {
        super({
            name: 'polyhedron-mesh',
            generateTangents: false,
            vertices,
            faces,
        } as PolyhedronMeshGeometryConfig);
        // @fubojiao/render 0.2.0 的产物字段初始化会把 _uv2s 重置为 undefined，
        // 导致 hasUv2 判断为 true 但顶点布局没有 uv2 槽位，显式恢复为 null。
        (this as unknown as { _uv2s: Float32Array | null })._uv2s = null;
    }

    private get configData(): PolyhedronMeshGeometryConfig {
        return this.config as unknown as PolyhedronMeshGeometryConfig;
    }

    protected generateMeshData(): void {
        const { vertices, faces } = this.configData;
        const positions: number[] = [];
        const normals: number[] = [];
        const uvs: number[] = [];
        const indices: number[] = [];
        let vertexCursor = 0;

        for (const face of faces) {
            if (face.length < 3) continue;
            const faceVertices = face.map((index) => vertices[index]);
            let cx = 0;
            let cy = 0;
            let cz = 0;
            for (const v of faceVertices) {
                cx += v.x;
                cy += v.y;
                cz += v.z;
            }
            cx /= faceVertices.length;
            cy /= faceVertices.length;
            cz /= faceVertices.length;

            const p0 = faceVertices[0];
            const p1 = faceVertices[1];
            const p2 = faceVertices[2];
            let nx = (p1.y - p0.y) * (p2.z - p0.z) - (p1.z - p0.z) * (p2.y - p0.y);
            let ny = (p1.z - p0.z) * (p2.x - p0.x) - (p1.x - p0.x) * (p2.z - p0.z);
            let nz = (p1.x - p0.x) * (p2.y - p0.y) - (p1.y - p0.y) * (p2.x - p0.x);
            const length = Math.hypot(nx, ny, nz);
            if (length < 1e-10) continue;
            nx /= length;
            ny /= length;
            nz /= length;

            const outward = nx * cx + ny * cy + nz * cz >= 0;
            if (!outward) {
                nx = -nx;
                ny = -ny;
                nz = -nz;
            }
            const ordered = outward ? faceVertices : [...faceVertices].reverse();

            const faceIndices: number[] = [];
            for (const v of ordered) {
                positions.push(v.x, v.y, v.z);
                normals.push(nx, ny, nz);
                uvs.push(0, 0);
                faceIndices.push(vertexCursor++);
            }
            for (let i = 1; i < faceIndices.length - 1; i++) {
                indices.push(faceIndices[0], faceIndices[i], faceIndices[i + 1]);
            }
        }

        this._positions = new Float32Array(positions);
        this._normals = new Float32Array(normals);
        this._uvs = new Float32Array(uvs);
        this._indices = vertexCursor > 65535 ? new Uint32Array(indices) : new Uint16Array(indices);
    }

    protected updateSize(): void {
        const vertices = this.configData.vertices;
        let minX = Infinity;
        let minY = Infinity;
        let minZ = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;
        let maxZ = -Infinity;
        for (const v of vertices) {
            if (v.x < minX) minX = v.x;
            if (v.y < minY) minY = v.y;
            if (v.z < minZ) minZ = v.z;
            if (v.x > maxX) maxX = v.x;
            if (v.y > maxY) maxY = v.y;
            if (v.z > maxZ) maxZ = v.z;
        }
        Algebra.Set6(this.aabb, minX, minY, minZ, maxX, maxY, maxZ);
        const centerX = (minX + maxX) * 0.5;
        const centerY = (minY + maxY) * 0.5;
        const centerZ = (minZ + maxZ) * 0.5;
        const halfX = (maxX - minX) * 0.5;
        const halfY = (maxY - minY) * 0.5;
        const halfZ = (maxZ - minZ) * 0.5;
        Algebra.Set4(
            this.boundingSphere,
            centerX,
            centerY,
            centerZ,
            Math.hypot(halfX, halfY, halfZ)
        );
    }
}
