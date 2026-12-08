/* Fjordlys Games — the three looks of the hero: classic (as drawn), pixel art and pastel (chalk on dark paper).
   Every look shows the same scene (aurora, fjord, boats, the name being written):
     pixel  — not a filter: the same scene redrawn as pixel art by pixel.js.
     pastel — a shader roughs it up like pastel on paper: wobbling hand-drawn edges (redrawn a few times a second), chalk lines, paper tooth, strokes.
   FjordlysStyles.create(kind, { cv, fg, fjord }) → { fit(cw, ch, quality, dpr), render(t, opts), destroy(), size, fjordName }  (null when the look is not possible) */
(function () {
  'use strict';
  const Art = window.FjordlysArt;

  /* ── classic ── */
  function classic({ cv, fg, fjord }) {
    const art = Art.create(cv, { layout: 'hero', fjord, fg });
    fg.style.display = '';
    return {
      kind: 'classic', fjordName: art.fjordName, get size() { return art.size; },
      fit(cw, ch, quality, dpr) { const k = Math.min(quality * Math.min(dpr, 1.5), 1920 / cw); art.resize(cw * k, ch * k, { css: { w: cw, h: ch }, dpr }); },
      render: (t, o) => art.render(t, o), destroy: () => art.destroy(),
    };
  }

  /* ── pixel art: drawn from scratch on a pixel grid, see pixel.js ── */
  function pixel({ cv, fg, fjord }) {
    const p = window.FjordlysPixel.create(cv, { fjord, blend: '#070b20', fleet: Math.floor(Math.random() * 1e9) });   // different boats on every visit                  // the page colour (--night in the pixel css)
    fg.style.display = 'none'; cv.classList.add('px');
    return p;
  }

  /* ── pastel ── */
  const PFS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uTex; uniform vec2 uRes; uniform float uB;
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p) { return 0.5 * vn(p) + 0.25 * vn(p * 2.07 + 7.1) + 0.125 * vn(p * 4.13 + 3.3) + 0.0625 * vn(p * 8.3); }
float luma(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }
void main() {
  vec2 fc = gl_FragCoord.xy, px = 1.0 / uRes, uv = fc * px;
  float sc = uRes.y / 720.0;
  /* a hand that is never quite steady: slow wobble plus a small tremble, both redrawn a few times a second */
  vec2 w = vec2(fbm(fc / sc * 0.011 + uB * 1.7), fbm(fc / sc * 0.011 + 19.3 - uB * 1.3)) - 0.5;
  vec2 w2 = vec2(vn(fc / sc * 0.11 + uB * 3.1), vn(fc / sc * 0.11 + 41.7 + uB * 2.3)) - 0.5;
  uv += (w * 7.0 + w2 * 1.8) * sc * px;
  float ang = 0.95 + 0.9 * fbm(fc / sc * 0.0018);
  vec2 dir = vec2(cos(ang), sin(ang)), nrm = vec2(-dir.y, dir.x);
  /* smudged along the stroke */
  float sm = 2.6 * sc;
  vec3 c = texture2D(uTex, uv).rgb * 0.4 + (texture2D(uTex, uv + dir * sm * px).rgb + texture2D(uTex, uv - dir * sm * px).rgb) * 0.3;
  /* chalk outline where the picture has an edge */
  float e = 1.7 * sc;
  float lx = luma(texture2D(uTex, uv + vec2(e, 0.0) * px).rgb) - luma(texture2D(uTex, uv - vec2(e, 0.0) * px).rgb);
  float ly = luma(texture2D(uTex, uv + vec2(0.0, e) * px).rgb) - luma(texture2D(uTex, uv - vec2(0.0, e) * px).rgb);
  float edge = length(vec2(lx, ly));
  float lineMask = 0.45 + 0.55 * vn(vec2(dot(fc, dir) * 0.06 / sc, dot(fc, nrm) * 0.5 / sc));
  float line = smoothstep(0.07, 0.3, edge) * lineMask;
  c = c + (vec3(0.62, 0.8, 0.88) * 0.2 + c * 0.35) * line;
  /* paper tooth: pastel only sticks to the ridges of the paper, mostly in the mid tones */
  vec2 q = vec2(dot(fc, dir), dot(fc, nrm)) / sc;
  float grain = 0.5 * vn(q * vec2(0.02, 0.32)) + 0.2 * vn(q * vec2(0.05, 0.9)) + 0.3 * vn(fc / sc * 0.85 + 3.7);
  float blot = fbm(fc / sc * 0.02 + 9.0);
  float l = luma(c);
  float cover = smoothstep(0.22, 0.62, grain + l * 1.25 + (blot - 0.5) * 0.35 + 0.05);
  vec3 paper = vec3(0.028, 0.042, 0.082) + 0.018 * vn(fc / sc * 0.45);
  c *= 0.93 + 0.16 * grain;
  c = mix(paper, c, mix(0.68, 1.0, cover));
  /* soft, chalky colours */
  c = mix(c, vec3(luma(c)), -0.08);
  c = mix(c, vec3(1.0), smoothstep(0.72, 1.0, luma(c)) * 0.35);
  c = pow(c, vec3(0.94));
  gl_FragColor = vec4(c, 1.0);
}`;

  function pastel({ cv, fg, fjord }) {
    const gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true });
    if (!gl) return null;
    let pr;
    try {
      const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('shader'); return s; };
      pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, PFS)); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('link');
    } catch (e) { return null; }
    gl.useProgram(pr);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    const uRes = gl.getUniformLocation(pr, 'uRes'), uB = gl.getUniformLocation(pr, 'uB'); gl.uniform1i(gl.getUniformLocation(pr, 'uTex'), 0);
    const inner = document.createElement('canvas'), art = Art.create(inner, { layout: 'hero', fjord });
    fg.style.display = 'none';
    return {
      kind: 'pastel', fjordName: art.fjordName, get size() { return art.size; },
      fit(cw, ch, quality, dpr) { const k = Math.min(quality * Math.min(dpr, 1.25), 1440 / cw); art.resize(cw * k, ch * k, {}); cv.width = inner.width; cv.height = inner.height; gl.viewport(0, 0, cv.width, cv.height); },
      render(t, o) {
        art.render(t, { ...o, fast: true });
        gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, inner);
        gl.uniform2f(uRes, cv.width, cv.height); gl.uniform1f(uB, Math.floor(t * 5) * 0.37);          // the hand redraws about five times a second
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      destroy() { art.destroy(); try { const e = gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); } catch (err) { /* gone */ } },
    };
  }

  window.FjordlysStyles = { NAMES: ['classic', 'pixel', 'pastel'], create(kind, o) { try { return (kind === 'pixel' ? pixel : kind === 'pastel' ? pastel : classic)(o); } catch (e) { return null; } } };
})();
