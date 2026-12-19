import Quat from "../../common/quat";

function normalizeQuaternionInto(out: Quat, x: number, y: number, z: number, w: number): void {
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z) || !Number.isFinite(w)) {
        throw new RangeError("character: quaternion components must be finite numbers.");
    }
    const length = Math.sqrt(x * x + y * y + z * z + w * w);
    if (length <= 1e-8) {
        out.init(0, 0, 0, 1);
        return;
    }
    const invLength = 1 / length;
    out.init(x * invLength, y * invLength, z * invLength, w * invLength);
}

function setYawQuaternion(yaw: number, out: Quat): void {
    const halfYaw = yaw * 0.5;
    out.init(0, Math.sin(halfYaw), 0, Math.cos(halfYaw));
}

function slerpQuaternion(
    out: { x: number, y: number, z: number, w: number },
    current: { x: number, y: number, z: number, w: number },
    target: { x: number, y: number, z: number, w: number },
    t: number
): void {
    if (t <= 0) return;

    let cx = current.x, cy = current.y, cz = current.z, cw = current.w;
    let tx = target.x, ty = target.y, tz = target.z, tw = target.w;

    if (t >= 1) {
        out.x = tx; out.y = ty; out.z = tz; out.w = tw;
        return;
    }

    let dot = cx * tx + cy * ty + cz * tz + cw * tw;
    if (dot < 0) {
        tx = -tx; ty = -ty; tz = -tz; tw = -tw;
        dot = -dot;
    }
    if (dot > 1) dot = 1;

    if (dot > 0.9995) {
        out.x = cx + (tx - cx) * t;
        out.y = cy + (ty - cy) * t;
        out.z = cz + (tz - cz) * t;
        out.w = cw + (tw - cw) * t;
        const length = Math.sqrt(out.x * out.x + out.y * out.y + out.z * out.z + out.w * out.w);
        if (length > 1e-8) {
            const invLength = 1 / length;
            out.x *= invLength; out.y *= invLength; out.z *= invLength; out.w *= invLength;
        } else {
            out.x = 0; out.y = 0; out.z = 0; out.w = 1;
        }
        return;
    }

    const theta = Math.acos(dot);
    const sinTheta = Math.sin(theta);
    const weightCurrent = Math.sin((1 - t) * theta) / sinTheta;
    const weightTarget = Math.sin(t * theta) / sinTheta;

    cx = cx * weightCurrent + tx * weightTarget;
    cy = cy * weightCurrent + ty * weightTarget;
    cz = cz * weightCurrent + tz * weightTarget;
    cw = cw * weightCurrent + tw * weightTarget;
    const length = Math.sqrt(cx * cx + cy * cy + cz * cz + cw * cw);
    if (length > 1e-8) {
        const invLength = 1 / length;
        out.x = cx * invLength; out.y = cy * invLength; out.z = cz * invLength; out.w = cw * invLength;
    } else {
        out.x = 0; out.y = 0; out.z = 0; out.w = 1;
    }
}

export { normalizeQuaternionInto, setYawQuaternion, slerpQuaternion };
