import {
    OrbitControls,
    type OrbitControlsOptions,
} from '@fubojiao/addons/render/controls/orbit-controls';
import { Algebra, HOOK_ORDER, HOOK_PHASE, Vector3 } from '@fubojiao/render';
import type { Entity, Viewport } from '@fubojiao/render';

export type SampleOrbitControlsOptions = OrbitControlsOptions;

export interface SampleOrbitControlsHandle {
    readonly controls: OrbitControls;
    dispose(): void;
}

function resolveDefaultTarget(cameraEntity: Entity): Vector3 {
    const transform = cameraEntity.transformComponent;
    const position = transform.position;
    const forward = Algebra.RotateVecByQuat(
        new Vector3(0, 0, -1),
        transform.rotation,
        new Vector3()
    );
    const radius = Math.max(Math.hypot(position.x, position.y, position.z), 1);
    return new Vector3(
        position.x + forward.x * radius,
        position.y + forward.y * radius,
        position.z + forward.z * radius
    );
}

export function attachOrbitControls(
    viewport: Viewport,
    cameraEntity: Entity,
    domElement: HTMLElement,
    options: SampleOrbitControlsOptions = {}
): SampleOrbitControlsHandle {
    const controls = new OrbitControls(cameraEntity, domElement, {
        enableDamping: true,
        ...options,
        target: options.target ?? resolveDefaultTarget(cameraEntity),
    });
    const hook = viewport.addHook({
        phase: HOOK_PHASE.UPDATE,
        order: HOOK_ORDER.BEFORE_TRANSFORM,
        name: 'sample-orbit-controls',
        update: context => controls.update(context.delta),
    });
    let disposed = false;
    return {
        controls,
        dispose(): void {
            if (disposed) return;
            disposed = true;
            hook.dispose();
            controls.dispose();
        },
    };
}
