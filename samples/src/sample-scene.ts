import {
    AbstractGeometry,
    AmbientLightComponent,
    BoxGeometry as RenderBoxGeometry,
    CapsuleGeometry as RenderCapsuleGeometry,
    Color3,
    ConeGeometry as RenderConeGeometry,
    CylinderGeometry as RenderCylinderGeometry,
    DirectionalLightComponent,
    Entity,
    Engine,
    MeshComponent,
    MeshStandardMaterial,
    MESH_MATERIAL_SIDE,
    PerspectiveCameraComponent,
    Quaternion,
    Scene,
    SphereGeometry as RenderSphereGeometry,
    UUID_MODE,
    Vector3,
} from '@fubojiao/render';
import {
    BoxGeometry as PhysicsBoxGeometry,
    CapsuleGeometry as PhysicsCapsuleGeometry,
    ConeGeometry as PhysicsConeGeometry,
    ConvexHullGeometry as PhysicsConvexHullGeometry,
    CylinderGeometry as PhysicsCylinderGeometry,
    Geometry as PhysicsGeometry,
    RIGID_BODY_TYPE,
    RigidBody,
    RigidBodyConfig,
    Shape,
    ShapeConfig,
    SphereGeometry as PhysicsSphereGeometry,
    World,
} from '@fubojiao/physics';
import type { ContactCallback } from '@fubojiao/physics';
import { bindRigidBodyToEntity } from './physics-bridge';
import { PolyhedronMeshGeometry } from './debug/polyhedron-mesh';
import type { PolyhedronVertex } from './debug/polyhedron-mesh';

export async function createSampleEngine(canvas: HTMLCanvasElement): Promise<Engine> {
    return Engine.Create({
        UUIDMode: UUID_MODE.PERFORMANCE,
        renderer: {
            canvas,
            antialias: true,
            depth: true,
        },
    });
}

export interface SampleSceneContext {
    scene: Scene;
    cameraEntity: Entity;
    cameraComponent: PerspectiveCameraComponent;
}

export function createSampleScene(cameraPosition = new Vector3(0, 5, 10)): SampleSceneContext {
    const scene = new Scene({});

    const cameraEntity = new Entity('MainCamera');
    const cameraComponent = new PerspectiveCameraComponent({ name: 'sample-camera' });
    cameraEntity.addComponent(cameraComponent);
    cameraEntity.transformComponent.position = cameraPosition;
    scene.add(cameraEntity);

    const ambientEntity = new Entity('AmbientLight');
    ambientEntity.addComponent(new AmbientLightComponent({ intensity: 0.5 }));
    scene.add(ambientEntity);

    const directionalEntity = new Entity('DirectionalLight');
    directionalEntity.addComponent(new DirectionalLightComponent({
        intensity: 2.2,
        direction: new Vector3(-1, -2, -1),
    }));
    scene.add(directionalEntity);

    return { scene, cameraEntity, cameraComponent };
}

export interface StandardMaterialOptions {
    roughness?: number;
    metallic?: number;
    opacity?: number;
    transparent?: boolean;
}

export function createStandardMaterial(
    color = new Color3(0.72, 0.76, 0.86),
    options: StandardMaterialOptions = {}
): MeshStandardMaterial {
    return new MeshStandardMaterial({
        albedoColor: color,
        roughness: options.roughness ?? 0.55,
        metallic: options.metallic ?? 0.05,
        opacity: options.opacity ?? 1,
        transparent: options.transparent ?? false,
    });
}

export interface RigidBodyRenderOptions {
    position?: { x: number; y: number; z: number };
    rotation?: { x: number; y: number; z: number; w: number };
    linearVelocity?: { x: number; y: number; z: number };
    angularVelocity?: { x: number; y: number; z: number };
    type?: RIGID_BODY_TYPE;
    density?: number;
    friction?: number;
    restitution?: number;
    collisionGroup?: number;
    collisionMask?: number;
    contactCallback?: ContactCallback;
    color?: Color3;
    material?: MeshStandardMaterial;
    name?: string;
    autoSleep?: boolean;
    linearDamping?: number;
    angularDamping?: number;
}

