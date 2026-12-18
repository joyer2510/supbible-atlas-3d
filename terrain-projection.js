// Orthographic DEM camera. Fit only when choosing a preset, never during orbit.
window.TerrainProjection = Object.freeze({
  frame(width, depth, yaw, tilt) {
    const a = Math.abs(Math.cos(yaw)), b = Math.abs(Math.sin(yaw));
    return { width: a * width + b * depth, height: (b * width + a * depth) * tilt };
  },

  vertexShader(width, depth) {
    return `#version 300 es
      in vec3 p, shade;
      uniform vec2 ar, br, center, scale, depthAxis;
      uniform float exaggerate, heightScale;
      out vec3 color;
      out vec2 photoUV;
      void main() {
        photoUV = vec2(0.5) + p.xy / vec2(${width.toFixed(8)}, -${depth.toFixed(8)});
        vec2 q = p.xy - center;
        float x = dot(q, ar), y = dot(q, br);
        float h = p.z * exaggerate;
        // tilt = sin(elevation). Positive depth points away from the viewer.
        float depth = dot(vec2(y, h), depthAxis);
        gl_Position = vec4(x * scale.x, y * scale.y + h * heightScale, depth * 0.0015, 1.0);
        color = shade;
      }`;
  },

  bind(gl, program) {
    const location = name => gl.getUniformLocation(program, name);
    const ar = location('ar'), br = location('br'), center = location('center');
    const scale = location('scale'), height = location('heightScale');
    const depth = location('depthAxis'), exaggerate = location('exaggerate');
    return (a, b, cx, cy, tilt, px, w, h, factor) => {
      const vertical = Math.sqrt(1 - tilt * tilt);
      gl.uniform2f(ar, a, b);
      gl.uniform2f(br, -b, a);
      gl.uniform2f(center, cx, cy);
      // Convert the same pixels per km to clip space on both axes.
      gl.uniform2f(scale, 2 * px / w, 2 * px / h * tilt);
      gl.uniform1f(height, 2 * px / h * vertical);
      gl.uniform2f(depth, vertical, -tilt);
      gl.uniform1f(exaggerate, factor);
    };
  }
});
