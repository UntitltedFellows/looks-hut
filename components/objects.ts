import * as THREE from "three";
const metal = (color: string) =>
  new THREE.MeshStandardMaterial({ color, metalness: 0.92, roughness: 0.23 });
function tube(
  points: THREE.Vector3[],
  radius: number,
  material: THREE.Material,
) {
  return new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(points),
      Math.min(1024, Math.max(64, points.length * 2)),
      radius,
      8,
      false,
    ),
    material,
  );
}
function rounded(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(w / 2 - r, -h / 2);
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r);
  s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r);
  s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return s;
}
function lensShape(shape: string, side: number, productId = "") {
  const s = new THREE.Shape();
  if (productId === "camouflage") {
    s.moveTo(-0.52, 0.32);
    s.bezierCurveTo(-0.28, 0.39, 0.31, 0.39, 0.55, 0.28);
    s.bezierCurveTo(0.55, 0.04, 0.43, -0.38, 0.2, -0.4);
    s.bezierCurveTo(-0.09, -0.45, -0.42, -0.37, -0.47, -0.13);
    s.quadraticCurveTo(-0.55, 0.12, -0.52, 0.32);
  } else if (shape === "cat") {
    s.moveTo(-0.53, 0.17);
    s.bezierCurveTo(-0.27, 0.34, 0.21, 0.32, 0.59, 0.2);
    s.bezierCurveTo(0.36, -0.13, 0.13, -0.32, -0.08, -0.3);
    s.bezierCurveTo(-0.37, -0.28, -0.56, -0.08, -0.53, 0.17);
  } else if (shape === "geometric") {
    s.moveTo(-0.56, 0.25);
    s.quadraticCurveTo(-0.58, 0.47, -0.36, 0.5);
    s.lineTo(0.3, 0.59);
    s.quadraticCurveTo(0.48, 0.6, 0.55, 0.42);
    s.lineTo(0.59, -0.3);
    s.quadraticCurveTo(0.58, -0.53, 0.35, -0.55);
    s.quadraticCurveTo(-0.4, -0.51, -0.55, -0.14);
    s.closePath();
  } else {
    return rounded(1.08, 0.78, 0.2);
  }
  if (side === -1) {
    const points = s
      .getPoints(40)
      .map((p) => new THREE.Vector2(-p.x, p.y))
      .reverse();
    return new THREE.Shape(points);
  }
  return s;
}
export function eyewear(
  shape = "cat",
  color = "#151515",
  clear = false,
  productId = "",
  finish = "",
) {
  const group = new THREE.Group();
  const isMetal = shape === "geometric" || shape === "shield";
  const crystal = clear && finish.startsWith("crystal");
  const frameColor =
    productId === "camouflage" ||
    (clear && !crystal) ||
    (shape === "cat" && finish !== "tortoise")
      ? "#090b0c"
      : color;
  const hardwareColor =
    finish.includes("silver") ||
    (productId === "oversized" && finish === "blue")
      ? "#bcc0c2"
      : "#c3a369";
  const frame = isMetal
    ? metal(hardwareColor)
    : new THREE.MeshPhysicalMaterial({
        color: crystal ? "#d6dedc" : frameColor,
        roughness: crystal ? 0.08 : 0.21,
        metalness: 0.025,
        clearcoat: 0.9,
        clearcoatRoughness: 0.14,
        envMapIntensity: 0.4,
        transparent: crystal,
        opacity: crystal ? 0.38 : 1,
        depthWrite: !crystal,
      });
  const lensColor =
    clear || (shape === "cat" && finish === "clear")
      ? "#c6d9d1"
      : productId === "camouflage"
        ? "#10211b"
        : shape === "cat"
          ? finish === "peach"
            ? "#a77b63"
            : finish === "tortoise"
              ? "#5e3820"
              : "#172222"
          : color;
  const glass = new THREE.MeshPhysicalMaterial({
    color: lensColor,
    transparent: true,
    opacity:
      clear || (shape === "cat" && finish === "clear")
        ? 0.13
        : finish === "peach" || finish === "sand" || finish === "champagne"
          ? 0.48
          : 0.88,
    metalness: 0.02,
    roughness: 0.06,
    clearcoat: 1,
    clearcoatRoughness: 0.045,
    envMapIntensity: 0.35,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  frame.name = "frame";
  glass.name = "lens";
  if (shape === "shield") {
    const shield = new THREE.Shape();
    shield.moveTo(-1.25, 0.35);
    shield.quadraticCurveTo(0, 0.5, 1.25, 0.35);
    shield.bezierCurveTo(1.2, -0.4, 0.6, -0.75, 0.15, -0.3);
    shield.quadraticCurveTo(0, -0.1, -0.15, -0.3);
    shield.bezierCurveTo(-0.6, -0.75, -1.2, -0.4, -1.25, 0.35);
    const shieldPoints = shield.getPoints(80);
    group.add(
      tube(
        [...shieldPoints, shieldPoints[0]].map(
          (p) => new THREE.Vector3(p.x, p.y, 0),
        ),
        0.023,
        frame,
      ),
    );
    const shieldGlass = glass.clone();
    shieldGlass.color.set(color);
    group.add(new THREE.Mesh(new THREE.ShapeGeometry(shield, 64), shieldGlass));
    for (const side of [-1, 1]) {
      group.add(
        tube(
          [
            new THREE.Vector3(side * 1.24, 0.25, 0),
            new THREE.Vector3(side * 1.32, 0.22, -0.8),
            new THREE.Vector3(side * 1.2, 0.05, -1.5),
          ],
          0.03,
          frame,
        ),
      );
      const hinge = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.12, 0.065, 32),
        new THREE.MeshStandardMaterial({ color: "#181818", roughness: 0.25 }),
      );
      hinge.rotation.z = Math.PI / 2;
      hinge.position.set(side * 1.26, 0.18, -0.04);
      group.add(hinge);
    }
    glass.dispose();
    return group;
  }
  for (const side of [-1, 1]) {
    const s = lensShape(shape, side, productId);
    const points = s.getPoints(64);
    let rim: THREE.Mesh;
    if (isMetal) {
      rim = tube(
        [...points, points[0]].map((p) => new THREE.Vector3(p.x, p.y, 0)),
        0.024,
        frame,
      );
    } else {
      const outline = new THREE.Shape(
        points.map(
          (p) =>
            new THREE.Vector2(
              p.x * (productId === "optical" ? 1.1 : 1.12),
              p.y * (shape === "cat" ? 1.17 : 1.13),
            ),
        ),
      );
      outline.holes.push(
        new THREE.Path(
          points
            .map((p) => new THREE.Vector2(p.x * 0.98, p.y * 0.97))
            .reverse(),
        ),
      );
      rim = new THREE.Mesh(
        new THREE.ExtrudeGeometry(outline, {
          depth: 0.095,
          bevelEnabled: true,
          bevelThickness: 0.012,
          bevelSize: 0.012,
          bevelSegments: 3,
          steps: 1,
          curveSegments: 48,
        }),
        frame,
      );
      rim.position.z = -0.045;
    }
    rim.position.x = side * 0.66;
    group.add(rim);
    const lensGeometry = new THREE.ShapeGeometry(s, 64);
    // Match the photographed vertical tint rather than painting both lenses flat.
    const positions = lensGeometry.attributes.position;
    const colors = new Float32Array(positions.count * 3);
    const bottom = new THREE.Color(
      clear || finish === "clear"
        ? "#ffffff"
        : productId === "oversized" &&
            ["blue", "brown", "smoke"].includes(finish)
          ? "#f1d5ad"
          : lensColor,
    );
    const top = new THREE.Color(lensColor);
    for (let i = 0; i < positions.count; i++) {
      const t = THREE.MathUtils.clamp((positions.getY(i) + 0.55) / 1.1, 0, 1);
      const c = bottom.clone().lerp(top, t);
      colors.set([c.r, c.g, c.b], i * 3);
      positions.setZ(i, -0.045 * positions.getX(i) ** 2);
    }
    lensGeometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const tintedGlass = glass.clone();
    tintedGlass.color.set("#ffffff");
    tintedGlass.vertexColors = true;
    const lens = new THREE.Mesh(lensGeometry, tintedGlass);
    lens.position.set(side * 0.66, 0, -0.005);
    group.add(lens);
    const arm = tube(
      [
        new THREE.Vector3(side * 1.21, 0.14, 0),
        new THREE.Vector3(side * 1.29, 0.12, -0.7),
        new THREE.Vector3(side * 1.2, -0.06, -1.45),
      ],
      0.038,
      isMetal || shape === "cat" ? metal(hardwareColor) : frame,
    );
    group.add(arm);
    if (productId === "camouflage" && finish !== "black") {
      const pattern = new THREE.Group();
      const shades =
        finish === "green"
          ? ["#8e9773", "#485144", "#212a23"]
          : ["#c3c5ce", "#737985", "#1c1c22"];
      for (let i = 0; i < 12; i++) {
        const patch = new THREE.Mesh(
          new THREE.BoxGeometry(0.082, 0.06 + (i % 3) * 0.015, 0.11),
          new THREE.MeshStandardMaterial({
            color: shades[i % shades.length],
            roughness: 0.36,
          }),
        );
        patch.position.set(side * 1.29, 0.12, -0.22 - i * 0.075);
        patch.rotation.x = i * 0.37;
        pattern.add(patch);
      }
      group.add(pattern);
    }
    const hinge = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.08, 0.1),
      metal(hardwareColor),
    );
    hinge.position.set(side * 1.2, 0.15, 0);
    group.add(hinge);
    if (productId === "camouflage") {
      const rivet = new THREE.Mesh(
        new THREE.SphereGeometry(1, 16, 8),
        metal("#c9c9bd"),
      );
      rivet.scale.set(0.065, 0.021, 0.014);
      rivet.position.set(side * 1.19, 0.24, 0.065);
      group.add(rivet);
    }
    if (productId === "optical") {
      const detail = metal(hardwareColor);
      const flower = new THREE.Group();
      for (let petal = 0; petal < 8; petal++) {
        const a = (petal * Math.PI) / 4;
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), detail);
        leaf.scale.set(0.013, 0.034, 0.009);
        leaf.rotation.z = -a;
        leaf.position.set(Math.sin(a) * 0.035, Math.cos(a) * 0.035, 0);
        flower.add(leaf);
      }
      flower.position.set(side * 1.18, 0.18, 0.065);
      group.add(flower);
      const badge = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.14, 0.24),
        detail,
      );
      badge.position.set(side * 1.27, 0.11, -0.2);
      group.add(badge);
      const cross = new THREE.Mesh(
        new THREE.BoxGeometry(0.07, 0.05, 0.26),
        detail,
      );
      cross.position.copy(badge.position);
      group.add(cross);
    }
    if (shape === "cat") {
      for (const tilt of [-0.55, 0.55]) {
        const knot = new THREE.Mesh(
          new THREE.TorusGeometry(0.062, 0.012, 8, 32),
          metal(hardwareColor),
        );
        knot.scale.set(1.7, 0.75, 1);
        knot.rotation.set(0, tilt, side * 0.4);
        knot.position.set(side * 1.22, 0.14, 0.04);
        group.add(knot);
      }
    }
    if (productId === "oversized") {
      // Rectangular hinge link and interlocking circular temple hardware.
      const link = new THREE.Mesh(
        new THREE.TorusGeometry(0.075, 0.012, 8, 4),
        metal(hardwareColor),
      );
      link.rotation.z = Math.PI / 4;
      link.scale.set(0.8, 1.6, 1);
      link.position.set(side * 1.28, 0.06, -0.04);
      group.add(link);
      for (const offset of [-0.045, 0.045]) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.11, 0.016, 10, 40, Math.PI * 1.76),
          metal(hardwareColor),
        );
        ring.position.set(side * 1.3, 0.06, -0.28 + offset);
        ring.rotation.y = Math.PI / 2;
        group.add(ring);
      }
      const pad = new THREE.Mesh(
        new THREE.SphereGeometry(1, 16, 12),
        new THREE.MeshPhysicalMaterial({
          color: "#e4d6b9",
          transparent: true,
          opacity: 0.45,
          roughness: 0.15,
        }),
      );
      pad.scale.set(0.035, 0.065, 0.028);
      pad.position.set(side * 0.18, -0.04, -0.08);
      group.add(pad);
    }
  }
  group.add(
    tube(
      [
        new THREE.Vector3(-0.15, 0.08, 0),
        new THREE.Vector3(0, 0.16, 0.04),
        new THREE.Vector3(0.15, 0.08, 0),
      ],
      0.033,
      frame,
    ),
  );
  glass.dispose();
  return group;
}
export function jewelry(kind: string, color = "#c9a455", finish = "") {
  const group = new THREE.Group();
  const bandColor =
    finish.includes("silver") || finish === "red"
      ? "#bfc1be"
      : kind === "watch" && finish !== "gold"
        ? "#b58b78"
        : "#c9a455";
  const gold = metal(bandColor);
  const stone = new THREE.MeshPhysicalMaterial({
    color: "#f8f3e7",
    metalness: 0.2,
    roughness: 0.07,
    clearcoat: 1,
  });
  if (kind === "necklace") {
    const chain = [];
    for (let i = 0; i <= 80; i++) {
      const t = (i / 80) * Math.PI;
      chain.push(new THREE.Vector3(-1.1 * Math.cos(t), -0.85 * Math.sin(t), 0));
    }
    group.add(tube(chain, 0.014, gold));
    const heart = new THREE.Shape();
    heart.moveTo(0, -0.25);
    heart.bezierCurveTo(-0.68, 0.1, -0.36, 0.65, 0, 0.3);
    heart.bezierCurveTo(0.36, 0.65, 0.68, 0.1, 0, -0.25);
    const points = heart
      .getPoints(64)
      .map((p) => new THREE.Vector3(p.x * 0.55, p.y * 0.55 - 0.88, 0.03));
    if (finish === "pave") {
      const pendant = new THREE.Mesh(
        new THREE.ExtrudeGeometry(heart, {
          depth: 0.04,
          bevelEnabled: true,
          bevelSize: 0.01,
          bevelThickness: 0.01,
          bevelSegments: 2,
        }),
        gold,
      );
      pendant.scale.setScalar(0.55);
      pendant.position.y = -0.88;
      group.add(pendant);
    } else {
      group.add(tube(points, finish === "sculpted" ? 0.045 : 0.022, gold));
    }
    for (let i = 0; i < points.length; i += 2) {
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.019), stone);
      gem.position.copy(points[i]);
      gem.position.z = 0.065;
      group.add(gem);
    }
    if (finish === "infinity") {
      const infinity = [];
      for (let i = 0; i <= 80; i++) {
        const t = (i / 80) * Math.PI * 2;
        infinity.push(
          new THREE.Vector3(
            Math.sin(t) * 0.38,
            -0.77 + Math.sin(t * 2) * 0.12,
            0.05,
          ),
        );
      }
      group.add(tube(infinity, 0.018, gold));
    }
    if (finish === "butterfly") {
      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(
          new THREE.SphereGeometry(0.08, 12, 10),
          gold,
        );
        wing.scale.set(0.7, 1, 0.25);
        wing.rotation.z = side * 0.5;
        wing.position.set(0.18 + side * 0.045, -0.57, 0.07);
        group.add(wing);
      }
    }
    return group;
  }
  if (kind === "earrings") {
    for (const side of [-1, 1]) {
      const stud = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.09, 1),
        stone,
      );
      stud.position.x = side;
      group.add(stud);
    }
    return group;
  }
  const loops = kind === "spiral" ? 8 : kind === "anklet" ? 2 : 1;
  const path = [];
  for (let i = 0; i <= loops * 96; i++) {
    const t = (i / 96) * Math.PI * 2;
    path.push(
      new THREE.Vector3(
        Math.cos(t) * 0.62,
        Math.sin(t) * 0.62,
        kind === "spiral" ? 0.43 - (i / (loops * 96)) * 0.86 : 0,
      ),
    );
  }
  group.add(tube(path, 0.018, gold));
  if (kind === "spiral") {
    const count = loops * 48;
    const gems = new THREE.InstancedMesh(
      new THREE.OctahedronGeometry(0.027),
      stone,
      count,
    );
    const transform = new THREE.Object3D();
    const colors = ["#c7394a", "#43a7a2", "#6754a8", "#dfa6ac", "#c8d577"];
    for (let i = 0; i < count; i++) {
      const t = (i / 48) * Math.PI * 2;
      transform.position.set(
        Math.cos(t) * 0.635,
        Math.sin(t) * 0.635,
        0.43 - (i / count) * 0.86,
      );
      transform.rotation.z = t;
      transform.updateMatrix();
      gems.setMatrixAt(i, transform.matrix);
      gems.setColorAt(
        i,
        new THREE.Color(
          finish === "rainbow"
            ? colors[i % colors.length]
            : finish === "onyx"
              ? "#171717"
              : "#f4ede3",
        ),
      );
    }
    group.add(gems);
  }
  if (kind === "anklet") {
    for (let i = 0; i < 7; i++) {
      const t = (i / 7) * Math.PI * 2;
      const charm = new THREE.Mesh(
        new THREE.SphereGeometry(0.048, 12, 8),
        finish === "hearts"
          ? metal(["#368e69", "#ab263d", "#6c419c"][i % 3])
          : gold,
      );
      charm.position.set(Math.cos(t) * 0.64, Math.sin(t) * 0.64, -0.1);
      charm.scale.set(0.8, 0.8, 1.35);
      group.add(charm);
    }
  }
  if (kind === "watch") {
    for (let i = 0; i < 24; i++) {
      const t = (i / 24) * Math.PI * 2;
      const link = new THREE.Mesh(
        new THREE.BoxGeometry(0.155, 0.085, 0.23),
        gold,
      );
      link.position.set(Math.cos(t) * 0.62, Math.sin(t) * 0.62, 0);
      link.rotation.z = t + Math.PI / 2;
      group.add(link);
    }
    const casing = new THREE.Mesh(
      new THREE.ExtrudeGeometry(rounded(0.64, 0.79, 0.17), {
        depth: 0.1,
        bevelEnabled: true,
        bevelSize: 0.025,
        bevelThickness: 0.02,
        bevelSegments: 3,
      }),
      gold,
    );
    casing.position.z = 0.58;
    group.add(casing);
    const dial = new THREE.Mesh(
      new THREE.ShapeGeometry(rounded(0.53, 0.67, 0.12)),
      new THREE.MeshStandardMaterial({
        color: finish === "gold" ? "#151717" : color,
        metalness: 0.3,
        roughness: 0.2,
      }),
    );
    dial.position.z = 0.71;
    group.add(dial);
    for (const [w, h, rotation] of [
      [0.018, 0.23, 0.7],
      [0.013, 0.3, -1],
    ]) {
      const hand = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.01), gold);
      hand.position.z = 0.72;
      hand.rotation.z = rotation;
      group.add(hand);
    }
  }
  return group;
}
export function disposeObject(object: THREE.Object3D) {
  object.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose();
      for (const m of Array.isArray(o.material) ? o.material : [o.material])
        m.dispose();
    }
  });
}
