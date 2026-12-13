var e=new WeakMap;function t(t,n){let r=window.visualViewport?.scale||1,i=Math.min(window.devicePixelRatio||1,2)*r,a=Math.max(t.clientWidth,1),o=Math.max(t.clientHeight,1),s=8192;if(n){let t=e.get(n);t===void 0&&(t=Math.min(s,n.getParameter(n.MAX_TEXTURE_SIZE),n.getParameter(n.MAX_RENDERBUFFER_SIZE)),e.set(n,t)),s=t}return Math.min(i,s/Math.max(a,o),Math.sqrt(16777216/(a*o)))}function n(e){let t=window.visualViewport,n=0,r=!1,i=()=>{n||r||(n=requestAnimationFrame(()=>{n=0,e()}))},a=new ResizeObserver(i);return window.addEventListener(`resize`,i,{passive:!0}),t?.addEventListener(`resize`,i,{passive:!0}),{observe(e,t){a.observe(e,t)},unobserve(e){a.unobserve(e)},disconnect(){r=!0,a.disconnect(),cancelAnimationFrame(n),window.removeEventListener(`resize`,i),t?.removeEventListener(`resize`,i)}}}function r(){return typeof navigator>`u`?!1:navigator.userAgentData?.platform===`Android`||/Android/i.test(navigator.userAgent)}function i(e,t){`content`in e?(e.setAttribute(`content`,`drawable`),t.setAttribute(`drawable`,``)):e.setAttribute(`layoutsubtree`,``)}var a=new WeakMap;function o(e){let t=performance.now(),n=a.get(e);if(n&&t-n.at<500)return n.layers;let r=[];for(let t=e;t;t=t.parentElement){let e=getComputedStyle(t).backgroundColor,n=1;if(!e||e===`transparent`)n=0;else{let t=/\/\s*([\d.]+)(%?)\s*\)$/.exec(e),r=/^rgba\(([^)]+)\)$/.exec(e);t?n=Number(t[1])/(t[2]?100:1):r&&(n=Number(r[1].split(`,`)[3]??1))}if(n>0&&(r.unshift(e),n>=1))break}return a.set(e,{at:t,layers:r}),r}function s(e,t,n,r=!1){if(r)for(let n of o(e))t.fillStyle=n,t.fillRect(0,0,e.width,e.height);let i=t.drawElementImage(n,0,0),a=e;i&&typeof a.updateElementGeometry==`function`&&a.updateElementGeometry(n,{canvasTransform:i})}function c(e){let t=e.getBoundingClientRect(),n=()=>{t=e.getBoundingClientRect()},r=t=>{t.target instanceof Node&&t.target.contains(e)&&n()},i=new ResizeObserver(n);return i.observe(e),window.addEventListener(`resize`,n,{passive:!0}),window.addEventListener(`scroll`,n,{capture:!0,passive:!0}),document.addEventListener(`animationend`,r,!0),document.addEventListener(`transitionend`,r,!0),{get current(){return t},destroy(){i.disconnect(),window.removeEventListener(`resize`,n),window.removeEventListener(`scroll`,n,!0),document.removeEventListener(`animationend`,r,!0),document.removeEventListener(`transitionend`,r,!0)}}}function l(e,t){let n={};for(let r of Object.keys(t)){let i=t[r];n[r]=i===void 0?e[r]:i}return n}var u={layer:`page`,scale:1,speed:.6,direction:225,cover:.4,density:2.5,softness:1,billow:0,shading:.5,color:`auto`,lightColor:`auto`,shadeColor:`auto`,opacity:.64,legibility:.85,shadow:.06,shadowOffsetX:200,shadowOffsetY:-10,shadowSoftness:1,wind:.6,windRadius:350,linger:.7,refraction:0,fogBlur:0,quality:1},d=128/255,ee=80,f=`#version 300 es
precision highp float;
layout(location = 0) in vec2 aPos;
void main () {
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,te=`#version 300 es
precision highp float;
out vec4 outColor;
uniform vec2 uResolution;
uniform vec2 uOffset;
uniform vec2 uSpan;
uniform vec2 uPad;
uniform float uAspect;
uniform vec2 uDrift;
uniform float uScale;
uniform float uCover;
uniform float uDensity;
uniform float uBillow;

const mat2 m = mat2(1.6, 1.2, -1.2, 1.6);

vec2 hash (vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
}

