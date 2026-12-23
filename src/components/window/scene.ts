import { Rain } from "./rain";

// The view from the desk: a dark city far away, out of focus, seen through a wet window.
// Two pictures of the same lights are painted once. The blurred one is what you see through dry
// glass, the sharp one is what each drop shows, upside down and small, like a real lens.

function seeded(seed: number) {
  let state = seed;
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
}

function paper(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return { canvas, context: canvas.getContext("2d")! };
}

/** Three rows of towers, the far ones paler, with a few people still awake behind the windows. */
function paintCity(width: number, height: number): HTMLCanvasElement {
  const { canvas, context } = paper(width, height);
  const random = seeded(90210);
  const unit = Math.max(width, 900) / 1440;
  context.fillStyle = "#08080a";
  context.fillRect(0, 0, width, height);

  for (const [row, tone] of ["#131317", "#0e0e11", "#09090b"].entries()) {
    let x = -random() * 80 * unit;
    while (x < width) {
      const wide = (70 + random() * 120) * unit;
      const tall = height * (0.66 - row * 0.15) * (0.55 + random() * 0.6);
      const top = height - tall;
      context.fillStyle = tone;
      context.fillRect(x, top, wide, tall);

      const cell = (9 + row * 3) * unit;
      const awake = 0.08 + random() * 0.3;
      const cool = random() < 0.3;
      for (let wy = top + cell; wy < height; wy += cell * 1.65) {
        // Whole floors tend to be lit together.
        const floor = random() < 0.16 ? 0.75 : awake;
        for (let wx = x + cell * 0.6; wx < x + wide - cell; wx += cell) {
          if (random() > floor) continue;
          const strength = (0.25 + random() * 0.75) * (0.55 + row * 0.2);
          context.fillStyle = cool ? `rgba(214, 224, 236, ${strength * 0.8})` : `rgba(255, ${176 + random() * 34}, ${96 + random() * 50}, ${strength})`;
          context.fillRect(wx, wy, cell * 0.5, cell * 0.8);
        }
      }
      x += wide + random() * 26 * unit;
    }
  }
  return canvas;
}

/** The city out of focus, as your eyes see it when they rest on the glass. */
function paintFar(city: HTMLCanvasElement): HTMLCanvasElement {
  const { canvas, context } = paper(city.width, city.height);
  context.fillStyle = "#08080a";
  context.fillRect(0, 0, city.width, city.height);
  context.filter = `blur(${Math.round(Math.max(city.width, 900) / 95)}px) brightness(1.3)`;
  context.drawImage(city, 0, 0);
  return canvas;
}

/** The city through clear glass: sharp, but far away. */
function paintClear(city: HTMLCanvasElement): HTMLCanvasElement {
  const { canvas, context } = paper(city.width, city.height);
  context.filter = "blur(0.6px)";
  context.drawImage(city, 0, 0);
  return canvas;
}

/** The whole city made tiny, for the picture inside each drop. */
function paintNear(city: HTMLCanvasElement): HTMLCanvasElement {
  const { canvas, context } = paper(256, 160);
  context.filter = "blur(1px) brightness(2.2)";
  context.drawImage(city, 0, 0, 256, 160);
  return canvas;
}

