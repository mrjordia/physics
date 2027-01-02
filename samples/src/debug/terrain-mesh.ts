import {
    AbstractMeshGeometry,
    Algebra,
    Color3,
    Entity,
    MeshComponent,
    MeshStandardMaterial,
    MESH_MATERIAL_SIDE,
    Scene,
} from '@fubojiao/render';
import type { AbstractMeshGeometryConfig } from '@fubojiao/render';
import type { TerrainGeometry } from '@fubojiao/physics';

interface TerrainMeshGeometryConfig extends Partial<AbstractMeshGeometryConfig> {
    terrain: TerrainGeometry;
}

/**
 * 将物理 Heightfield（TerrainGeometry）转为渲染网格。
 * 三角剖分与 TerrainGeometry.sampleSurfaceLocal 保持一致（对角线 v0-v2）。
 */
export class TerrainMeshGeometry extends AbstractMeshGeometry {
    constructor(terrain: TerrainGeometry) {
        super({
            name: 'terrain-mesh',
            generateTangents: false,
            terrain,
        } as TerrainMeshGeometryConfig);
        // @fubojiao/render 0.2.0 的产物字段初始化会把 _uv2s 重置为 undefined，
        // 导致 hasUv2 判断为 true 但顶点布局没有 uv2 槽位，显式恢复为 null。
        (this as unknown as { _uv2s: Float32Array | null })._uv2s = null;
    }

    private get terrain(): TerrainGeometry {
        return (this.config as unknown as TerrainMeshGeometryConfig).terrain;
    }

    protected generateMeshData(): void {
        const terrain = this.terrain;
        const xSegments = terrain.xSegments;
        const zSegments = terrain.zSegments;
        const xStep = terrain.xSize / xSegments;
        const zStep = terrain.zSize / zSegments;
        const halfX = terrain.xSize * 0.5;
        const halfZ = terrain.zSize * 0.5;
        const vertexCount = (xSegments + 1) * (zSegments + 1);

        const positions = new Float32Array(vertexCount * 3);
        const normals = new Float32Array(vertexCount * 3);
        const uvs = new Float32Array(vertexCount * 2);

        const heightAt = (x: number, z: number): number => terrain.heights[x * (zSegments + 1) + z];

        for (let x = 0; x <= xSegments; x++) {
            for (let z = 0; z <= zSegments; z++) {
                const index = x * (zSegments + 1) + z;
                const positionOffset = index * 3;
                const uvOffset = index * 2;

                positions[positionOffset] = -halfX + x * xStep;
                positions[positionOffset + 1] = heightAt(x, z);
                positions[positionOffset + 2] = -halfZ + z * zStep;

                uvs[uvOffset] = x / xSegments;
                uvs[uvOffset + 1] = z / zSegments;

                const xm = Math.max(0, x - 1);
                const xp = Math.min(xSegments, x + 1);
                const zm = Math.max(0, z - 1);
                const zp = Math.min(zSegments, z + 1);
                const dhdx = (heightAt(xp, z) - heightAt(xm, z)) / Math.max((xp - xm) * xStep, 1e-6);
                const dhdz = (heightAt(x, zp) - heightAt(x, zm)) / Math.max((zp - zm) * zStep, 1e-6);

                let nx = -dhdx;
                let ny = 1;
                let nz = -dhdz;
                const invLength = 1 / Math.hypot(nx, ny, nz);
                nx *= invLength;
                ny *= invLength;
                nz *= invLength;
                normals[positionOffset] = nx;
                normals[positionOffset + 1] = ny;
                normals[positionOffset + 2] = nz;
            }
        }

        const indices = new Uint16Array(xSegments * zSegments * 6);
        let cursor = 0;
        for (let x = 0; x < xSegments; x++) {
            for (let z = 0; z < zSegments; z++) {
                const i00 = x * (zSegments + 1) + z;
                const i10 = (x + 1) * (zSegments + 1) + z;
                const i11 = (x + 1) * (zSegments + 1) + (z + 1);
                const i01 = x * (zSegments + 1) + (z + 1);

                indices[cursor++] = i00;
                indices[cursor++] = i11;
                indices[cursor++] = i10;
                indices[cursor++] = i00;
                indices[cursor++] = i01;
                indices[cursor++] = i11;
            }
        }

        this._positions = positions;
        this._normals = normals;
        this._uvs = uvs;
        this._indices = vertexCount > 65535 ? new Uint32Array(indices) : indices;
    }

    protected updateSize(): void {
        const terrain = this.terrain;
        const halfX = terrain.xSize * 0.5;
        const halfZ = terrain.zSize * 0.5;
        const minHeight = terrain.minHeight;
        const maxHeight = terrain.maxHeight;
        Algebra.Set6(this.aabb, -halfX, minHeight, -halfZ, halfX, maxHeight, halfZ);
        const centerY = (minHeight + maxHeight) * 0.5;
        const halfY = (maxHeight - minHeight) * 0.5;
        Algebra.Set4(
            this.boundingSphere,
            0,
            centerY,
            0,
            Math.sqrt(halfX * halfX + halfY * halfY + halfZ * halfZ)
        );
    }
}

export interface TerrainMeshHandle {
    entity: Entity;
    geometry: TerrainMeshGeometry;
    material: MeshStandardMaterial;
}

export function createTerrainMeshEntity(scene: Scene, terrain: TerrainGeometry, color?: Color3): TerrainMeshHandle {
    const geometry = new TerrainMeshGeometry(terrain);
    const material = new MeshStandardMaterial({
        albedoColor: color ?? new Color3(0.34, 0.46, 0.36),
        roughness: 0.85,
        metallic: 0.0,
        side: MESH_MATERIAL_SIDE.DOUBLE,
    });
    const entity = new Entity('TerrainMesh');
    entity.addComponent(new MeshComponent(geometry, material));
    scene.add(entity);
    return { entity, geometry, material };
}
