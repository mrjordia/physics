import { Color3, Vector3 } from '@fubojiao/render';
import type { Engine } from '@fubojiao/render';
import { TestClass } from './test-class';
import { attachOrbitControls } from '../sample-controls';
import { attachPhysicsStep } from '../physics-bridge';
import {
    createConvexHullBody,
    createGround,
    createHintOverlay,
    createSampleEngine,
    createSampleScene,
} from '../sample-scene';
import { createSampleWorld } from '../app-services';
import type { PolyhedronVertex } from '../debug/polyhedron-mesh';

interface PolyhedronShape {
    vertices: PolyhedronVertex[];
    faces: number[][];
}

function createTetrahedron(scale = 0.85): PolyhedronShape {
    return {
        vertices: [
            { x: scale, y: scale, z: scale },
            { x: scale, y: -scale, z: -scale },
            { x: -scale, y: scale, z: -scale },
            { x: -scale, y: -scale, z: scale },
        ],
        faces: [
            [0, 1, 2],
            [0, 3, 1],
            [0, 2, 3],
            [1, 3, 2],
        ],
    };
}

function createOctahedron(radius = 0.85): PolyhedronShape {
    return {
        vertices: [
            { x: radius, y: 0, z: 0 },
            { x: -radius, y: 0, z: 0 },
            { x: 0, y: radius, z: 0 },
            { x: 0, y: -radius, z: 0 },
            { x: 0, y: 0, z: radius },
            { x: 0, y: 0, z: -radius },
        ],
        faces: [
            [0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4],
            [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5],
        ],
    };
}

function createSquarePyramid(halfBase = 0.85, halfHeight = 0.8): PolyhedronShape {
    return {
        vertices: [
            { x: -halfBase, y: -halfHeight, z: -halfBase },
            { x: halfBase, y: -halfHeight, z: -halfBase },
            { x: halfBase, y: -halfHeight, z: halfBase },
            { x: -halfBase, y: -halfHeight, z: halfBase },
            { x: 0, y: halfHeight, z: 0 },
        ],
        faces: [
            [0, 1, 2, 3],
            [0, 1, 4],
            [1, 2, 4],
            [2, 3, 4],
            [3, 0, 4],
        ],
    };
}

function createHexagonalBipyramid(radius = 0.65, halfHeight = 1.0, sides = 6): PolyhedronShape {
    const vertices: PolyhedronVertex[] = [];
    for (let i = 0; i < sides; i++) {
        const angle = (i / sides) * Math.PI * 2;
        vertices.push({ x: Math.cos(angle) * radius, y: 0, z: Math.sin(angle) * radius });
    }
    const topIndex = vertices.length;
    vertices.push({ x: 0, y: halfHeight, z: 0 });
    const bottomIndex = vertices.length;
    vertices.push({ x: 0, y: -halfHeight, z: 0 });

    const faces: number[][] = [];
    for (let i = 0; i < sides; i++) {
        const next = (i + 1) % sides;
        faces.push([i, next, topIndex]);
        faces.push([next, i, bottomIndex]);
    }
    return { vertices, faces };
}

export class TestConvexHull extends TestClass {
    public async setup(canvas: HTMLCanvasElement): Promise<Engine> {
        const engine = await createSampleEngine(canvas);
        const { scene, cameraEntity, cameraComponent } = createSampleScene(new Vector3(0, 5.6, 10.5));
        const world = createSampleWorld();

        createGround(scene, world, { width: 24, height: 0.5, depth: 24 });

        createConvexHullBody(scene, world, {
            ...createTetrahedron(0.9),
            position: { x: -3.1, y: 5.4, z: 0 },
            angularVelocity: { x: 0.8, y: 0.4, z: 0.2 },
            color: new Color3(0.94, 0.62, 0.36),
            density: 1,
            friction: 0.55,
            restitution: 0.28,
            name: 'Tetrahedron',
        });

        createConvexHullBody(scene, world, {
            ...createOctahedron(0.9),
            position: { x: -1.05, y: 7.2, z: 0.8 },
            angularVelocity: { x: 0.3, y: -0.6, z: 0.5 },
            color: new Color3(0.46, 0.68, 0.96),
            density: 1,
            friction: 0.55,
            restitution: 0.28,
            name: 'Octahedron',
        });

        createConvexHullBody(scene, world, {
            ...createSquarePyramid(0.85, 0.8),
            position: { x: 1.1, y: 6.2, z: -0.7 },
            angularVelocity: { x: -0.4, y: 0.7, z: -0.2 },
            color: new Color3(0.42, 0.86, 0.62),
            density: 1,
            friction: 0.55,
            restitution: 0.28,
            name: 'SquarePyramid',
        });

        createConvexHullBody(scene, world, {
            ...createHexagonalBipyramid(0.7, 1.05, 6),
            position: { x: 3.2, y: 8.0, z: 0.2 },
            angularVelocity: { x: 0.2, y: 0.5, z: 0.6 },
            color: new Color3(0.76, 0.5, 0.98),
            density: 1,
            friction: 0.55,
            restitution: 0.28,
            name: 'HexagonalBipyramid',
        });

        const viewport = this.createViewport(engine, canvas, scene, cameraEntity, cameraComponent);
        const controls = attachOrbitControls(viewport, cameraEntity, canvas, {
            target: new Vector3(0, 2.0, 0),
            minDistance: 4,
            maxDistance: 42,
        });
        this.trackDisposer(controls.dispose);
        this.trackHook(attachPhysicsStep(viewport, world));
        this.trackDisposer(createHintOverlay(
            '凸包刚体与 GJK/EPA 碰撞\n' +
            '四面体、八面体、方锥与六棱双锥受重力坠落并与地面碰撞翻滚（颜色面法线由顶点自动朝外）'
        ));

        engine.start();
        return engine;
    }
}
