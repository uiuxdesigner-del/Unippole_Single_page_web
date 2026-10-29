"use client";

import { useEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import { PCFShadowMap, PCFSoftShadowMap } from "three";

/**
 * Compiles every shader in the scene without blocking the main thread
 * (`compileAsync` + KHR_parallel_shader_compile) and reports when the first
 * frame can render without a synchronous shader compile.
 *
 * A blocking compile freezes JavaScript for hundreds of ms to several seconds
 * on Windows (ANGLE / D3D11). The browser keeps scrolling while the scrollbar
 * thumb is dragged, so scroll-driven content then lags and jumps. Keep the
 * Canvas on `frameloop="never"` until `onReady`, and render this last inside it
 * so the whole scene graph is attached when it runs.
 */
/**
 * One scene compiles at a time: several canvases compiling together saturate
 * the GPU process and stall frame production for the whole page.
 */
let compileQueue: Promise<unknown> = Promise.resolve();

export function ShaderWarmup({ onReady }: { onReady: () => void }) {
  const get = useThree((state) => state.get);
  const onReadyRef = useRef(onReady);

  useEffect(() => {
    onReadyRef.current = onReady;
  });

  useEffect(() => {
    let cancelled = false;
    let raf = 0;
    const compile = () => {
      compileQueue = compileQueue.then(() => {
        if (cancelled) return;
        const { gl, scene, camera } = get();
        // three swaps the deprecated PCFSoftShadowMap (R3F's `shadows` default)
        // for PCFShadowMap on the first shadow render, which changes every
        // shadow-receiving shader. Apply the same swap first so the compiled
        // programs are the ones actually used.
        if (gl.shadowMap.type === PCFSoftShadowMap) gl.shadowMap.type = PCFShadowMap;
        return gl.compileAsync(scene, camera)
          .catch(() => undefined)
          .then(() => {
            if (cancelled) return;
            // One frame now uploads textures, renders shadow maps and compiles
            // helper materials (contact shadows) before the scene is reached.
            get().advance(performance.now());
            onReadyRef.current();
          });
      });
    };
    // Wait two frames so state set in mount effects (textures assigned to
    // materials, for example) is committed: a material that gains a map after
    // compiling needs a different shader and would compile synchronously later.
    raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(compile);
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [get]);

  return null;
}
