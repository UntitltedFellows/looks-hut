"use client";
import type { FaceLandmarker } from "@mediapipe/tasks-vision";
import { useEffect, useRef, useState } from "react";
import { ScanFace, ArrowRight, RotateCcw, CameraOff } from "lucide-react";
import { money, type Product, type Variant } from "@/lib/catalog";
import Modal from "./Modal";
import { fitEyewear } from "./face-tracking";
type Point = { x: number; y: number; z: number; visibility?: number };
export default function Mirror({
  products,
  product,
  variant,
  onSelect,
  onClose,
  onAdd,
}: {
  products: Product[];
  product: Product;
  variant: Variant;
  onSelect: (p: Product, v: Variant) => void;
  onClose: () => void;
  onAdd: () => void;
}) {
  const [enabled, setEnabled] = useState(false);
  const [facing, setFacing] = useState<"user" | "environment">("user");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [scale, setScale] = useState(0.7);
  useEffect(() => setScale(0.7), [product.id, variant.id]);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const selection = useRef({ product, variant, scale });
  selection.current = { product, variant, scale };
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false,
      frame = 0;
    let stream: MediaStream | null = null;
    let dispose = () => {};
    let tracker: { close: () => void } | null = null;
    setError("");
    setLoading(true);
    setStatus("Preparing your mirror…");
    async function init() {
      try {
        if (!navigator.mediaDevices?.getUserMedia)
          throw Error(
            "Please open this page in Safari or Chrome over a secure connection to use the mirror.",
          );
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facing },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const video = videoRef.current!;
        video.srcObject = stream;
        await video.play();
        const [T, vision, { RoomEnvironment }, objects] = await Promise.all([
          import("three"),
          import("@mediapipe/tasks-vision"),
          import("three/examples/jsm/environments/RoomEnvironment.js"),
          import("./objects"),
        ]);
        if (cancelled) return;
        const files = await vision.FilesetResolver.forVisionTasks("/vision");
        if (cancelled) return;
        const base = { runningMode: "VIDEO" as const };
        const create = (delegate: "GPU" | "CPU") =>
          vision.FaceLandmarker.createFromOptions(files, {
            ...base,
            baseOptions: { modelAssetPath: "/models/face.task", delegate },
            numFaces: 1,
          });
        try {
          tracker = await create("GPU");
        } catch {
          tracker = await create("CPU");
        }
        if (cancelled) {
          tracker.close();
          tracker = null;
          return;
        }
        const canvas = canvasRef.current!;
        const width = video.videoWidth,
          height = video.videoHeight;
        const renderer = new T.WebGLRenderer({
          canvas,
          alpha: true,
          antialias: true,
        });
        renderer.setPixelRatio(1);
        renderer.setSize(width, height, false);
        renderer.toneMapping = T.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 0.95;
        const scene = new T.Scene();
        const camera = new T.OrthographicCamera(
          -width / 2,
          width / 2,
          height / 2,
          -height / 2,
          0.1,
          10000,
        );
        camera.position.z = 2000;
        const pmrem = new T.PMREMGenerator(renderer);
        const room = new RoomEnvironment();
        const environment = pmrem.fromScene(room, 0.04);
        scene.environment = environment.texture;
        scene.environmentIntensity = 0.65;
        room.dispose();
        pmrem.dispose();
        scene.add(new T.AmbientLight("#ffffff", 0.45));
        const light = new T.DirectionalLight("#fff4e7", 1.2);
        light.position.set(-100, 300, 1000);
        scene.add(light);
        let object = new T.Group();
        scene.add(object);
        let objectKey = "";
        const target = new T.Vector3(),
          quaternion = new T.Quaternion(),
          destination = new T.Quaternion();
        let hasPose = false,
          lastVideo = -1,
          lastMessage = "",
          lastInference = 0;
        // Occlude only at the tracked face surface. An oversized proxy volume
        // used to cut through the lenses and bridge when viewed head-on.
        const facePositions = new Float32Array(478 * 3);
        const maskGeometry = new T.BufferGeometry();
        maskGeometry.setAttribute(
          "position",
          new T.BufferAttribute(facePositions, 3).setUsage(T.DynamicDrawUsage),
        );
        const connections = vision.FaceLandmarker.FACE_LANDMARKS_TESSELATION;
        const indices: number[] = [];
        for (let i = 0; i < connections.length; i += 3) {
          indices.push(
            connections[i].start,
            connections[i].end,
            connections[i + 1].end,
          );
        }
        maskGeometry.setIndex(indices);
        const mask = new T.Mesh(
          maskGeometry,
          new T.MeshBasicMaterial({
            colorWrite: false,
            side: T.DoubleSide,
            depthWrite: true,
          }),
        );
        mask.renderOrder = -1;
        mask.frustumCulled = false;
        mask.visible = false;
        scene.add(mask);
        const point = (p: Point) =>
          new T.Vector3(
            (p.x - 0.5) * width,
            (0.5 - p.y) * height,
            -p.z * width,
          );
        function message(s: string) {
          if (s !== lastMessage) {
            lastMessage = s;
            setStatus(s);
          }
        }
        function loop(now: number) {
          if (cancelled) return;
          frame = requestAnimationFrame(loop);
          if (
            document.hidden ||
            video.readyState < 2 ||
            video.currentTime === lastVideo ||
            now - lastInference < 40
          )
            return;
          lastVideo = video.currentTime;
          lastInference = now;
          const current = selection.current;
          const key = current.product.id + current.variant.id;
          if (key !== objectKey) {
            scene.remove(object);
            objects.disposeObject(object);
            object = objects.eyewear(
              current.product.shape,
              current.variant.color,
              current.product.category === "Optical frames",
              current.product.id,
              current.variant.id,
            );
            scene.add(object);
            objectKey = key;
            hasPose = false;
          }
          let detected = false;
          let size = 1;
          mask.visible = false;
          try {
            {
              const result = (tracker as FaceLandmarker).detectForVideo(
                video,
                now,
              );
              const p = result.faceLandmarks[0];
              if (p) {
                const fit = fitEyewear(p, width, height, current.scale);
                const eye = fit.eyeDistance;
                size = fit.scale;
                target.copy(fit.position);
                destination.copy(fit.rotation);
                for (let i = 0; i < p.length; i++) {
                  const vertex = point(p[i]);
                  facePositions[i * 3] = vertex.x;
                  facePositions[i * 3 + 1] = vertex.y;
                  facePositions[i * 3 + 2] = vertex.z;
                }
                maskGeometry.attributes.position.needsUpdate = true;
                mask.visible = true;
                detected = true;
                message("Turn slowly to explore your angle.");
              }
            }
          } catch {
            message("Tracking paused. Hold still for a moment.");
          }
          object.visible = detected;
          if (detected) {
            if (!hasPose) {
              object.position.copy(target);
              object.quaternion.copy(destination);
              object.scale.setScalar(size);
              hasPose = true;
            } else {
              object.position.lerp(target, 0.55);
              quaternion.copy(object.quaternion).slerp(destination, 0.55);
              object.quaternion.copy(quaternion);
              object.scale.lerp(new T.Vector3(size, size, size), 0.5);
            }
          } else {
            hasPose = false;
            message("Bring your face into view.");
          }
          renderer.render(scene, camera);
        }
        dispose = () => {
          cancelAnimationFrame(frame);
          objects.disposeObject(scene);
          environment.dispose();
          renderer.dispose();
        };
        setLoading(false);
        frame = requestAnimationFrame(loop);
      } catch (e) {
        if (!cancelled) {
          stream?.getTracks().forEach((t) => t.stop());
          setLoading(false);
          setError(
            e instanceof DOMException && e.name === "NotAllowedError"
              ? "Camera permission is off. Allow camera access in your browser settings, then try again."
              : e instanceof DOMException && e.name === "NotFoundError"
                ? "No camera was found. Open the mirror on your phone or connect a webcam."
                : "The mirror could not start on this device. Try Safari or Chrome on a phone with camera and 3D support.",
          );
          setStatus("");
        }
      }
    }
    init();
    const hide = () => {
      if (document.hidden) setEnabled(false);
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((t) => t.stop());
      tracker?.close();
      dispose();
      if (videoRef.current) videoRef.current.srcObject = null;
      document.removeEventListener("visibilitychange", hide);
    };
  }, [enabled, facing]);
  const filtered = products.filter((p) =>
    ["Sunglasses", "Optical frames"].includes(p.category),
  );
  return (
    <Modal
      label="The LOOKS HUT mirror"
      onClose={onClose}
      wide
      className="mirror-modal"
    >
      <div className="mirror-layout">
        <div className="camera-space">
          {!enabled ? (
            <div className="camera-placeholder">
              <ScanFace size={48} />
              <h3>Try on our glasses.</h3>
              <p>
                Choose a pair and open your camera. Your camera images stay on
                your device.
              </p>
              <button className="cream-button" onClick={() => setEnabled(true)}>
                Open my camera <ArrowRight size={18} />
              </button>
            </div>
          ) : (
            <>
              <div className="camera-composite">
                <video
                  ref={videoRef}
                  playsInline
                  autoPlay
                  muted
                  style={{
                    transform: facing === "user" ? "scaleX(-1)" : "none",
                  }}
                />
                <canvas
                  ref={canvasRef}
                  style={{
                    transform: facing === "user" ? "scaleX(-1)" : "none",
                  }}
                />
              </div>
              <span className="camera-label">LOOKS HUT · LIVE MIRROR</span>
              <div className="camera-status" role="status">
                {error || status}
              </div>
            </>
          )}
        </div>
        <div className="mirror-controls">
          <p className="eyebrow">LOOKS HUT · VIRTUAL TRY-ON</p>
          <h2>Try on glasses.</h2>
          <p className="fine-print">
            Glasses only. Choose your frame and finish.
          </p>
          <div className="mirror-products">
            {filtered.map((p) => (
              <button
                key={p.id}
                className={p.id === product.id ? "active" : ""}
                onClick={() => {
                  onSelect(p, p.variants[0]);
                  setScale(0.7);
                }}
                aria-label={`Try ${p.name}`}
                title={p.name}
              >
                <img src={p.variants[0].image} alt={p.name} />
              </button>
            ))}
          </div>
          <h3>{product.name}</h3>
          <p>
            {product.price === null ? "Ask for price" : money(product.price)}
          </p>
          <label className="variant-label" htmlFor="mirror-finish">
            Colour / style
          </label>
          <select
            id="mirror-finish"
            value={variant.id}
            onChange={(e) =>
              onSelect(
                product,
                product.variants.find((v) => v.id === e.target.value)!,
              )
            }
          >
            {product.variants.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
          <div
            className="mirror-finishes"
            role="group"
            aria-label="Frame finishes"
          >
            {product.variants.map((v) => (
              <button
                key={v.id}
                aria-label={v.name}
                aria-pressed={v.id === variant.id}
                title={v.name}
                className={v.id === variant.id ? "active" : ""}
                onClick={() => onSelect(product, v)}
                style={{
                  background: `linear-gradient(45deg, #151718 50%, ${v.color} 50%)`,
                }}
              />
            ))}
          </div>
          <details className="mirror-adjust">
            <summary>Adjust fit</summary>
            <label className="scale-control">
              Fit size · {Math.round(scale * 100)}%
              <input
                type="range"
                min="0.7"
                max="1.3"
                step="0.01"
                value={scale}
                onChange={(e) => setScale(Number(e.target.value))}
              />
            </label>
            <button
              type="button"
              className="text-link"
              onClick={() => setScale(0.7)}
            >
              Reset to smallest fit
            </button>
            <p className="fine-print">
              This is a camera preview. Ask us for the frame measurements before
              ordering.
            </p>
          </details>
          {enabled && (
            <div className="camera-actions">
              <button
                onClick={() =>
                  setFacing(facing === "user" ? "environment" : "user")
                }
                disabled={loading}
              >
                <RotateCcw size={13} /> Switch camera
              </button>
              <button onClick={() => setEnabled(false)}>
                <CameraOff size={13} /> Camera off
              </button>
              {error && (
                <button
                  onClick={() => {
                    setEnabled(false);
                    setTimeout(() => setEnabled(true), 0);
                  }}
                >
                  Retry
                </button>
              )}
            </div>
          )}
          <button
            className="dark-button"
            onClick={onAdd}
            disabled={product.price === null || variant.stock === 0}
          >
            Add to bag <ArrowRight size={18} />
          </button>
          <p className="fine-print">
            Keep your face centred in soft, even light.
          </p>
        </div>
      </div>
    </Modal>
  );
}
