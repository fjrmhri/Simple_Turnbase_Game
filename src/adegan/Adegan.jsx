import { useEffect } from 'react';
import * as T from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { kamera, scene } from './panggung.js';
import { bingkai, siapkanPutaran, tiapBingkai, ukurPutaran } from './putaran.js';
import { parameter } from '../parameter.js';

kamera.manual = true;

function Putaran({ onSiap }) {
  const gl = useThree((s) => s.gl);
  const size = useThree((s) => s.size);
  useEffect(() => {
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = T.PCFShadowMap;
    gl.toneMapping = T.NoToneMapping;
    siapkanPutaran(gl);
  }, [gl]);
  useEffect(() => { ukurPutaran(size.width, size.height, gl.domElement.height); }, [gl, size]);
  useEffect(() => { onSiap(gl); }, [gl, onSiap]);
  useFrame((_, dt) => {
    for (const f of tiapBingkai) f.mulai?.();
    bingkai(Math.min(dt, 0.1));
    // jam frame dari browser: jaraknya tepat jarak antarframe, tidak tercampur lamanya JavaScript berjalan
    for (const f of tiapBingkai) f.selesai?.(document.timeline?.currentTime ?? performance.now());
  }, 1);
  return null;
}

export function Adegan({ onSiap, dpr }) {
  return (
    <Canvas
      scene={scene}
      camera={kamera}
      frameloop={parameter.beku ? 'never' : 'always'}
      dpr={dpr}
      gl={{ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: parameter.beku || parameter.uji }}
      events={null}
      style={{ position: 'absolute', inset: 0 }}
    >
      <Putaran onSiap={onSiap} />
    </Canvas>
  );
}
