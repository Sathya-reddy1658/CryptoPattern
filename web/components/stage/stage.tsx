"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { PerspectiveCamera } from "three";
import { Director } from "./director";

function World({ light }: { light: boolean }) {
  const { gl, scene, camera, size, viewport, invalidate } = useThree();
  const director = useRef<Director | null>(null);
  const pace = useRef({ slow: 0, count: 0, share: 1 });
  const setDpr = useThree((s) => s.setDpr);

  useEffect(() => {
    const made = new Director(gl, scene, camera as PerspectiveCamera, light);
    made.resize(gl.domElement.clientWidth, gl.domElement.clientHeight);
    made.warmUp();
    director.current = made;
    invalidate();
    return () => {
      director.current = null;
      made.dispose();
    };
  }, [gl, scene, camera, light, invalidate]);
  useEffect(() => director.current?.resize(size.width, size.height), [size, viewport.dpr]);

  useFrame((state, delta) => {
    // When pictures come too slowly the drawing gets coarser, step by step, down to half. It is behind text and glow.
    const p = pace.current;
    if (delta < 0.25) {
      p.count++;
      if (delta > 0.024) p.slow++;
      if (p.count === 45) {
        if (p.slow > 22 && p.share > 0.5) {
          p.share = Math.max(0.5, p.share - 0.17);
          setDpr(Math.min(light ? 1.5 : 1.75, window.devicePixelRatio) * p.share);
        }
        p.count = p.slow = 0;
      }
    }
    director.current?.frame(delta, state.size.width, state.size.height, state.viewport.dpr);
  }, 1);
  return null;
}

/** The one 3D canvas on the page. It draws the story and the sunrise at the end, and stops when neither is on screen. */
export default function Stage({ light, running, onReady }: { light: boolean; running: boolean; onReady: () => void }) {
  return (
    <Canvas
      flat
      aria-hidden
      dpr={light ? [1, 1.5] : [1, 1.75]}
      frameloop={running ? "always" : "never"}
      gl={{ antialias: light, powerPreference: "high-performance", stencil: false }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000);
        onReady();
      }}
    >
      <World light={light} />
    </Canvas>
  );
}