float noise (vec2 p) {
  const float K1 = 0.366025404;
  const float K2 = 0.211324865;
  vec2 i = floor(p + (p.x + p.y) * K1);
  vec2 a = p - i + (i.x + i.y) * K2;
  vec2 o = (a.x > a.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec2 b = a - o + K2;
  vec2 c = a - 1.0 + 2.0 * K2;
  vec3 h = max(0.5 - vec3(dot(a, a), dot(b, b), dot(c, c)), 0.0);
  vec3 n = h * h * h * h
    * vec3(dot(a, hash(i)), dot(b, hash(i + o)), dot(c, hash(i + 1.0)));
  return dot(n, vec3(70.0));
}

float fbm (vec2 n) {
  float total = 0.0;
  float amplitude = 0.1;
  for (int i = 0; i < 7; i++) {
    total += noise(n) * amplitude;
    n = m * n;
    amplitude *= 0.4;
  }
  return total;
}

float cells (vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float blend = 0.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(float(x), float(y));
      vec2 r = g + 0.5 + 0.5 * hash(i + g) - f;
      blend += exp(-10.0 * dot(r, r));
    }
  }
  return sqrt(max(-log(blend / 1.6) / 10.0, 0.0));
}

void main () {
  vec2 p = gl_FragCoord.xy / uResolution * uSpan - uPad + uOffset;
  vec2 asp = vec2(uAspect, 1.0);
  float q = fbm(p * asp * uScale * 0.5);
  float rough = 0.6 - 0.22 * uBillow;

  float r = 0.0;
  vec2 uv = p * asp * uScale;
  uv -= q - uDrift;
  float weight = 0.8;
  for (int i = 0; i < 8; i++) {
    r += abs(weight * noise(uv));
    uv = m * uv + uDrift;
    weight *= rough + 0.1;
  }

  float f = 0.0;
  uv = p * asp * uScale;
  uv -= q - uDrift;
  weight = 0.7;
  for (int i = 0; i < 8; i++) {
    f += weight * noise(uv);
    uv = m * uv + uDrift;
    weight *= rough;
  }
  f *= r + f;

  float c = 0.0;
  vec2 t2 = uDrift * 2.0;
  uv = p * asp * uScale * 2.0;
  uv -= q - t2;
  weight = 0.4;
  for (int i = 0; i < 7; i++) {
    c += weight * noise(uv);
    uv = m * uv + t2;
    weight *= rough;
  }

  float c1 = 0.0;
  vec2 t3 = uDrift * 3.0;
  uv = p * asp * uScale * 3.0;
  uv -= q - t3;
  weight = 0.4;
  for (int i = 0; i < 7; i++) {
    c1 += abs(weight * noise(uv));
    uv = m * uv + t3;
    weight *= rough;
  }
  c += c1;

  float raw = uCover + uDensity * f * r + c;
  float lumps = 0.5;
  if (uBillow > 0.0) {
    vec2 bp = (p * asp * uScale - q * 1.5 + uDrift) * 2.6;
    lumps = 1.0 - (cells(bp) * 0.6 + cells(bp * 2.1 + 7.3) * 0.28 + cells(bp * 4.3 + 3.1) * 0.12);
    raw += uBillow * (lumps - 0.56) * 1.5;
  }
  outColor = vec4(clamp(raw, 0.0, 1.0), clamp(c, 0.0, 1.0), max(raw, 0.0) / (1.0 + max(raw, 0.0)), lumps);
}`,ne=`#version 300 es
precision highp float;
out vec4 outColor;
uniform sampler2D uPrev;
uniform vec2 uResolution;
uniform float uDecay;
uniform float uRelax;
uniform float uFloor;
uniform float uAdvect;
uniform vec2 uA;
uniform vec2 uB;
uniform float uRadius;
uniform float uStrength;
uniform vec2 uPush;
uniform float uPart;

const float REST = ${d};

void main () {
  vec2 uv = gl_FragCoord.xy / uResolution;
  vec2 asp = vec2(uResolution.x / uResolution.y, 1.0);
  vec2 carried = (texture(uPrev, uv).gb - REST) * 2.0;
  vec4 prev = texture(uPrev, uv - carried * uAdvect / asp);
  float clearing = prev.r * uDecay;
  vec2 shove = (prev.gb - REST) * 2.0 * uRelax;

  vec2 p = uv * asp;
  vec2 a = uA * asp;
  vec2 b = uB * asp;
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  vec2 away = pa - ba * h;
  float span = length(away);
  float d = span / max(uRadius, 1e-4);
  float stamp = exp(-d * d * 3.0);
  clearing += stamp * uStrength;
  shove += uPush * stamp + (away / max(span, 1e-5)) * d * exp(-d * d * 2.0) * uPart;

  clearing = max(clearing - uFloor, 0.0);
  shove -= sign(shove) * min(abs(shove), vec2(uFloor * 2.0));
  outColor = vec4(
    clamp(clearing, 0.0, 1.0),
    clamp(shove * 0.5 + REST, 0.0, 1.0),
    1.0
  );
}`,re=`#version 300 es
precision highp float;
out vec4 outColor;
uniform sampler2D uContent;
uniform vec2 uResolution;
uniform vec2 uTexel;
uniform float uFine;

