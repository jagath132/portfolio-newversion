const vertexSource = `
  attribute vec2 point;
  varying vec2 uv;
  void main() {
    uv = point * .5 + .5;
    gl_Position = vec4(point, 0., 1.);
  }
`;

// Sample the square around the metal assembly. A soft luma key removes the
// backdrop so the orbit guides stay visible through the center of the rings.
const fragmentSource = `
  precision mediump float;
  uniform sampler2D frame;
  varying vec2 uv;
  void main() {
    vec2 center = uv - .5;
    vec2 sourceUV = vec2(.495, .5) + center * vec2(.44, .7822);
    vec3 metal = texture2D(frame, sourceUV).rgb;
    float level = dot(metal, vec3(.2126, .7152, .0722));
    float saturation = max(max(metal.r, metal.g), metal.b) - min(min(metal.r, metal.g), metal.b);
    float alpha = smoothstep(.025, .115, level + saturation * .24);
    vec3 color = pow(max(metal, vec3(0.)), vec3(.86));
    gl_FragColor = vec4(color, alpha);
  }
`;

function shader(gl: WebGLRenderingContext, type: number, source: string) {
  const compiled = gl.createShader(type);
  if (!compiled) return null;
  gl.shaderSource(compiled, source);
  gl.compileShader(compiled);
  return gl.getShaderParameter(compiled, gl.COMPILE_STATUS) ? compiled : null;
}

export function createRingRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const driver = gl.getExtension('WEBGL_debug_renderer_info');
  if (driver && /swiftshader|llvmpipe|software/i.test(gl.getParameter(driver.UNMASKED_RENDERER_WEBGL))) return null;
  const vertex = shader(gl, gl.VERTEX_SHADER, vertexSource);
  const fragment = shader(gl, gl.FRAGMENT_SHADER, fragmentSource);
  if (!vertex || !fragment) return null;
  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  const geometry = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, geometry);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const point = gl.getAttribLocation(program, 'point');
  gl.enableVertexAttribArray(point);
  gl.vertexAttribPointer(point, 2, gl.FLOAT, false, 0, 0);
  const texture = gl.createTexture();
  if (!texture) return null;
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  let frameVerified = false;
  return (source: HTMLVideoElement) => {
    if (gl.isContextLost()) return false;
    gl.viewport(0, 0, canvas.width, canvas.height);
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (!frameVerified) {
        // A successful API call can still produce a blank texture on some GPUs.
        const scanline = new Uint8Array(canvas.width * 4);
        gl.readPixels(0, Math.floor(canvas.height / 2), canvas.width, 1, gl.RGBA, gl.UNSIGNED_BYTE, scanline);
        if (gl.getError() !== gl.NO_ERROR || !scanline.some((value, index) => index % 4 === 3 && value > 20)) {
          return false;
        }
        frameVerified = true;
      }
      return true;
    } catch {
      return false;
    }
  };
}
