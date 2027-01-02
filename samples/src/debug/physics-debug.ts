import {
    BaseLineComponent,
    BaseLineGeometry,
    BaseLineMaterial,
    COLOR_SPACE,
    Color3,
    Entity,
    Scene,
    TOPOLOGY,
} from '@fubojiao/render';

export interface DebugPoint {
    x: number;
    y: number;
    z: number;
}

export interface DebugLine {
    readonly entity: Entity;
    readonly geometry: BaseLineGeometry;
    readonly positions: Float32Array;
    readonly colors: Float32Array;
    setSegment(index: number, start: DebugPoint, end: DebugPoint): void;
    setSegmentColor(index: number, color: Color3): void;
    commitPositions(): void;
    commitColors(): void;
    dispose(): void;
}

export function createDebugLine(scene: Scene, segmentCount: number, name = 'DebugLine'): DebugLine {
    const positions = new Float32Array(segmentCount * 2 * 3);
    const colors = new Float32Array(segmentCount * 2 * 4);
    for (let i = 0; i < segmentCount * 2; i++) {
        const offset = i * 4;
        colors[offset] = 1;
        colors[offset + 1] = 1;
        colors[offset + 2] = 1;
        colors[offset + 3] = 1;
    }

    const geometry = new BaseLineGeometry({
        name: `${name}-geometry`,
        positions,
        colors,
        colorsColorSpace: COLOR_SPACE.LINEAR_SRGB,
    });
    // @fubojiao/render 0.2.0 的 base-line 片元使用向 swizzle 赋值（WGSL 不允许），
    // 关闭雾效与 sRGB 解码可跳过这两个分支；同时产物的字段初始化会清掉 _colors，需恢复。
    (geometry as unknown as { _colors?: Float32Array })._colors = colors;
    const material = new BaseLineMaterial({
        name: `${name}-material`,
        drawMode: TOPOLOGY.LINE_LIST,
    });
    material.fogEnabled = false;
    const entity = new Entity(name);
    entity.addComponent(new BaseLineComponent(geometry, material, { name }));
    scene.add(entity);

    return {
        entity,
        geometry,
        positions,
        colors,
        setSegment(index, start, end) {
            const offset = index * 6;
            positions[offset] = start.x;
            positions[offset + 1] = start.y;
            positions[offset + 2] = start.z;
            positions[offset + 3] = end.x;
            positions[offset + 4] = end.y;
            positions[offset + 5] = end.z;
        },
        setSegmentColor(index, color) {
            for (let i = 0; i < 2; i++) {
                const offset = (index * 2 + i) * 4;
                colors[offset] = color.r;
                colors[offset + 1] = color.g;
                colors[offset + 2] = color.b;
                colors[offset + 3] = 1;
            }
        },
        commitPositions() {
            geometry.updatePositions(positions);
        },
        commitColors() {
            geometry.updateColors(colors);
        },
        dispose() {
            scene.remove(entity);
            geometry.destroy();
            material.destroy();
        },
    };
}
