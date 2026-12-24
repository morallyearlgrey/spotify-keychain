"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

type Props = {
  spinning: boolean;
  exploded: boolean;
  onToggle: () => void;
  onReady?: (supported: boolean) => void;
};

function roundedRectangle(width: number, height: number, radius: number) {
  const shape = new THREE.Shape();
  const x = -width / 2,
    y = -height / 2;
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + height - radius);
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  shape.lineTo(x + radius, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  return shape;
}

function cutWindow(
  shape: THREE.Shape,
  width: number,
  height: number,
  y: number,
  radius: number,
) {
  const window = roundedRectangle(width, height, radius);
  const points = window
    .getPoints(40)
    .map((point) => new THREE.Vector2(point.x, point.y + y));
  shape.holes.push(new THREE.Path(points));
  return shape;
}

function extruded(shape: THREE.Shape, depth: number, bevel = 0.025) {
  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 24,
    steps: 1,
  });
}

function paperLabelGeometry() {
  const w = 6.95,
    h = 3.55,
    c = 0.23;
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2 + c, -h / 2);
  shape.lineTo(w / 2 - c, -h / 2);
  shape.lineTo(w / 2, -h / 2 + c);
  shape.lineTo(w / 2, h / 2 - c);
  shape.lineTo(w / 2 - c, h / 2);
  shape.lineTo(-w / 2 + c, h / 2);
  shape.lineTo(-w / 2, h / 2 - c);
  shape.lineTo(-w / 2, -h / 2 + c);
  shape.closePath();
  const geometry = new THREE.ShapeGeometry(shape);
  const position = geometry.getAttribute("position");
  const uv = geometry.getAttribute("uv");
  for (let i = 0; i < position.count; i++)
    uv.setXY(i, (position.getX(i) + w / 2) / w, (position.getY(i) + h / 2) / h);
  return geometry;
}

function noiseTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const context = canvas.getContext("2d")!;
  const pixels = context.createImageData(128, 128);
  let seed = 761;
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const value = 112 + (seed % 40);
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = value;
    pixels.data[i + 3] = 255;
  }
  context.putImageData(pixels, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(6, 4);
  return texture;
}

function labelTexture(side: "A" | "B") {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 560;
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#eee3ca";
  context.fillRect(0, 0, 1024, 560);
  // Printed stripes are part of the cassette's label, not a page image.
  ["#dfa05d", "#ac5045", "#658761"].forEach((color, i) => {
    context.fillStyle = color;
    context.fillRect(0, 276 + i * 51, 1024, 48);
  });
  context.fillStyle = "#191919";
  context.font = "bold 82px Georgia, serif";
  context.fillText("pocket.", 50, 115);
  context.font = "bold 30px 'Courier New', monospace";
  context.textAlign = "right";
  context.fillText(`SIDE ${side}`, 972, 100);
  context.textAlign = "left";
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(50, 145);
  context.lineTo(974, 145);
  context.strokeStyle = "#292620";
  context.stroke();
  context.font = "18px 'Courier New', monospace";
  context.fillText("YOUR EVERYDAY MIX", 52, 514);
  context.textAlign = "right";
  context.fillText("C—60  /  STEREO", 974, 514);
  if (side === "A") {
    // A real opening in the label exposes the modeled tape and rotating hubs.
    const x = ((3.475 - 2.975) / 6.95) * 1024;
    const y = ((2.225 - 1.04) / 3.55) * 560;
    const w = (5.95 / 6.95) * 1024,
      h = (1.78 / 3.55) * 560;
    context.save();
    context.globalCompositeOperation = "destination-out";
    context.beginPath();
    context.roundRect(x, y, w, h, h / 2);
    context.fill();
    context.restore();
  } else {
    context.fillStyle = "#eee3ca";
    context.fillRect(48, 195, 928, 230);
    context.strokeStyle = "#b0a590";
    context.lineWidth = 1;
    for (let y = 240; y <= 390; y += 50) {
      context.beginPath();
      context.moveTo(54, y);
      context.lineTo(969, y);
      context.stroke();
    }
    context.fillStyle = "#4e493e";
    context.textAlign = "left";
    context.font = "italic 28px Georgia, serif";
    context.fillText("A little music. A little closer.", 58, 226);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function cylinder(radius: number, depth: number, material: THREE.Material) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, depth, 48),
    material,
  );
  mesh.rotation.x = Math.PI / 2;
  return mesh;
}

