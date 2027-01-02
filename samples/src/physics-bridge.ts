import { HOOK_ORDER, HOOK_PHASE } from '@fubojiao/render';
import type { Entity, HookHandle, Viewport } from '@fubojiao/render';
import type { RigidBody, World } from '@fubojiao/physics';

export interface PhysicsStepOptions {
    fixedStep?: number;
    maxDelta?: number;
    onBeforeStep?: () => void;
    onStep?: (dt: number) => void;
}

export function createPhysicsTarget(entity: Entity) {
    return {
        id: entity.id,
        uuid: entity.id,
        userData: {} as Record<string, unknown>,
        position: entity.position,
        quaternion: entity.rotation,
    };
}

export function bindRigidBodyToEntity(rigidBody: RigidBody, entity: Entity): void {
    rigidBody.addObject3D(createPhysicsTarget(entity));
}

export function syncRigidBodyToEntity(rigidBody: RigidBody, entity: Entity): void {
    rigidBody.getPositionTo(entity.transformComponent.position);
    rigidBody.getOrientationTo(entity.transformComponent.rotation);
}

export function attachPhysicsStep(
    viewport: Viewport,
    world: World,
    options: PhysicsStepOptions = {}
): HookHandle {
    const fixedStep = options.fixedStep ?? 1 / 60;
    const maxDelta = options.maxDelta ?? 0.1;
    let accumulator = 0;

    return viewport.addHook({
        phase: HOOK_PHASE.UPDATE,
        order: HOOK_ORDER.AFTER_TRANSFORM,
        name: 'physics-step',
        dedupe: 'scene',
        update: (context) => {
            accumulator += Math.min(context.delta, maxDelta);
            while (accumulator >= fixedStep) {
                options.onBeforeStep?.();
                world.step(fixedStep);
                options.onStep?.(fixedStep);
                accumulator -= fixedStep;
            }
        },
    });
}