float tone (vec2 p) {
  return dot(textureLod(uContent, p, uFine).rgb, vec3(0.299, 0.587, 0.114));
}

void main () {
  vec2 uv = gl_FragCoord.xy / uResolution;
  vec2 across = vec2(uTexel.x, 0.0);
  vec2 down = vec2(0.0, uTexel.y);
  float sx = 0.0;
  float sy = 0.0;
  for (int y = 0; y < 6; y++) {
    for (int x = 0; x < 6; x++) {
      vec2 p = uv + (vec2(float(x), float(y)) - 2.5) * 1.3333 * uTexel;
      float gx = tone(p + across) - tone(p - across);
      float gy = tone(p + down) - tone(p - down);
      sx += gx * gx * gx * gx;
      sy += gy * gy * gy * gy;
    }
  }
  outColor = vec4(vec3(pow(min(sx, sy) / 36.0, 0.25)), 1.0);
}`,p=`#version 300 es
precision highp float;
out vec4 outColor;
uniform sampler2D uField;
uniform sampler2D uContent;
uniform sampler2D uWind;
uniform sampler2D uInk;
uniform vec2 uResolution;
uniform vec2 uContentScale;
uniform vec3 uBase;
uniform vec3 uLight;
uniform vec3 uShade;
uniform float uShading;
uniform float uOpacity;
uniform float uShadow;
uniform vec2 uShadowShift;
uniform float uShadowLod;
uniform float uWindAmt;
uniform vec2 uDisp;
uniform float uRefraction;
uniform float uFogBlur;
uniform float uHasContent;
uniform vec2 uEdge;
uniform vec2 uLightStep;
uniform float uLodBias;
uniform float uLegibility;
uniform float uPixelRatio;
uniform float uBillow;
uniform vec2 uSpan;
uniform vec2 uPad;

const float REST = ${d};

vec4 cloud (vec2 uv, float lod) {
  return textureLod(uField, (uv + uPad) / uSpan, lod);
}

float height (vec2 uv, vec2 shift, float lod) {
  float packedDensity = min(cloud(uv - shift, max(lod + uLodBias, 0.0)).b, 0.96);
  return packedDensity / (1.0 - packedDensity) - texture(uWind, uv).r * uWindAmt * 2.0;
}

float form (vec2 uv, vec2 shift, float lod) {
  return cloud(uv - shift, max(lod + uLodBias, 0.0)).a;
}

vec3 cubic (vec2 uv, float level) {
  vec2 size = max(floor(vec2(textureSize(uContent, 0)) / exp2(level)), vec2(1.0));
  vec2 st = uv * size - 0.5;
  vec2 f = fract(st);
  vec2 corner = st - f + 0.5;
  vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0;
  vec2 w1 = (3.0 * f * f * f - 6.0 * f * f + 4.0) / 6.0;
  vec2 w3 = f * f * f / 6.0;
  vec2 g0 = w0 + w1;
  vec2 g1 = 1.0 - g0;
  vec2 p0 = (corner + w1 / g0 - 1.0) / size;
  vec2 p1 = (corner + w3 / g1 + 1.0) / size;
  return g0.y * (g0.x * textureLod(uContent, vec2(p0.x, p0.y), level).rgb
      + g1.x * textureLod(uContent, vec2(p1.x, p0.y), level).rgb)
    + g1.y * (g0.x * textureLod(uContent, vec2(p0.x, p1.y), level).rgb
      + g1.x * textureLod(uContent, vec2(p1.x, p1.y), level).rgb);
}

vec3 page (vec2 uv, float lod) {
  vec3 color = textureLod(uContent, uv, lod).rgb;
  if (lod > 0.01) {
    float lower = floor(lod);
    vec3 soft = mix(cubic(uv, lower), cubic(uv, lower + 1.0), lod - lower);
    color = mix(color, soft, min(lod, 1.0));
  }
  return color;
}

