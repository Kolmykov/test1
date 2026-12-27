// SPS · один маршрут и одна ортографическая камера. Текст, кнопки и адреса сохраняются из v7.72.
window.createSpsTown = function(city,jump){
  'use strict';
  const $=s=>city.querySelector(s), all=s=>Array.from(city.querySelectorAll(s));
  const pin=$('.city__pin'),hero=$('.hero'),cards=all('article.city__case'),bar=$('.city__bar'),buttons=all('.city__bar a'),canvas=$('.district');
  const motion=matchMedia('(prefers-reduced-motion: reduce)'),clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  const smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
  let W,H,top,step,mobile,heroHeight,last=-1,raf=0,draw=null,hover=-1,seen=true;
  const point=i=>top+(i+1)*step;
  const api=window.SPSCity={points:()=>Array.from({length:6},(_,i)=>point(i-1)),stopY:point,end:()=>point(4),hint:()=>last>.05?1:0};
  let wheelY=null;
  // Сразу передаём дробное положение, не ждём округлённого scroll в следующем кадре.
  api.follow=function(y){
    if(!seen||document.hidden||motion.matches||y<top-1||y>top+step*5+1)return;
    wheelY=y;if(raf)cancelAnimationFrame(raf);
    draw?.halt?.();sceneTick();
  };
  function visit(i){jump(point(i),true)}
  buttons.forEach((b,i)=>{
    b.dataset.no='0'+i;
    // У свёрнутой мобильной вкладки виден номер, а имя по-прежнему обозначает направление.
    b.setAttribute('aria-label',b.querySelector('.mono').textContent.trim());
  });
  buttons.forEach((b,i)=>b.addEventListener('click',ev=>{ev.preventDefault();visit(i-1)}));
  // На телефоне заголовок этапа одновременно служит переходом к нему.
  const descriptions=[
    'Для компании в сфере связи собрали 50 специалистов в едином центре отчётности.',
    'Больше 130 человек на сменах ежедневно. Замена за 5 часов. Пустую смену не оплачиваете.',
    'Убираем по чек‑листу на 20+ объектах. Если есть замечания, переделываем.',
    'За 1⁠–⁠2 недели подготовили для завода рекомендации по окладам и премиям.'
  ];
  const list=document.createElement('nav');
  list.className='tour-list';list.setAttribute('aria-label','Направления SPS');
  const rows=descriptions.map((text,i)=>{
    const row=document.createElement('div'),button=document.createElement('button');
    const details=document.createElement('div'),copy=document.createElement('p');
    const link=cards[i].querySelector('.city__go').cloneNode(true);
    const name=buttons[i+1].getAttribute('aria-label');
    button.type='button';button.className='tour-label';
    button.textContent=i===0?'Подбор персонала':name;
    button.dataset.no=buttons[i+1].dataset.no;
    button.addEventListener('click',()=>{if(Math.round(last)!==i+1)visit(i)});
    details.id='tour-detail-'+i;details.className='tour-detail';details.hidden=true;
    button.setAttribute('aria-controls',details.id);
    copy.textContent=text;
    link.className='tour-link';
    link.setAttribute('aria-label',link.textContent.trim());
    link.querySelector('span').textContent='Подробнее';
    details.append(copy,link);row.append(button,details);list.append(row);
    return {button,details};
  });
  const stableSize=document.createElement('i');stableSize.className='tour-size';stableSize.setAttribute('aria-hidden','true');
  pin.append(list,stableSize);
  let currentRow=-1,dock=0;
  function highlight(n){
    if(n===currentRow)return;
    currentRow=n;
    list.inert=n<1||n>4;
    rows.forEach(({button,details},i)=>{
      const active=n===i+1;
      button.setAttribute('aria-expanded',String(active));
      details.hidden=!active;
    });
  }
  function size(){
    wheelY=null;
    mobile=window.innerWidth<900;W=pin.clientWidth;H=pin.clientHeight;
    top=city.offsetTop-(parseFloat(getComputedStyle(pin).top)||0);
    heroHeight=hero.offsetHeight;
    dock=mobile?list.offsetHeight+60:0;
    // Адресная строка меняет доступную высоту, но не границы шагов.
    const stable=mobile?stableSize.offsetHeight||H:H;
    step=motion.matches?Math.min(400,stable):Math.round(clamp(stable*.74,380,mobile?640:520));
    city.style.setProperty('--trip',(5*step+H)+'px');
    last=-1; if(draw)draw.resize(); request();
  }
  function show(el,a,offset){
    el.style.setProperty('--alpha',a.toFixed(3));
    el.style.setProperty('--rise',offset.toFixed(1)+'px');
    el.style.visibility=a>.002?'visible':'hidden';
    el.inert=a<.45;
    if(el!==hero)el.hidden=a<.002;
  }
  function request(){
    draw?.halt?.();
    document.documentElement.classList.toggle('on-tour',scrollY<top+step*5+H*.3);
    if(!raf&&seen&&!document.hidden)raf=requestAnimationFrame(sceneTick)}
  function sceneTick(){
    raf=0;if(!seen||document.hidden)return;
    if(wheelY!==null&&Math.abs(scrollY-wheelY)>.57)wheelY=null;
    let u=clamp(((wheelY??scrollY)-top)/step,0,5);
    if(motion.matches||canvas.hidden)u=Math.round(u);
    
    if(u!==last){
      bar.inert=u<.45;
      last=u;
      let f=1-smooth(.04,.243,u);
      show(hero,f,-42*(1-f));
      city.classList.toggle('start',u<.23);
      let n=Math.round(u);
      highlight(mobile?n:0);
      cards.forEach((c,i)=>{
        const d=u-i-1;
        if(mobile){
          // При свайпе сохраняем текущую услугу до смены активного номера.
          const active=n===5&&i===4;
          const edge=smooth(.29,.5,Math.abs(d));
          show(c,active?smooth(.235,.45,u)*(1-.12*edge):0,-Math.sign(d)*6*edge);
        }else show(c,1-smooth(.16,.44,Math.abs(d)),clamp(-d*50,-16,16));
      });
      buttons.forEach((b,i)=>{b.classList.toggle('is-on',i===n);i===n?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current')});
      city.style.setProperty('--cover',smooth(.1,mobile?.34:.59,u).toFixed(3));
      city.style.setProperty('--steps',smooth(.24,.55,u).toFixed(3));
      if(draw)draw.render(u);
    }
    draw?.schedule?.();
  }
  new IntersectionObserver(l=>{seen=l[0].isIntersecting;if(seen)request()},{rootMargin:'180px'}).observe(city);
  addEventListener('scroll',request,{passive:true});addEventListener('resize',size);
  document.addEventListener('visibilitychange',request);motion.addEventListener('change',size);
  if(typeof ResizeObserver==='function')new ResizeObserver(()=>{if(pin.clientWidth!==W||pin.clientHeight!==H)size()}).observe(pin);
  if(document.fonts)document.fonts.ready.then(size);
  size();
  function poster(u){
      const portrait=mobile&&(u!==0||W<575);
      const w=u===0?Math.min(W,portrait?W:H*1.93):mobile?Math.min(W,(Math.max(135,H-dock))*1.16):Math.min(W,(H-145)*3.05);
      const h=w*(portrait?844/390:820/1440);
      const x=(W-w)*(mobile||u===0?.5:.697);
      const y=u===0?heroHeight+(portrait?26:21)-h*(portrait?.446:.43):
        mobile?Math.min(H*.285,Math.max(135,H-dock)-4.08*w/8.45)-h*.285:
          Math.min(H*.447,H-142-4.08*w/21.64)-h*.447;
      pin.style.setProperty('--frame','url("img/district/'+(portrait?'m':'')+u+'.webp")');
      pin.style.setProperty('--poster-w',w+'px');pin.style.setProperty('--f-size',w+'px '+h+'px');
      pin.style.setProperty('--f-pos',x+'px '+y+'px');
  }
  function fallback(){
    draw?.halt?.();canvas.hidden=true;city.classList.add('poster');
    draw={resize(){},render:poster};last=-1;request();
  }
  // Интерфейс остаётся в документе. Рисование получает только последнюю позицию камеры.
  let shown=0,worker,local,busy=false,pending=null,ready=false,failed=false,timer,workerURL;
  function release(){
    if(workerURL){URL.revokeObjectURL(workerURL);workerURL=null}
    clearTimeout(timer);
  }
  function problem(reason){
    if(failed)return;
    failed=true;release();worker?.terminate();
    console.warn('Городок: используем статичные планы',reason);
    fallback();
  }
  function receive(msg){
    if(failed)return;
    if(msg.kind==='lost'){problem(msg.reason);return}
    if(msg.kind==='hit'){
      if(last>.12)return;
      if(msg.click){if(msg.k>=0)visit(msg.k);return}
      hover=msg.k;canvas.style.cursor=hover>=0?'pointer':'';
      canvas.title=hover>=0?buttons[hover+1].textContent:'';
      return;
    }
    busy=false;
    if(!ready&&msg.kind==='drawn'){
      ready=true;release();city.classList.remove('poster');
      canvas.dataset.mode=worker?'worker':'local';
    }
    if(pending){const next=pending;pending=null;submit(next)}
  }
  function submit(msg){
    if(failed)return;
    if(msg.kind!=='pick'){
      if(busy){if(msg.kind==='view')pending=msg;return}
      busy=true;
    }
    if(worker)worker.postMessage(msg);
    else receive(local(msg));
  }
  try{
    if(typeof Worker==='function'&&canvas.transferControlToOffscreen&&typeof OffscreenCanvas==='function'){
      try{
        // Содержимое собрано из локального Three.js и того же рендера, что у запасного режима.
        const source=[spsThreeLibrary.toString(),'\nspsThreeLibrary();\n',districtRenderer.toString(),'\n(',districtThread.toString(),')();'];
        workerURL=URL.createObjectURL(new Blob(source,{type:'text/javascript'}));
        worker=new Worker(workerURL,{name:'SPS 3D'});
        worker.onmessage=e=>receive(e.data);
        worker.onerror=e=>problem(e.message);
        const screen=canvas.transferControlToOffscreen();
        busy=true;worker.postMessage({kind:'init',canvas:screen},[screen]);
        shown=clamp(Math.round((scrollY-top)/step),0,5);city.classList.add('poster');poster(shown);
        timer=setTimeout(()=>{if(!ready&&seen&&!document.hidden)problem('3D не запустилось')},10000);
      }catch(e){worker?.terminate();worker=null;release()}
    }
    if(!worker){
      spsThreeLibrary();local=districtRenderer(canvas);
      canvas.addEventListener('webglcontextlost',()=>problem('WebGL'),{once:true});
    }
    const pause=document.createElement('button');
    pause.type='button';pause.className='people-pause';pin.appendChild(pause);
    let paused=false,wait=0,frame=0,prev=0,slow=0;
    const dataSaver=!!navigator.connection?.saveData;
    // Когда пользователь занят диалогом, не обновляем людей под окном.
    const assistant=document.querySelector('.bot__win');
    if(assistant)new MutationObserver(()=>{halt();schedule()}).observe(assistant,{attributes:true,attributeFilter:['hidden']});
    function label(){
      pause.hidden=motion.matches||dataSaver||canvas.hidden;
      pause.setAttribute('aria-label',pause.title=paused?'Продолжить движения людей':'Приостановить движения людей');
      pause.classList.toggle('stopped',paused);
    }
    pause.onclick=()=>{paused=!paused;label();halt();schedule()};
    label();motion.addEventListener('change',label);
    function halt(){
      clearTimeout(wait);cancelAnimationFrame(frame);frame=wait=0;
      prev=0;
    }
    function canPlay(){
      return !paused&&!motion.matches&&!dataSaver&&seen&&!document.hidden&&!canvas.hidden&&(!assistant||assistant.hidden)&&
        scrollY<=point(4)+H*.1&&Math.abs(last-Math.round(last))<.16;
    }
    function wake(){wait=0;if(canPlay())frame=requestAnimationFrame(tick)}
    function tick(now){
      frame=0;
      if(!canPlay())return;
      const interval=mobile?1000/15:50;
      const dt=prev?now-prev:interval;
      if(dt>=interval-1){
        // Если устройство не успевает, удлиняем паузу между кадрами.
        slow=clamp(slow+(dt>interval*2.2?1:-.35),0,8);
        if(!busy)submit({kind:'pose',dt:Math.min(dt,100)*.001});
        prev=now;
      }
      const until=prev+(slow>=4?100:interval)-performance.now();
      wait=setTimeout(wake,Math.max(0,until-12));
    }
    function schedule(){
      if(!frame&&!wait&&canPlay())wait=setTimeout(wake,310);
    }
    function pickAt(e,click){
      if(!ready||last>.12||mobile||!click&&busy)return;
      const r=canvas.getBoundingClientRect();
      submit({kind:'pick',x:(e.clientX-r.x)/W,y:(e.clientY-r.y)/H,click});
    }
    canvas.addEventListener('pointermove',e=>pickAt(e,false));
    canvas.addEventListener('click',e=>pickAt(e,true));
    draw={resize(){},halt,schedule,render(u){
      if(!ready&&worker&&Math.round(u)!==Math.round(shown)){poster(Math.round(u));shown=u}
      if(hover>=0&&u>.12){canvas.title='';canvas.style.cursor='';hover=-1}
      submit({kind:'view',u,W,H,mobile,heroHeight,dock});
    }};
    last=-1;request();
  }catch(e){problem(e.message)}
  return api;
};
function districtRenderer(canvas){
    'use strict';
    let W,H,heroHeight,mobile,dock,last=-1,box2=null,actors=[];
    const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t;
    const smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
    const T=globalThis.THREE,pi=Math.PI,dirY=new T.Vector3(0,1,0),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
    const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'low-power',preserveDrawingBuffer:true});
    if(!renderer.capabilities.isWebGL2)throw Error('Требуется WebGL 2');
    const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,145);
    const rt=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),depthBuffer:true});
    const post=new T.Scene(),flatCam=new T.OrthographicCamera(-1,1,1,-1,0,2);
    const tint=new T.Color().setRGB(1,1,1);
    scene.background=tint;
    const un={tex:{value:rt.texture},zd:{value:rt.depthTexture},pix:{value:new T.Vector2()},zoom:{value:1},hot:{value:new T.Vector2(-2,-2)},focus:{value:0},ground:{value:1}};
    const postMat=new T.ShaderMaterial({uniforms:un,depthTest:false,depthWrite:false,
      vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:`
      varying vec2 v;
      uniform sampler2D tex,zd;
      uniform vec2 pix,hot;
      uniform float zoom,focus,ground;
      float dep(vec2 p){return textureLod(zd,p,0.).x*144.9;}
      void main(){
        vec3 c=texture2D(tex,v).rgb;
        // На пустом поле не нужны 14 дополнительных выборок глубины.
        float dist=length((v-hot)/pix)*zoom;
        if(min(c.r,min(c.g,c.b))>.998 && (focus==0.||dist>2.2)){
          gl_FragColor=vec4(c,1.);return;
        }
        float z=dep(v),ao=0.;
        // Смежные поверхности затемняются по разности глубины с двух сторон.
        float r=1.5;
        vec2 d=vec2(1.,0.);
        for(int i=0;i<7;i++){
          float a=(z-dep(v+d*pix*r))/(r*zoom), b=(z-dep(v-d*pix*r))/(r*zoom);
          float occ=a*inversesqrt(1.+a*a)+b*inversesqrt(1.+b*b);
          ao+=max(0.,occ-.045)*(1.-smoothstep(.77,2.5,max(abs(a),abs(b))*r*zoom));
          d=mat2(.36236,-.93204,.93204,.36236)*d;r*=1.252;
        }
        c*=1.-vec3(.019,.018,.019)*ao;
        vec2 a=pix*vec2(.73,.73),b=pix*vec2(-.73,.73);
        vec3 avg=(texture2D(tex,v+a).rgb+texture2D(tex,v-a).rgb+texture2D(tex,v+b).rgb+texture2D(tex,v-b).rgb)*.25;
        float edge=smoothstep(.015,.12,length(avg-c));
        c=mix(c,avg,.09+.43*edge);
        float onFloor=1.-smoothstep(.155,.37,abs(z-(69.9+(v.y-.5)*ground)));
        c+=onFloor*vec3(-.08,.068,-.122)*(exp(-dist*dist*1.6)*.45+exp(-dist*dist*16.))*focus;
        gl_FragColor=vec4(c,1.);
      }`});
    const quad=new T.Mesh(new T.PlaneGeometry(2,2),postMat);quad.frustumCulled=false;post.add(quad);
    // Цвета рассчитаны в экранном пространстве, тени холоднее освещённых граней.
    const porcelain=new T.ShaderMaterial({vertexColors:true,
      vertexShader:`varying vec3 N,C;void main(){
        N=normalize(normalMatrix*normal);C=color;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec3 N,C;void main(){
        vec3 n=normalize(N);
        float key=dot(n,normalize(vec3(.58,.81,.12)));
        float hemi=dot(n,normalize(vec3(0.,.68,.73)));
        vec3 light=vec3(.66,.689,.689)+.081*hemi+.207*smoothstep(-.29,.86,key)*vec3(1.08,1.,.972);
        light+=.038*pow(max(dot(n,normalize(vec3(.48,.66,.65))),0.),22.);
        light+=.024*pow(1.-abs(n.z),3.);
        gl_FragColor=vec4(light*C,1.);
      }`});
    const shade=new T.ShaderMaterial({transparent:true,depthWrite:false,
      vertexShader:`varying vec2 xy;varying vec3 prm;void main(){xy=uv*2.-1.;prm=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 xy;varying vec3 prm;
      void main(){vec2 k=max(abs(xy)-prm.xy,vec2(0.))/max(1.-prm.xy,vec2(.0001));
      float a=1.-smoothstep(.0,1.,length(k));
      gl_FragColor=vec4(.181,.234,.216,prm.z*a*a);}`,vertexColors:true});
    const floor=new T.Mesh(new T.PlaneGeometry(480,480),new T.MeshBasicMaterial({color:tint}));
    floor.rotation.x=-pi/2;floor.position.y=-.012;scene.add(floor);
    const white=[1.01,1.004,.999],chalk=[.97,.976,.972],satin=[.875,.898,.895],inner=[.711,.781,.763],dim=[.56,.621,.6],leaf=[.286,.703,.248],light=[.69,.84,.66];
    function group(parent,x=0,y=0,z=0,yaw=0){
      let g=new T.Group();g.position.set(x,y,z);g.rotation.y=yaw;parent.add(g);return g;
    }
    const cubes=new Map(),sph=new T.SphereGeometry(1,14,10),tube=new T.CylinderGeometry(1,1,1,24),shadowPlanes=new Map();
    function rounded(w,h,d,r){
      r=Math.min(r,w*.49,h*.49,d*.49);
      const key=[w,h,d,r].join('/');
      if(cubes.has(key))return cubes.get(key);
      // Мелким рёбрам хватит одного скоса. Большие радиусы сохраняют круглую кромку.
      const parts=!r?1:r<=.04?3:5;
      const g=new T.BoxGeometry(w,h,d,parts,parts,parts);
      if(r){
        const p=g.attributes.position,no=g.attributes.normal;
        for(let i=0;i<p.count;i++){
          let v=V().fromBufferAttribute(p,i),half=[w/2,h/2,d/2],n=V();
          for(let j=0;j<3;j++){
            let s=v.getComponent(j),u=clamp((Math.abs(s)/half[j]-1/parts)/(1-1/parts));
            n.setComponent(j,Math.sign(s)*u);
            v.setComponent(j,Math.sign(s)*(half[j]-r));
          }
          n.normalize();v.addScaledVector(n,r);p.setXYZ(i,v.x,v.y,v.z);no.setXYZ(i,n.x,n.y,n.z);
        }
      }
      cubes.set(key,g);return g;
    }
    function mesh(g,geo,col,x,y,z,w=1,h=1,d=1,mat=porcelain){
      const a=new T.Mesh(geo,mat);a.position.set(x,y,z);a.scale.set(w,h,d);a.userData.rgb=col;g.add(a);return a;
    }
    function box(g,x,y,z,w,h,d,c=white,r=.035){return mesh(g,rounded(w,h,d,r),c,x,y,z)}
    function ball(g,x,y,z,u,v,s,c=white){return mesh(g,sph,c,x,y,z,u,v,s)}
    function cyl(g,x,y,z,r,h,c=white){return mesh(g,tube,c,x,y,z,r,h,r)}
    function rod(g,a,b,r,c=white){
      let v=V(...b).sub(V(...a)),p=V(...a).addScaledVector(v,.5);
      let ob=cyl(g,p.x,p.y,p.z,r,v.length(),c);ob.quaternion.setFromUnitVectors(dirY,v.normalize());return ob;
    }
    function shadow(g,x,z,w,d,opacity=.25,spread=.82,y=.004){
      const k=w+2*spread,l=d+2*spread;
      // Вне batch() Three.js подставляет белый цвет при отсутствии атрибута.
      // Даже отдельная тень стопы или площадки должна иметь свои параметры.
      const params=[w/k,d/l,opacity],key=params.join('/');
      let plane=shadowPlanes.get(key);
      if(!plane){
        plane=new T.PlaneGeometry(1,1);
        plane.setAttribute('color',new T.Float32BufferAttribute([...params,...params,...params,...params],3));
        shadowPlanes.set(key,plane);
      }
      let a=mesh(g,plane,params,x,y,z,k,l,1,shade);a.rotation.x=-pi/2;return a;
    }
    function base(g,w,d,h){
      shadow(g,0,0,w*.98,d*.98,.195,.64);
      shadow(g,-.13*h,.155*h,w*.85,d*.91,.139,1+h*.39);
      shadow(g,-.08*h,.14*h,w*.96,d*.97,.075,1+h*.52);
    }
    // Сборка неподвижных деталей в общие буферы внутри каждого квартала.
    function batch(root){
      root.updateWorldMatrix(true,true);
      let inv=root.matrixWorld.clone().invert(),parts={};
      root.traverse(o=>{if(!o.isMesh)return;let list=o.material===shade?'sh':'solid';(parts[list]??=[]).push(o)});
      for(let key of Object.keys(parts)){
        let arr=parts[key],num=0,ni=0;
        for(let o of arr){num+=o.geometry.attributes.position.count;ni+=o.geometry.index.count}
        let vert=new Float32Array(num*3),norm=new Float32Array(num*3),col=new Float32Array(num*3),idx=num<65535?new Uint16Array(ni):new Uint32Array(ni),uv=key==='sh'?new Float32Array(num*2):null;
        let off=0,id=0,v=V();
        for(let o of arr){
          const geo=o.geometry,m=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld),mn=new T.Matrix3().getNormalMatrix(m),p=geo.attributes.position;
          for(let j=0;j<p.count;j++){
            let k=(j+off)*3;
            v.fromBufferAttribute(p,j).applyMatrix4(m).toArray(vert,k);
            v.fromBufferAttribute(geo.attributes.normal,j).applyNormalMatrix(mn).toArray(norm,k);
            if(o.userData.rgb)col.set(o.userData.rgb,k);else{const old=geo.attributes.color.array;col[k]=old[j*3];col[k+1]=old[j*3+1];col[k+2]=old[j*3+2]}
          }
          if(uv&&geo.attributes.uv)uv.set(geo.attributes.uv.array,off*2);
          for(let j of geo.index.array)idx[id++]=j+off;
          off+=p.count;o.removeFromParent();
        }
        let g=new T.BufferGeometry();
        for(let [n,a,k] of [['position',vert,3],['normal',norm,3],['color',col,3],['uv',uv,2]])if(a)g.setAttribute(n,new T.BufferAttribute(a,k));
        g.setIndex(new T.BufferAttribute(idx,1));
        const ob=new T.Mesh(g,key==='sh'?shade:porcelain);root.add(ob);
      }
      for(let c of root.children.slice())if(!c.isMesh)c.removeFromParent();
      return root;
    }

    // Работники. Рост 1.79 м. Задан крой одежды поперечными сечениями,
    // плечи, локти, колени и кисти следуют позе, а не форме параллелепипеда.
    function loft(g,rows,c=white,n=20,shape){
      let a=[],index=[];
      for(let i=0;i<rows.length;i++){
        let [y,rx,rz,dx=0,dz=0]=rows[i];
        for(let j=0;j<n;j++){
          const t=j*2*pi/n;
          const x=dx+rx*Math.cos(t),z=dz+rz*Math.sin(t);
          if(shape)a.push(...shape(x,y,z));else a.push(x,y,z);
          if(i){
            let k=(i-1)*n+j,l=(i-1)*n+(j+1)%n;
            index.push(k,k+n,l,l,k+n,l+n);
          }
        }
      }
      for(let k=1;k<n-1;k++){let t=(rows.length-1)*n;index.push(0,k,k+1,t,t+k+1,t+k)}
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(a,3));geo.setIndex(index);geo.computeVertexNormals();
      return mesh(g,geo,c,0,0,0);
    }
    // Пятка, подъём и носок сделаны одним объёмом. Край подошвы повторяет низ верха.
    function shoe(foot,side,work,contact=true){
      const w=work?1.065:.987;
      const form=(row,c)=>loft(foot,row,c,24,(x,y,z)=>{
        const t=clamp((z+.079)/.272);
        const arch=Math.exp(-Math.pow((t-.37)*6,2));
        const toe=smooth(.735,1,t);
        return [w*x*(1-.114*arch+.092*t)-side*(.011*toe+.004*arch),
          y+.016*toe+.005*arch*(1-smooth(.022,.068,y)),z];
      });
      form([[.004,.048,.128,0,.054],[.007,.055,.135,0,.055],
        [.019,.056,.136,0,.055],[.025,.054,.134,0,.055]],dim);
      form([[.02,.053,.133,0,.055],[.029,.055,.133,0,.056],
        [.046,.055,.131,0,.054],[.060,.054,.119,0,.044],[.070,.053,.097,0,.025],
        [.093,.053,.079,0,.009],[.116,.054,.066,0,-.002],[.128,.051,.059,0,-.003]],work?satin:chalk);
      if(contact)shadow(foot,0,.045,.068,.168,.43,.109);
    }
    function segment(g,a,b,profile,c){
      const dir=V(...a).sub(V(...b)),len=dir.length();
      let piece=loft(g,profile.map(([u,r,d])=>[(1-u)*len,r,d||r]).reverse(),c,14);
      piece.position.set(...b);piece.quaternion.setFromUnitVectors(dirY,dir.normalize());return piece;
    }
    const hip=[[-.1,.082],[.06,.106,.114],[.36,.095,.109],[.78,.076,.08],[.88,.079],[1.06,.069]],
      shin=[[-.05,.07],[.15,.074],[.39,.075,.082],[.7,.061],[.87,.059],[.91,.064],[1,.06]],
      topArm=[[-.16,.032],[-.1,.069],[.04,.084],[.3,.079],[.77,.063],[1.05,.052]],
      sleeve=[[-.1,.051],[.12,.061],[.43,.054],[.82,.043],[.9,.047],[1,.044]];
    // Цикл задан в шагах. На опоре стопа остаётся в одной точке пола.
    const mod=(v,n)=>v-n*Math.floor(v/n);
    function pace(t,from,to){
      const r=.68,u=clamp(t-from,0,to-from),span=to-from;
      return (u<r?u*u/(2*r):u>span-r?span-r-(span-u)**2/(2*r):u-r*.5)/(span-r);
    }
    function dockPath(t){
      const u=mod(t,24);
      // Оставляем место для шага и поворота локтей у стоек конвейера.
      const reachX=1.25-.142*(smooth(2,3.22,u)-smooth(5.14,6.18,u)+smooth(13.32,14.5,u)-smooth(16.39,17.4,u));
      const x=reachX*(2*pace(u,5.3,11.45)-2*pace(u,16.55,22.54)-1);
      const yaw=pi*(smooth(2.05,5.3,u)-smooth(13.38,16.55,u)-.5);
      return {x,z:0,yaw,feet:yaw};
    }
    // Два прохода по залу с плавными разворотами. Рука и ручка следуют одному ориентиру.
    const lanes=new T.CatmullRomCurve3([[1.57,1.46],[0,1.46],[-1.57,1.46],[-2.43,1.15],[-2.764,.34],[-2.43,-.485],[-1.57,-.79],[0,-.79],[1.57,-.79],[2.43,-.485],[2.764,.34],[2.43,1.15]].map(([x,z])=>V(x,0,z)),true);
    const laneLength=lanes.getLength();
    function floorPath(size){
      return t=>{
        const f=t/32;
        const s=f-.011*Math.sin(4*pi*(f+.025));
        const p=lanes.getPointAt(mod(s,1)),q=lanes.getPointAt(mod(s+.85*size/laneLength,1));
        const dir=lanes.getTangentAt(mod(s,1)),wheels=lanes.getTangentAt(mod(s+.85*size/laneLength,1));
        const yaw=Math.atan2(q.x-p.x,q.z-p.z);
        return {x:p.x/size,z:p.z/size,yaw,feet:Math.atan2(dir.x,dir.z),steer:Math.atan2(wheels.x,wheels.z)-yaw};
      }
    }
    // Решаем положение двух костей между заданными концами. Колени сгибаются вперёд, локти вниз.
    function link(g,profile,color){
      const o=segment(g,[0,1,0],[0,0,0],profile,color);
      const d=V();
      return (a,b)=>{d.subVectors(a,b);o.position.copy(b);o.scale.y=d.length();o.quaternion.setFromUnitVectors(dirY,d.normalize())};
    }
    function limbChain(g,A,B,col,lenA,lenB){
      const upper=link(g,A,col),lower=link(g,B,col),middle=V(),axis=V();
      return (a,b,guide)=>{
        axis.subVectors(b,a);
        const d=Math.max(.001,axis.length());axis.multiplyScalar(1/d);
        const offset=(d*d+lenA*lenA-lenB*lenB)/(2*d);
        guide.addScaledVector(axis,-guide.dot(axis)).normalize();
        middle.copy(a).addScaledVector(axis,offset).addScaledVector(guide,Math.sqrt(Math.max(.00005,lenA*lenA-offset*offset)));
        upper(a,middle);lower(middle,b);
      };
    }
    function bootStep(root,side){
      const foot=group(root);
      shoe(foot,side,true,false);batch(foot);
      const contact=shadow(root,0,0,.064,.169,.46,.109),ankle=V();
      const leg=limbChain(root,hip,shin,inner,.431,.426);
      function land(p){return {x:p.x+side*.113*Math.cos(p.feet),z:p.z-side*.113*Math.sin(p.feet),a:p.feet+.092*side}}
      function place(t,path){
        const u=mod(t+(side===1?0:1),2);
        const l=land(path(t-u+.55)),r=land(path(t-u+2.55));
        const f=clamp((u-1.11)/.89),k=smooth(0,1,f);
        const stride=clamp(Math.hypot(r.x-l.x,r.z-l.z)/.68);
        const angle=l.a+Math.atan2(Math.sin(r.a-l.a),Math.cos(r.a-l.a))*k;
        const lift=Math.sin(pi*f)**1.35*(.057+.062*stride);
        const tip=(.38*smooth(.92,1.25,u)*(1-smooth(1.25,1.69,u))-.128*Math.sin(pi*smooth(1.57,2,u)))*stride;
        const x=mix(l.x,r.x,k),z=mix(l.z,r.z,k);
        foot.rotation.set(tip,angle,0,'YXZ');
        foot.position.set(x,lift+Math.max(tip*.159,-tip*.063),z);
        ankle.set(0,.114,0).applyQuaternion(foot.quaternion).add(foot.position);
        contact.position.set(x+.052*Math.sin(angle),.005,z+.052*Math.cos(angle));
        contact.rotation.set(-pi/2,angle,0,'YXZ');contact.visible=lift<.049;
        return ankle;
      }
      return {side,place,ankle,leg};
    }
    function handRig(root,side){
      const palm=group(root);ball(palm,0,0,0,.044,.067,.045,white);
      ball(palm,-.029*side,.023,.006,.022,.038,.021,white);batch(palm);
      const arms=limbChain(root,topArm,sleeve,satin,.302,.294);
      return (start,end,guide,yaw,grip)=>{
        arms(start,end,guide);palm.position.copy(end);palm.rotation.set(1.27*grip,yaw,0,'YXZ');
      }
    }
    function walkingRig(anchor,body,head,stage,offset){
      const clean=stage===3,root=group(scene);
      anchor.updateWorldMatrix(true,false);anchor.matrixWorld.decompose(root.position,root.quaternion,root.scale);
      const size=root.scale.x,path=clean?floorPath(size):dockPath;
      const truck=group(root),hands=[handRig(root,-1),handRig(root,1)],legs=[bootStep(root,-1),bootStep(root,1)];
      const pelvis=group(root);pelvis.add(body);
      batch(head);head.removeFromParent();batch(body);body.add(head);
      const weight=group(root);
      shadow(weight,0,.0,.236,.186,.202,.556);shadow(weight,-.12,.104,.233,.17,.144,.813);batch(weight);
      if(clean)scrubber(truck);else{
        box(truck,0,0,0,.448,.35,.38,[.85,.879,.857],.016);
        box(truck,0,.003,0,.071,.356,.386,white,.004);
        box(truck,-.134,.038,.194,.115,.074,.004,chalk,.001);
        batch(truck);
      }
      const alpha=(u,a,b,c,d)=>smooth(a,b,u)*(1-smooth(c,d,u));
      let clock=offset;
      function move(dt){
        clock=mod(clock+dt/(clean?.594:.532),clean?32:24);
        const u=clock,p=path(u),cs=Math.cos(p.yaw),sn=Math.sin(p.yaw);
        const local=(x,y,z)=>V(p.x+x*cs+z*sn,y,p.z-x*sn+z*cs);
        const reach=clean?1:alpha(u,.04,.92,12.31,13.24);
        const hold=clean?0:alpha(u,.92,1.95,11.38,12.31);
        const bend=clean?0:reach-hold;
        const sweep=clean?1:alpha(u,1.98,2.64,10.99,11.64)+alpha(u,13.29,13.86,22.31,22.84);
        const transfer=.027*Math.sin(u*pi)*sweep,step=Math.cos(u*pi*2);
        let waist=.892-.018*step*sweep-.099*bend;
        for(const leg of legs){
          const ankle=leg.place(u,path),hip=local(transfer+leg.side*.097,0,-.029);
          waist=Math.min(waist,ankle.y+Math.sqrt(Math.max(.38,.85**2-(hip.x-ankle.x)**2-(hip.z-ankle.z)**2))-.047);
        }
        for(const leg of legs){
          const base=local(transfer+leg.side*.097,waist+.047,-.029);
          leg.leg(base,leg.ankle,V(Math.sin(p.feet)+cs*leg.side*.106,0,Math.cos(p.feet)-sn*leg.side*.106));
        }
        pelvis.position.copy(local(transfer,0,0));pelvis.rotation.y=p.yaw;
        weight.position.set(p.x,.001,p.z);weight.rotation.y=p.yaw;
        body.position.set(0,waist,-.025);
        body.rotation.set((clean?.125:.046)+.36*bend,.043*Math.cos(pi*u)*sweep,-.54*transfer,'YXZ');
        head.rotation.x=clean?.115+.075*Math.sin(.87*u):-.035+.17*bend+.07*hold;
        const toward=path(u+.49).yaw-p.yaw;
        head.rotation.y=.48*Math.atan2(Math.sin(toward),Math.cos(toward))+.043*Math.sin(pi*u/4);
        body.updateMatrix();pelvis.updateMatrix();
        if(clean){
          truck.position.copy(local(0,0,.85));truck.rotation.y=p.yaw+p.steer;
          truck.userData.handle.rotation.y=-p.steer;
        }else{
          // На столах коробка едет по роликам. В руках она остаётся вертикальной.
          const loaded=u>=.92&&u<12.31;
          if(loaded){
            truck.position.copy(local(.55*transfer,.956+(.249+(waist-.892)*.48+.05*bend)*hold,.646-.253*hold));
            truck.rotation.y=p.yaw;
          }else{
            const leaving=u>=12.31&&u<17.25;
            const d=leaving?pace(u,13.16,16.83):1-pace(u<1?24+u:u,17.51,22.84);
            truck.position.set((leaving?1:-1)*1.896,.956,-2.716*d);
            truck.rotation.y=leaving?pi/2:-pi/2;truck.visible=d<.997;
          }
          if(loaded)truck.visible=true;
        }
        for(let i=0;i<2;i++){
          const s=2*i-1;
          const start=V(s*(clean?.172:.19),.472,0).applyMatrix4(body.matrix).applyMatrix4(pelvis.matrix);
          let goal;
          if(clean)goal=local(s*.19,1.036,.433);
          else{
            const grip=local(s*.231+.55*transfer,truck.position.y-.085,.646-.253*hold);
            const free=local(s*.248,waist-.066+.248*Math.sin(pi*reach),.062-s*.18*Math.cos(pi*u)*sweep);
            goal=free.lerp(grip,reach);
          }
          hands[i](start,goal,V(s*.32*cs-.73*sn,-1,-s*.32*sn-.73*cs),p.yaw,reach);
        }
      }
      move(0);
      // Область всех положений за цикл, включая груз, подошвы и тень щётки.
      people.push({stage,root,pose:clean?'push':'carry',move,bounds:clean?[-3.58,3.58,-1.62,2.22]:[-2.52,2.52,-3.05,.99]});
    }
    const people=[];
    // Ноги остаются на полу. Для покоя отдельно объединяем голову, корпус и руку с предметом.
    function actor(anchor,body,head,joint,pose,stage){
      const root=group(scene);
      anchor.updateWorldMatrix(true,false);
      anchor.matrixWorld.decompose(root.position,root.quaternion,root.scale);
      const turn=head.rotation.y,nod=head.rotation.x,lean=body.rotation.x,yaw=body.rotation.y;
      batch(head);head.removeFromParent();
      if(joint){batch(joint);joint.removeFromParent()}
      batch(body);body.add(head);if(joint)body.add(joint);
      root.add(body);
      const pad=stage===5?anchor.parent:null,startY=root.position.y;
      const index=people.length;
      // Короткий жест, пауза, возврат. Соседи отвечают с задержкой.
      const period=pose==='talk'?5.8:pose==='present'?6.2:pose==='read'?6.7:pose==='bag'?5.8:5.15+index%4*.49;
      const wait=pose==='bag'?1.62:pose==='push'?index%2*1.65:pose==='read'?.55:0;
      let elapsed=0;
      const move=dt=>{
        elapsed+=dt;
        const u=(Math.max(0,elapsed-wait)%period)/period;
        const bend=(a,b,c,d)=>smooth(a,b,u)*(1-smooth(c,d,u));
        const action=bend(.055,.207,.313,.505),look=bend(.035,.188,.396,.594);
        const second=bend(.595,.739,.782,.976);
        const breath=.5-.5*Math.cos(u*pi*2);
        head.rotation.x=nod+.096*bend(.226,.29,.309,.385)+.064*second;
        head.rotation.y=turn+.16*look-.09*second;
        body.rotation.y=yaw+.061*action-.036*second;
        body.rotation.x=lean+.017*breath;
        body.position.y=.898+.011*breath;
        if(pose==='talk'){
          joint.rotation.x=-.48*action-.217*second;
          joint.rotation.y=-.327*action+.174*second;
          body.rotation.y=yaw-.16*action;
          head.rotation.y=turn+.318*look;
        }else if(pose==='read'){
          joint.rotation.x=-.208*action-.047*second;
          head.rotation.x=nod-.079*action-.365*second;
          head.rotation.y=turn-.21*second;
        }else if(pose==='present'){
          joint.rotation.x=-.389*action+.19*second;
          joint.rotation.y=.245*action-.286*second;
          head.rotation.y=turn+.463*look-.269*second;
          body.rotation.y=yaw+.161*action;
        }else if(pose==='bag'){
          joint.rotation.x=-.138*look+.05*second;
          head.rotation.x=nod+.198*bend(.107,.19,.206,.298)+.118*bend(.304,.362,.373,.451);
          body.rotation.x=lean+.071*look;
        }else if(pose==='carry'){
          joint.rotation.x=-.165*action;
          head.rotation.x=nod+.221*look;
          body.rotation.y=yaw+.168*action;
        }else if(pose==='push'){
          // Ладони удерживают рукоять, пока сотрудник осматривает пол.
          body.rotation.x=lean;body.rotation.y=yaw;body.position.y=.898;
          head.rotation.x=nod+.243*action-.113*second;
          head.rotation.y=turn-.365*look+.327*second;
        }else head.rotation.y=turn+.364*look-.224*second;
      };
      people.push({stage,root,pose,move,pad,startY});
    }
    const persons=new Map();
    function man(parent,x,z,yaw,kind='staff',pose='idle',size=1,stage=null,walk=null){
      const anchor=group(parent,x,0,z,yaw);anchor.scale.setScalar(size);
      const name=kind+pose;
      if(stage===null&&persons.has(name)){anchor.add(persons.get(name).clone());return anchor}
      const g=group(anchor),worker=['crew','lift','clean'].includes(kind),woman=kind==='manager'||kind==='clean',step=pose==='stride'||pose==='carry'||pose==='push',pal=worker?satin:white;
      let lean=step?.09:.014;
      if(walk===null){
      shadow(g,0,.0,.32,.2,.244,.492);shadow(g,-.12,.12,.38,.22,.141,.84);
      for(let s of [-1,1]){
        let wide=pose==='talk'?.184:.14,
          fwd=step?.30*s:s>0?.115:-.085,ax=step?.098*s:wide*s;
        let knee=[.106*s,.535,step?.09+s*.137:.036+s*.03];
        let ankle=[ax,.113,fwd];
        segment(g,[.093*s,.962,-.035],knee,hip,inner);segment(g,knee,ankle,shin,inner);
        const foot=group(g,ax,0,fwd,s*(step?.072:.128));
        shoe(foot,s,worker);
      }
      }
      let body=group(g,0,.898,-.034);
      body.rotation.x=lean;body.rotation.y=pose==='present'?-.22:step?.12:0;
      const chest=woman?.904:1;
      let jacket=loft(body,[[-.047,.159,.11],[-.03,.186,.135],[.02,.195,.135],[.171,.166,.112],[.247,.174,.114],[.379,.203,.131,0,.008],[.443,.212,.128],[.514,.226,.099],[.54,.201,.088],[.572,.103,.079],[.586,.07,.074]],pal);
      jacket.scale.x=chest;
      cyl(body,0,.602,.004,.063,.146,satin);
      let head=group(body,0,.655,.019);head.rotation.x=pose==='read'?.31:pose==='push'?.12:-.04;
      head.rotation.y=pose==='talk'?-.37:pose==='stride'?.2:pose==='present'?.32:0;
      loft(head,[[-.023,.031,.042,0,.044],[.001,.059,.073,0,.024],[.043,.075,.087,0,.012],[.091,.085,.097],[.148,.085,.097],[.19,.066,.078],[.212,.029,.043],[.217,.008,.009]],white);
      for(let s of [-1,1])ball(head,s*.08,.083,0,.015,.028,.017,chalk);
      ball(head,0,.069,.097,.016,.023,.021,white);
      if(worker){
        let cap=kind==='clean'?chalk:white;
        cyl(head,0,.136,.025,.116,.021,cap).scale.z=.136;
        loft(head,[[.14,.109,.12],[.168,.104,.119],[.203,.094,.105],[.23,.065,.08],[.244,.032,.045]],cap);
        if(kind!=='clean')box(head,0,.234,0,.038,.029,.143,white,.012);
      }else{
        let hair=woman?inner:satin;
        ball(head,0,.153,-.022,.096,.085,.107,hair);
        ball(head,0,.079,-.063,.08,.091,.055,hair);
        if(woman){
          ball(head,0,.116,-.142,.067,.069,.068,satin);
          ball(head,-.017,.003,-.145,.058,.136,.046,inner).rotation.x=-.16;
        }else ball(head,-.014,.183,.039,.082,.047,.066,hair).rotation.z=.18;
      }
      cyl(body,0,.559,0,.095,.049,white);
      if(worker){
        // Жилет, отражающая лента и накладные карманы.
        for(let x of [-.105,.105]) {
          box(body,x,.374,.114,.031,.299,.013,white,.006).rotation.z=x*.55;
          box(body,x,.178,.106,.107,.083,.022,chalk,.01);
        }
        for(let Y of [.236,.262])box(body,0,Y,.127,.327,.013,.014,white,.006);
        box(body,.091,.392,.142,.075,.046,.009,leaf,.004);
      }else{
        for(let s of [-1,1]) {
          rod(body,[s*.079,.56,.081],[0,.35,.142],.018,satin);
          rod(body,[s*.124,.49,.106],[.01*s,.303,.133],.012,chalk);
        }
        box(body,.103,.405,.138,.064,.041,.012,leaf,.005);
      }
      if(walk!==null){walkingRig(anchor,body,head,stage,walk);return anchor}
      const paired=pose==='read'||pose==='carry';
      const hinge=paired?[0,.472,0]:pose==='talk'?[-.27,.228,.078]:pose==='present'?[.19*chest,.472,0]:pose==='bag'?[-.19*chest,.472,0]:null;
      const joint=hinge?group(body,...hinge):null;
      const moving=joint?group(joint,...hinge.map(v=>-v)):body;
      for(let s of [-1,1]){
        let shoulder=[s*.19*chest,.472,0], elbow=[s*.249*chest,.203,-.011],hand=[s*.244,-.062,.085];
        if(pose==='stride'){elbow=[s*.23,.20,-s*.14];hand=[s*.214,-.031,-s*.247+.063]}
        if(pose==='carry'){elbow=[s*.247,.218,.073];hand=[s*.195,.241,.337]}
        if(pose==='read'){elbow=[s*.23,.206,.069];hand=[s*.121,.303,.316]}
        if(pose==='push'){elbow=[s*.234,.263,.169];hand=[s*.19,.168,.412]}
        if(pose==='talk'&&s===-1){elbow=[-.27,.228,.078];hand=[-.224,.314,.33]}
        if(pose==='present'&&s===1){elbow=[.415,.449,.16];hand=[.565,.55,.36]}
        if(pose==='bag'&&s===-1){elbow=[-.24,.205,0];hand=[-.252,-.065,.021]}
        const hinged=paired||pose==='bag'&&s===-1||pose==='talk'&&s===-1||pose==='present'&&s===1;
        const limb=hinged?moving:body;
        segment(hinged&&pose==='talk'?body:limb,shoulder,elbow,topArm,pal);
        segment(limb,elbow,hand,sleeve,pal);
        const palm=ball(limb,...hand,.041,.076,.048,white);
        if(['carry','read','push'].includes(pose)||pose==='present'&&s===1)palm.rotation.x=1.24;
        ball(limb,hand[0]-.034*s,hand[1],hand[2]+.017,.016,.038,.019,white).rotation.x=.66;
      }
      if(pose==='bag'){
        box(moving,-.265,-.274,.022,.11,.271,.415,inner,.038);
        box(moving,-.265,-.107,.022,.034,.093,.147,satin,.014);
        box(moving,-.323,-.21,.022,.01,.037,.364,satin,.003);
      }
      if(pose==='carry'){box(moving,0,.332,.346,.373,.302,.326,satin,.016);box(moving,0,.339,.349,.066,.302,.326,white,.004)}
      if(pose==='read'){let tab=group(moving,0,.317,.307);tab.rotation.x=-.83;box(tab,0,0,0,.236,.32,.019,inner,.009);box(tab,0,0,-.013,.202,.28,.01,white,.004)}
      if(stage!==null){
        actor(anchor,body,head,joint,pose,stage);
        batch(g);return anchor;
      }
      batch(g);persons.set(name,g.clone());return anchor;
    }

    // Фасады собираются из плит перекрытий, простенков и углублённых проёмов.
    function office(g,x,z,w,d,floors,type=0,rot=.49){
      const a=group(g,x,0,z,rot),h=floors*.76+1.27;
      base(a,w,d,h);box(a,0,.096,0,w+.26,.192,d+.26,chalk,.084);
      box(a,0,.665,0,w-.48,1.10,d-.48,inner);
      for(let f of [-1,1])for(let j of [-1,1])box(a,f*(w/2-.19),.72,j*(d/2-.19),.29,1.17,.29,white,.042);
      for(let j=-2;j<=2;j++)box(a,.32*j,.682,d/2-.22,.043,.966,.09,white,.009);
      box(a,0,1.085,d/2+.17,1.72,.123,.87,white);
      for(let i=0;i<floors;i++){
        const k=1.207+.76*i;
        box(a,0,k+.35,0,w-.19,.747,d-.19,type===1?satin:inner,.055);
        box(a,0,k,0,w,.25,d,i===0?white:chalk,.046);
      }
      for(let s of [-1,1]){
        for(let side=0;side<2;side++){
          let l=side?d:w,od=side?w:d;
          const wall=group(a,0,0,0,side*pi/2);
          let n=type===1?4:type===2?3:5;
          for(let j=0;j<=n;j++){
            let col=type===1?.32:type===2?.12:.18;
            box(wall,(j/n-.5)*(l-col),1.18+.38*floors,s*(od/2-.10),col,.76*floors,.224,white,.024);
          }
          if(type===2)for(let j=0;j<n;j++)box(wall,((j+.5)/n-.5)*(l-.12),1.18+.38*floors,s*(od/2-.063),.045,.76*floors,.12,chalk,.012);
        }
      }
      box(a,0,h,0,w+.09,.211,d+.09,white,.056);
      box(a,0,h+.095,0,w-.29,.092,d-.29,satin,.037);
      for(let s of [-1,1]){
        box(a,0,h+.131,s*(d/2-.033),w,.18,.13,white,.031);
        box(a,s*(w/2-.033),h+.131,0,.13,.18,d,white,.031);
      }
      box(a,-.13*w,h+.29,-.14*d,w*.42,.33,d*.36,chalk,.045);
      for(let k=-1;k<=1;k++)box(a,k*.54,h+.22,.244*d,.404,.19,.38,white,.037);
      return a;
    }
    function hub(g,x,z){
      let a=group(g,x,0,z,.51);base(a,5.5,3.4,4);
      box(a,0,.12,0,5.92,.24,4.06,white,.087);
      box(a,0,.82,0,4.98,1.24,2.99,inner,.08);
      for(let s of [-1,1]){
        box(a,s*1.98,2.06,0,1.57,3.96,3.33,chalk,.12);
        for(let j=-1;j<=1;j++)box(a,s*1.98+j*.425,2,1.68,.245,3.77,.203,white,.04);
        box(a,s*1.98,4.08,0,1.27,.18,2.8,white,.05);
        for(let j=0;j<4;j++)box(a,s*2.77,1.69+j*.61,0,.08,.21,2.42,satin,.035);
        box(a,s*.361,.822,1.55,.065,1.269,.178,chalk,.018);
      }
      box(a,0,2.97,.05,2.64,3.024,3.586,white,.14);
      box(a,0,4.51,0,2.26,.13,3.06,chalk,.045);
      box(a,0,4.63,-.244,1.83,.21,1.884,white,.047);
      box(a,0,1.478,1.91,2.743,.186,1.043,white,.06);
      for(let i=0;i<3;i++){
        const radius=[.159,.235,.324][i];cyl(a,[-.67,-.149,.546][i],2.78+radius,1.89,radius,.131,leaf).rotation.x=pi/2;
      }
    }
    function depot(g,x,z,rot=.51,active=false){
      const a=group(g,x,0,z,rot);base(a,7.57,3.76,2.88);
      box(a,0,1.46,-.214,7.56,2.92,3.304,chalk,.065);
      box(a,0,2.513,1.608,7.56,.803,.536,white,.052);
      for(let i=-1;i<=1;i++){
        let t=i*2.37;
        box(a,t,1.05,1.469,2.016,2.061,.16,inner,.025);
        const shutter=group(a,t,1.955,1.652);
        for(let j=0;j<7;j++)box(shutter,0,-1.737+.265*j,0,1.965,.244,.107,satin,.009);
        if(active&&i!==0){
          box(a,t,.92,1.56,1.952,1.81,.032,dim,.011);
          shutter.scale.y=.186;
          box(a,t,1.62,1.57,1.916,.069,.036,satin,.01);
        }
        if(active&&i===0){
          box(a,t,.87,1.553,1.942,1.621,.035,dim,.02);
          // В глубине открытого дока видны груз, полки и порог.
          for(let level=0;level<2;level++){
            box(a,t+.321,.188+.427*level,1.581,1.075,.036,.019,inner,.008);
            for(let k=0;k<3;k++){
              const x=t-.03+k*.355,y=.384+.427*level;
              box(a,x,y,1.581,.317,.324,.017,k===level?[.676,.72,.707]:[.61,.683,.67],.007);
              box(a,x,y+.115,1.592,.042,.092,.008,inner,.003);
            }
          }
          box(a,t,.083,1.644,1.978,.09,.229,satin,.018);
          batch(shutter);animate(shutter,(obj,t)=>obj.scale.y=1-.607*smooth(1.58,1.99,t));
        }
        box(a,t,2.108,1.966,2.165,.158,.896,white,.05);
        for(let s of [-1,1])box(a,t+s*1.087,1.056,1.62,.198,2.11,.512,white,.034);
        for(let j=-2;j<=2;j++)box(a,t+j*.403,2.648,1.885,.295,.259,.044,satin,.012);
      }
      for(let i=-2;i<=2;i++){
        let t=i*1.51;
        for(let s of [-1,1]){let b=box(a,t+s*.371,3.134,0,.867,.174,4.04,white,.04);b.rotation.z=-s*.406}
        box(a,t,2.98,0,1.31,.27,3.744,white,.078);
      }
      for(let s of [-1,1])for(let i=0;i<9;i++)box(a,s*3.79,1.52,-1.75+i*.392,.141,2.75,.086,white,.022);
      return a;
    }
    function crate(g,x,z,n=2,scale=1,yaw=.5){
      let a=group(g,x,0,z,yaw);a.scale.setScalar(scale);
      base(a,1.66,1.12,.96);
      for(let i=-1;i<=1;i++)box(a,.702*i,.087,0,.17,.17,1.23,satin,.013);
      box(a,0,.174,0,1.68,.098,1.245,white,.016);
      for(let r=0;r<n;r++)for(let i=-1;i<=1;i++)for(let j of [-1,1]){
        let y=.461+.501*r;
        box(a,.544*i,y,.29*j,.514,.466,.55,chalk,.034);
        box(a,.544*i,y,.29*j,.078,.473,.557,satin,.007);
      }
    }
    function van(g,x,z,yaw=.5){
      const a=group(g,x,0,z,yaw);base(a,1.65,3.77,1.62);
      box(a,0,1.24,-.67,1.861,1.72,2.78,white,.094);
      box(a,0,.646,1.41,1.799,.737,1.493,white,.121);
      box(a,0,1.211,1.223,1.687,.869,1.091,white,.17);
      box(a,0,1.272,1.751,1.493,.497,.134,inner,.061).rotation.x=-.231;
      box(a,0,.408,2.161,1.655,.136,.107,satin);
      box(a,0,.74,2.157,.787,.212,.073,inner,.022);
      for(let j=-1;j<=1;j++)box(a,0,.736+j*.066,2.196,.73,.022,.022,satin,.006);
      box(a,0,.45,2.213,.344,.092,.024,white,.008);
      box(a,0,1.612,1.54,1.691,.078,.54,chalk,.033);
      for(let s of [-1,1]){
        box(a,s*.928,1.32,1.648,.241,.026,.032,dim,.009);
        box(a,s*1.036,1.308,1.64,.099,.26,.146,satin,.028);
        box(a,s*.861,1.255,1.581,.034,.404,.077,chalk,.009);
        box(a,s*.899,.836,.944,.023,.047,.181,inner,.012);
        for(let j of [-1,1])box(a,s*.932,1.266,-.682+j*1.285,.067,1.629,.073,chalk,.017);
        box(a,s*.933,.573,-.681,.046,.084,2.63,satin,.01);
        for(let j=0;j<3;j++)cyl(a,s*.942,1.21+.024*j,-1.02+.27*j,.069+j*.026,.03,inner).rotation.z=pi/2;
        box(a,s*.842,1.284,1.204,.037,.458,.696,inner,.016);
        box(a,s*.651,.779,2.142,.324,.128,.062,inner);
        for(let v of [-1.326,1.422]){
          cyl(a,s*.826,.341,v,.337,.245,dim).rotation.z=pi/2;
          cyl(a,s*.957,.341,v,.196,.054,satin).rotation.z=pi/2;
          cyl(a,s*.993,.341,v,.089,.045,chalk).rotation.z=pi/2;
        }
      }
      return a;
    }
    function sapling(g,x,z,h=1){
      const a=group(g,x,0,z);a.scale.setScalar(h);
      shadow(a,-.08,.09,.27,.23,.182,1.04);cyl(a,0,.428,0,.042,.85,inner);
      const phase=x*1.322+z;
      const seed=Math.abs(Math.floor(x*19+z*3));
      const foliage=[.865,.906,.862];
      for(let j=0;j<6;j++){
        const t=phase+j*2.4,b=.223+.056*Math.cos(phase+j),yy=.83+j*.102;
        rod(a,[0,.38+j*.06,0],[Math.cos(t)*b,yy,Math.sin(t)*b],.018,inner);
      }
      // Крона с неравномерным силуэтом и развилками над стволом.
      const crown=new T.SphereGeometry(1,24,18),pos=crown.attributes.position;
      for(let i=0;i<pos.count;i++){
        let px=pos.getX(i),py=pos.getY(i),pz=pos.getZ(i);
        let k=1+.089*Math.sin(px*7+phase+py*2)*Math.cos(pz*7+py*5)+.061*Math.sin(py*12+px*9+pz*4+phase)+.055*Math.sin(py*19+pz*21+px*14);
        pos.setXYZ(i,px*k,py*k,pz*k);
      }
      crown.computeVertexNormals();
      mesh(a,crown,foliage,0,1.158,0,.52,.57+.11*(seed%3),.528);
    }
    function grove(g,x,z,n,dx,dz){
      for(let j=0;j<n;j++)sapling(g,x+dx*j,z+dz*j,.82+.17*Math.sin(j*2.47))
    }
    function hall(parent){
      // Единая сетка порога, фасада и пола. План уходит под витраж.
      const a=group(parent,0,0,-3.86);
      base(a,8.67,3.18,3.13);
      box(a,0,1.41,-.075,8.67,2.82,3.08,chalk,.065);
      for(let s of [-1,1]){
        const wing=group(a,2.93*s,0,0);
        box(wing,0,1.39,1.507,2.72,2.66,.118,inner,.036);
        for(let i=-1;i<=1;i++)box(wing,i*.89,1.44,1.605,.069,2.65,.137,white,.017);
        box(wing,0,1.954,1.601,2.75,.065,.105,white,.012);
        box(wing,0,.156,1.594,2.83,.168,.146,chalk,.02);
        box(a,4.253*s,1.464,1.529,.213,2.804,.358,white,.035);
        box(a,s*1.472,1.296,1.526,.161,2.497,.416,white,.025);
        box(a,s*.691,1.163,1.534,1.358,2.249,.125,[.57,.669,.644],.035);
        for(let k of [-1,1])box(a,s*.691+k*.641,1.187,1.606,.058,2.173,.057,satin,.013);
        box(a,s*.167,1.048,1.661,.034,.489,.046,white,.01);
        box(a,s*.685,.189,1.622,1.329,.106,.045,satin,.014);
        box(a,s*.692,1.426,1.611,1.288,.052,.039,chalk,.009);
        for(let k=0;k<4;k++)box(a,s*4.327,1.401,-1.471+.951*k,.103,2.736,.119,white,.024);
      }
      box(a,0,2.828,0,8.976,.231,3.686,white,.079);
      box(a,0,2.957,0,8.525,.093,3.262,satin,.03);
      for(let s of [-1,1]){
        box(a,0,3.044,s*1.727,8.92,.218,.183,white,.038);
        box(a,4.379*s,3.044,0,.168,.218,3.43,white,.037);
      }
      for(let i=-2;i<=2;i++){
        box(a,1.518*i,3.049,-.105,1.166,.134,1.95,chalk,.038);
        box(a,1.518*i,3.148,-.105,.98,.103,1.799,white,.039);
      }
      box(a,0,2.386,2.014,4.302,.157,1.242,white,.052);
      box(a,0,2.26,1.891,3.68,.096,.697,satin,.02);
      box(parent,0,.089,-1.779,2.737,.025,.91,inner,.012);
      for(let i=-3;i<=3;i++)box(parent,0,.102,-1.764+i*.101,2.642,.007,.022,satin,.003);
      const deck=group(parent,0,0,.052);
      shadow(deck,0,0,8.818,4.901,.169,.759);
      box(deck,0,.0405,0,8.943,.081,5.018,[.97,.98,.976],.026);
    }
    function scrubber(truck){
      // Ведущие колёса и щётка поворачиваются по касательной. Рычаг остаётся в ладонях.
      const handle=group(truck);
      for(const s of [-1,1]){
        rod(handle,[s*.19,1.036,-.417],[s*.203,.517,-.085],.025,dim);
        rod(handle,[s*.19,1.036,-.417],[s*.265,1.036,-.417],.039,dim);
      }
      box(handle,0,1.036,-.417,.423,.053,.067,inner,.02);
      box(handle,0,1.057,-.378,.207,.068,.129,satin,.018).rotation.x=.194;
      box(handle,0,1.092,-.382,.125,.009,.05,dim,.004).rotation.x=.194;
      batch(handle);handle.removeFromParent();
      shadow(truck,0,.172,.492,.736,.231,.358);
      shadow(truck,0,.357,.392,.312,.315,.225);
      box(truck,0,.206,.128,.51,.132,.643,inner,.057);
      for(const s of [-1,1]){
        cyl(truck,s*.253,.134,-.028,.128,.088,dim).rotation.z=pi/2;
        cyl(truck,s*.302,.134,-.028,.079,.021,satin).rotation.z=pi/2;
        cyl(truck,s*.314,.134,-.028,.032,.013,white).rotation.z=pi/2;
      }
      cyl(truck,0,.058,.359,.334,.081,dim);
      cyl(truck,0,.112,.359,.353,.054,satin);
      cyl(truck,0,.176,.359,.325,.084,white);
      loft(truck,[[.222,.197,.204,0,.078],[.281,.252,.273,0,.09],[.443,.268,.284,0,.093],[.637,.237,.239,0,.057],[.708,.209,.196,0,.035]],chalk,24);
      box(truck,0,.698,.053,.439,.078,.419,satin,.038);
      box(truck,0,.762,.051,.458,.106,.439,white,.052);
      box(truck,0,.829,.048,.144,.035,.172,inner,.016);
      box(truck,0,.058,-.224,.657,.072,.091,inner,.031);
      for(const s of [-1,1]){
        box(truck,s*.254,.461,.094,.025,.115,.163,white,.01);
        box(truck,s*.271,.465,.093,.009,.037,.108,leaf,.004);
      }
      batch(truck);truck.add(handle);truck.userData.handle=handle;
    }
    function belt(g,s){
      const a=group(g,s*2.313,0,.136);
      shadow(a,0,0,.788,2.784,.182,.517);
      for(let k of [-1,1]){
        box(a,k*.388,.902,0,.069,.137,2.864,satin,.013);
        for(let v of [-1,1]){
          box(a,k*.324,.433,v*1.185,.068,.863,.079,inner,.01);
          box(a,k*.324,.061,v*1.185,.151,.11,.154,satin,.014);
        }
        box(a,k*.328,.325,0,.047,.053,2.522,inner,.009);
      }
      for(let i=-9;i<=9;i++)cyl(a,0,.894,i*.151,.059,.721,white).rotation.z=pi/2;
      box(a,0,.89,1.414,.79,.131,.073,chalk,.018);
      box(a,.265,.883,1.455,.116,.043,.012,leaf,.005);
    }
    function cart(g,x,z){
      let a=group(g,x,0,z,.474);shadow(a,0,0,.88,1.18,.262,.49);
      box(a,0,.18,0,.779,.09,1.19,satin,.025);
      for(let s of [-1,1])for(let t of [-1,1]){
        cyl(a,.284*s,.093,t*.467,.095,.072,dim).rotation.z=pi/2;
        cyl(a,.309*s,.574,t*.512,.027,.85,satin);
      }
      box(a,0,.934,0,.76,.156,1.162,white,.052);
      for(let i=-1;i<=1;i++){cyl(a,i*.19,1.14,-.32,.071,.281);cyl(a,i*.19,1.31,-.32,.039,.076,satin)}
      box(a,0,.427,.12,.61,.441,.646,chalk,.07);
    }
    function board(g,x,z){
      const a=group(g,x,0,z,.2);
      shadow(a,0,0,2.44,.28,.22,.818);
      for(let s of [-1,1]){
        cyl(a,s*.85,.92,0,.041,1.84,satin);box(a,s*.85,.048,0,.182,.091,.74,white);
      }
      box(a,0,1.384,0,2.58,1.584,.131,white,.06);
      box(a,0,1.383,.069,2.36,1.387,.031,chalk,.015);
      for(let i=0;i<6;i++){
        let h=[.33,.51,.424,.71,.83,1.06][i];
        const bar=group(a,-.87+.34*i,.823,.113);
        box(bar,0,h*.5,0,.197,h,.069,i===5?leaf:satin,.021);
        batch(bar);animate(bar,(obj,t)=>obj.scale.y=1.24*(.055+.945*smooth(3.531+i*.049,3.747+i*.049,t)));
      }
    }

    const spots=[[0,0],[-12,36],[13,51],[39,37],[56,10],[81,25]];
    const zones=[],toggles=[],actions=[];
    // Подвижные детали оставляем вне объединённой геометрии.
    function animate(node,update){
      scene.attach(node);actions.push(t=>update(node,t));
    }
    function zone(i,cb){
      const g=group(scene,spots[i][0],0,spots[i][1]);cb(g);batch(g);zones.push(g);
    }
    const entryX=-5.236,entryZ=11.42,entryAngle=.51;
    const finishPads=[[-2.35,2.535,.784],[-.32,1.862,.99],[1.934,1.173,1.215]];
    zone(0,g=>{
      office(g,-11.36,9.33,3.67,3.17,5,0);
      man(g,-9.10,14.127,1.008,'staff','talk',1.274,0);
      hub(g,entryX,entryZ);
      // Единая система координат для склада и двора. Край навеса на z=2.414.
      const yard=group(g,9.433,0,8.917,.51);
      depot(yard,0,0,0);
      grove(g,-15.76,8.626,3,.986,1.641);
      grove(g,2.456,11.205,3,1.11,-.65);
      crate(yard,-4.97,1.614,2,.92,-.01);crate(yard,-3.318,3.339,1,.84,-.01);
      man(g,-12.54,12.799,.71,'staff','bag',1.09);
      man(g,-7.526,14.981,-1.887,'manager','read',1.244,0);
      man(g,3.751,13.713,-.832,'crew','carry',1.24);
      man(yard,-1.083,3.458,.787,'lift','talk',1.12);
      man(yard,.159,4.604,-2.386,'crew','read',1.081);
      van(yard,4.104,4.491,-1.4);
      man(g,1.056,9.229,.704,'manager','bag',1.32);
      crate(yard,6.925,-.607,2,.78,-.01);
    });
    zone(1,g=>{
      office(g,.55,-3.292,4.768,3.33,4,2,.49);
      office(g,5.372,-6.319,3.236,3.282,6,1);
      office(g,-4.653,-6.105,3.15,3.2,6,0);
      grove(g,-3.673,-1.013,3,.713,1.25);
      grove(g,3.472,1.853,4,1.182,-.671);
      man(g,1.815,-.121,-.723,'staff','read',1.08);
      man(g,-.796,1.634,1.136,'staff','bag',1.422,1);
      man(g,.984,1.829,-1.258,'manager','talk',1.398,1);
      man(g,-4.827,.764,.806,'staff','stride',1.04);
    });
    zone(2,g=>{
      const dock=group(g,0,0,0,.205);
      depot(dock,0,-3.116,0,true);
      for(const s of [-1,1])belt(dock,s);
      crate(dock,-3.819,1.306,2,.81);crate(dock,-4.385,.078,1,.77);
      crate(dock,3.881,.173,2,.838);
      crate(dock,5.046,-1.628,1,.81);
      van(dock,5.617,2.958,-1.317);
      man(dock,0,1.292,0,'crew','carry',1.22,2,8.919);
      man(dock,-.797,-.027,.533,'lift','read',1.102,2);
    });
    const courtAngle=.258;
    zone(3,g=>{
      const court=group(g,0,0,0,courtAngle);
      hall(court);
      const floorLevel=group(court,0,.081,0);
      cart(floorLevel,3.779,-1.251);
      man(floorLevel,0,0,0,'clean','push',1.118,3,.81);
      man(floorLevel,0,0,0,'clean','push',1.069,3,15.47);
      grove(court,-5.307,-2.32,3,.044,1.594);
      grove(court,5.224,-2.16,2,.092,1.735);
    });
    // Швы лежат на одной плоскости. Сглаживание по ширине пикселя не даёт им мерцать вдали.
    const paving=group(zones[3],0,0,0,courtAngle);
    const joints=new T.Mesh(new T.PlaneGeometry(8.89,4.974),new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      vertexShader:`varying vec2 tile;void main(){
        tile=uv*vec2(10.,6.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader:`varying vec2 tile;void main(){
        vec2 w=max(fwidth(tile),vec2(.0001));
        vec2 dist=abs(fract(tile+.5)-.5);
        vec2 ink=1.-smoothstep(vec2(.0),w+.009,dist);
        ink*=min(vec2(1.),.022/w);
        gl_FragColor=vec4(.19,.29,.26,.23*max(ink.x,ink.y));
      }`
    }));
    joints.rotation.x=-pi/2;joints.position.set(0,.082,.052);paving.add(joints);
    zone(4,g=>{
      office(g,-1.994,-5.247,3.64,3.193,4,1);
      office(g,2.321,-6.21,3.579,3.256,5,2);
      grove(g,-4.824,-.508,3,.39,1.216);
      const podium=group(g,0,0,.605,.141);base(podium,6.3,4.31,.14);
      box(podium,0,.074,0,6.359,.148,4.271,chalk,.074);
      const session=group(podium,0,.148,0);
      let screen=group(session,.358,0,-1.28);screen.scale.setScalar(1.24);board(screen,0,0);
      man(session,-1.328,-.371,.394,'manager','present',1.335,4);
      man(session,-1.387,1.217,2.737,'staff','idle',1.205);
      man(session,.013,1.28,3.291,'manager','read',1.25,4);
      man(session,1.523,.911,-2.43,'staff','talk',1.325);
      grove(g,4.828,-2.396,4,.59,1.1);
    });
    zone(5,g=>{
      hub(g,.394,-3.184);
      grove(g,4.621,-2.824,4,.632,1.202);
      grove(g,-4.447,-.927,3,.653,1.171);
    });
    for(let i=0;i<3;i++){
      const [dx,dz,r]=finishPads[i];
      const pad=group(scene,spots[5][0]+dx,0,spots[5][1]+dz);
      shadow(pad,0,0,r,r,.24,r*.965);
      const top=group(pad);mesh(top,new T.CylinderGeometry(r,r,.49,64),i===2?leaf:white,0,-.245,0);
      man(top,0,.005,[.682,.14,-.439][i],['staff','manager','crew'][i],['bag','read','idle'][i],1.31,5);
      batch(top);toggles.push(top);
    }
    // Небольшие ориентиры помогают видеть расстояние во время перелёта.
    const landmarks=new Map();
    for(let [x,z,k] of [[8,23,1],[-26,15,0],[.25,26.832,2],[-24,38,1],[6,33,1],[1,47,1],[-2,37,0],[12,41,1],[26.92,55.3,0],[27,38,2],[34,49,1],[46,49.4,1],[38,25,0],[51,30,2],[49,22,1],[66,5,1],[72,11,0],[66,21,2],[84,14,0],[72,36,1]]){
      if(landmarks.has(k)){
        const copy=landmarks.get(k).clone();copy.position.set(x,0,z);scene.add(copy);continue;
      }
      const g=group(scene,x,0,z);
      if(k===0){office(g,0,0,2.89,2.941,2,2);grove(g,2.72,.68,3,.9,-.541)}
      if(k===1){crate(g,0,0,2,.85);crate(g,1.65,-.925,1,.8);man(g,3.206,1.28,-.941,'crew','carry')}
      if(k===2){van(g,0,0,-.735);man(g,3.047,.699,-1.744,'crew','read')}
      batch(g);landmarks.set(k,g);
    }
    // Начало под ступенью входа, конец под передним краем зелёной площадки.
    const door=depth=>[entryX+Math.sin(entryAngle)*depth,entryZ+Math.cos(entryAngle)*depth];
    const [fx,fz,fr]=finishPads[2],finishX=spots[5][0]+fx,finishZ=spots[5][1]+fz;
    const knots=[
      [door(1.68),door(2.66),[-3.984,17.183],[-9.91,19.1],[-17.93,20.842],[-21.432,24.612],[-21.438,31.82],[-19.31,36.944],[-15.862,38.42],[-12.052,38.974]],
      [[-12.052,38.974],[-9.167,39.798],[-5.74,42.272],[-1.35,43.403],[4.012,43.399],[6.784,46.429],[7.052,52.57],[9.09,55.306],[12.584,54.225]],
      [[12.584,54.225],[15.71,55.942],[19.43,57.91],[21.847,54.528],[26.56,45.3],[32.244,41.62],[35.587,41.643],[38.681,40.946]],
      [[38.681,40.946],[41.343,41.927],[44.367,42.324],[47.962,39.125],[48.601,34.376],[46.35,26.112],[47.358,17.389],[51.617,14.76],[56.074,13.683]],
      [[56.074,13.683],[61.408,13.637],[68.71,16.488],[73.096,23.956],[77.064,29.728],[81.445,29.306],[finishX-.16,finishZ+fr+.73],[finishX,finishZ+fr-.47]]
    ];
    // Единая кривая проходит через остановки. Секции сохраняют свои тайминги
    // и число полигонов, но делят точки и касательные в местах стыков.
    const points=knots.flatMap((leg,k)=>leg.slice(k?1:0)).map(([x,z])=>V(x,.068,z));
    const path=new T.CatmullRomCurve3(points),lastPoint=points.length-1;
    const routes=[];
    let cursor=0,distance=0;
    for(const pairs of knots){
      const start=cursor,n=pairs.length-1;
      cursor+=n;
      const curve=new T.Curve();
      curve.getPoint=(t,out)=>path.getPoint((start+n*t)/lastPoint,out);
      curve.getTangent=(t,out)=>path.getTangent((start+n*t)/lastPoint,out);
      const length=curve.getLength();
      const paths=[];
      for(let j=0;j<3;j++){
        let geo=new T.TubeGeometry(curve,152,[.046,.096,.224][j],7,false);
        // Отсекаем хвост последнего сегмента ровно у светящейся точки.
        const uniform={value:0};
        const a=new T.Mesh(geo,new T.ShaderMaterial({
          uniforms:{end:uniform,tail:{value:-1},fade:{value:3.4/length},ink:{value:new T.Color().setRGB(...[[.255,.62,.224],[.313,.734,.268],[.55,.867,.443]][j])},alpha:{value:[1,.28,.097][j]}},
          vertexShader:'varying float progress;void main(){progress=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
          fragmentShader:'varying float progress;uniform float end,tail,alpha,fade;uniform vec3 ink;void main(){if(progress>end||progress<tail)discard;gl_FragColor=vec4(ink,alpha*smoothstep(tail,tail+fade,progress));}',
          transparent:true,depthWrite:!j}));
        a.renderOrder=j+1;scene.add(a);paths.push(a);
      }
      routes.push({curve,paths,length,distance});
      distance+=length;
    }
    const pulse=new T.Mesh(new T.SphereGeometry(.117,20,12),new T.MeshBasicMaterial({color:0xf3fff1}));scene.add(pulse);
    const dots=new T.InstancedMesh(new T.CylinderGeometry(1,1,.012,10),new T.MeshBasicMaterial({color:new T.Color().setRGB(.411,.737,.367),transparent:true,opacity:.52,depthWrite:false}),17*17);
    dots.frustumCulled=false;scene.add(dots);const mx=new T.Matrix4();
    function route(u){
      let cur=clamp(Math.ceil(u)-1,0,4),p=clamp((u-cur-.048)/.847);
      let t=smooth(0,1,p);
      // Хвост затухает на постоянном расстоянии, в том числе по обе стороны остановки.
      const active=routes[cur],tailAt=active.distance+t*active.length-13.4;
      routes.forEach(({paths,length,distance},i)=>paths.forEach(o=>{
        let fraction=i<cur?1:i===cur?t:0;o.visible=fraction>0&&i>=cur-1;
        o.material.uniforms.end.value=fraction;
        const tail=(tailAt-distance)/length;
        o.material.uniforms.tail.value=tail;
        if(tail>=1)o.visible=false;
        o.geometry.setDrawRange(0,Math.ceil(fraction*152)*42);
      }));
      let v=routes[cur].curve.getPointAt(t);
      pulse.position.copy(v);
      pulse.visible=u>.048&&u<4.895;
      pulse.scale.setScalar(1-smooth(4.79,4.87,u));
      const f=smooth(.08,.33,u)*(1-smooth(4.56,4.85,u));
      un.focus.value=f;
      let tip=v.clone().project(camera);un.hot.value.set(.5+.5*tip.x,.5+.5*tip.y);
      dots.visible=f>.01;
      if(dots.visible){
        let k=0;for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++){
          let x=Math.round(v.x/.293)*.293+i*.293,z=Math.round(v.z/.293)*.293+j*.293;
          let h=.059*clamp(1-Math.hypot(x-v.x,z-v.z)/2.26)*f;
          mx.makeScale(h,1,h);mx.setPosition(x,.024,z);dots.setMatrixAt(k++,mx);
        }dots.instanceMatrix.needsUpdate=true;
      }
      actions.forEach(fn=>fn(u));
      toggles.forEach((node,i)=>node.position.y=.026+smooth(4.46+i*.113,4.75+i*.113,u)*(.138+i*.149));
      for(const person of people)if(person.pad)person.root.position.y=person.startY+person.pad.position.y;
    }

    
    function resize(){
      // Во время движения размер буферов остаётся постоянным.
      const ratio=Math.max(.625,Math.min(mobile?1.65:1.45,2180/W,1370/H,Math.sqrt(2200000/(W*H))));
      const w=Math.ceil(W*ratio),h=Math.ceil(H*ratio);
      if(rt.width===w&&rt.height===h)return;
      renderer.setSize(w,h,false);rt.setSize(w,h);un.pix.value.set(1/w,1/h);
    }
    const angles=[.68,.505,.57,.682,.435,.552],rotations=[0,.21,-.15,.06,-.14,.06];

    function render(u){
      const i=clamp(Math.floor(u),0,4),a=smooth(.012,.988,u-i);
      const span=mobile?Math.max(8.45,W/65,W*7.51/Math.max(135,H-dock)):Math.max(21.64,W/85,W*6.72/(H-160));
      const heroWidth=mobile?Math.min(32,Math.max(24,W/19)):Math.max(37,Math.min(48,39.8*W/H/2.09));
      const elev=mix(angles[i],angles[i+1],a)+(i===0?.522:.216)*Math.sin(pi*a);
      const width=mix(i===0?heroWidth:span,span,a)*(1+(i===0?.067:.51)*Math.sin(pi*a));
      const height=H/W*width;
      const theta=mix(rotations[i],rotations[i+1],a)+Math.sin(pi*a)*.125;
      camera.left=-width/2;camera.right=width/2;camera.top=height/2;camera.bottom=-height/2;camera.updateProjectionMatrix();
      let v=V(...[spots[i][0],0,spots[i][1]]).lerp(V(spots[i+1][0],0,spots[i+1][1]),a);
      const phase=smooth(.08,i===0?.909:.81,u-i);
      const travel=smooth(.03,.41,phase)*(1-smooth(.57,.965,phase));
      v.lerp(routes[i].curve.getPointAt(smooth(0,1,clamp((u-i-.048)/.847))),travel);
      const factor=(i===0?a:1)*(1-travel*.81);
      const s=mobile?.50:.697;
      const right=(s-.5)*width*factor;
      const clearH=mobile?Math.max(135,H-dock):H-142;
      const center=mobile?clamp((clearH-4.08*W/span)/H,.07,.32):clamp((clearH-4.08*W/span)/H,.336,.447);
      const front=((.5-center)*height-1.088)/Math.sin(elev);
      const startZ=mobile?12-(clamp((heroHeight+93)/H,.55,.84)-.5)*height/Math.sin(elev)-2.77:
        10.5-((heroHeight+Math.max(113,H*.193)+10)/H-.5)*height/Math.sin(elev)-3.9;
      const shift=i===0?mix(startZ,front,a):front;
      const aim=v.add(V(-Math.cos(theta)*right+Math.sin(theta)*shift,0,Math.sin(theta)*right+Math.cos(theta)*shift));
      const normal=V(Math.sin(theta)*Math.cos(elev),Math.sin(elev),Math.cos(theta)*Math.cos(elev));
      camera.position.copy(aim).addScaledVector(normal,70);camera.lookAt(aim);camera.updateMatrixWorld();
      un.zoom.value=width/rt.width;
      un.ground.value=height/Math.tan(elev);
      route(u);
      renderer.setRenderTarget(rt);renderer.render(scene,camera);renderer.setRenderTarget(null);renderer.render(post,flatCam);

    }
    // Камера стоит. Сохраняем фон под фигурами один раз и обновляем только их участок.
    const tile=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1)});
    const restore=new T.Mesh(quad.geometry,new T.ShaderMaterial({
      depthWrite:true,depthTest:true,depthFunc:T.AlwaysDepth,
      uniforms:{base:{value:tile.texture},depth:{value:tile.depthTexture}},
      vertexShader:postMat.vertexShader,
      fragmentShader:`varying vec2 v;uniform sampler2D base,depth;
        void main(){gl_FragColor=texture2D(base,v);gl_FragDepth=texture2D(depth,v).x;}`
    }));
    restore.frustumCulled=false;
    function cache(){
      const k=Math.round(last);
      const a=rt.width,b=rt.height;
      let x0=a,x1=0,y0=b,y1=0;
      actors=[];
      for(const p of people){
        if(p.stage!==k)continue;
        if(p.bounds){
          const [left,right,back,front]=p.bounds;
          for(const X of [left,right])for(const Y of [0,1.89])for(const Z of [back,front]){
            const v=p.root.localToWorld(V(X/p.root.scale.x,Y,Z/p.root.scale.x)).project(camera);
            const x=(v.x+1)*a/2,y=(v.y+1)*b/2;
            x0=Math.min(x0,Math.floor(x-20));x1=Math.max(x1,Math.ceil(x+20));
            y0=Math.min(y0,Math.floor(y-20));y1=Math.max(y1,Math.ceil(y+20));
          }
          actors.push(p);continue;
        }
        const v=p.root.localToWorld(V(0,1.13,0)).project(camera);
        const x=(v.x+1)*a*.5,y=(v.y+1)*b*.5;
        const scale=p.root.scale.x/un.zoom.value;
        const rx=Math.ceil(scale*(p.pose==='present'?.90:.73))+20;
        const ry=Math.ceil(scale*.904)+20;
        if(x+rx<0||y+ry<0||x-rx>a||y-ry>b)continue;
        actors.push(p);
        x0=Math.min(x0,Math.floor(x-rx));x1=Math.max(x1,Math.ceil(x+rx));
        y0=Math.min(y0,Math.floor(y-ry));y1=Math.max(y1,Math.ceil(y+ry));
      }
      if(!actors.length)return;
      x0=Math.max(0,x0);y0=Math.max(0,y0);
      box2=new T.Vector4(x0,y0,Math.min(x1,a)-x0,Math.min(y1,b)-y0);
      tile.setSize(box2.z,box2.w);
      tile.viewport.set(-x0,-y0,a,b);
      for(const p of actors)p.root.visible=false;
      renderer.setRenderTarget(tile);renderer.render(scene,camera);
      for(const p of actors)p.root.visible=true;
      renderer.setRenderTarget(null);
    }
    function paint(dt){
      for(const p of actors)p.move(dt);
      renderer.autoClear=false;
      rt.scissorTest=true;rt.scissor.copy(box2);rt.viewport.copy(box2);
      renderer.setRenderTarget(rt);renderer.render(restore,flatCam);
      rt.viewport.set(0,0,rt.width,rt.height);renderer.setRenderTarget(rt);
      for(const p of actors)renderer.render(p.root,camera);
      rt.scissorTest=false;
      renderer.setRenderTarget(null);
      renderer.setScissor(box2);renderer.setScissorTest(true);
      renderer.render(post,flatCam);
      renderer.setScissorTest(false);renderer.autoClear=true;
    }
    // Выбор здания с первого экрана. Те же разделы доступны с клавиатуры через навигацию.
    const ray=new T.Raycaster(),homeNodes=[[-11.36,9.33,3.32,0],[10.32,9.83,5,1],[-5.236,11.42,3.39,4],[-7.87,14.51,1.37,3]];
    function pick(x,y){
      ray.setFromCamera(new T.Vector2(2*x-1,1-2*y),camera);
      let hit=ray.intersectObject(zones[0].children.find(o=>o.material===porcelain),false)[0];
      if(!hit)return -1;
      let match=homeNodes.find(([X,Z,R])=>Math.hypot(hit.point.x-X,hit.point.z-Z)<R);
      return match?match[3]:-1;
    }
    // До прокрутки даём видеокарте материалы линии, точки и повторяющиеся объекты.
    // Мишень размером в один пиксель не видна на странице.
    function prepare(){
      renderer.setRenderTarget(tile);
      for(const node of [...routes[0].paths,...routes[1].paths,pulse,dots,...landmarks.values(),zones[1],...people.filter(p=>p.stage===1).map(p=>p.root)]){
        const culled=[];
        node.traverse(o=>{if(o.isMesh&&o.frustumCulled){culled.push(o);o.frustumCulled=false}});
        renderer.render(node,camera);
        for(const o of culled)o.frustumCulled=true;
      }
      renderer.setRenderTarget(null);
    }
    prepare();
    return function handle(msg){
      if(msg.kind==='pick')return {kind:'hit',k:pick(msg.x,msg.y),click:msg.click};
      if(msg.kind==='pose'){
        if(!box2)cache();
        if(box2)paint(msg.dt);
      }else{
        ({W,H,mobile,heroHeight,dock}=msg);box2=null;last=msg.u;
        resize();render(last);
      }
      return {kind:'drawn',u:last};
    };
}
function districtThread(){
  let handle;
  self.onmessage=({data})=>{
    try{
      if(data.kind==='init'){
        data.canvas.addEventListener('webglcontextlost',()=>postMessage({kind:'lost'}));
        handle=districtRenderer(data.canvas);postMessage({kind:'initialized'});
      }else postMessage(handle(data));
    }catch(error){postMessage({kind:'lost',reason:error.message})}
  };
}
