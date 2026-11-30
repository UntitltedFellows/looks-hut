"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { type Product, money } from "@/lib/catalog";
export default function Shelf({
  products,
  onSelect,
}: {
  products: Product[];
  onSelect: (product: Product) => void;
}) {
  const [category, setCategory] = useState("Eyewear");
  const [offset, setOffset] = useState(0);
  const [failed, setFailed] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const select = useRef(onSelect);
  select.current = onSelect;
  const filtered = products.filter((p) =>
    category === "Eyewear"
      ? ["Sunglasses", "Optical frames"].includes(p.category)
      : category === "Jewelry"
        ? ["Bracelets", "Anklets", "Necklaces", "Earrings"].includes(p.category)
        : p.category === "Watches",
  );
  const pieces = filtered.slice(offset, offset + 3);
  const key = pieces.map((p) => p.id).join(",");
  useEffect(() => {
    let cancelled = false;
    let cleanup = () => {};
    Promise.all([
      import("three"),
      import("three/examples/jsm/environments/RoomEnvironment.js"),
      import("./objects"),
    ])
      .then(([T, { RoomEnvironment }, objects]) => {
        if (cancelled || !host.current) return;
        const element = host.current;
        let renderer: import("three").WebGLRenderer;
        try {
          renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
        } catch {
          setFailed(true);
          return;
        }
        renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
        renderer.toneMapping = T.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.4;
        element.appendChild(renderer.domElement);
        const scene = new T.Scene();
        const camera = new T.PerspectiveCamera(32, 1, 0.1, 100);
        camera.position.set(0, 2.6, 15);
        camera.lookAt(0, 0, 0);
        const pmrem = new T.PMREMGenerator(renderer);
        const room = new RoomEnvironment();
        const environment = pmrem.fromScene(room, 0.03);
        scene.environment = environment.texture;
        room.dispose();
        pmrem.dispose();
        scene.add(new T.AmbientLight("#ffffff", 2));
        const light = new T.DirectionalLight("#fff2dd", 5);
        light.position.set(0, 5, 6);
        scene.add(light);
        const fill = new T.DirectionalLight("#bd6f78", 2);
        fill.position.set(-5, 1, -3);
        scene.add(fill);
        const display = new T.Group();
        const models: import("three").Object3D[] = [];
        pieces.forEach((product, i) => {
          const x = (i - (pieces.length - 1) / 2) * 3.4;
          const model = ["square", "cat", "shield", "geometric"].includes(
            product.shape,
          )
            ? objects.eyewear(
                product.shape,
                product.variants[0].color,
                product.category === "Optical frames",
                product.id,
                product.variants[0].id,
              )
            : objects.jewelry(
                product.shape,
                product.variants[0].color,
                product.variants[0].id,
              );
          model.position.set(x, 0.15, 0);
          model.rotation.set(0.1, -0.22, 0);
          if (product.shape === "spiral") model.rotation.x = 1.1;
          model.userData.productId = product.id;
          display.add(model);
          models.push(model);
          const pedestal = new T.Mesh(
            new T.CylinderGeometry(1.46, 1.46, 0.3, 80),
            new T.MeshStandardMaterial({ color: "#e4d8c6", roughness: 0.5 }),
          );
          pedestal.position.set(x, -1.02, -0.2);
          display.add(pedestal);
          const foot = new T.Mesh(
            new T.CylinderGeometry(1.37, 1.37, 0.1, 64),
            new T.MeshStandardMaterial({
              color: "#b4a086",
              metalness: 0.6,
              roughness: 0.4,
            }),
          );
          foot.position.set(x, -1.23, -0.2);
          display.add(foot);
        });
        const plank = new T.Mesh(
          new T.BoxGeometry(12, 0.15, 4.8),
          new T.MeshStandardMaterial({
            color: "#493735",
            roughness: 0.25,
            metalness: 0.25,
          }),
        );
        plank.position.set(0, -1.36, -0.5);
        display.add(plank);
        scene.add(display);
        let frame = 0,
          visible = true,
          mouseX = 0,
          hovered = "";
        const raycaster = new T.Raycaster();
        const pointer = new T.Vector2();
        function hit(e: PointerEvent) {
          const bounds = element.getBoundingClientRect();
          pointer.set(
            ((e.clientX - bounds.left) / bounds.width) * 2 - 1,
            (-(e.clientY - bounds.top) / bounds.height) * 2 + 1,
          );
          mouseX = pointer.x;
          raycaster.setFromCamera(pointer, camera);
          const hits = raycaster.intersectObjects(models, true);
          let object = hits[0]?.object;
          while (object && !object.userData.productId) object = object.parent!;
          hovered = object?.userData.productId || "";
          element.style.cursor = hovered ? "pointer" : "default";
        }
        function click() {
          const p = pieces.find((p) => p.id === hovered);
          if (p) select.current(p);
        }
        element.addEventListener("pointermove", hit);
        element.addEventListener("click", click);
        const observer = new IntersectionObserver(
          ([e]) => (visible = e.isIntersecting),
        );
        observer.observe(element);
        const resize = new ResizeObserver(() => {
          const w = element.clientWidth,
            h = element.clientHeight;
          renderer.setSize(w, h);
          camera.aspect = w / h;
          camera.position.z = w < 600 ? 22 : 15;
          camera.updateProjectionMatrix();
        });
        resize.observe(element);
        const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
        function draw(t: number) {
          frame = requestAnimationFrame(draw);
          if (!visible || document.hidden) return;
          const bounds = element.getBoundingClientRect();
          const progress = (innerHeight / 2 - bounds.top) / innerHeight;
          if (!reduced) {
            display.rotation.y += (mouseX * 0.06 - display.rotation.y) * 0.04;
            display.rotation.x = (progress - 0.5) * 0.07;
          }
          models.forEach((m, i) => {
            m.position.y +=
              ((m.userData.productId === hovered ? 0.3 : 0.15) - m.position.y) *
              0.08;
            m.rotation.y =
              -0.22 + (!reduced ? Math.sin(t * 0.0005 + i) * 0.06 : 0);
          });
          renderer.render(scene, camera);
        }
        frame = requestAnimationFrame(draw);
        cleanup = () => {
          cancelAnimationFrame(frame);
          observer.disconnect();
          resize.disconnect();
          element.removeEventListener("pointermove", hit);
          element.removeEventListener("click", click);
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
  }, [key]);
  return (
    <section className="shelf-section" id="shelf">
      <div className="shelf-heading">
        <div>
          <p className="eyebrow">TAKE A CLOSER LOOK.</p>
          <h2>A little window shopping.</h2>
        </div>
        <div className="shelf-tabs">
          {["Eyewear", "Jewelry", "Watches"].map((c) => (
            <button
              className={category === c ? "active" : ""}
              onClick={() => {
                setCategory(c);
                setOffset(0);
              }}
              key={c}
            >
              {c}
            </button>
          ))}
        </div>
      </div>
      <div
        className="shelf-canvas"
        ref={host}
        role="img"
        aria-label="Interactive 3D product shelf. Select a piece using its button below."
      >
        {failed && (
          <div
            className="shelf-photo-fallback"
            style={{ gridTemplateColumns: `repeat(${pieces.length},1fr)` }}
          >
            {pieces.map((p) => (
              <button
                key={p.id}
                onClick={() => onSelect(p)}
                aria-label={`Explore ${p.name}`}
              >
                <img src={p.variants[0].image} alt={p.name} />
              </button>
            ))}
          </div>
        )}
      </div>
      <div
        className="shelf-labels"
        style={{ gridTemplateColumns: `repeat(${pieces.length}, 1fr)` }}
      >
        {pieces.map((p) => (
          <button key={p.id} onClick={() => select.current(p)}>
            <span>
              {p.name}
              <small>{p.price === null ? "Enquire" : money(p.price)}</small>
            </span>
            <ArrowUpRight size={20} />
          </button>
        ))}
      </div>
      {filtered.length > 3 && (
        <div className="shelf-pagination">
          <button
            onClick={() => setOffset(Math.max(0, offset - 3))}
            disabled={offset === 0}
            aria-label="Previous shelf"
          >
            <ChevronLeft size={17} />
          </button>
          <span>
            {Math.floor(offset / 3) + 1} / {Math.ceil(filtered.length / 3)}
          </span>
          <button
            onClick={() => setOffset(offset + 3)}
            disabled={offset + 3 >= filtered.length}
            aria-label="Next shelf"
          >
            <ChevronRight size={17} />
          </button>
        </div>
      )}
      <p className="shelf-caption">TAP A PIECE TO MAKE IT YOURS.</p>
    </section>
  );
}
