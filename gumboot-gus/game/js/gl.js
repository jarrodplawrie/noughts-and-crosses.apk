'use strict';
/* The renderer. Draws the world into a small picture with snapped corners, loosely mapped textures and dithered
   15-bit colour, the way mid-90s consoles did, then scales that picture up to the screen. */

const R = (() => {
  let gl, cv, prog, back, post, atlas, backTex, backKind = '', quad, fbo, fboTex, fboZ, W = 2, H = 2, VP, V3 = [0, 0, 0];
  const U = {}, shadows = [], MAXP = 1600;
  let pbuf, pf, pi8, pu8, pvbo, pn = 0, addbuf, af, ai8, au8, avbo, an = 0, camR, camU, cur = {}, lines = 300, bound = null, glError = '';

  const DITHER = `
    uniform float uDither;
    float bayer(vec2 p){ p=mod(floor(p),4.); vec2 a=mod(p,2.), b=floor(p/2.);
      float lo=mod(2.*a.x+3.*a.y,4.), hi=mod(2.*b.x+3.*b.y,4.); return (4.*lo+hi+.5)/16.-.5; }
    vec3 retro(vec3 c){ return uDither>0. ? floor(clamp(c+bayer(gl_FragCoord.xy)/31.*uDither,0.,1.)*31.+.5)/31. : c; }`;
  const HEAD = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    `;
  const VS = `
    attribute vec3 aPos; attribute vec2 aUV; attribute vec4 aNrm; attribute vec4 aCol;
    uniform mat4 uVP, uM; uniform vec3 uSky, uGnd, uSun, uL, uGlow, uEmis; uniform vec2 uSnap; uniform vec4 uTint; uniform vec2 uFog; uniform vec3 uWave; uniform vec2 uOff; uniform float uAffine;
    varying vec3 vCol; varying vec3 vUV; varying vec2 vTile; varying float vFog;
    void main(){
      vec4 w = uM * vec4(aPos,1.);
      if(uWave.x>0.) w.y += (sin(w.x*.55+uWave.y*1.7)+sin(w.z*.43-uWave.y*1.3))*uWave.x;
      vec4 p = uVP * w;
      if(uSnap.x>0. && p.w>.1) p.xy = floor(p.xy/p.w*uSnap+.5)/uSnap*p.w;
      gl_Position = p;
      vec3 n = normalize(mat3(uM)*aNrm.xyz + vec3(0.,1e-4,0.));
      vec3 light = mix(uGnd,uSky,n.y*.5+.5) + uSun*max(dot(n,uL),0.) + uEmis + uGlow*aNrm.w;
      vCol = aCol.rgb*light*uTint.rgb;
      float k = mix(1.,max(p.w,.1),uAffine);
      vUV = vec3((aUV+uOff)*k,k);
      float t = floor(aCol.a*255.+.5); vTile = vec2(mod(t,8.),floor(t/8.));
      vFog = clamp((p.w-uFog.x)/(uFog.y-uFog.x),0.,1.);
    }`;
  const FS = HEAD + `
    uniform sampler2D uTex; uniform vec3 uFogC; uniform vec4 uTint; uniform float uCut, uFogK; varying vec3 vCol; varying vec3 vUV; varying vec2 vTile; varying float vFog;` + DITHER + `
    void main(){
      vec2 f = fract(vUV.xy/vUV.z); vec2 t = (floor(vTile+.5)+vec2(f.x,1.-f.y)*.984+.008)/8.;
      vec4 c = texture2D(uTex,t); if(c.a<uCut) discard;
      vec3 k = c.rgb*vCol; k = uFogK>0. ? mix(k,uFogC,vFog) : k*(1.-vFog);
      gl_FragColor = vec4(retro(k), c.a*uTint.a);
    }`;
  const BVS = `attribute vec2 aP; varying vec2 v; void main(){ v=aP; gl_Position=vec4(aP,0.,1.); }`;
  const BFS = HEAD + `uniform sampler2D uTex; uniform vec4 uB; uniform vec3 uFlash; varying vec2 v;` + DITHER + `
    void main(){ gl_FragColor=vec4(retro(texture2D(uTex,vec2(uB.x+v.x*uB.y, clamp(uB.z-v.y*uB.w,.004,.996))).rgb+uFlash),1.); }`;
  const PFS = HEAD + `uniform sampler2D uTex; uniform vec2 uRes,uOut; uniform float uTV; uniform vec4 uFade; varying vec2 v;
    void main(){
      vec2 uv=v*.5+.5, px=uv*uRes, s=max(uOut/uRes,vec2(1.)), rg=.5-.5/s, cd=fract(px)-.5;
      vec2 q=(floor(px)+(cd-clamp(cd,-rg,rg))*s+.5)/uRes;
      vec3 c=texture2D(uTex,q).rgb;
      if(uTV>0.){ vec3 b=texture2D(uTex,q+vec2(1.2/uRes.x,0.)).rgb; c=mix(c,vec3(c.r,c.g,b.b),.5); c*=mix(1.,.72+.42*sin(fract(px.y)*3.1416),uTV); c*=1.12; }
      c*=1.-dot(v*.5,v*.5)*.34;
      gl_FragColor=vec4(mix(c,uFade.rgb,uFade.a),1.);
    }`;

  function program(vs, fs, names, store) {
    const p = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    ['aPos', 'aUV', 'aNrm', 'aCol'].forEach((n, i) => gl.bindAttribLocation(p, i, n));
    if (vs === BVS) gl.bindAttribLocation(p, 0, 'aP');
    gl.linkProgram(p);
    for (const n of names) store[n] = gl.getUniformLocation(p, n);
    return p;
  }
  const B = {}, P = {};

  function init(canvas) {
    cv = canvas;
    const o = { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' };
    gl = cv.getContext('webgl2', o) || cv.getContext('webgl', o);
    if (!gl) return false;
    setup();
    cv.addEventListener('webglcontextlost', e => e.preventDefault());
    cv.addEventListener('webglcontextrestored', () => { meshes.forEach(m => { m.vbo = null; }); backKind = ''; W = 0; setup(); });
    return true;
  }
  function setup() {
    prog = program(VS, FS, ['uVP', 'uM', 'uSky', 'uGnd', 'uSun', 'uL', 'uGlow', 'uEmis', 'uSnap', 'uTint', 'uFog', 'uFogC', 'uFogK', 'uWave', 'uOff', 'uAffine', 'uTex', 'uCut', 'uDither'], U);
    back = program(BVS, BFS, ['uTex', 'uB', 'uDither', 'uFlash'], B);
    post = program(BVS, PFS, ['uTex', 'uRes', 'uOut', 'uTV', 'uFade'], P);
    atlas = texture(paintAtlas(), gl.NEAREST, gl.CLAMP_TO_EDGE);
    quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const dyn = () => { const b = new ArrayBuffer(MAXP * 6 * 28), v = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, v); gl.bufferData(gl.ARRAY_BUFFER, b.byteLength, gl.DYNAMIC_DRAW); return [b, new Float32Array(b), new Int8Array(b), new Uint8Array(b), v]; };
    [pbuf, pf, pi8, pu8, pvbo] = dyn(); [addbuf, af, ai8, au8, avbo] = dyn();
    fbo = gl.createFramebuffer(); fboTex = gl.createTexture(); fboZ = gl.createRenderbuffer();
  }
  function texture(src, filter, wrapS) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, wrapS], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  }
  function size(w, h) {
    if (w === W && h === H) return;
    W = w; H = h;
    gl.bindTexture(gl.TEXTURE_2D, fboTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindRenderbuffer(gl.RENDERBUFFER, fboZ);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24 && gl.texStorage2D ? gl.DEPTH_COMPONENT24 : gl.DEPTH_COMPONENT16, W, H);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fboTex, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, fboZ);
  }

  const meshes = new Set();
  /** Takes an MB and returns something drawable. It is uploaded the first time it is drawn. */
  function mesh(mb) { const k = mb.pack(); const m = { data: k.buf, count: k.count, vbo: null }; meshes.add(m); return m; }
  function free(m) { if (m.vbo) gl.deleteBuffer(m.vbo); meshes.delete(m); }
  function bind(vbo) {
    if (bound === vbo) return; bound = vbo;
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 28, 12);
    gl.vertexAttribPointer(2, 4, gl.BYTE, true, 28, 20); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 28, 24);
  }
  const ID = M4.ident(), ONE = [1, 1, 1, 1], ZERO = [0, 0, 0];

  /** cam: {x,y,z,tx,ty,tz,fov}; look: the level's light and colours; opt: {chunky, tv, lines}. */
  function begin(cam, look, time, opt) {
    const out = [cv.width, cv.height], h = opt.chunky ? Math.min(opt.lines || lines, out[1]) : Math.min(out[1], 900), w = Math.max(2, Math.round(h * out[0] / out[1]));
    size(w, h);
    cur = { look, time, opt, fade: [0, 0, 0, 0] };
    const aspect = w / h, tanV = Math.max(Math.tan(cam.fov / 2), Math.tan(.44) / aspect), fov = Math.atan(tanV) * 2;
    const view = M4.lookAt(cam.x, cam.y, cam.z, cam.tx, cam.ty, cam.tz);
    VP = M4.mul(M4.perspective(fov, aspect, .35, 170), view);
    camR = [view[0], view[4], view[8]]; camU = [view[1], view[5], view[9]];
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, w, h);
    gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    if (backKind !== look.back) { if (backTex) gl.deleteTexture(backTex); backTex = texture(paintBackdrop(look.back), gl.NEAREST, gl.REPEAT); backKind = look.back; }
    const fx = cam.tx - cam.x, fy = cam.ty - cam.y, fz = cam.tz - cam.z, yaw = Math.atan2(fx, -fz), pitch = Math.atan2(fy, Math.hypot(fx, fz));
    gl.useProgram(back); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, backTex);
    gl.uniform1i(B.uTex, 0); gl.uniform1f(B.uDither, opt.chunky ? 1 : 0);
    const fl = look.flash || 0; gl.uniform3f(B.uFlash, fl * .5, fl * .5, fl * .6);
    gl.uniform4f(B.uB, yaw / Math.PI, aspect * tanV / Math.PI, 168 / 256 - pitch * .55, tanV * .55);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); bound = null;
    for (let i = 1; i < 4; i++) gl.disableVertexAttribArray(i);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.clearDepth(1); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    world(VP, look, opt, w, h);
    gl.uniform2f(U.uFog, look.near, look.far); gl.uniform3fv(U.uFogC, look.fog);
    shadows.length = 0; pn = 0; an = 0;
  }
  function world(vp, look, opt, w, h) {
    gl.useProgram(prog); gl.bindTexture(gl.TEXTURE_2D, atlas);
    for (let i = 0; i < 4; i++) gl.enableVertexAttribArray(i);
    gl.uniform1i(U.uTex, 0); gl.uniformMatrix4fv(U.uVP, false, vp); gl.uniformMatrix4fv(U.uM, false, ID);
    gl.uniform3fv(U.uSky, look.sky); gl.uniform3fv(U.uGnd, look.gnd); gl.uniform3fv(U.uSun, look.sun); gl.uniform3fv(U.uGlow, look.glow || [1, .8, .5]);
    const l = look.dir || [.4, .8, .45], k = Math.hypot(...l); gl.uniform3f(U.uL, l[0] / k, l[1] / k, l[2] / k);
    gl.uniform3fv(U.uEmis, ZERO); gl.uniform4fv(U.uTint, ONE); gl.uniform3f(U.uWave, 0, 0, 0); gl.uniform2f(U.uOff, 0, 0);
    gl.uniform2f(U.uSnap, opt.chunky ? w / 2 : 0, opt.chunky ? h / 2 : 0); gl.uniform1f(U.uAffine, opt.chunky ? .35 : 0);
    gl.uniform1f(U.uCut, .5); gl.uniform1f(U.uFogK, 1); gl.uniform1f(U.uDither, opt.chunky ? 1 : 0);
  }

  /** Draws a mesh. tint: [r,g,b,a]; emis: [r,g,b] added light; wave: height of ripple; off: texture scroll. */
  function draw(m, mat, tint, emis, wave, off) {
    if (!m.count) return;
    if (!m.vbo) { m.vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, m.vbo); gl.bufferData(gl.ARRAY_BUFFER, m.data, gl.STATIC_DRAW); bound = null; }
    bind(m.vbo);
    gl.uniformMatrix4fv(U.uM, false, mat || ID); gl.uniform4fv(U.uTint, tint || ONE); gl.uniform3fv(U.uEmis, emis || ZERO);
    gl.uniform3f(U.uWave, wave || 0, cur.time || 0, 0); if (off) gl.uniform2f(U.uOff, off[0], off[1]);
    gl.drawArrays(gl.TRIANGLES, 0, m.count);
    if (off) gl.uniform2f(U.uOff, 0, 0);
  }
  /** Same, blended over what is already there. add: brighten instead of cover. */
  function glass(m, mat, tint, add, off) {
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, add ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1f(U.uCut, .02); if (add) gl.uniform1f(U.uFogK, 0);
    draw(m, mat, tint, [1, 1, 1], 0, off);
    gl.disable(gl.BLEND); gl.depthMask(true); gl.uniform1f(U.uCut, .5); gl.uniform1f(U.uFogK, 1);
  }

  /** Flat picture that always faces the camera. add puts it in the glowing batch. */
  function sprite(x, y, z, sz, col, tile, add, rot = 0, sy = sz) {
    const n = add ? an : pn; if (n >= MAXP) return;
    const f = add ? af : pf, i8 = add ? ai8 : pi8, u8 = add ? au8 : pu8, c = Math.cos(rot), s = Math.sin(rot);
    const C = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
    for (let i = 0; i < 6; i++) {
      const o = (n * 6 + i) * 7, b = o * 4, qx = C[i][0], qy = C[i][1], a = (qx * c - qy * s) * sz, e = (qx * s + qy * c) * sy;
      f[o] = x + camR[0] * a + camU[0] * e; f[o + 1] = y + camR[1] * a + camU[1] * e; f[o + 2] = z + camR[2] * a + camU[2] * e;
      f[o + 3] = qx > 0 ? .99 : .01; f[o + 4] = qy > 0 ? .99 : .01;
      i8[b + 20] = 0; i8[b + 21] = 127; i8[b + 22] = 0; i8[b + 23] = 0;
      u8[b + 24] = Math.min(255, col[0] * 255); u8[b + 25] = Math.min(255, col[1] * 255); u8[b + 26] = Math.min(255, col[2] * 255); u8[b + 27] = tile;
    }
    if (add) an++; else pn++;
  }
  let shadowMesh;
  const shadow = (x, y, z, r, a = .5) => shadows.push([x, y, z, r, a]);

  function end(fade) {
    if (pn) { gl.bindBuffer(gl.ARRAY_BUFFER, pvbo); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Uint8Array(pbuf, 0, pn * 168)); bound = null; bind(pvbo); gl.uniformMatrix4fv(U.uM, false, ID); gl.uniform4fv(U.uTint, ONE); gl.uniform3fv(U.uEmis, [.35, .35, .35]); gl.uniform3f(U.uWave, 0, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, pn * 6); }
    if (an) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.depthMask(false); gl.uniform1f(U.uCut, .02); gl.uniform1f(U.uFogK, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, avbo); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Uint8Array(addbuf, 0, an * 168)); bound = null; bind(avbo);
      gl.uniformMatrix4fv(U.uM, false, ID); gl.uniform4fv(U.uTint, ONE); gl.uniform3fv(U.uEmis, [1, 1, 1]); gl.uniform3f(U.uWave, 0, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, an * 6);
      gl.disable(gl.BLEND); gl.depthMask(true);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.disable(gl.DEPTH_TEST);
    gl.useProgram(post); gl.bindTexture(gl.TEXTURE_2D, fboTex); gl.uniform1i(P.uTex, 0);
    gl.uniform2f(P.uRes, W, H); gl.uniform2f(P.uOut, cv.width, cv.height); gl.uniform1f(P.uTV, cur.opt.tv ? 1 : 0); gl.uniform4fv(P.uFade, fade || [0, 0, 0, 0]);
    for (let i = 1; i < 4; i++) gl.disableVertexAttribArray(i);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); bound = null; gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  /** Draws the shadows asked for so far. Call it after the ground and before anything see-through. */
  function flushShadows() {
    if (!shadows.length) return;
    if (!shadowMesh) { const m = new MB(); m.quad([-1, 0, 1], [1, 0, 1], [1, 0, -1], [-1, 0, -1], [0, 0, 0], T.SHADOW, .99, .99, null, .005, .005); shadowMesh = mesh(m); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1f(U.uCut, .02);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -4);
    for (const s of shadows) draw(shadowMesh, M4.trs(s[0], s[1] + .03, s[2], 0, 0, 0, s[3]), [1, 1, 1, s[4]]);
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.disable(gl.BLEND); gl.depthMask(true); gl.uniform1f(U.uCut, .5); shadows.length = 0;
  }

  /** Renders a model to a small picture for the score display. */
  function icon(paint, px = 96, zoom = 1, pitch = -.12) {
    const t = gl.createTexture(), z = gl.createRenderbuffer(), f = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, px, px, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindRenderbuffer(gl.RENDERBUFFER, z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, px, px);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z);
    gl.viewport(0, 0, px, px); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    bound = null;
    const vp = M4.mul(M4.perspective(.5, 1, .5, 40), M4.lookAt(0, 1 - pitch * 5, 5 / zoom, 0, .55, 0));
    world(vp, { sky: [.85, .85, .9], gnd: [.45, .4, .5], sun: [.6, .55, .45], dir: [-.4, .7, .7] }, { chunky: false }, px, px);
    gl.uniform2f(U.uFog, 90, 99); cur.time = 0;
    paint();
    const d = new Uint8Array(px * px * 4); gl.readPixels(0, 0, px, px, gl.RGBA, gl.UNSIGNED_BYTE, d);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteTexture(t); gl.deleteRenderbuffer(z);
    const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'), im = g.createImageData(px, px);
    for (let y = 0; y < px; y++) im.data.set(d.subarray((px - 1 - y) * px * 4, (px - y) * px * 4), y * px * 4);
    for (let i = 3; i < im.data.length; i += 4) im.data[i] = im.data[i] ? 255 : 0;
    g.putImageData(im, 0, 0); return c.toDataURL();
  }
  return { init, begin, end, draw, glass, sprite, shadow, flushShadows, mesh, free, icon, get gl() { return gl; }, get vp() { return VP; }, get size() { return [W, H]; } };
})();
