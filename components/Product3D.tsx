"use client";
import { useEffect, useRef, useState } from "react";
import type { Product, Variant } from "@/lib/catalog";
export default function Product3D({
  product,
  variant,
  hero = false,
}: {
  product: Product;
  variant: Variant;
  hero?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let cleanup = () => {};
    let cancelled = false;
    Promise.all([
      import("three"),
      import("three/examples/jsm/environments/RoomEnvironment.js"),
      import("./objects"),
    ])
      .then(([T, { RoomEnvironment }, objects]) => {
        if (cancelled || !ref.current) return;
        const host = ref.current;
        let renderer: import("three").WebGLRenderer;
        try {
          renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
        } catch {
          setFailed(true);
          return;
        }
        renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
        renderer.setClearColor(0, 0);
        renderer.toneMapping = T.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.25;
        host.appendChild(renderer.domElement);
        const scene = new T.Scene();
        const camera = new T.PerspectiveCamera(35, 1, 0.01, 100);
        camera.position.set(0, 1.1, hero ? 6.8 : 5.8);
        camera.lookAt(0, 0, 0);
        const pmrem = new T.PMREMGenerator(renderer);
        const room = new RoomEnvironment();
        const environment = pmrem.fromScene(room, 0.04);
        scene.environment = environment.texture;
        room.dispose();
        pmrem.dispose();
        const object = ["square", "cat", "shield", "geometric"].includes(
          product.shape,
        )
          ? objects.eyewear(
              product.shape,
              variant.color,
              product.category === "Optical frames",
              product.id,
              variant.id,
            )
          : objects.jewelry(product.shape, variant.color, variant.id);
        object.rotation.set(0.15, -0.35, -0.08);
        scene.add(object);
        const ambient = new T.AmbientLight("#ffffff", 2);
        scene.add(ambient);
        const light = new T.DirectionalLight("#fff5e4", 4);
        light.position.set(3, 4, 4);
        scene.add(light);
        const fill = new T.DirectionalLight("#b56d67", 3);
        fill.position.set(-4, 0, 3);
        scene.add(fill);
        if (hero) {
          const plinth = new T.Mesh(
            new T.CylinderGeometry(2.1, 2.1, 0.35, 96),
            new T.MeshStandardMaterial({ color: "#e8decc", roughness: 0.5 }),
          );
          plinth.position.y = -1.25;
          scene.add(plinth);
          const disc = new T.Mesh(
            new T.CylinderGeometry(1.75, 1.75, 0.035, 96),
            new T.MeshStandardMaterial({
              color: "#c5b69f",
              metalness: 0.4,
              roughness: 0.45,
            }),
          );
          disc.position.y = -1.05;
          scene.add(disc);
        }
        const resize = new ResizeObserver(() => {
          if (!host.clientWidth || !host.clientHeight) return;
          renderer.setSize(host.clientWidth, host.clientHeight);
          camera.aspect = host.clientWidth / host.clientHeight;
          camera.updateProjectionMatrix();
        });
        resize.observe(host);
        let down = false,
          lastX = 0,
          angle = -0.35,
          tilt = 0.15,
          frame = 0,
          visible = true;
        const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
        const onDown = (e: PointerEvent) => {
          down = true;
          lastX = e.clientX;
          host.setPointerCapture(e.pointerId);
        };
        const onMove = (e: PointerEvent) => {
          if (down) {
            angle += (e.clientX - lastX) * 0.01;
            lastX = e.clientX;
          }
        };
        const onUp = () => {
          down = false;
        };
        host.addEventListener("pointerdown", onDown);
        host.addEventListener("pointermove", onMove);
        host.addEventListener("pointerup", onUp);
        host.addEventListener("pointercancel", onUp);
        const observer = new IntersectionObserver(([e]) => {
          visible = e.isIntersecting;
        });
        observer.observe(host);
        function draw(t: number) {
          frame = requestAnimationFrame(draw);
          if (!visible || document.hidden) return;
          if (hero && !reduce) {
            const scroll = Math.min(window.scrollY / innerHeight, 1);
            object.rotation.y =
              angle + Math.sin(t * 0.0003) * 0.13 + scroll * 0.8;
            object.rotation.z = -0.13 + scroll * 0.2;
            object.position.y = Math.sin(t * 0.001) * 0.055 + scroll * 0.2;
          } else object.rotation.y = angle;
          object.rotation.x = tilt;
          renderer.render(scene, camera);
        }
        frame = requestAnimationFrame(draw);
        cleanup = () => {
          cancelAnimationFrame(frame);
          resize.disconnect();
          observer.disconnect();
          host.removeEventListener("pointerdown", onDown);
          host.removeEventListener("pointermove", onMove);
          host.removeEventListener("pointerup", onUp);
          host.removeEventListener("pointercancel", onUp);
          objects.disposeObject(scene);
          environment.dispose();
          renderer.dispose();
          renderer.domElement.remove();
        };
      })
      .catch(() => setFailed(true));
    return () => {
      cancelled = true;
      cleanup();
    };
  }, [product.id, variant.id, hero]);
  return (
    <div
      ref={ref}
      className={`product-three ${hero ? "hero-three" : ""} ${failed ? "photo-fallback" : ""}`}
      aria-label={`Interactive 3D ${product.name}. Drag to rotate.`}
      role="img"
    >
      {failed && (
        <img
          src={
            hero && product.id === "cat-eye"
              ? "/brand/after-hours-hero.png"
              : variant.image
          }
          alt={product.name}
        />
      )}
    </div>
  );
}
