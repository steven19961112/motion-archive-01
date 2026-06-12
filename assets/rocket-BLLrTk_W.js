import{W as zt,S as Tt,P as Gt,b as O,M as r,a as lt,h as v,i as kt,j as Ct,k as It,B as _,d,A as tt,e as I,l as Wt,m as dt,c as jt,g as Bt,G as ft,n as J,o as F,D as at,p as Dt,q as Et,r as Vt,s as Ut,L as qt,t as Ht}from"./lenis-D_8A0MAD.js";const Rt=document.querySelector("#canvas"),N=new zt({canvas:Rt,antialias:!0});N.setPixelRatio(Math.min(window.devicePixelRatio,2));N.setSize(window.innerWidth,window.innerHeight);const c=new Tt,L=new Gt(50,window.innerWidth/window.innerHeight,.1,2e3);L.position.set(0,4,20);L.lookAt(0,6,0);const ut=new O({uniforms:{uP:{value:0}},vertexShader:"void main(){ gl_Position = vec4(position.xy, 1.0, 1.0); }",fragmentShader:`
    uniform float uP;
    void main(){
      float y = gl_FragCoord.y / ${window.innerHeight.toFixed(1)};

      // 5 個顏色段：深夜 → 點火橙 → 黎明藍 → 高空深藍 → 太空黑
      vec3 b0=vec3(0.02,0.02,0.04), t0=vec3(0.03,0.03,0.09); // 深夜
      vec3 b1=vec3(0.18,0.06,0.01), t1=vec3(0.06,0.03,0.12); // 點火
      vec3 b2=vec3(0.04,0.10,0.28), t2=vec3(0.01,0.02,0.08); // 高空
      vec3 b3=vec3(0.0),            t3=vec3(0.0);              // 太空

      vec3 bot, top;
      if(uP < 0.30){ float t=uP/0.30; bot=mix(b0,b1,t); top=mix(t0,t1,t); }
      else if(uP < 0.62){ float t=(uP-0.30)/0.32; bot=mix(b1,b2,t); top=mix(t1,t2,t); }
      else { float t=(uP-0.62)/0.38; bot=mix(b2,b3,t); top=mix(t2,t3,t); }

      gl_FragColor = vec4(mix(bot, top, y), 1.0);
    }
  `,depthWrite:!1}),mt=new r(new lt(2,2),ut);mt.renderOrder=-1;c.add(mt);const vt=new r(new lt(200,200),new v({color:526352,roughness:.95}));vt.rotation.x=-Math.PI/2;c.add(vt);function Nt(){const t=new ft,i=new v({color:1710626,roughness:.8,metalness:.3}),n=new v({color:1118488,roughness:.7,metalness:.4}),a=new r(new J(6,.4,6),i);a.position.y=.2,t.add(a);const o=new r(new F(1.1,1.3,1.6,16),n);o.position.y=1.2,t.add(o);for(let e=-1;e<=1;e+=2)for(let s=-1;s<=1;s+=2){const f=new r(new J(.16,3.2,.16),i);f.position.set(e*1.8,1.8,s*1.8),t.add(f)}return t}c.add(Nt());function $t(){const t=new ft,i=new v({color:15264496,roughness:.2,metalness:.5}),n=new v({color:1579040,roughness:.5,metalness:.4}),a=new v({color:2245802,roughness:.3,metalness:.6,side:at}),o=new v({color:13386769,roughness:.3,metalness:.5,side:at}),e=new v({color:6728430,emissive:1122867,roughness:.05,metalness:.1}),s=new r(new F(.62,.62,7.5,32),i);s.position.y=4,t.add(s);const f=new r(new Dt(.62,2.8,32),i);f.position.y=9.15,t.add(f);const m=new r(new F(.62,.76,.9,32),n);m.position.y=.7,t.add(m);const h=new r(new F(.6,.38,.85,24),n);h.position.y=-.42,t.add(h);const $=new F(.625,.625,.26,32);[3,5.5,7.2].forEach(k=>{const B=new r($,a);B.position.y=k,t.add(B)});const j=new r(new F(.625,.625,1.6,32),o);j.position.y=1.5,t.add(j);const T=new r(new Et(.21,20),e);T.position.set(.63,6,0),T.rotation.y=Math.PI/2,t.add(T);const S=new r(new J(.05,.5,.5),a);S.position.set(.65,4.5,0),t.add(S);const G=new Vt;G.moveTo(0,0),G.lineTo(0,2),G.lineTo(1.8,0),G.closePath();const _t=new Ut(G);for(let k=0;k<4;k++){const B=k/4*Math.PI*2,X=new r(_t,a);X.rotation.y=B,X.position.y=.1,t.add(X)}return t}const b=$t();b.position.set(0,2.4,0);c.add(b);const wt=new kt(16742144,0,25);b.add(wt);const et=new r(new Ct(.3,12,12),new It({color:16763972,transparent:!0,opacity:0}));et.position.y=-.45;b.add(et);const P=3e3,D=new Float32Array(P*3),w=new Float32Array(P*3),ot=new Float32Array(P),K=new Float32Array(P),pt=new Float32Array(P);function ht(t,i){const n=Math.random()*.18,a=Math.random()*Math.PI*2;D[t*3]=Math.cos(a)*n,D[t*3+1]=i-.45,D[t*3+2]=Math.sin(a)*n;const o=.06;w[t*3]=(Math.random()-.5)*o,w[t*3+1]=-(1.5+Math.random()*4),w[t*3+2]=(Math.random()-.5)*o,K[t]=.3+Math.random()*.5,ot[t]=K[t],pt[t]=1+Math.random()*3.5}for(let t=0;t<P;t++)ht(t,2.4),ot[t]=Math.random()*K[t];const p=new _;p.setAttribute("position",new d(D,3));p.setAttribute("aLife",new d(ot,1));p.setAttribute("aSize",new d(pt,1));const Mt=new O({uniforms:{uOn:{value:0}},vertexShader:`
    attribute float aLife; attribute float aSize; varying float vLife;
    void main(){
      vLife = aLife;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = aSize * aLife * (280.0 / -mv.z);
      gl_Position  = projectionMatrix * mv;
    }`,fragmentShader:`
    uniform float uOn; varying float vLife;
    void main(){
      float d = distance(gl_PointCoord, vec2(0.5));
      if(d > 0.5) discard;
      float core = 1.0 - smoothstep(0.0, 0.15, d);
      float glow = 1.0 - smoothstep(0.1, 0.5, d);
      float a = (core * 0.9 + glow * 0.5) * vLife * uOn;
      // 核心白→橙→紅漸層
      vec3 col = mix(vec3(1.0,0.22,0.02), vec3(1.0,0.88,0.5), vLife);
      col = mix(col, vec3(1.0,1.0,0.9), core * smoothstep(0.7,1.0,vLife));
      gl_FragColor = vec4(col, a);
    }`,transparent:!0,depthWrite:!1,blending:tt});c.add(new I(p,Mt));const z=600,E=new Float32Array(z*3),M=new Float32Array(z*3),nt=new Float32Array(z),Q=new Float32Array(z);function gt(t,i){E[t*3]=(Math.random()-.5)*.3,E[t*3+1]=i-.45,E[t*3+2]=(Math.random()-.5)*.3;const n=Math.random()*Math.PI*2,a=.8+Math.random()*2.5,o=-(.5+Math.random()*1.5);M[t*3]=Math.cos(n)*a*.5,M[t*3+1]=o,M[t*3+2]=Math.sin(n)*a*.5,Q[t]=.4+Math.random()*.8,nt[t]=Q[t]}for(let t=0;t<z;t++)gt(t,2.4),nt[t]=Math.random()*Q[t];const g=new _;g.setAttribute("position",new d(E,3));g.setAttribute("aLife",new d(nt,1));const yt=new O({uniforms:{uOn:{value:0}},vertexShader:`
    attribute float aLife; varying float vLife;
    void main(){
      vLife = aLife;
      vec4 mv = modelViewMatrix * vec4(position,1.0);
      gl_PointSize = (1.5 + aLife * 3.0) * (250.0/-mv.z);
      gl_Position = projectionMatrix * mv;
    }`,fragmentShader:`
    uniform float uOn; varying float vLife;
    void main(){
      float d = distance(gl_PointCoord, vec2(0.5));
      if(d > 0.5) discard;
      float a = (1.0 - smoothstep(0.0, 0.5, d)) * vLife * uOn;
      vec3 col = mix(vec3(1.0,0.5,0.0), vec3(1.0,1.0,0.6), vLife);
      gl_FragColor = vec4(col, a * 0.85);
    }`,transparent:!0,depthWrite:!1,blending:tt});c.add(new I(g,yt));const V=[];function Xt(t){const n=new Float32Array(384);for(let s=0;s<128;s++){const f=s/128*Math.PI*2;n[s*3]=Math.cos(f),n[s*3+1]=t,n[s*3+2]=Math.sin(f)}const a=new _;a.setAttribute("position",new d(n,3));const o=new qt({color:16746496,transparent:!0,opacity:.9,blending:tt}),e=new Ht(a,o);e.userData={life:1,ry:t},c.add(e),V.push(e)}let it=-99;const C=800,U=new Float32Array(C*3),xt=new Float32Array(C),st={v:0};for(let t=0;t<C;t++)U[t*3]=0,U[t*3+1]=-999,U[t*3+2]=0,xt[t]=0;const y=new _;y.setAttribute("position",new d(U,3));y.setAttribute("aLife",new d(xt,1));const Lt=new O({uniforms:{uOn:{value:0}},vertexShader:`
    attribute float aLife; varying float vLife;
    void main(){
      vLife = aLife;
      vec4 mv = modelViewMatrix * vec4(position,1.0);
      gl_PointSize = (2.0 + aLife*8.0) * (200.0/-mv.z);
      gl_Position = projectionMatrix*mv;
    }`,fragmentShader:`
    uniform float uOn; varying float vLife;
    void main(){
      float d = distance(gl_PointCoord, vec2(0.5));
      if(d>0.5) discard;
      float a = (1.0-smoothstep(0.1,0.5,d)) * vLife * 0.28 * uOn;
      gl_FragColor = vec4(0.85,0.88,0.95,a);
    }`,transparent:!0,depthWrite:!1});c.add(new I(y,Lt));let Z=0;const W=600,q=new Float32Array(W*3),u=new Float32Array(W*3),bt=new Float32Array(W);for(let t=0;t<W;t++){const i=Math.random()*3,n=Math.random()*Math.PI*2;q[t*3]=Math.cos(n)*i,q[t*3+1]=.2,q[t*3+2]=Math.sin(n)*i,u[t*3]=(Math.random()-.5)*.4,u[t*3+1]=.06+Math.random()*.18,u[t*3+2]=(Math.random()-.5)*.4,bt[t]=Math.random()}const x=new _;x.setAttribute("position",new d(q,3));x.setAttribute("aLife",new d(bt,1));const Pt=new O({uniforms:{uOn:{value:0}},vertexShader:`
    attribute float aLife; varying float vLife;
    void main(){
      vLife = aLife;
      vec4 mv = modelViewMatrix * vec4(position,1.0);
      gl_PointSize = (4.0 + aLife*22.0) * (200.0/-mv.z);
      gl_Position = projectionMatrix*mv;
    }`,fragmentShader:`
    uniform float uOn; varying float vLife;
    void main(){
      float d = distance(gl_PointCoord, vec2(0.5));
      if(d>0.5) discard;
      float a = (1.0-smoothstep(0.15,0.5,d)) * vLife * 0.22 * uOn;
      vec3 col = mix(vec3(0.6,0.55,0.45), vec3(0.4,0.4,0.44), vLife);
      gl_FragColor = vec4(col, a);
    }`,transparent:!0,depthWrite:!1});c.add(new I(x,Pt));const St=2800,H=new Float32Array(St*3);for(let t=0;t<St;t++)H[t*3]=(Math.random()-.5)*800,H[t*3+1]=30+Math.random()*500,H[t*3+2]=(Math.random()-.5)*800;const At=new _;At.setAttribute("position",new d(H,3));const Y=new O({uniforms:{uOp:{value:0},uT:{value:0}},vertexShader:`
    uniform float uT; varying float vTw;
    void main(){
      float s = fract(position.x*13.7+position.z*7.3);
      vTw = 0.55 + 0.45*sin(uT*(1.0+s*3.0)+s*6.28);
      vec4 mv = modelViewMatrix*vec4(position,1.0);
      gl_PointSize = (0.7+s*1.6)*(260.0/-mv.z);
      gl_Position = projectionMatrix*mv;
    }`,fragmentShader:`
    uniform float uOp; varying float vTw;
    void main(){
      float d = distance(gl_PointCoord,vec2(0.5));
      if(d>0.5) discard;
      float a = (1.0-smoothstep(0.1,0.5,d))*uOp*(0.4+0.6*vTw);
      gl_FragColor = vec4(0.88,0.93,1.0,a);
    }`,transparent:!0,depthWrite:!1});c.add(new I(At,Y));c.add(new Wt(16777215,.18));const R=new dt(8952268,.8);R.position.set(-6,12,5);c.add(R);c.add(Object.assign(new dt(3359846,.35),{position:new jt(8,4,-10)}));const Ft=new Bt({lerp:.07});let l=0;Ft.on("scroll",({progress:t})=>{l=t});const Zt=document.querySelector("#opening"),rt=document.querySelector("#countdown"),Jt=document.querySelector("#atmoHint"),Kt=document.querySelector("#spaceText");function Qt(t){return t*t*(3-2*t)}function A(t,i,n){return Qt(Math.max(0,Math.min((t-i)/(n-i),1)))}let ct=0;function Yt(t,i,n){const a=p.attributes.position.array,o=p.attributes.aLife.array;for(let e=0;e<P;e++){if(!n){o[e]=0;continue}o[e]-=t*2.2,o[e]<=0?ht(e,i):(a[e*3]+=w[e*3]*t*60,a[e*3+1]+=w[e*3+1]*t*60,a[e*3+2]+=w[e*3+2]*t*60,w[e*3]*=1.008,w[e*3+2]*=1.008)}p.attributes.position.needsUpdate=!0,p.attributes.aLife.needsUpdate=!0}function te(t,i,n){const a=g.attributes.position.array,o=g.attributes.aLife.array;for(let e=0;e<z;e++){if(!n){o[e]=0;continue}o[e]-=t*1.6,o[e]<=0?gt(e,i):(a[e*3]+=M[e*3]*t*60,a[e*3+1]+=M[e*3+1]*t*60,a[e*3+2]+=M[e*3+2]*t*60,M[e*3+1]-=.006)}g.attributes.position.needsUpdate=!0,g.attributes.aLife.needsUpdate=!0}function ee(t){for(let i=V.length-1;i>=0;i--){const n=V[i];if(n.userData.life-=t*1.4,n.userData.life<=0){c.remove(n),V.splice(i,1);continue}const a=1+(1-n.userData.life)*6;n.scale.set(a,1,a),n.material.opacity=n.userData.life*.7}}function oe(t,i,n){const a=y.attributes.position.array,o=y.attributes.aLife.array;for(let e=0;e<C;e++)o[e]>0&&(o[e]-=t*.28);if(n>.05&&(Z+=t,Z>.04)){Z=0;const e=st.v%C;a[e*3]=(Math.random()-.5)*.3,a[e*3+1]=i-.5,a[e*3+2]=(Math.random()-.5)*.3,o[e]=1,st.v++}y.attributes.position.needsUpdate=!0,y.attributes.aLife.needsUpdate=!0}function ne(t,i){const n=x.attributes.position.array,a=x.attributes.aLife.array;for(let o=0;o<W;o++){if(!i){a[o]=0;continue}if(a[o]-=t*.28,a[o]<=0){a[o]=1;const e=Math.random()*3,s=Math.random()*Math.PI*2;n[o*3]=Math.cos(s)*e,n[o*3+1]=.2,n[o*3+2]=Math.sin(s)*e,u[o*3]=(Math.random()-.5)*.4,u[o*3+1]=.06+Math.random()*.18,u[o*3+2]=(Math.random()-.5)*.4}else n[o*3]+=u[o*3]*t*28,n[o*3+1]+=u[o*3+1]*t*28,n[o*3+2]+=u[o*3+2]*t*28}x.attributes.position.needsUpdate=!0,x.attributes.aLife.needsUpdate=!0}function Ot(t=0){requestAnimationFrame(Ot),Ft.raf(t);const i=t*.001,n=Math.min(i-ct,.05);ct=i;const a=A(l,0,.2),o=A(l,.18,.48),e=A(l,.45,.7),s=A(l,.68,.9),f=A(l,.88,1);if(l<.2){const S=Math.max(0,Math.round(10*(1-l/.2)));rt.textContent=S===0?"IGNITION":`T − ${S}`,rt.style.color=S<=3?"rgba(255,110,30,0.95)":""}Zt.style.opacity=Math.max(0,1-l/.24).toFixed(3),wt.intensity=a*10,et.material.opacity=a*.95,Mt.uniforms.uOn.value=a,Pt.uniforms.uOn.value=Math.min(a,1-o*2),R.intensity=.8+a*2,R.color.setRGB(.53+a*.47,.6+a*.2,.8-a*.5);const m=2.4+o*260+e*350+s*420;b.position.y=m,b.rotation.z=Math.sin(i*4)*o*(1-o)*.035;const h=a>.04;Yt(n,m,h),te(n,m,h),ne(n,h&&o<.3),oe(n,m,o),ee(n),Lt.uniforms.uOn.value=o>.08?1:0,yt.uniforms.uOn.value=a,h&&i-it>(o>.05?1.8:.5)&&(Xt(b.position.y-.45),it=i);const $=o*260*.52+e*350*.55+s*420*.5,j=20+e*18+s*22;L.position.set(Math.sin(i*.06)*(1.2-s*1.2),4+$,j),L.lookAt(0,m+6,0),ut.uniforms.uP.value=l,Y.uniforms.uOp.value=A(l,.58,.8),Y.uniforms.uT.value=i;const T=Math.max(0,Math.min(e*4,1-(e-.55)*5));Jt.style.opacity=T.toFixed(3),Kt.style.opacity=f.toFixed(3),N.render(c,L)}Ot();window.addEventListener("resize",()=>{L.aspect=window.innerWidth/window.innerHeight,L.updateProjectionMatrix(),N.setSize(window.innerWidth,window.innerHeight)});
