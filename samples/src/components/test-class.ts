import type {
    Engine,
    Entity,
    HookHandle,
    PerspectiveCameraComponent,
    Scene,
    Viewport,
} from '@fubojiao/render';

export abstract class TestClass {
    protected onResize?: () => void;
    protected loops: Array<ReturnType<typeof setInterval>> = [];
    protected hooks: HookHandle[] = [];
    protected disposers: Array<() => void> = [];

    public abstract setup(canvas: HTMLCanvasElement): Promise<Engine>;

    protected trackHook(handle: HookHandle): HookHandle {
        this.hooks.push(handle);
        return handle;
    }

    protected trackDisposer(disposer: () => void): void {
        this.disposers.push(disposer);
    }

    protected createViewport(
        engine: Engine,
        canvas: HTMLCanvasElement,
        scene: Scene,
        cameraEntity: Entity,
        cameraComponent: PerspectiveCameraComponent
    ): Viewport {
        const viewport = engine.addViewport({
            scene,
            camera: cameraEntity,
            x: 0,
            y: 0,
            width: 1,
            height: 1,
            name: 'sample-main',
        });

        this.onResize = () => {
            const rect = canvas.getBoundingClientRect();
            const width = Math.max(Math.floor(rect.width) || canvas.clientWidth || canvas.width || 800, 1);
            const height = Math.max(Math.floor(rect.height) || canvas.clientHeight || canvas.height || 600, 1);
            engine.setSize(width, height);
            cameraComponent.aspect = width / height;
        };
        window.addEventListener('resize', this.onResize);
        this.onResize();
        return viewport;
    }

    public destroy(): void {
        for (const dispose of this.disposers.splice(0).reverse()) {
            dispose();
        }
        for (const hook of this.hooks.splice(0)) {
            hook.dispose();
        }
        for (const loop of this.loops.splice(0)) {
            clearInterval(loop);
        }
        if (this.onResize) {
            window.removeEventListener('resize', this.onResize);
            this.onResize = undefined;
        }
    }
}