const VERTEX = `attribute vec2 p; varying vec2 uv; void main() { uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAGMENT = `
precision mediump float;
varying vec2 uv;
uniform sampler2D far, near, drops, city;
uniform float light, clear;
void main() {
  vec2 at = vec2(uv.x, 1.0 - uv.y);
  // Frosted glass hides the city. It clears from the bottom up behind an uneven, wiped edge.
  float edge = clear * 1.06 - 0.03 + 0.011 * sin(uv.x * 11.0 + 1.3) + 0.006 * sin(uv.x * 37.0) + 0.0025 * sin(uv.x * 131.0);
  float open = smoothstep(edge + 0.0022, edge - 0.0022, uv.y);
  vec3 frost = texture2D(far, at).rgb * 0.8 + vec3(0.040, 0.041, 0.044);
  float bead = smoothstep(0.007, 0.0, abs(uv.y - edge)) * step(0.001, clear) * step(clear, 0.999);
  vec3 color = (mix(frost, texture2D(city, at).rgb * 0.9, open) + bead * 0.10) * light;
  vec4 drop = texture2D(drops, at);
  float inside = smoothstep(0.35, 0.8, drop.a);
  if (inside > 0.0) {
    vec2 bend = (drop.rg - 0.5) * 2.0;
    float rim = dot(bend, bend);
    vec2 seen = vec2(at.x - bend.x * 0.14, 0.66 - bend.y * 0.34);
    vec3 lens = texture2D(near, seen).rgb * light * 0.95 + texture2D(far, seen).rgb * 0.5;
    lens *= 1.0 - smoothstep(0.55, 1.1, rim) * 0.8;
    float shine = smoothstep(0.30, 0.0, length(bend - vec2(-0.38, -0.46)));
    lens += shine * 0.5 * (0.35 + light * 0.4);
    color = mix(color, lens, inside);
  }
  gl_FragColor = vec4(color, 1.0);
}`;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? "Shader failed");
  return shader;
}

/** Milliseconds between pictures: smooth, calmer, and one a second for devices that cannot keep up. */
const PACES = [32, 80, 1000];
/** A device is too slow when screen frames take this long on average. A healthy one needs 17 or less. */
const SLOW_FRAME = 34;
const FRAMES_TO_JUDGE = 45;

/** Draws the window. mood.rain, mood.light and mood.clear (all 0 to 1) can be animated from outside. */
export function openWindow(canvas: HTMLCanvasElement, options: { still: boolean }) {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
  if (!gl) return null; // The page stays black, which is fine: nothing on it depends on the view.

  const mood = { rain: 0, light: 0.8, clear: 0 };
  const rain = new Rain();
  const program = gl.createProgram()!;
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(program, 0, "p");
  gl.vertexAttribPointer(gl.getAttribLocation(program, "p"), 2, gl.FLOAT, false, 0, 0);

  const textures = ["far", "near", "drops", "city"].map((name, unit) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const [key, value] of [
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    ]) gl.texParameteri(gl.TEXTURE_2D, key, value);
    gl.uniform1i(gl.getUniformLocation(program, name), unit);
    return texture;
  });
  const lightAt = gl.getUniformLocation(program, "light");
  const clearAt = gl.getUniformLocation(program, "clear");
  const upload = (unit: number, source: HTMLCanvasElement) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, textures[unit]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  };

  const paint = () => {
    if (rain.canvas.width === 0) return;
    rain.draw();
    upload(2, rain.canvas);
    gl.uniform1f(lightAt, mood.light);
    gl.uniform1f(clearAt, mood.clear);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const resize = () => {
    const { clientWidth: width, clientHeight: height } = canvas;
    // Hidden, for example while printing. The next resize paints again.
    if (width === 0 || height === 0) return;
    canvas.width = width;
    canvas.height = height;
    gl.viewport(0, 0, width, height);
    rain.resize(width, height);
    const city = paintCity(width, height);
    upload(0, paintFar(city));
    upload(1, paintNear(city));
    upload(3, paintClear(city));
    for (let i = 0; i < 40; i++) rain.step(0.05);
    paint();
  };
  resize();

  let frame = 0;
  let last = 0;
  let pace = 0;
  let judged = { frames: 0, since: 0 };
  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    judged.frames += 1;
    if (judged.since === 0) judged.since = now;
    if (judged.frames === FRAMES_TO_JUDGE) {
      const average = (now - judged.since) / FRAMES_TO_JUDGE;
      if (average > SLOW_FRAME && pace < PACES.length - 1) pace += 1;
      judged = { frames: 0, since: 0 };
    }
    // 30 pictures a second look the same for rain and leave the graphics chip half idle.
    if (now - last < PACES[pace]) return;
    const seconds = Math.min(0.05, (now - last) / 1000);
    last = now;
    rain.intensity = mood.rain;
    rain.step(seconds);
    paint();
  };
  const play = () => {
    cancelAnimationFrame(frame);
    judged = { frames: 0, since: 0 };
    if (!options.still && !document.hidden) frame = requestAnimationFrame(loop);
  };
  play();

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  document.addEventListener("visibilitychange", play);
  return {
    mood,
    paint,
    close() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener("visibilitychange", play);
    },
  };
}
