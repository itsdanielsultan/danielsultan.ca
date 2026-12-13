// Mesh for the miniature city on Daniel's desk. Positions use 1/10,000 of
// a desk unit. Normals and display colours are packed into six more bytes.
// Render only on demand so an idle view never spins or drains the battery.
const vertex = `#version 300 es
precision highp float;
layout(location=0) in vec3 xyz;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 colour;
uniform vec2 size;
uniform vec2 angles;
out vec3 tint;
out vec3 p;
out float isWood;
void main() {
  p = xyz * .0001;
  float u = angles.x;
  float a = angles.y;
  vec3 right = vec3(cos(u), sin(u), 0.);
  vec3 away = vec3(-sin(u), cos(u), 0.);
  vec3 up = vec3(0., 0., 1.);
  vec3 q = p-vec3(0.,0.,1.05);
  float z = dot(q, away);
  vec3 view = vec3(dot(q,right), q.z*cos(a)+z*sin(a), z*cos(a)-q.z*sin(a));
  gl_Position = vec4(view.xy*size,view.z*.18,1.);
  vec3 sun = normalize(vec3(-.62,-.78,1.));
  vec3 n=normalize(normal);
  float sheen=max(0.,dot(n, normalize(sun+up*sin(a)-away*cos(a))));
  float direct=max(0.,dot(n,sun));
  float rim=max(0.,dot(n,normalize(vec3(.6,.4,.62))));
  float ao=smoothstep(.38,1.18,p.z);
  float brightness=.815+.19*direct+.155*rim+.042*ao+.038*n.z;
  vec3 ambient=vec3(.015,.035,.065)*max(0.,1.-direct);
  isWood=float(p.z<.34 && abs(colour.g-.57255)<.005);
  tint = colour*brightness + ambient + vec3(.02,.055,.1)*pow(sheen,6.)+vec3(.14)*pow(sheen,48.);
}
`;
const fragment = `#version 300 es
precision highp float;
in vec3 tint;
in vec3 p;
in float isWood;
out vec4 outputColour;
void main(){
  float k=sin(p.z*217.+2.*sin(3.*p.x)+.5*sin(7.*p.y));
  outputColour=vec4(tint*(1.+.031*isWood*k),1.);
}
`;
async function geometry() {
  const r = await fetch(new URL("./miniature.bin", import.meta.url));
  if (!r.ok) throw Error("Mesh unavailable");
  let bytes = await r.arrayBuffer();
  if (new Uint8Array(bytes)[0] === 31 && new Uint8Array(bytes)[1] === 139) {
    const gz = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
    bytes = await new Response(gz).arrayBuffer();
  }
  const [vertices, triangles] = new Uint32Array(bytes, 0, 2);
  const offset = 8 + vertices * 12;
  if (offset + triangles * 12 !== bytes.byteLength) throw Error("Incomplete mesh");
  return {
    attributes: new Uint8Array(bytes, 8, vertices * 12),
    elements: new Uint32Array(bytes, offset, triangles * 3),
  };
}
export async function renderer(canvas) {
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "low-power" });
  if (!context || !window.DecompressionStream) throw Error("Use rendered frames");
  const gl = context;
  const shader = (type, code) => {
    const program = gl.createShader(type);
    gl.shaderSource(program, code);
    gl.compileShader(program);
    if (!gl.getShaderParameter(program, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(program));
    return program;
  };
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, vertex));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, fragment));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  const mesh = await geometry();
  gl.useProgram(program);
  function upload(type, buffer) {
    const handle = gl.createBuffer();
    gl.bindBuffer(type, handle);
    gl.bufferData(type, buffer, gl.STATIC_DRAW);
  }
  upload(gl.ARRAY_BUFFER, mesh.attributes);
  upload(gl.ELEMENT_ARRAY_BUFFER, mesh.elements);
  gl.vertexAttribPointer(0, 3, gl.SHORT, false, 12, 0);
  gl.vertexAttribPointer(1, 3, gl.BYTE, true, 12, 6);
  gl.vertexAttribPointer(2, 3, gl.UNSIGNED_BYTE, true, 12, 9);
  for (let i = 0; i < 3; i++) gl.enableVertexAttribArray(i);
  const size = gl.getUniformLocation(program, "size");
  const angles = gl.getUniformLocation(program, "angles");
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.clearColor(0, 0, 0, 0);
  const length = mesh.elements.length;
  return function render(u, a) {
    const resolution = Math.min(2.25, Math.max(1, window.devicePixelRatio) * 1.5);
    const w = Math.max(2, Math.round(canvas.clientWidth * resolution));
    const h = Math.max(2, Math.round(canvas.clientHeight * resolution));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const scale = Math.min(w / 5.83, h / (4.03 + Math.max(0, a - 0.32) * 2.52));
    gl.viewport(0, 0, w, h);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(size, (2 * scale) / w, (2 * scale) / h);
    gl.uniform2f(angles, u, a);
    gl.drawElements(gl.TRIANGLES, length, gl.UNSIGNED_INT, 0);
  };
}
