import{W as Oe,S as ke,C as Ve,P as Ie,a as pe,b as q,V as R,c as ae,M as he,B as Q,d as E,e as ne,L as Le,f as Ue,R as _e,g as qe,D as He}from"./lenis-D_8A0MAD.js";const xe=document.querySelector("#canvas"),X=new Oe({canvas:xe,antialias:!0});X.setPixelRatio(Math.min(window.devicePixelRatio,2));X.setSize(window.innerWidth,window.innerHeight);const T=new ke;T.background=new Ve(329746);const v=new Ie(55,window.innerWidth/window.innerHeight,.1,500);v.position.set(0,14,30);const De=`
  uniform float uTime;
  uniform float uRevealPeak;
  varying float vElevation; varying vec3 vNormal; varying vec3 vWorldPos;
  varying vec4 vClipPos;
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float noise(vec2 p){
    vec2 i=floor(p),f=fract(p),u=f*f*(3.0-2.0*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);
  }
  float fbm(vec2 p){float v=0.0,a=0.5;for(int i=0;i<6;i++){v+=a*noise(p);p=p*2.1+vec2(1.7,9.2);a*=0.5;}return v;}
  float getHeight(vec2 p){
    float h=fbm(p*0.07+uTime*0.003)*10.0+fbm(p*0.22)*3.5;
    float d=length(p);h+=exp(-d*d*0.009)*16.0*uRevealPeak;return h-2.5;
  }
  void main(){
    vec3 pos=position;pos.y=getHeight(pos.xz);vElevation=pos.y;
    float eps=0.8,hR=getHeight(position.xz+vec2(eps,0)),hU=getHeight(position.xz+vec2(0,eps));
    vNormal=normalize(vec3(-(hR-pos.y)/eps,1.0,-(hU-pos.y)/eps));
    vec4 world=modelMatrix*vec4(pos,1.0);vWorldPos=world.xyz;
    gl_Position=projectionMatrix*viewMatrix*world;
    vClipPos=gl_Position;
  }
`,Ne=`
  uniform vec3 uSunDir;
  uniform vec2 uMouse;
  uniform float uReveal;
  uniform float uTime;
  varying float vElevation; varying vec3 vNormal; varying vec3 vWorldPos;
  varying vec4 vClipPos;

  float chash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float cnoise(vec2 p){
    vec2 i=floor(p),f=fract(p),u=f*f*(3.0-2.0*f);
    return mix(mix(chash(i),chash(i+vec2(1,0)),u.x),mix(chash(i+vec2(0,1)),chash(i+vec2(1,1)),u.x),u.y);
  }

  void main(){
    float t=clamp((vElevation+2.5)/22.0,0.0,1.0);
    vec3 c=mix(mix(vec3(0.04,0.06,0.14),vec3(0.18,0.22,0.32),smoothstep(0.0,0.55,t)),vec3(0.78,0.83,0.93),smoothstep(0.72,1.0,t));
    c*=(0.38+0.62*max(dot(normalize(vNormal),normalize(uSunDir)),0.0));
    c+=vec3(0.1,0.15,0.35)*pow(max(dot(normalize(vNormal),normalize(vec3(-1,0.5,-1))),0.0),3.0)*0.25;
    float fog=1.0-exp(-length(vWorldPos-cameraPosition)*0.012);
    c=mix(c,vec3(0.04,0.06,0.15),fog);

    // ── 雲海效果 (玉山揭示時) ──
    float cloudMask = clamp((3.5 - vElevation) / 6.5, 0.0, 1.0);
    float cn1 = cnoise(vWorldPos.xz * 0.055 + uTime * 0.012);
    float cn2 = cnoise(vWorldPos.xz * 0.110 + uTime * 0.020 + vec2(4.1, 2.7));
    float cn3 = cnoise(vWorldPos.xz * 0.220 + uTime * 0.030 + vec2(1.3, 8.5));
    float cloudTex = cn1 * 0.55 + cn2 * 0.30 + cn3 * 0.15;
    vec3 cloudDark  = vec3(0.48, 0.56, 0.72);
    vec3 cloudLight = vec3(0.80, 0.85, 0.95);
    vec3 cloudCol = mix(cloudDark, cloudLight, cloudTex);
    // 雲的邊緣微發光
    cloudCol += vec3(0.08, 0.12, 0.22) * smoothstep(0.5, 1.0, cloudTex);
    float cloudAlpha = cloudMask * uReveal;
    c = mix(c, cloudCol, cloudAlpha);

    // 滑鼠微光暈
    vec2 ndc=vClipPos.xy/vClipPos.w;
    float md=length(ndc-uMouse);
    float glow=smoothstep(0.30,0.0,md)*0.38;
    c+=vec3(0.12,0.30,0.72)*glow;

    gl_FragColor=vec4(c,1.0);
  }
`,ye=new pe(250,250,320,320);ye.rotateX(-Math.PI/2);const L=new q({vertexShader:De,fragmentShader:Ne,uniforms:{uTime:{value:0},uSunDir:{value:new ae(1.5,2,.5).normalize()},uMouse:{value:new R(9,9)},uReveal:{value:0},uRevealPeak:{value:0}}});T.add(new he(ye,L));const je=`
  varying vec2 vUV;
  void main(){ vUV = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }
`,Ge=`
  uniform float uTime;
  uniform float uReveal;
  uniform float uMaxOp;
  uniform vec2  uDrift;   // 各層漂移方向
  uniform float uScale;   // 雲形大小
  uniform float uWave;    // 波動強度
  varying vec2 vUV;

  float ch(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float cn(vec2 p){
    vec2 i=floor(p),f=fract(p),u=f*f*(3.0-2.0*f);
    return mix(mix(ch(i),ch(i+vec2(1,0)),u.x),mix(ch(i+vec2(0,1)),ch(i+vec2(1,1)),u.x),u.y);
  }
  float fbm(vec2 p){float v=0.0,a=0.5;for(int i=0;i<5;i++){v+=a*cn(p);p=p*2.0+vec2(1.7,9.2);a*=0.5;}return v;}

  void main(){
    // 波動扭曲 UV：讓雲邊緣「呼吸」流動
    float wx = sin(vUV.y * 3.5 + uTime * 0.9)  * uWave;
    float wy = cos(vUV.x * 2.8 + uTime * 0.7)  * uWave;
    float wx2= sin(vUV.y * 6.0 + uTime * 1.4) * uWave * 0.4;

    vec2 base = vUV * uScale + uTime * uDrift;
    vec2 uv1  = base + vec2(wx, wy);
    vec2 uv2  = base * 1.7 + uTime * uDrift * 0.6 + vec2(5.3, 2.1) + vec2(wx2, wx2);
    vec2 uv3  = base * 3.2 + uTime * uDrift * 0.3 + vec2(1.8, 7.4);

    // 多尺度：大雲團 + 中層紋理 + 細節
    float d = fbm(uv1 * 1.5) * 0.55
            + fbm(uv2)        * 0.30
            + fbm(uv3 * 1.2)  * 0.15;

    // 柔化邊緣
    float cloud = smoothstep(0.36, 0.80, d);

    // 邊緣淡出（讓雲自然消散在視野中）
    vec2 e = abs(vUV - 0.5) * 2.0;
    float edgeFade = 1.0 - smoothstep(0.38, 1.0, max(e.x, e.y));

    // 層次色：底部藍灰 → 雲體白 → 頂端發光
    vec3 col = mix(vec3(0.52, 0.63, 0.82), vec3(0.91, 0.94, 0.98), cloud);
    col = mix(col, vec3(1.0, 1.0, 1.0), smoothstep(0.70, 1.0, d) * 0.45);

    gl_FragColor = vec4(col, cloud * edgeFade * uReveal * uMaxOp);
  }
`;function O(e,o,t,a,i,n){const p=new pe(n,n,1,1);p.rotateX(-Math.PI/2);const H=new q({uniforms:{uTime:{value:0},uReveal:{value:0},uMaxOp:{value:t},uDrift:{value:new R(...o)},uScale:{value:a},uWave:{value:i}},vertexShader:je,fragmentShader:Ge,transparent:!0,depthWrite:!1,side:He}),A=new he(p,H);return A.position.y=e,A.userData.baseY=e,T.add(A),A}const Be=[O(1.5,[.014,.006],.82,1,.028,280),O(5.5,[-.01,.008],.55,1.4,.02,265),O(10,[.007,-.012],.38,.8,.014,250),O(17,[.022,.004],.22,.6,.01,320),O(21.5,[-.016,.007],.14,.5,.007,300)],we=4500,N=new Float32Array(we*3);for(let e=0;e<we;e++){const o=Math.random()*Math.PI*2,t=Math.random()*Math.PI*.5+.1,a=46+Math.random()*10;N[e*3]=a*Math.cos(t)*Math.sin(o),N[e*3+1]=a*Math.sin(t)+15,N[e*3+2]=-a*Math.cos(t)*Math.cos(o)-20}const ge=new Q;ge.setAttribute("position",new E(N,3));const U=new q({uniforms:{uOp:{value:0},uT:{value:0},uWarp:{value:0},uCamPos:{value:new ae}},vertexShader:`
    uniform float uT; uniform float uWarp; uniform vec3 uCamPos;
    varying float vTwinkle;
    void main(){
      float seed  = fract(position.x * 13.7 + position.z * 7.3);
      float freq  = 1.0 + seed * 3.0;
      float phase = seed * 6.283;
      vTwinkle = 0.45 + 0.55 * sin(uT * freq + phase);

      // 穿梭：星星從相機位置向外衝
      vec3 pos = position;
      if(uWarp > 0.001){
        vec3 dir  = normalize(pos - uCamPos);
        float dist = length(pos - uCamPos);
        pos = uCamPos + dir * (dist + uWarp * 30.0);
      }

      float s = 0.16 + seed * 0.13;
      vec4 mv = modelViewMatrix * vec4(pos, 1.0);
      gl_PointSize = (s * 260.0 * (1.0 + uWarp * 3.5)) / -mv.z;
      gl_Position = projectionMatrix * mv;
    }`,fragmentShader:`
    uniform float uOp; uniform float uWarp;
    varying float vTwinkle;
    void main(){
      float d = distance(gl_PointCoord, vec2(0.5));
      if(d > 0.5) discard;
      float a   = 1.0 - smoothstep(0.1, 0.5, d);
      vec3  col = mix(vec3(0.82, 0.90, 1.0), vec3(1.0, 1.0, 1.0), vTwinkle + uWarp * 0.5);
      gl_FragColor = vec4(col, a * uOp * (0.6 + 0.4 * vTwinkle));
    }`,transparent:!0,depthWrite:!1});T.add(new ne(ge,U));function te(e,o,t=50){const a=e*Math.PI/180,i=o*Math.PI/180;return new ae(t*Math.cos(i)*Math.sin(a),t*Math.sin(i)+15,-t*Math.cos(i)*Math.cos(a)-20)}const _=[{name:"雙魚座",en:"PISCES",c:[-44,70],s:[[-5,2],[-2,5],[1,2],[-2,-1],[5,3],[8,1],[10,4],[7,-1]],l:[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[2,4]]},{name:"牡羊座",en:"ARIES",c:[-14,72],s:[[0,0],[6,3],[10,1],[15,-1]],l:[[0,1],[1,2],[2,3]]},{name:"金牛座",en:"TAURUS",c:[14,72],s:[[0,0],[5,2],[9,0],[13,2],[13,-2],[5,-3]],l:[[0,1],[1,2],[2,3],[2,4],[0,5]]},{name:"雙子座",en:"GEMINI",c:[44,70],s:[[-4,4],[-4,-3],[4,4],[4,-3],[0,2],[0,-1]],l:[[0,1],[2,3],[0,2],[1,3],[4,5]]},{name:"水瓶座",en:"AQUARIUS",c:[-47,61],s:[[-6,2],[0,4],[6,2],[3,-1],[0,-4],[-4,-2]],l:[[0,1],[1,2],[2,3],[3,4],[4,5]]},{name:"摩羯座",en:"CAPRICORN",c:[-16,62],s:[[-6,3],[0,4],[6,3],[4,0],[0,-2],[-4,-3]],l:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0]]},{name:"巨蟹座",en:"CANCER",c:[16,62],s:[[0,4],[5,0],[0,-4],[-5,0]],l:[[0,1],[1,2],[2,3],[3,0]]},{name:"獅子座",en:"LEO",c:[47,61],s:[[-5,0],[-3,4],[2,3],[5,0],[3,-3],[0,-4],[8,0]],l:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[3,6]]},{name:"天蠍座",en:"SCORPIUS",c:[-37,55],s:[[0,3],[4,1],[8,0],[11,-2],[12,-5],[9,-7],[6,-7]],l:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6]]},{name:"射手座",en:"SAGITTARIUS",c:[-12,56],s:[[0,0],[5,4],[8,2],[5,-2],[0,-3],[-4,0],[4,0]],l:[[0,1],[1,2],[2,3],[3,4],[4,0],[0,5],[2,6]]},{name:"處女座",en:"VIRGO",c:[12,56],s:[[0,5],[4,2],[7,0],[4,-4],[0,-5],[-4,0]],l:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0]]},{name:"天秤座",en:"LIBRA",c:[37,55],s:[[-6,2],[0,5],[6,2],[0,0],[-4,-3],[4,-3]],l:[[0,1],[1,2],[0,3],[2,3],[3,4],[3,5]]}],j=[],Me=[],Pe=[],Se=[];_.forEach((e,o)=>{e.ws=[],e.s.forEach(([t,a])=>{const i=te(e.c[0]+t,e.c[1]+a);e.ws.push(i),Me.push(i.x,i.y,i.z),Pe.push(.78,.88,1),Se.push(1.8),j.push(o)}),e.center3d=te(e.c[0],e.c[1])});const P=new Q;P.setAttribute("position",new E(new Float32Array(Me),3));P.setAttribute("aColor",new E(new Float32Array(Pe),3));P.setAttribute("aSize",new E(new Float32Array(Se),1));const Te=new q({uniforms:{uOp:{value:0}},vertexShader:`
    attribute float aSize; attribute vec3 aColor; varying vec3 vC;
    void main(){
      vC = aColor;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = aSize * (260.0 / -mv.z);
      gl_Position = projectionMatrix * mv;
    }`,fragmentShader:`
    uniform float uOp; varying vec3 vC;
    void main(){
      float d = distance(gl_PointCoord, vec2(0.5));
      if(d > 0.5) discard;
      float a = 1.0 - smoothstep(0.2, 0.5, d);
      gl_FragColor = vec4(vC, a * uOp);
    }`,transparent:!0,depthWrite:!1}),ie=new ne(P,Te);T.add(ie);const Qe=_.map(e=>{const o=[];e.l.forEach(([n,p])=>o.push(...e.ws[n].toArray(),...e.ws[p].toArray()));const t=new Q;t.setAttribute("position",new E(new Float32Array(o),3));const a=new Le({color:5605597,transparent:!0,opacity:0,depthWrite:!1}),i=new Ue(t,a);return T.add(i),i}),f=te(0,84),Ce=new Q;Ce.setAttribute("position",new E(new Float32Array([f.x,f.y,f.z]),3));const be=new q({uniforms:{uOp:{value:0}},vertexShader:`
    uniform float uT;
    void main(){
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = (10.0 + sin(uT * 2.2) * 2.5) * (260.0 / -mv.z);
      gl_Position = projectionMatrix * mv;
    }`,fragmentShader:`
    uniform float uOp;
    void main(){
      float d = distance(gl_PointCoord, vec2(0.5));
      if(d > 0.5) discard;
      float core = 1.0 - smoothstep(0.0, 0.18, d);
      float glow = (1.0 - smoothstep(0.15, 0.5, d)) * 0.5;
      float a = clamp(core + glow, 0.0, 1.0);
      vec3 col = mix(vec3(0.82, 0.91, 1.0), vec3(1.0, 1.0, 1.0), core);
      gl_FragColor = vec4(col, a * uOp);
    }`,transparent:!0,depthWrite:!1}),oe=new ne(Ce,be);T.add(oe);let k=!1,b=null,l=null,s=null,re=null,Y=!1;const Xe=3.5,le=3,Ae=.8;function Ye(){l||(l=new(window.AudioContext||window.webkitAudioContext),s=l.createGain(),s.gain.value=0,s.connect(l.destination),b=new Audio("./bgm.m4a"),b.loop=!0,re=l.createMediaElementSource(b),re.connect(s)),l.resume(),b.play().catch(()=>{}),Y=!0,J.classList.add("playing"),s.gain.cancelScheduledValues(l.currentTime),s.gain.setValueAtTime(s.gain.value,l.currentTime),s.gain.linearRampToValueAtTime(Ae,l.currentTime+Xe)}function Je(){s&&(Y=!1,J.classList.remove("playing"),s.gain.cancelScheduledValues(l.currentTime),s.gain.setValueAtTime(s.gain.value,l.currentTime),s.gain.linearRampToValueAtTime(0,l.currentTime+le),setTimeout(()=>b==null?void 0:b.pause(),le*1e3+100))}function Ke(e,o,t,a,i){if(!s||!Y)return;const n=Ae*(1-i*.75);s.gain.setTargetAtTime(n,l.currentTime,.8)}const J=document.querySelector("#musicBtn");J.addEventListener("click",()=>Y?Je():Ye());const C=document.querySelector("#conLabel"),ue=document.querySelector("#conName"),ve=document.querySelector("#conNameEn"),me=document.querySelector("#skyHint"),Ze=document.querySelector("#vignette"),$e=document.querySelector("#endText"),et=document.querySelector("#flash"),F=new _e;F.params.Points.threshold=2.8;const S=new R(-999,-999),G=new R(0,0),z=new R(0,0);let D=-1,M=-1,B=0;const V=new R(9,9);window.addEventListener("mousemove",e=>{S.x=e.clientX/window.innerWidth*2-1,S.y=-(e.clientY/window.innerHeight)*2+1,B>.2&&(G.x=S.x*45,G.y=S.y*28)});xe.addEventListener("click",()=>{if(B<.15)return;F.setFromCamera(S,v);const e=F.intersectObject(ie);if(e.length){const o=j[e[0].index];M=M===o?-1:o}else M=-1});const ze=new qe({lerp:.08});let W=0;const tt=document.querySelector(".title-block"),ot=document.querySelector(".scroll-hint"),at=document.querySelector(".info-overlay");ze.on("scroll",({scroll:e,progress:o})=>{W=o,tt.style.opacity=Math.max(0,1-e/180),ot.style.opacity=Math.max(0,1-e/180);const t=Math.max(0,Math.min(1,(o-.28)/.14)),a=Math.max(0,Math.min(1,(o-.5)/.1));at.style.opacity=Math.max(0,t-a*2).toFixed(3)});window.addEventListener("resize",()=>{v.aspect=window.innerWidth/window.innerHeight,v.updateProjectionMatrix(),X.setSize(window.innerWidth,window.innerHeight)});function I(e){return e*e*(3-2*e)}function We(e=0){requestAnimationFrame(We),ze.raf(e),V.x+=(S.x-V.x)*.07,V.y+=(S.y-V.y)*.07,L.uniforms.uMouse.value.copy(V),L.uniforms.uTime.value=e*.001;const o=I(Math.max(0,Math.min((W-.28)/.22,1)));L.uniforms.uReveal.value=o,L.uniforms.uRevealPeak.value=I(Math.min(o*1.4,1));const t=I(Math.max(0,Math.min((W-.52)/.22,1))),a=I(Math.max(0,Math.min((W-.74)/.13,1))),i=Math.max(0,o-t*2.5);Be.forEach((c,g)=>{const r=e*.001;c.material.uniforms.uTime.value=r,c.material.uniforms.uReveal.value=i,c.position.y=c.userData.baseY+Math.sin(r*(.18+g*.07)+g*1.8)*(.6+g*.4)});const n=I(Math.max(0,Math.min((W-.86)/.14,1)));B=t;const p=Math.min(W/.3,1),H=Math.sin(p*Math.PI*1.5)*12,A=14+Math.sin(p*Math.PI)*4,se=30-p*70;let h=H,x=A,y=se,m=H*.3,d=3,w=se-22;h+=(0-h)*o,x+=(18-x)*o,y+=(55-y)*o,m+=(0-m)*o,d+=(14-d)*o,w+=(0-w)*o,h+=(0-h)*t,x+=(22-x)*t,y+=(35-y)*t,m+=(0-m)*t,d+=(72-d)*t,w+=(-28-w)*t,z.x+=(G.x-z.x)*.06,z.y+=(G.y-z.y)*.06;const K=Math.max(0,B-a*2);K>.1&&(m+=z.x*K,d+=z.y*K*.4),h+=(0-h)*a,x+=(55-x)*a,y+=(-10-y)*a,m+=(0-m)*a,d+=(65-d)*a,w+=(-26-w)*a,h+=(f.x-h)*n,x+=(f.y-12-x)*n,y+=(f.z+18-y)*n,m+=(f.x-m)*n,d+=(f.y-d)*n,w+=(f.z-w)*n,v.position.set(h,x,y),v.lookAt(m,d,w);const Fe=Math.max(0,t-a*1.5),Re=Math.max(0,t-n*2);U.uniforms.uOp.value=Re*1.1,U.uniforms.uT.value=e*.001,U.uniforms.uWarp.value=a,U.uniforms.uCamPos.value.copy(v.position),Te.uniforms.uOp.value=Fe,be.uniforms.uOp.value=Math.max(t,n);let Z=0;n>.42&&n<=.7?Z=(n-.42)/.28:n>.7&&(Z=Math.max(0,1-(n-.7)/.22));const Ee=Math.max(0,a*.35-n*5);if(et.style.opacity=Math.min(1,Math.max(Z,Ee)).toFixed(3),Ze.style.opacity=Math.max(0,n-.72).toFixed(3),$e.style.opacity=Math.max(0,(n-.8)/.2).toFixed(3),oe.scale.setScalar(1+n*18),Ke(p,o,t,a,n),me&&(me.style.opacity=Math.min(t*3,1).toFixed(3)),J.style.opacity="1",t>.08){F.setFromCamera(S,v),k=F.intersectObject(oe).length>0;const g=F.intersectObject(ie);D=g.length?j[g[0].index]:-1,document.body.style.cursor=D>=0||k?"pointer":"default";const r=P.attributes.aColor.array,$=P.attributes.aSize.array;j.forEach((ce,u)=>{ce===M?(r[u*3]=1,r[u*3+1]=.95,r[u*3+2]=.65,$[u]=4.5):ce===D?(r[u*3]=.92,r[u*3+1]=.96,r[u*3+2]=1,$[u]=3.2):(r[u*3]=.78,r[u*3+1]=.88,r[u*3+2]=1,$[u]=1.8)}),P.attributes.aColor.needsUpdate=!0,P.attributes.aSize.needsUpdate=!0}if(Qe.forEach((c,g)=>{const r=g===M?.68*t:g===D?.28*t:0;c.material.opacity+=(r-c.material.opacity)*.12}),k&&t>.1){const c=f.clone().project(v);C.style.left=(c.x*.5+.5)*window.innerWidth+"px",C.style.top=(-c.y*.5+.5)*window.innerHeight-85+"px",C.style.opacity=t.toFixed(3),ue.textContent="北極星",ve.textContent="POLARIS"}if(M>=0&&t>.1&&!k){const c=_[M].center3d.clone().project(v);C.style.left=(c.x*.5+.5)*window.innerWidth+"px",C.style.top=(-c.y*.5+.5)*window.innerHeight-75+"px",C.style.opacity=t.toFixed(3),ue.textContent=_[M].name,ve.textContent=_[M].en}else k||(C.style.opacity="0");X.render(T,v)}requestAnimationFrame(We);const de=["黑夜之所以存在，是為了讓星光更加耀眼","你不需要知道全部的路，只需邁出下一步","有些光，需要走進黑暗才能看見","你所恐懼的，往往是你最需要面對的門","放下不需要帶走的，你才能走得更遠","每一次心碎，都是心變得更大的機會","不是所有事都需要理解，有些事只需要感受","你正在成為你需要成為的樣子","此刻的迷茫，是下一個清晰的序章","宇宙中每顆星都曾是黑暗，才燃起了光","你值得被溫柔對待，包括被你自己","停下來不是放棄，是為了聽見內心的聲音","所有你失去的，都是為了讓你騰出空間","你的敏感，是你與世界深刻連結的天賦","慢下來，你才能感受到生命的質地","不必追逐，你本來就是你所尋找的","那些沒有答案的問題，本身就是一種修行","你的存在本身，就是一種意義","迷路不是失敗，而是找到另一條路的開始","沉默的時候，宇宙正在悄悄為你準備答案"];let fe=-1;const nt=document.querySelector("#cardBtn"),ee=document.querySelector("#cardQuote");nt.addEventListener("click",()=>{let e;do e=Math.floor(Math.random()*de.length);while(e===fe);fe=e,ee.classList.remove("visible"),setTimeout(()=>{ee.textContent=de[e],ee.classList.add("visible")},350)});
