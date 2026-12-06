"use client";
"use client";

import * as React from "react";

export interface ShaderDemoATCProps {
  imageSrc: string;
  alt?: string;
  className?: string;
}

const VERTEX_SHADER = `#version 300 es
in vec2 a_position;
out vec2 v_uv;

void main() {
  v_uv = vec2(a_position.x * 0.5 + 0.5, 0.5 - a_position.y * 0.5);
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

uniform sampler2D u_image;
uniform float u_time;

in vec2 v_uv;
out vec4 outColor;

void main() {
  vec2 uv = v_uv;
  float w1 = sin(uv.y * 7.5 + u_time * 1.25) * cos(uv.x * 5.5 - u_time * 0.95);
  float w2 = sin((uv.x + uv.y) * 9.0 - u_time * 1.45) * 0.5;
  vec2 ripple = vec2(w1 + w2, w1 - w2) * 0.0038;
  vec4 texColor = texture(u_image, clamp(uv + ripple, 0.002, 0.998));
  float sheen = max(0.0, w1) * 0.028;
  outColor = vec4(mix(texColor.rgb, vec3(0.890, 0.686, 0.208), sheen), texColor.a);
}
`;

export function ShaderDemo_ATC({ imageSrc, alt = "Memory", className = "" }: ShaderDemoATCProps) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const [useFallback, setUseFallback] = React.useState(false);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
    if (!gl) {
      setUseFallback(true);
      return;
    }

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        gl.deleteShader(s);
        return null;
      }
      return s;
    };

    const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    const prog = gl.createProgram();
    if (!vs || !fs || !prog) {
      setUseFallback(true);
      return;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    const loc = gl.getAttribLocation(prog, "a_position");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    let tex: WebGLTexture | null = null;
    let raf = 0;
    const start = performance.now();

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);

      const draw = (now: number) => {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.useProgram(prog);
        gl.uniform1f(gl.getUniformLocation(prog, "u_time"), (now - start) * 0.001);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        raf = requestAnimationFrame(draw);
      };
      raf = requestAnimationFrame(draw);
    };
    img.onerror = () => setUseFallback(true);
    img.src = imageSrc;

    return () => {
      cancelAnimationFrame(raf);
      if (tex) gl.deleteTexture(tex);
      if (buf) gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
    };
  }, [imageSrc]);

  if (useFallback) {
    return <img src={imageSrc} alt={alt} className={`object-contain ${className}`} />;
  }

  return <canvas ref={canvasRef} className={className} aria-label={alt} />;
}

export default ShaderDemo_ATC;