export interface RigidBodyHandle {
    body: RigidBody;
    entity: Entity;
    material: MeshStandardMaterial;
}

/**
 * 规避 @fubojiao/render 0.2.0 产物字段初始化把网格私有字段重置为 undefined 的问题：
 * `hasUv2` 使用 `!== null` 判断，undefined 会被误判为携带第二套 UV，导致管线校验失败。
 */
export function normalizeRenderGeometry<T extends AbstractGeometry>(geometry: T): T {
    const target = geometry as unknown as { _uv2s?: Float32Array | null };
    if (target._uv2s === undefined) {
        target._uv2s = null;
    }
    return geometry;
}

function createBody(
    scene: Scene,
    world: World,
    defaultName: string,
    physicsGeometry: PhysicsGeometry,
    renderGeometry: AbstractGeometry,
    options: RigidBodyRenderOptions
): RigidBodyHandle {
    const material = options.material ?? createStandardMaterial(options.color);
    const entity = new Entity(options.name ?? defaultName);
    entity.addComponent(new MeshComponent(normalizeRenderGeometry(renderGeometry), material));

    const position = options.position ?? { x: 0, y: 0, z: 0 };
    entity.transformComponent.position = new Vector3(position.x, position.y, position.z);
    if (options.rotation) {
        const rotation = options.rotation;
        entity.transformComponent.rotation = new Quaternion(rotation.x, rotation.y, rotation.z, rotation.w);
    }
    scene.add(entity);

    const body = new RigidBody(new RigidBodyConfig({
        type: options.type ?? RIGID_BODY_TYPE.DYNAMIC,
        position: { x: position.x, y: position.y, z: position.z },
        rotation: options.rotation,
        linearVelocity: options.linearVelocity,
        angularVelocity: options.angularVelocity,
        autoSleep: options.autoSleep ?? true,
        linearDamping: options.linearDamping,
        angularDamping: options.angularDamping,
        name: options.name ?? defaultName,
    }));

    body.addShape(new Shape(new ShapeConfig({
        geometry: physicsGeometry,
        density: options.density ?? 1,
        friction: options.friction ?? 0.5,
        restitution: options.restitution ?? 0.2,
        ...(options.collisionGroup !== undefined ? { collisionGroup: options.collisionGroup } : {}),
        ...(options.collisionMask !== undefined ? { collisionMask: options.collisionMask } : {}),
        ...(options.contactCallback !== undefined ? { contactCallback: options.contactCallback } : {}),
    })));
    world.addRigidBody(body);
    bindRigidBodyToEntity(body, entity);

    return { body, entity, material };
}

export interface BoxBodyOptions extends RigidBodyRenderOptions {
    width?: number;
    height?: number;
    depth?: number;
}

export function createBoxBody(scene: Scene, world: World, options: BoxBodyOptions = {}): RigidBodyHandle {
    const width = options.width ?? 1;
    const height = options.height ?? 1;
    const depth = options.depth ?? 1;
    return createBody(
        scene,
        world,
        'Box',
        new PhysicsBoxGeometry(width, height, depth),
        new RenderBoxGeometry({ width, height, depth }),
        options
    );
}

export interface SphereBodyOptions extends RigidBodyRenderOptions {
    radius?: number;
}

export function createSphereBody(scene: Scene, world: World, options: SphereBodyOptions = {}): RigidBodyHandle {
    const radius = options.radius ?? 0.5;
    return createBody(
        scene,
        world,
        'Sphere',
        new PhysicsSphereGeometry(radius),
        new RenderSphereGeometry({ radius, widthSegments: 24, heightSegments: 16 }),
        options
    );
}

export interface CapsuleBodyOptions extends RigidBodyRenderOptions {
    radius?: number;
    halfHeight?: number;
}