void main () {
  vec2 uv = gl_FragCoord.xy / uResolution;
  vec4 gust = texture(uWind, uv);
  vec2 rim = min(uv, 1.0 - uv);
  vec2 shift = (gust.gb - REST) * 2.0 * uDisp
    * smoothstep(0.0, 0.1, rim.x) * smoothstep(0.0, 0.1, rim.y);
  vec3 field = cloud(uv - shift, 0.0).rgb;
  float cov = field.r - gust.r * uWindAmt * (0.7 + 0.6 * field.g);
  float mist = smoothstep(uEdge.x, uEdge.y, cov);
  float cloudA = mist * uOpacity;

  float fine = height(uv, shift, 1.5);
  float broad = height(uv, shift, 4.5);
  float relief = (fine - height(uv + uLightStep * 8.0, shift, 1.5)) * 0.7
    + (height(uv, shift, 3.0) - height(uv + uLightStep * 24.0, shift, 3.0)) * 1.0
    + (broad - height(uv + uLightStep * 72.0, shift, 4.5)) * 1.3
    + (fine - broad) * 0.35;
  float lit = relief * uShading * 2.2;
  lit /= 1.0 + abs(lit);
  vec3 cloudRGB = mix(uBase, uShade, max(-lit, 0.0));
  cloudRGB = mix(cloudRGB, uLight, max(lit, 0.0));
  if (uBillow > 0.0) {
    float puff = form(uv, shift, 1.2);
    float crease = ((puff - form(uv + uLightStep * 7.0, shift, 1.2)) * 5.0
      + (puff - form(uv, shift, 3.0)) * 2.4) * uBillow * uShading * 2.2;
    crease /= 1.0 + abs(crease);
    cloudRGB = mix(cloudRGB, uShade, max(-crease, 0.0) * 0.7);
    cloudRGB = mix(cloudRGB, uLight, max(crease, 0.0) * 0.7);
  }

  vec2 sUv = uv + uShadowShift;
  float s = cloud(sUv - shift, uShadowLod).r
    - texture(uWind, sUv).r * uWindAmt;
  float shadowA = smoothstep(0.35, 1.0, s) * uShadow * (1.0 - mist);

  float a;
  vec3 rgb;
  if (uHasContent > 0.5) {
    vec2 cUv = vec2(uv.x, 1.0 - uv.y) * uContentScale;
    vec2 reach = 10.0 * uContentScale / (uResolution / uPixelRatio);
    float ink = 0.0;
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        float trace = texture(uInk, cUv + vec2(float(x), float(y)) * reach).r;
        ink += smoothstep(0.09, 0.17, trace)
          * (2.0 - abs(float(x))) * (2.0 - abs(float(y)));
      }
    }
    float keep = smoothstep(0.0, 0.75, ink / 16.0) * uLegibility;
    float veil = cloudA * (1.0 - keep);

    vec2 e = vec2(8.0) / uResolution;
    float gx = cloud(uv - shift + vec2(e.x, 0.0), 0.0).r
      - cloud(uv - shift - vec2(e.x, 0.0), 0.0).r;
    float gy = cloud(uv - shift + vec2(0.0, e.y), 0.0).r
      - cloud(uv - shift - vec2(0.0, e.y), 0.0).r;
    vec2 rUv = uv + vec2(gx, gy) * uRefraction * mist * (1.0 - keep);
    vec3 fogged = page(
      vec2(rUv.x, 1.0 - rUv.y) * uContentScale,
      mist * uFogBlur * 5.0 * (1.0 - keep)
    );
    vec3 layer = mix(fogged, cloudRGB, veil) * (1.0 - shadowA);
    float aF = smoothstep(0.02, 0.2, mist);
    a = aF + shadowA * (1.0 - aF);
    rgb = layer * aF;
  } else {
    a = cloudA + shadowA * (1.0 - cloudA);
    rgb = cloudRGB * cloudA;
  }
  outColor = vec4(rgb, a);
}`;function m(e,t,n){return Math.min(Math.max(e,t),n)}function ie(e,t){return Array.isArray(e)&&Array.isArray(t)?e.length===t.length&&e.every((e,n)=>e===t[n]):e===t}function h(e,a={}){let o={...u,...l(u,a)},{output:h}=e,g=e.source??null,_=e.content??null,v=h.getContext(`webgl2`,{alpha:!0,depth:!1,stencil:!1,antialias:!1,premultipliedAlpha:!0});if(!v||v.isContextLost())return null;let y=g?g.getContext(`2d`):null,b=g,x=!!(!r()&&g&&_&&g.contains(_)&&y&&typeof y.drawElementImage==`function`&&typeof b?.requestPaint==`function`);x&&i(g,_);let S=!1,ae=()=>{};x&&(b.onpaint=()=>{try{y.reset(),s(g,y,_,!0),S=!0,ae()}catch{}});let oe=!!(v.getExtension(`EXT_color_buffer_float`)||v.getExtension(`EXT_color_buffer_half_float`));function C(e,t){let n=v.createShader(e);return v.shaderSource(n,t),v.compileShader(n),v.getShaderParameter(n,v.COMPILE_STATUS)||console.error(`Clouds shader error:`,v.getShaderInfoLog(n)),n}function w(e){let t=C(v.VERTEX_SHADER,f),n=C(v.FRAGMENT_SHADER,e),r=v.createProgram();v.attachShader(r,t),v.attachShader(r,n),v.linkProgram(r);let i={},a=v.getProgramParameter(r,v.ACTIVE_UNIFORMS);for(let e=0;e<a;e++){let t=v.getActiveUniform(r,e);i[t.name]=v.getUniformLocation(r,t.name)}return{program:r,vs:t,fs:n,uniforms:i}}let T=w(te),E=w(ne),D=w(re),O=w(p),k=v.createBuffer();v.bindBuffer(v.ARRAY_BUFFER,k),v.bufferData(v.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),v.STATIC_DRAW),v.enableVertexAttribArray(0),v.vertexAttribPointer(0,2,v.FLOAT,!1,0,0);let A=v.createTexture();v.bindTexture(v.TEXTURE_2D,A),v.texParameteri(v.TEXTURE_2D,v.TEXTURE_MIN_FILTER,v.LINEAR_MIPMAP_LINEAR),v.texParameteri(v.TEXTURE_2D,v.TEXTURE_MAG_FILTER,v.LINEAR),v.texParameteri(v.TEXTURE_2D,v.TEXTURE_WRAP_S,v.MIRRORED_REPEAT),v.texParameteri(v.TEXTURE_2D,v.TEXTURE_WRAP_T,v.MIRRORED_REPEAT);let j=v.createTexture();v.bindTexture(v.TEXTURE_2D,j),v.texParameteri(v.TEXTURE_2D,v.TEXTURE_MIN_FILTER,v.LINEAR_MIPMAP_LINEAR),v.texParameteri(v.TEXTURE_2D,v.TEXTURE_MAG_FILTER,v.LINEAR),v.texParameteri(v.TEXTURE_2D,v.TEXTURE_WRAP_S,v.CLAMP_TO_EDGE),v.texParameteri(v.TEXTURE_2D,v.TEXTURE_WRAP_T,v.CLAMP_TO_EDGE),v.texImage2D(v.TEXTURE_2D,0,v.RGBA,1,1,0,v.RGBA,v.UNSIGNED_BYTE,new Uint8Array([0,0,0,255])),v.generateMipmap(v.TEXTURE_2D);let M=v.createTexture();v.bindTexture(v.TEXTURE_2D,M),v.texParameteri(v.TEXTURE_2D,v.TEXTURE_MIN_FILTER,v.LINEAR),v.texParameteri(v.TEXTURE_2D,v.TEXTURE_MAG_FILTER,v.LINEAR),v.texParameteri(v.TEXTURE_2D,v.TEXTURE_WRAP_S,v.CLAMP_TO_EDGE),v.texParameteri(v.TEXTURE_2D,v.TEXTURE_WRAP_T,v.CLAMP_TO_EDGE),v.texImage2D(v.TEXTURE_2D,0,v.RGBA,1,1,0,v.RGBA,v.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));let N=1,P=1;function se(){let e=v.createTexture();return v.bindTexture(v.TEXTURE_2D,e),v.texParameteri(v.TEXTURE_2D,v.TEXTURE_MIN_FILTER,v.LINEAR),v.texParameteri(v.TEXTURE_2D,v.TEXTURE_MAG_FILTER,v.LINEAR),v.texParameteri(v.TEXTURE_2D,v.TEXTURE_WRAP_S,v.CLAMP_TO_EDGE),v.texParameteri(v.TEXTURE_2D,v.TEXTURE_WRAP_T,v.CLAMP_TO_EDGE),e}let F=[se(),se()],I=0,L=v.createFramebuffer(),R=0,z=0,B=0,V=0,ce=1,le=1,H=1,ue=[1,1,1],de=[1,1,1],fe=[1,1,1],pe=document.createElement(`canvas`);pe.width=pe.height=1;let U=pe.getContext(`2d`,{willReadFrequently:!0});function me(){if(!U)return[1,1,1];let e=_??h.parentElement??h;for(;e;){let t=getComputedStyle(e).backgroundColor;if(t&&t!==`transparent`){U.clearRect(0,0,1,1),U.fillStyle=t,U.fillRect(0,0,1,1);let[e,n,r,i]=U.getImageData(0,0,1,1).data;if(i>0)return[e/255,n/255,r/255]}e=e.parentElement}return[1,1,1]}function W(){ue=o.color===`auto`?me():o.color;let[e,t,n]=ue,r=.299*e+.587*t+.114*n>.5;de=o.lightColor===`auto`?r?[e+(1-e)*.85,t+(1-t)*.85,n+(1-n)*.85]:[e+(.72-e)*.5,t+(.79-t)*.5,n+(.93-n)*.5]:o.lightColor,fe=o.shadeColor===`auto`?r?[e*.6,t*.68,n*.82]:[e*.45,t*.47,n*.55]:o.shadeColor}function he(){v.bindFramebuffer(v.FRAMEBUFFER,L),v.clearColor(0,d,d,1);for(let e of F)v.framebufferTexture2D(v.FRAMEBUFFER,v.COLOR_ATTACHMENT0,v.TEXTURE_2D,e,0),v.clear(v.COLOR_BUFFER_BIT);v.bindFramebuffer(v.FRAMEBUFFER,null),v.clearColor(0,0,0,0)}function G(){let e=_?_.clientWidth:h.clientWidth,n=_?_.clientHeight:h.clientHeight;if(_&&e>0&&n>0){let t=`${e}px`,r=`${n}px`;h.style.width!==t&&(h.style.width=t),h.style.height!==r&&(h.style.height=r)}H=t(h,v);let r=Math.max(1,Math.round(h.clientWidth*H)),i=Math.max(1,Math.round(h.clientHeight*H));(h.width!==r||h.height!==i)&&(h.width=r,h.height=i),ce=x?Math.min(1,e/Math.max(g.clientWidth,1)):1,le=x?Math.min(1,n/Math.max(g.clientHeight,1)):1;let a=m(o.quality,.2,1),s=1440/Math.max(h.clientWidth,1),c=Math.min(a,s),l=Math.max(16,Math.round(h.clientWidth*c)),u=Math.max(16,Math.round(h.clientHeight*c));if(l!==B||u!==V){B=l,V=u,R=Math.max(16,Math.round((h.clientWidth+160)*c)),z=Math.max(16,Math.round((h.clientHeight+160)*c)),v.bindTexture(v.TEXTURE_2D,A),v.texImage2D(v.TEXTURE_2D,0,v.RGBA,R,z,0,v.RGBA,v.UNSIGNED_BYTE,null),v.generateMipmap(v.TEXTURE_2D);for(let e of F)v.bindTexture(v.TEXTURE_2D,e),v.texImage2D(v.TEXTURE_2D,0,oe?v.RGBA16F:v.RGBA,B,V,0,v.RGBA,oe?v.HALF_FLOAT:v.UNSIGNED_BYTE,null);he()}if(x){let e=Math.max(1,Math.round(g.clientWidth*H)),t=Math.max(1,Math.round(g.clientHeight*H));(g.width!==e||g.height!==t)&&(g.width=e,g.height=t),b.requestPaint()}}G(),W();function ge(){if(!x||!S)return;S=!1,v.bindTexture(v.TEXTURE_2D,j),v.texImage2D(v.TEXTURE_2D,0,v.RGBA,v.RGBA,v.UNSIGNED_BYTE,g),v.generateMipmap(v.TEXTURE_2D);let e=Math.max(g.clientWidth,1),t=Math.max(g.clientHeight,1),n=Math.max(1,Math.ceil(e/8)),r=Math.max(1,Math.ceil(t/8));v.bindTexture(v.TEXTURE_2D,M),(n!==N||r!==P)&&(N=n,P=r,v.texImage2D(v.TEXTURE_2D,0,v.RGBA,N,P,0,v.RGBA,v.UNSIGNED_BYTE,null)),v.bindFramebuffer(v.FRAMEBUFFER,L),v.framebufferTexture2D(v.FRAMEBUFFER,v.COLOR_ATTACHMENT0,v.TEXTURE_2D,M,0),v.viewport(0,0,N,P),v.useProgram(D.program),v.activeTexture(v.TEXTURE0),v.bindTexture(v.TEXTURE_2D,j),v.uniform1i(D.uniforms.uContent,0),v.uniform2f(D.uniforms.uResolution,N,P),v.uniform2f(D.uniforms.uTexel,1/e,1/t),v.uniform1f(D.uniforms.uFine,Math.log2(Math.max(H,1))),v.drawArrays(v.TRIANGLE_STRIP,0,4),v.bindFramebuffer(v.FRAMEBUFFER,null)}let K=.5,q=.5,J=.5,Y=.5,X=!1,_e=-1e9,Z=!1,ve=Math.random()*64;function ye(e){ge();let t=Math.max(h.clientWidth,1),n=Math.max(h.clientHeight,1),r=t/n;v.bindFramebuffer(v.FRAMEBUFFER,L),v.framebufferTexture2D(v.FRAMEBUFFER,v.COLOR_ATTACHMENT0,v.TEXTURE_2D,A,0),v.viewport(0,0,R,z);let i=ee/t,a=ee/n;v.useProgram(T.program),v.uniform2f(T.uniforms.uResolution,R,z),v.uniform2f(T.uniforms.uSpan,1+i*2,1+a*2),v.uniform2f(T.uniforms.uPad,i,a),v.uniform1f(T.uniforms.uAspect,r),v.uniform2f(T.uniforms.uOffset,_?_.scrollLeft/Math.max(_.clientWidth,1):0,_?-_.scrollTop/Math.max(_.clientHeight,1):0);let s=o.direction*Math.PI/180;v.uniform2f(T.uniforms.uDrift,-Math.cos(s)*Math.SQRT2*ve,-Math.sin(s)*Math.SQRT2*ve),v.uniform1f(T.uniforms.uScale,Math.max(o.scale,.05)),v.uniform1f(T.uniforms.uCover,Math.max(o.cover,0)),v.uniform1f(T.uniforms.uDensity,Math.max(o.density,0)),v.uniform1f(T.uniforms.uBillow,m(o.billow,0,1)),v.drawArrays(v.TRIANGLE_STRIP,0,4);let c=F[I],l=F[1-I];I=1-I,v.framebufferTexture2D(v.FRAMEBUFFER,v.COLOR_ATTACHMENT0,v.TEXTURE_2D,l,0),v.useProgram(E.program),v.activeTexture(v.TEXTURE0),v.bindTexture(v.TEXTURE_2D,c),v.uniform1i(E.uniforms.uPrev,0),v.viewport(0,0,B,V),v.uniform2f(E.uniforms.uResolution,B,V);let u=Math.max(o.linger,.05),d=Math.max(o.windRadius,1)/n,f=m(o.wind,0,1)*d*.12;v.uniform1f(E.uniforms.uDecay,.5**(e/u)),v.uniform1f(E.uniforms.uRelax,.5**(e/(u*1.6))),v.uniform1f(E.uniforms.uFloor,oe?2e-4:.003),v.uniform1f(E.uniforms.uAdvect,e*1.5*f);let te=K-J,ne=q-Y,re=Math.hypot(te,ne),p=X&&(re>0||Z);v.uniform2f(E.uniforms.uA,J,Y),v.uniform2f(E.uniforms.uB,K,q),v.uniform1f(E.uniforms.uRadius,Z?d*1.35:d);let ie=p?Math.min(.2+re*12,1)*.5:0;v.uniform1f(E.uniforms.uStrength,Z?Math.max(ie,.75):ie);let g=p?te*r/d*.55:0,y=p?ne/d*.55:0,b=Math.hypot(g,y);b>.3&&(g*=.3/b,y*=.3/b),v.uniform2f(E.uniforms.uPush,g,y),v.uniform1f(E.uniforms.uPart,Z?1.6:p?Math.min(re*14,.5):0),v.drawArrays(v.TRIANGLE_STRIP,0,4),J=K,Y=q,Z=!1,v.bindFramebuffer(v.FRAMEBUFFER,null),v.bindTexture(v.TEXTURE_2D,A),v.generateMipmap(v.TEXTURE_2D),v.viewport(0,0,h.width,h.height),v.useProgram(O.program),v.activeTexture(v.TEXTURE0),v.bindTexture(v.TEXTURE_2D,A),v.uniform1i(O.uniforms.uField,0),v.activeTexture(v.TEXTURE1),v.bindTexture(v.TEXTURE_2D,j),v.uniform1i(O.uniforms.uContent,1),v.activeTexture(v.TEXTURE2),v.bindTexture(v.TEXTURE_2D,l),v.uniform1i(O.uniforms.uWind,2),v.activeTexture(v.TEXTURE3),v.bindTexture(v.TEXTURE_2D,M),v.uniform1i(O.uniforms.uInk,3),v.uniform2f(O.uniforms.uResolution,h.width,h.height),v.uniform2f(O.uniforms.uContentScale,ce,le),v.uniform3f(O.uniforms.uBase,...ue),v.uniform3f(O.uniforms.uLight,...de),v.uniform3f(O.uniforms.uShade,...fe),v.uniform1f(O.uniforms.uOpacity,m(o.opacity,0,1)),v.uniform1f(O.uniforms.uShading,Math.max(o.shading,0)),v.uniform1f(O.uniforms.uShadow,m(o.shadow,0,1));let S=-o.shadowOffsetX/t,ae=o.shadowOffsetY/n;v.uniform2f(O.uniforms.uShadowShift,S,ae),v.uniform1f(O.uniforms.uShadowLod,m(o.shadowSoftness,0,1)*4);let C=-o.shadowOffsetX,w=o.shadowOffsetY,D=Math.hypot(C,w);D<1?(C=-.6,w=.8):(C/=D,w/=D),v.uniform2f(O.uniforms.uLightStep,C/t,w/n),v.uniform1f(O.uniforms.uLodBias,Math.log2(B/t)),v.uniform2f(O.uniforms.uSpan,1+i*2,1+a*2),v.uniform2f(O.uniforms.uPad,i,a),v.uniform1f(O.uniforms.uWindAmt,m(o.wind,0,1)),v.uniform2f(O.uniforms.uDisp,f/r,f),v.uniform1f(O.uniforms.uRefraction,Math.max(o.refraction,0)/t),v.uniform1f(O.uniforms.uFogBlur,m(o.fogBlur,0,1));let k=m(o.softness,0,1);v.uniform2f(O.uniforms.uEdge,.04+(1-k)*.4,.9-(1-k)*.36),v.uniform1f(O.uniforms.uLegibility,m(o.legibility,0,1)),v.uniform1f(O.uniforms.uBillow,m(o.billow,0,1)),v.uniform1f(O.uniforms.uPixelRatio,h.width/t),v.uniform1f(O.uniforms.uHasContent,x&&o.layer===`page`?1:0),v.drawArrays(v.TRIANGLE_STRIP,0,4)}let be=0,xe=performance.now(),Se=!1,Q=!1,Ce=!0,we=window.matchMedia(`(prefers-reduced-motion: reduce)`),Te=we.matches;function Ee(e){if(Se)return;if(!Ce){Q=!1;return}let t=Math.min((e-xe)/1e3,1/30);xe=e,Te||(ve+=t*o.speed*.03),ye(t);let n=e-_e<3e3+Math.max(o.linger,0)*6e3;Te&&!n&&!S?Q=!1:be=requestAnimationFrame(Ee)}function $(){Se||Q||!Ce||(Q=!0,xe=performance.now(),be=requestAnimationFrame(Ee))}ae=$,$();function De(){Te=we.matches,$()}we.addEventListener(`change`,De);let Oe=n(()=>{G(),$()});Oe.observe(h),_&&Oe.observe(_);let ke=!0;function Ae(){Ce=ke&&document.visibilityState!==`hidden`,Ce?$():Q&&=(cancelAnimationFrame(be),!1)}let je=new IntersectionObserver(e=>{ke=e[e.length-1]?.isIntersecting??!0,Ae()});document.addEventListener(`visibilitychange`,Ae),je.observe(h);let Me=c(h);function Ne(e){let t=Me.current,n=(e.clientX-t.left)/Math.max(t.width,1),r=1-(e.clientY-t.top)/Math.max(t.height,1);return n>=0&&n<=1&&r>=0&&r<=1?(X||=(J=n,Y=r,!0),K=n,q=r,_e=performance.now(),!0):(X=!1,!1)}function Pe(e){Ne(e)&&$()}function Fe(e){Ne(e)&&!Te&&(Z=!0,$())}function Ie(){X=!1}window.addEventListener(`pointermove`,Pe,{passive:!0}),window.addEventListener(`pointerdown`,Fe,{passive:!0}),document.documentElement.addEventListener(`pointerleave`,Ie,{passive:!0}),_?.addEventListener(`scroll`,$,{passive:!0});let Le=0;function Re(){W(),$(),window.clearTimeout(Le),Le=window.setTimeout(()=>{W(),$()},300)}let ze=new MutationObserver(Re);ze.observe(document.documentElement,{attributes:!0,attributeFilter:[`class`,`style`,`data-theme`]});let Be=window.matchMedia(`(prefers-color-scheme: dark)`);return Be.addEventListener(`change`,Re),{setOptions(e){e=l(u,e),Object.entries(e).some(([e,t])=>!ie(o[e],t))&&(Object.assign(o,e),G(),W(),$())},resize(){G(),$()},destroy(){Se=!0,Me.destroy(),cancelAnimationFrame(be),Oe.disconnect(),je.disconnect(),document.removeEventListener(`visibilitychange`,Ae),ze.disconnect(),Be.removeEventListener(`change`,Re),window.clearTimeout(Le),we.removeEventListener(`change`,De),window.removeEventListener(`pointermove`,Pe),window.removeEventListener(`pointerdown`,Fe),document.documentElement.removeEventListener(`pointerleave`,Ie),_?.removeEventListener(`scroll`,$),x&&(b.onpaint=null),v.deleteTexture(A),v.deleteTexture(j),v.deleteTexture(M),v.deleteTexture(F[0]),v.deleteTexture(F[1]),v.deleteFramebuffer(L),v.deleteProgram(T.program),v.deleteProgram(E.program),v.deleteProgram(D.program),v.deleteProgram(O.program),v.deleteShader(T.vs),v.deleteShader(T.fs),v.deleteShader(E.vs),v.deleteShader(E.fs),v.deleteShader(D.vs),v.deleteShader(D.fs),v.deleteShader(O.vs),v.deleteShader(O.fs),v.deleteBuffer(k)}}}export{h as createClouds};