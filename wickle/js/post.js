// The finishing pass, on the graphics chip: sharpening, soft bloom, colour grading, vignette and a
// touch of grain that hides banding. If WebGL is missing or slow the game shows its plain canvas instead.
(function (root) {
  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const HEAD = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec2 v;uniform sampler2D a,b,c;uniform vec2 px;';
  // The scene arrives top row first, so the first pass turns it the right way up.
  const BRIGHT = HEAD + 'void main(){vec2 u=vec2(v.x,1.-v.y);vec3 s=(texture2D(a,u+px*vec2(-1.,-1.)).rgb+texture2D(a,u+px*vec2(1.,-1.)).rgb+texture2D(a,u+px*vec2(-1.,1.)).rgb+texture2D(a,u+px).rgb)*.25;float l=max(s.r,max(s.g,s.b));gl_FragColor=vec4(s*smoothstep(.5,1.,l),1.);}';
  const BLUR = HEAD + 'void main(){vec3 s=texture2D(a,v).rgb*.227;s+=(texture2D(a,v+px*1.385).rgb+texture2D(a,v-px*1.385).rgb)*.316;s+=(texture2D(a,v+px*3.231).rgb+texture2D(a,v-px*3.231).rgb)*.0703;gl_FragColor=vec4(s,1.);}';
  const FINAL = HEAD + `uniform float time,bloom,kick,sharp,deep;uniform vec3 cool,warm;
    float rnd(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
    void main(){
      vec2 u=vec2(v.x,1.-v.y),d=u-.5;float r=dot(d,d);vec2 ca=d*(r*.0022+kick*.014);
      vec3 s=vec3(texture2D(a,u+ca).r,texture2D(a,u).g,texture2D(a,u-ca).b);
      vec3 n=(texture2D(a,u+vec2(px.x,0.)).rgb+texture2D(a,u-vec2(px.x,0.)).rgb+texture2D(a,u+vec2(0.,px.y)).rgb+texture2D(a,u-vec2(0.,px.y)).rgb)*.25;
      s=clamp(s+clamp((texture2D(a,u).rgb-n)*sharp,-.09,.09),0.,1.);
      vec3 glow=texture2D(b,v).rgb*.55+texture2D(c,v).rgb*.75;
      s=1.-(1.-s)*(1.-min(glow*bloom,1.));
      float l=dot(s,vec3(.299,.587,.114));
      s=mix(vec3(l),s,1.14);                                   // a little richer
      s=deep<0.?pow(s,vec3(1.+deep)):mix(s,s*s*(3.-2.*s),deep);                             // deeper shadows, cleaner lights
      s+=cool*(1.-smoothstep(0.,.45,l))*.05+warm*smoothstep(.45,1.,l)*.045;
      s*=1.-smoothstep(.14,.62,r)*.5;
      s+=(rnd(v+fract(time))-.5)*.016;
      gl_FragColor=vec4(s,1.);}`;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255);
  function make(canvas) {
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    const prog = fs => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const k = gl.createShader(t); gl.shaderSource(k, s); gl.compileShader(k); gl.attachShader(p, k); } gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p) || 'shader'); const u = {}; for (const n of ['a', 'b', 'c', 'px', 'time', 'bloom', 'kick', 'sharp', 'deep', 'cool', 'warm']) u[n] = gl.getUniformLocation(p, n); return { p, u }; };
    let P; try { P = { bright: prog(BRIGHT), blur: prog(BLUR), final: prog(FINAL) }; } catch (e) { console.warn('Wickle: plain picture,', e.message); return null; }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const tex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x); return t; };
    const scene = tex(), rt = [0, 1, 2, 3].map(() => ({ t: tex(), f: gl.createFramebuffer(), w: 0, h: 0 }));
    function pass(to, pr, a, px, more) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null); gl.viewport(0, 0, to ? to.w : canvas.width, to ? to.h : canvas.height); gl.useProgram(pr.p);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a); gl.uniform1i(pr.u.a, 0); gl.uniform2f(pr.u.px, ...px); if (more) more(pr.u); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    return {
      get lost() { return gl.isContextLost(); },
      size(w, h) { canvas.width = w; canvas.height = h; rt.forEach((r, i) => { const k = i < 2 ? 4 : 16; r.w = Math.max(1, w / k | 0); r.h = Math.max(1, h / k | 0); gl.bindTexture(gl.TEXTURE_2D, r.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, r.w, r.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, r.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, r.t, 0); }); },
      draw(src, o) {
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, scene); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
        const [A, B, C, D] = rt;
        pass(A, P.bright, scene, [1 / src.width, 1 / src.height]); pass(B, P.blur, A.t, [1 / A.w, 0]); pass(A, P.blur, B.t, [0, 1 / A.h]);
        pass(C, P.blur, A.t, [1 / C.w, 0]); pass(D, P.blur, C.t, [0, 1 / C.h]); pass(C, P.blur, D.t, [1.8 / C.w, 0]); pass(D, P.blur, C.t, [0, 1.8 / C.h]);
        pass(null, P.final, scene, [1 / src.width, 1 / src.height], u => { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, A.t); gl.uniform1i(u.b, 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, D.t); gl.uniform1i(u.c, 2); gl.uniform1f(u.time, o.t % 10); gl.uniform1f(u.bloom, o.bloom); gl.uniform1f(u.kick, o.kick); gl.uniform1f(u.sharp, .55); gl.uniform1f(u.deep, o.deep); gl.uniform3f(u.cool, ...rgb(o.cool)); gl.uniform3f(u.warm, ...rgb(o.warm)); });
      },
    };
  }
  root.Post = { make };
})(globalThis);