function makeCassette() {
  const cassette = new THREE.Group();
  const front = new THREE.Group(),
    back = new THREE.Group(),
    middle = new THREE.Group();
  cassette.add(middle, back, front);
  const noise = noiseTexture();
  const plastic = new THREE.MeshStandardMaterial({
    color: "#1c1c1a",
    roughness: 0.9,
    metalness: 0.12,
    bumpMap: noise,
    bumpScale: 0.013,
  });
  const edge = new THREE.MeshStandardMaterial({
    color: "#2c2b27",
    roughness: 0.75,
    metalness: 0.12,
    bumpMap: noise,
    bumpScale: 0.009,
  });
  const black = new THREE.MeshStandardMaterial({
    color: "#0a0a09",
    roughness: 0.8,
  });
  const silver = new THREE.MeshStandardMaterial({
    color: "#bcb5a5",
    roughness: 0.36,
    metalness: 0.72,
  });
  const cream = new THREE.MeshStandardMaterial({
    color: "#e9dfca",
    roughness: 0.48,
    metalness: 0.25,
  });
  const tapeMaterial = new THREE.MeshStandardMaterial({
    color: "#453227",
    roughness: 0.72,
    metalness: 0.2,
  });
  const tapeEdge = new THREE.MeshStandardMaterial({
    color: "#2b221c",
    roughness: 0.9,
  });

  const frameShape = roundedRectangle(7.8, 4.9, 0.28);
  frameShape.holes.push(
    new THREE.Path(roundedRectangle(7.43, 4.53, 0.2).getPoints(30)),
  );
  const frame = new THREE.Mesh(extruded(frameShape, 0.37), edge);
  frame.position.z = -0.19;
  middle.add(frame);

  const frontShape = cutWindow(
    roundedRectangle(7.8, 4.9, 0.28),
    5.86,
    1.62,
    0.15,
    0.76,
  );
  const frontPlate = new THREE.Mesh(extruded(frontShape, 0.14, 0.035), plastic);
  frontPlate.position.z = 0.18;
  front.add(frontPlate);

  const backPlate = new THREE.Mesh(
    extruded(roundedRectangle(7.8, 4.9, 0.28), 0.12, 0.035),
    plastic,
  );
  backPlate.position.z = -0.34;
  back.add(backPlate);

  const labelMaterial = new THREE.MeshBasicMaterial({
    map: labelTexture("A"),
    transparent: true,
    alphaTest: 0.1,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const label = new THREE.Mesh(paperLabelGeometry(), labelMaterial);
  label.position.set(0, 0.45, 0.363);
  front.add(label);
  const backLabel = new THREE.Mesh(
    paperLabelGeometry(),
    new THREE.MeshBasicMaterial({ map: labelTexture("B"), toneMapped: false }),
  );
  backLabel.rotation.y = Math.PI;
  backLabel.position.set(0, 0.45, -0.385);
  back.add(backLabel);

  const rimShape = cutWindow(
    roundedRectangle(5.95, 1.78, 0.79),
    5.58,
    1.42,
    0,
    0.65,
  );
  const rim = new THREE.Mesh(extruded(rimShape, 0.055, 0.018), edge);
  rim.position.set(0, 0.15, 0.365);
  front.add(rim);
  const darkWindow = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 1.6), black);
  darkWindow.position.set(0, 0.15, -0.12);
  middle.add(darkWindow);

  const reels: THREE.Group[] = [];
  [-1.72, 1.72].forEach((x, index) => {
    const reel = new THREE.Group();
    reel.position.set(x, 0.15, 0.07);
    const radius = index ? 0.89 : 1.03;
    const tape = cylinder(radius, 0.12, tapeMaterial);
    reel.add(tape);
    for (let r = 0.66; r < radius; r += 0.043) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.007, 3, 64),
        tapeEdge,
      );
      ring.position.z = 0.08;
      reel.add(ring);
    }
    const center = cylinder(0.385, 0.05, black);
    center.position.z = 0.275;
    reel.add(center);
    const hub = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.6, 64), cream);
    hub.position.z = 0.3;
    reel.add(hub);
    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.595, 0.045, 8, 64),
      silver,
    );
    outerRing.position.z = 0.285;
    reel.add(outerRing);
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const tooth = new THREE.Mesh(
        new THREE.BoxGeometry(0.15, 0.11, 0.09),
        cream,
      );
      tooth.position.set(Math.cos(angle) * 0.4, Math.sin(angle) * 0.4, 0.27);
      tooth.rotation.z = angle;
      reel.add(tooth);
    }
    reels.push(reel);
    middle.add(reel);
  });

  const basePanel = new THREE.Shape();
  basePanel.moveTo(-2.57, -1.49);
  basePanel.lineTo(2.57, -1.49);
  basePanel.lineTo(2.98, -2.34);
  basePanel.lineTo(-2.98, -2.34);
  basePanel.closePath();
  const bottom = new THREE.Mesh(extruded(basePanel, 0.055, 0.025), edge);
  bottom.position.z = 0.325;
  front.add(bottom);
  [-1.9, 1.9].forEach((x) => {
    const hole = cylinder(0.16, 0.025, black);
    hole.position.set(x, -2.05, 0.412);
    front.add(hole);
  });
  [-1.19, 1.19].forEach((x) => {
    const hole = new THREE.Mesh(
      new THREE.BoxGeometry(0.21, 0.27, 0.035),
      black,
    );
    hole.position.set(x, -1.97, 0.415);
    front.add(hole);
  });
  [
    [-3.63, 2.16],
    [3.63, 2.16],
    [-3.63, -2.16],
    [3.63, -2.16],
  ].forEach(([x, y], i) => {
    const screw = new THREE.Group();
    screw.position.set(x, y, 0.39);
    const head = cylinder(0.135, 0.09, silver);
    screw.add(head);
    for (const angle of [0, Math.PI / 2]) {
      const slot = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.026, 0.01),
        black,
      );
      slot.position.z = 0.051;
      slot.rotation.z = angle + i * 0.25;
      screw.add(slot);
    }
    front.add(screw);
  });
  const tapeLine = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.025, 0.025),
    tapeEdge,
  );
  tapeLine.position.set(0, -0.49, 0.03);
  middle.add(tapeLine);

  cassette.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });
  return { cassette, front, back, middle, reels };
}

