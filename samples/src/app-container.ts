import type { Engine } from '@fubojiao/render';
import { TestRigidBody } from './components/test-rigid-body';
import { TestContactFilter } from './components/test-contact-filter';
import { TestJoints } from './components/test-joints';
import { TestTerrain } from './components/test-terrain';
import { TestCharacter } from './components/test-character';
import { TestQuery } from './components/test-query';
import { TestConvexHull } from './components/test-convex-hull';
import { TestKinematicForce } from './components/test-kinematic-force';
import { TestRagdoll } from './components/test-ragdoll';
import { TestPerformance } from './components/test-performance';
import type { TestClass } from './components/test-class';

interface PhysicsSmokeState {
    ready: boolean;
    index: number;
    error: string | null;
    renderContext: boolean;
}

declare global {
    interface Window {
        __physicsSmoke?: PhysicsSmokeState;
    }
}

const SAMPLE_TITLES = [
    '基础刚体与碰撞形状',
    '接触事件与碰撞过滤',
    '关节与约束',
    '高度场地形',
    '角色控制器',
    '物理查询与射线检测',
    '凸包刚体与 GJK/EPA',
    '运动学刚体与施力',
    '布娃娃关节',
    '宽相位与性能监控',
];

export default class AppContainer {
    public body!: HTMLDivElement;
    public canvas!: HTMLCanvasElement;

    private engine: Engine | null = null;
    private currentTest: TestClass | null = null;
    private errorOverlay: HTMLDivElement | null = null;
    private readonly scripts: Array<new () => TestClass> = [
        TestRigidBody,
        TestContactFilter,
        TestJoints,
        TestTerrain,
        TestCharacter,
        TestQuery,
        TestConvexHull,
        TestKinematicForce,
        TestRagdoll,
        TestPerformance,
    ];

    constructor() {
        this.initializeCanvas();
        const params = new URLSearchParams(window.location.search);
        const testParam = params.get('test');
        const parsed = testParam !== null && testParam.trim() !== '' ? Number(testParam) : 8;
        const testIndex = Number.isFinite(parsed)
            ? Math.min(Math.max(Math.trunc(parsed), 0), this.scripts.length - 1)
            : 0;

        const smoke: PhysicsSmokeState = {
            ready: false,
            index: testIndex,
            error: null,
            renderContext: false,
        };
        window.__physicsSmoke = smoke;

        void this.start(testIndex, smoke);
        window.addEventListener('pagehide', () => this.dispose());
        window.dispatchEvent(new Event('page-loaded'));
    }

    private async start(index: number, smoke: PhysicsSmokeState): Promise<void> {
        const TestConstructor = this.scripts[index];
        try {
            const test = new TestConstructor();
            this.currentTest = test;
            const engine = await test.setup(this.canvas);
            this.engine = engine;
            smoke.renderContext = !!engine.renderContext;
            smoke.ready = true;
            console.info(`[physics-sample] #${index} ${SAMPLE_TITLES[index] ?? ''}`);
        } catch (error) {
            const message = error instanceof Error ? (error.stack || error.message) : String(error);
            console.error('[physics-sample] 场景初始化失败', error);
            smoke.error = message;
            this.showError(message);
        }
    }

    private showError(message: string): void {
        if (!this.errorOverlay) {
            const overlay = document.createElement('div');
            overlay.style.position = 'absolute';
            overlay.style.left = '0';
            overlay.style.top = '0';
            overlay.style.right = '0';
            overlay.style.bottom = '0';
            overlay.style.display = 'flex';
            overlay.style.alignItems = 'center';
            overlay.style.justifyContent = 'center';
            overlay.style.padding = '24px';
            overlay.style.boxSizing = 'border-box';
            overlay.style.background = 'rgba(8, 10, 14, 0.88)';
            overlay.style.color = '#ffd7d7';
            overlay.style.font = '14px/1.6 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
            overlay.style.whiteSpace = 'pre-wrap';
            overlay.style.overflow = 'auto';
            overlay.style.zIndex = '20';
            this.body.appendChild(overlay);
            this.errorOverlay = overlay;
        }
        this.errorOverlay.textContent =
            '示例初始化失败（渲染示例需要支持 WebGPU 的浏览器与显卡）\n\n' + message;
    }

    public dispose(): void {
        if (this.currentTest) {
            this.currentTest.destroy();
            this.currentTest = null;
        }
        if (this.engine) {
            this.engine.destroy();
            this.engine = null;
        }
    }

    private initializeCanvas(): void {
        const body = document.createElement('div');
        body.id = 'root-container-body';
        body.style.left = '0';
        body.style.right = '0';
        body.style.top = '0';
        body.style.bottom = '0';
        body.style.touchAction = 'none';
        body.style.position = 'absolute';
        body.style.display = 'block';
        body.style.backgroundColor = 'rgba(0,0,0,0)';

        const canvas = document.createElement('canvas');
        canvas.id = 'root-render-canvas';
        canvas.style.width = '100%';
        canvas.style.height = '100%';
        canvas.style.touchAction = 'none';
        canvas.style.position = 'absolute';
        canvas.style.display = 'block';
        canvas.style.outline = '0';
        body.appendChild(canvas);

        this.body = body;
        this.canvas = canvas;
    }
}