export function createCapsuleBody(scene: Scene, world: World, options: CapsuleBodyOptions = {}): RigidBodyHandle {
    const radius = options.radius ?? 0.35;
    const halfHeight = options.halfHeight ?? 0.6;
    return createBody(
        scene,
        world,
        'Capsule',
        new PhysicsCapsuleGeometry(radius, halfHeight),
        new RenderCapsuleGeometry({
            radius,
            height: (halfHeight + radius) * 2,
            radialSegments: 16,
            capSegments: 8,
        }),
        options
    );
}

export interface CylinderBodyOptions extends RigidBodyRenderOptions {
    radius?: number;
    halfHeight?: number;
}

export function createCylinderBody(scene: Scene, world: World, options: CylinderBodyOptions = {}): RigidBodyHandle {
    const radius = options.radius ?? 0.5;
    const halfHeight = options.halfHeight ?? 0.6;
    return createBody(
        scene,
        world,
        'Cylinder',
        new PhysicsCylinderGeometry(radius, halfHeight),
        new RenderCylinderGeometry({
            radiusTop: radius,
            radiusBottom: radius,
            height: halfHeight * 2,
            radialSegments: 24,
        }),
        options
    );
}

export interface ConeBodyOptions extends RigidBodyRenderOptions {
    radius?: number;
    height?: number;
}

export function createConeBody(scene: Scene, world: World, options: ConeBodyOptions = {}): RigidBodyHandle {
    const radius = options.radius ?? 0.5;
    const height = options.height ?? 1.2;
    return createBody(
        scene,
        world,
        'Cone',
        new PhysicsConeGeometry(radius, height),
        new RenderConeGeometry({ radius, height, radialSegments: 24 }),
        options
    );
}

export function createCustomBody(
    scene: Scene,
    world: World,
    physicsGeometry: PhysicsGeometry,
    renderGeometry: AbstractGeometry,
    options: RigidBodyRenderOptions = {}
): RigidBodyHandle {
    return createBody(scene, world, 'CustomBody', physicsGeometry, renderGeometry, options);
}

export interface ConvexHullBodyOptions extends RigidBodyRenderOptions {
    vertices: PolyhedronVertex[];
    faces: number[][];
}

export function createConvexHullBody(
    scene: Scene,
    world: World,
    options: ConvexHullBodyOptions
): RigidBodyHandle {
    const material = options.material ?? new MeshStandardMaterial({
        albedoColor: options.color ?? new Color3(0.82, 0.66, 0.4),
        roughness: 0.5,
        metallic: 0.08,
        side: MESH_MATERIAL_SIDE.DOUBLE,
    });
    return createCustomBody(
        scene,
        world,
        new PhysicsConvexHullGeometry(options.vertices),
        new PolyhedronMeshGeometry(options.vertices, options.faces),
        { ...options, material, name: options.name ?? 'ConvexHull' }
    );
}

export interface GroundOptions extends RigidBodyRenderOptions {
    width?: number;
    height?: number;
    depth?: number;
}

export function createGround(scene: Scene, world: World, options: GroundOptions = {}): RigidBodyHandle {
    const width = options.width ?? 24;
    const height = options.height ?? 0.5;
    const depth = options.depth ?? 24;
    return createBoxBody(scene, world, {
        ...options,
        type: options.type ?? RIGID_BODY_TYPE.STATIC,
        position: options.position ?? { x: 0, y: -height / 2, z: 0 },
        width,
        height,
        depth,
        color: options.color ?? new Color3(0.21, 0.24, 0.3),
        friction: options.friction ?? 0.8,
        restitution: options.restitution ?? 0,
        name: options.name ?? 'Ground',
    });
}

export function createHintOverlay(text: string): () => void {
    const element = document.createElement('div');
    element.textContent = text;
    element.style.position = 'fixed';
    element.style.left = '16px';
    element.style.top = '16px';
    element.style.zIndex = '10';
    element.style.padding = '8px 12px';
    element.style.borderRadius = '6px';
    element.style.background = 'rgba(15, 18, 26, 0.72)';
    element.style.color = '#e6edf7';
    element.style.font = '13px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif';
    element.style.pointerEvents = 'none';
    element.style.whiteSpace = 'pre-line';
    document.body.appendChild(element);
    return () => element.remove();
}