export function CassetteScene({
  spinning,
  exploded,
  onToggle,
  onReady,
}: Props) {
  const mount = useRef<HTMLDivElement>(null);
  const intent = useRef({ spinning, exploded, onToggle, onReady });
  const [supported, setSupported] = useState<boolean | null>(null);
  useEffect(() => {
    intent.current = { spinning, exploded, onToggle, onReady };
  }, [spinning, exploded, onToggle, onReady]);

  useEffect(() => {
    const host = mount.current;
    if (!host) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
      });
    } catch {
      const failedFrame = requestAnimationFrame(() => {
        setSupported(false);
        intent.current.onReady?.(false);
      });
      return () => cancelAnimationFrame(failedFrame);
    }
    let disposed = false;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.domElement.setAttribute("aria-hidden", "true");
    host.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    const initialCamera = new THREE.Vector3(0, 0.15, 10.9);
    camera.position.copy(initialCamera);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.rotateSpeed = 0.65;
    controls.saveState();
    scene.add(new THREE.HemisphereLight("#fff7e7", "#756657", 2.3));
    const light = new THREE.DirectionalLight("#fff6e7", 3);
    light.position.set(-4, 6, 7);
    light.castShadow = true;
    light.shadow.mapSize.set(1024, 1024);
    light.shadow.camera.left = light.shadow.camera.bottom = -9;
    light.shadow.camera.right = light.shadow.camera.top = 9;
    light.shadow.normalBias = 0.025;
    light.shadow.radius = 4;
    scene.add(light);
    const fill = new THREE.DirectionalLight("#e7dbbd", 1.1);
    fill.position.set(5, 1, -3);
    scene.add(fill);
    const model = makeCassette();
    model.cassette.rotation.set(-0.06, -0.25, 0.025);
    scene.add(model.cassette);
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(100, 100),
      new THREE.ShadowMaterial({ opacity: 0.09 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -2.68;
    ground.receiveShadow = true;
    scene.add(ground);
    const resize = () => {
      const width = host.clientWidth,
        height = host.clientHeight;
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      const distance = Math.max(9.7, 14.8 / camera.aspect);
      initialCamera.set(0, 0.15, distance);
      if (!intent.current.exploded) camera.position.setLength(distance);
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();
    const ray = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    let pointer: { x: number; y: number; id: number; moved: boolean } | null =
      null;
    const down = (event: PointerEvent) => {
      if (intent.current.exploded || event.button !== 0) return;
      if (pointer) {
        pointer.moved = true;
        return;
      }
      pointer = {
        x: event.clientX,
        y: event.clientY,
        id: event.pointerId,
        moved: false,
      };
    };
    const move = (event: PointerEvent) => {
      if (
        pointer &&
        Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) > 6
      )
        pointer.moved = true;
    };
    const up = (event: PointerEvent) => {
      if (!pointer || pointer.id !== event.pointerId) return;
      const wasClick = !pointer.moved;
      pointer = null;
      if (!wasClick || intent.current.exploded) return;
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.set(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        (-(event.clientY - rect.top) / rect.height) * 2 + 1,
      );
      ray.setFromCamera(mouse, camera);
      if (ray.intersectObject(model.cassette, true).length)
        intent.current.onToggle();
    };
    const cancel = () => {
      pointer = null;
    };
    renderer.domElement.addEventListener("pointerdown", down);
    renderer.domElement.addEventListener("pointermove", move);
    renderer.domElement.addEventListener("pointerup", up);
    renderer.domElement.addEventListener("pointercancel", cancel);
    let frame = 0,
      open = 0,
      ready = false,
      previousTime = performance.now();
    function animate(time: number) {
      if (disposed) return;
      frame = requestAnimationFrame(animate);
      const delta = Math.min((time - previousTime) / 1000, 0.05);
      previousTime = time;
      if (document.visibilityState !== "visible") return;
      const { spinning: spin, exploded: unfold } = intent.current;
      open += ((unfold ? 1 : 0) - open) * Math.min(1, delta * 7.5);
      controls.enabled = !unfold;
      if (spin && !unfold) {
        model.cassette.rotation.y += delta * 0.6;
        model.reels.forEach((reel, i) => {
          reel.rotation.z -= delta * (i ? 1.45 : 1.2);
        });
      }
      if (unfold) {
        camera.position.lerp(
          initialCamera.clone().multiplyScalar(1 + open * 1.1),
          Math.min(1, delta * 18),
        );
        camera.lookAt(0, 0, 0);
        model.cassette.rotation.x +=
          (-0.08 - model.cassette.rotation.x) * delta * 8;
        model.cassette.rotation.y +=
          Math.atan2(
            Math.sin(-0.18 - model.cassette.rotation.y),
            Math.cos(-0.18 - model.cassette.rotation.y),
          ) *
          delta *
          8;
      }
      model.front.position.set(0, open * 2.9, open * 0.8);
      model.back.position.set(0, -open * 2.85, -open * 0.55);
      model.middle.position.y = open * 0.12;
      controls.update();
      renderer.render(scene, camera);
      if (!ready) {
        ready = true;
        setSupported(true);
        intent.current.onReady?.(true);
      }
    }
    frame = requestAnimationFrame(animate);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      renderer.domElement.removeEventListener("pointerdown", down);
      renderer.domElement.removeEventListener("pointermove", move);
      renderer.domElement.removeEventListener("pointerup", up);
      renderer.domElement.removeEventListener("pointercancel", cancel);
      controls.dispose();
      const geometries = new Set<THREE.BufferGeometry>();
      const materials = new Set<THREE.Material>();
      const textures = new Set<THREE.Texture>();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          geometries.add(object.geometry);
          (Array.isArray(object.material)
            ? object.material
            : [object.material]
          ).forEach((material) => {
            materials.add(material);
            Object.values(material).forEach((value) => {
              if (value instanceof THREE.Texture) textures.add(value);
            });
          });
        }
      });
      textures.forEach((texture) => texture.dispose());
      materials.forEach((material) => material.dispose());
      geometries.forEach((geometry) => geometry.dispose());
      light.shadow.map?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div
      className="vintage-cassette-scene"
      data-exploded={exploded}
      role="img"
      aria-label="Interactive three-dimensional pocket cassette. Drag to turn it; use the spin control below to start or stop it."
    >
      <div ref={mount} className="vintage-cassette-canvas" />
      {supported !== true && (
        <div className="vintage-cassette-fallback" aria-hidden="true">
          <div className="vintage-cassette-fallback__label">
            <b>pocket.</b>
            <span>SIDE A</span>
            <div className="vintage-cassette-fallback__stripes" />
            <i />
            <i />
          </div>
        </div>
      )}
    </div>
  );
}
