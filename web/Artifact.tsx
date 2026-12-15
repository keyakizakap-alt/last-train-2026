import { useEffect, useRef } from "react";
import * as T from "three";
export default function Artifact({ kind }: { kind: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch {
      canvas.hidden = true;
      return;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(248, 118, false);
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(36, 248 / 118, 0.1, 40),
      object = new T.Group();
    camera.position.z = 5.2;
    scene.add(object, new T.HemisphereLight(0xfff8eb, 0x96704d, 2.5));
    const light = new T.DirectionalLight(0xffe7b0, 3);
    light.position.set(2, 5, 4);
    scene.add(light);
    function add(
      g: T.BufferGeometry,
      color: number,
      x = 0,
      y = 0,
      z = 0,
      metal = 0,
    ) {
      const m = new T.Mesh(
        g,
        new T.MeshStandardMaterial({
          color,
          metalness: metal,
          roughness: 0.35,
        }),
      );
      m.position.set(x, y, z);
      object.add(m);
      return m;
    }
    const gold = 0xd49a40,
      ink = 0x162c43;
    function disk(r: number, color: number, x: number, y: number, z: number) {
      add(
        new T.CylinderGeometry(r, r, 0.13, 64),
        color,
        x,
        y,
        z,
        0.25,
      ).rotation.x = Math.PI / 2;
    }
    if (kind === 1) {
      disk(1.19, gold, 0, 0, 0);
      disk(1.04, 0xffefc4, 0, 0, 0.09);
      add(new T.TorusGeometry(0.19, 0.06, 12, 32), gold, 0, 1.29, 0, 0.6);
      for (let i = 0; i < 12; i++) {
        let a = (i * Math.PI) / 6;
        add(
          new T.BoxGeometry(0.045, 0.16, 0.03),
          ink,
          0.88 * Math.sin(a),
          0.88 * Math.cos(a),
          0.17,
        ).rotation.z = -a;
      }
      for (const a of [-0.94, 1.06])
        add(
          new T.BoxGeometry(0.07, 0.74, 0.03),
          ink,
          0.32 * Math.sin(a),
          0.32 * Math.cos(a),
          0.2,
        ).rotation.z = -a;
      disk(0.09, gold, 0, 0, 0.22);
    } else {
      add(new T.BoxGeometry(3.9, 2, 0.095), kind === 0 ? 0xffedc7 : 0xe9ac4b);
      if (kind === 0) {
        for (const i of [-1, 1])
          add(
            new T.BoxGeometry(2.25, 0.028, 0.02),
            0x986139,
            i * 0.96,
            0.42,
            0.06,
          ).rotation.z = i * 0.52;
        disk(0.32, 0xb83428, 0, -0.1, 0.1);
        disk(0.19, 0xefaa52, 0, -0.1, 0.16);
      } else {
        for (let i = -4; i <= 4; i++)
          add(new T.BoxGeometry(0.035, 0.11, 0.02), ink, 1.12, i * 0.21, 0.06);
        for (let i = 0; i < 4; i++)
          add(
            new T.BoxGeometry(1.9 - i * 0.2, 0.06, 0.02),
            ink,
            -0.48,
            0.25 - i * 0.23,
            0.06,
          );
        disk(0.21, ink, 1.52, 0.35, 0.07);
      }
    }
    let start = 0;
    object.rotation.set(0.12, -0.28, 0.09);
    const draw = () => renderer.render(scene, camera);
    draw();
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId);
      start = e.clientX;
    };
    canvas.onpointermove = (e) => {
      if (canvas.hasPointerCapture(e.pointerId)) {
        object.rotation.y += (e.clientX - start) / 65;
        start = e.clientX;
        draw();
      }
    };
    return () => {
      canvas.onpointerdown = canvas.onpointermove = null;
      object.children.forEach((v) => {
        if (v instanceof T.Mesh) {
          v.geometry.dispose();
          v.material.dispose();
        }
      });
      renderer.dispose();
    };
  }, [kind]);
  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="mx-auto h-[118px] w-[248px] max-w-full touch-none cursor-grab"
    />
  );
}
