import { Color3, Vector3 } from '@fubojiao/render';
import type { Engine } from '@fubojiao/render';
import { BROAD_PHASE_TYPE, Vec3, World } from '@fubojiao/physics';
import { TestClass } from './test-class';
import { attachOrbitControls } from '../sample-controls';
import { attachPhysicsStep } from '../physics-bridge';
import {
    createBoxBody,
    createGround,
    createHintOverlay,
    createSampleEngine,
    createSampleScene,
    createSphereBody,
} from '../sample-scene';

const COLOR_PALETTE: Array<[number, number, number]> = [
    [0.92, 0.58, 0.34],
    [0.4, 0.72, 0.96],
    [0.42, 0.86, 0.62],
    [0.76, 0.5, 0.98],
    [0.94, 0.84, 0.36],
    [0.94, 0.48, 0.56],
];

export class TestPerformance extends TestClass {
    public async setup(canvas: HTMLCanvasElement): Promise<Engine> {
        const params = new URLSearchParams(window.location.search);
        const useBruteForce = params.get('brute') === '1' || params.get('broadphase') === 'brute';
        const countParam = Number(params.get('count'));
        const bodyCount = Number.isFinite(countParam) && countParam > 0
            ? Math.min(Math.max(Math.trunc(countParam), 12), 180)
            : 72;

        const engine = await createSampleEngine(canvas);
        const { scene, cameraEntity, cameraComponent } = createSampleScene(new Vector3(0, 7.2, 14));
        const world = new World({
            gravity: new Vec3(0, -9.8, 0),
            intervalInSecond: 1 / 60,
            broadPhaseType: useBruteForce ? BROAD_PHASE_TYPE.BRUTE_FORCE : BROAD_PHASE_TYPE.BVH,
            stats: true,
        });

        createGround(scene, world, { width: 24, height: 0.5, depth: 24 });

        const gridSize = 6;
        const spacing = 1.45;
        const halfSpan = (gridSize - 1) * spacing * 0.5;
        for (let i = 0; i < bodyCount; i++) {
            const layer = Math.floor(i / (gridSize * gridSize));
            const cell = i % (gridSize * gridSize);
            const gridX = cell % gridSize;
            const gridZ = Math.floor(cell / gridSize);
            const jitter = ((i * 37) % 17) / 17 - 0.5;
            const position = {
                x: gridX * spacing - halfSpan + jitter * 0.24,
                y: 2.1 + layer * 1.55 + (cell % 3) * 0.14,
                z: gridZ * spacing - halfSpan - jitter * 0.18,
            };
            const rgb = COLOR_PALETTE[i % COLOR_PALETTE.length];
            const color = new Color3(rgb[0], rgb[1], rgb[2]);
            if (i % 2 === 0) {
                createBoxBody(scene, world, {
                    width: 0.86,
                    height: 0.86,
                    depth: 0.86,
                    position,
                    color,
                    density: 1,
                    friction: 0.45,
                    restitution: 0.25,
                    name: `PerfBox${i}`,
                });
            } else {
                createSphereBody(scene, world, {
                    radius: 0.42,
                    position,
                    color,
                    density: 1,
                    friction: 0.4,
                    restitution: 0.3,
                    name: `PerfSphere${i}`,
                });
            }
        }

        const statsPanel = document.createElement('div');
        statsPanel.style.position = 'fixed';
        statsPanel.style.right = '16px';
        statsPanel.style.top = '16px';
        statsPanel.style.zIndex = '10';
        statsPanel.style.padding = '8px 12px';
        statsPanel.style.borderRadius = '6px';
        statsPanel.style.background = 'rgba(15, 18, 26, 0.72)';
        statsPanel.style.color = '#c9e6ff';
        statsPanel.style.font = '12px/1.5 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
        statsPanel.style.pointerEvents = 'none';
        statsPanel.style.whiteSpace = 'pre-wrap';
        document.body.appendChild(statsPanel);
        this.trackDisposer(() => statsPanel.remove());

        const updateStats = (): void => {
            statsPanel.innerHTML = world.performance?.information ?? 'performance stats disabled';
        };
        updateStats();
        this.loops.push(setInterval(updateStats, 300));

        const viewport = this.createViewport(engine, canvas, scene, cameraEntity, cameraComponent);
        const controls = attachOrbitControls(viewport, cameraEntity, canvas, {
            target: new Vector3(0, 2.4, 0),
            minDistance: 5,
            maxDistance: 46,
        });
        this.trackDisposer(controls.dispose);
        this.trackHook(attachPhysicsStep(viewport, world));
        this.trackDisposer(createHintOverlay(
            `宽相位与性能监控（InfoDisplay）\n` +
            `当前宽相位：${useBruteForce ? 'BRUTE_FORCE' : 'BVH'}，动态刚体：${bodyCount}\n` +
            `地址追加 ?brute=1 使用 BRUTE_FORCE 对比，追加 ?count=150 可调整数量（12~180）`
        ));

        engine.start();
        return engine;
    }
}
