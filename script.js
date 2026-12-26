(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const body = document.body;
  const gate = $('#gate');
  const gift = $('#giftContent');
  const welcome = $('#welcomeScreen');
  const password = $('#passwordScreen');
  const status = $('#passwordStatus');
  const dots = $('#passwordDots');
  const mina = $('#mina');
  const pause = $('#pauseAnimations');
  // Only the gift's own Pause button puts the scenes to sleep.
  const still = () => body.classList.contains('paused');
  const clamp = n => Math.min(1, Math.max(0, n));
  const smooth = n => clamp(n) ** 2 * (3 - 2 * clamp(n));
  const tau = 2 * Math.PI;
  const ease = 'cubic-bezier(.2,0,0,1)';
  function randomizer(seed) {
    return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  }
  function animate(node, frames, duration = 320) {
    if (still()) return;
    node.getAnimations().filter(a => a.id === 'detail').forEach(a => a.cancel());
    node.animate(frames, {duration, easing:ease, id:'detail'});
  }
  function burst(host, type) {
    host.querySelector('.' + type)?.remove();
    const node = type === 'kiss' ? document.createElementNS('http://www.w3.org/2000/svg','svg') : document.createElement('i');
    if (type === 'kiss') node.innerHTML = '<use href="#heart"/>';
    node.setAttribute('class', type);
    node.setAttribute('aria-hidden','true');
    host.append(node);
    setTimeout(() => node.remove(), 1050);
  }
  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  function grain() {
    const paper = canvas(200,200);
    const ctx = paper.getContext('2d');
    const data = ctx.createImageData(200,200);
    const rng = randomizer(25);
    for (let i=0; i<data.data.length; i+=4) {
      data.data.fill(rng()*255,i,i+3);
      data.data[i+3] = 255;
    }
    ctx.putImageData(data,0,0);
    body.style.setProperty('--grain', 'url(' + paper.toDataURL() + ')');
  }
  grain();

  // Print a peony in type once, then move only its light and position in CSS.
  async function botanicalType() {
    const flower=new Image();
    flower.src='assets/flowers/pink.png';
    const width=55, height=36;
    const sample=canvas(width,height).getContext('2d');
    const stamp=canvas(width*14,height*21);
    const ink=stamp.getContext('2d');
    ink.font='bold 21px monospace';
    ink.textBaseline='top';
    const tones=' .:;+ioO&%@';
    const random=randomizer(1212);
    let pixels;
    try {
      await flower.decode();
      sample.drawImage(flower,0,0,width,height);
      pixels=sample.getImageData(0,0,width,height).data;
    } catch { /* Local file mode can restrict pixel sampling. Keep the stars. */ }
    for (let i=0;i<width*height;i++) {
      const x=(i%width)*14, y=Math.floor(i/width)*21;
      if (!pixels || pixels[4*i+3]<110) {
        if (random()<.067) ink.fillText(random()<.2?'+':'.',x,y);
        continue;
      }
      const tone=1-pixels[4*i+1]/255;
      ink.globalAlpha=.52+tone*.48;
      ink.fillText(tones[1+Math.floor(tone*9)],x,y);
    }
    body.style.setProperty('--type-flower','url('+stamp.toDataURL()+')');
    for (const section of [gate,...all('main>section')]) {
      for (const side of ['left','right']) {
        const type=document.createElement('div');
        type.className='type-bloom '+side;
        type.setAttribute('aria-hidden','true');
        section.prepend(type);
      }
    }
  }
  botanicalType();

  // Keep an original PNG fallback for each small print.
  const descriptions = [
    'Six silly photo booth poses', 'Our matching yellow shirts', 'A mirror selfie in our raincoats',
    'Looking down at the camera with Mina', 'Our graduation selfie', 'Green lights on a night out',
    'Leaning on each other in the car', 'Our striped-shirt photo strip', 'Mina peeking over the apples',
    'Shay smiling in her glasses', 'Graduation under the umbrella', 'Our glowing handprints',
    'Our blue photo booth strips'
  ];
  function print(n, decorative=false) {
    const img = new Image();
    img.alt = decorative ? '' : descriptions[n-1];
    img.dataset.n = n;
    img.onerror = () => { img.onerror=null; img.src='assets/photos/img'+n+'.png'; };
    img.src = 'assets/prints/'+n+'.webp';
    return img;
  }

  // Only one ambient canvas is active. Cache the light falloff, then stamp
  // individual stars and petals rather than creating gradients every frame.
  function light(rgb) {
    const sprite = canvas(96,96);
    const ctx = sprite.getContext('2d');
    const halo = ctx.createRadialGradient(48,48,0,48,48,48);
    for (const [pos,a] of [[0,1],[.063,.91],[.16,.33],[.42,.1],[1,0]]) {
      halo.addColorStop(pos,'rgba('+rgb+','+a+')');
    }
    ctx.fillStyle = halo;
    ctx.fillRect(0,0,96,96);
    return sprite;
  }
  const gold = light('255,212,132');
  const pink = light('255,175,176');
  const petal = new Image();
  petal.src='assets/flowers/petal.png';
  const rng = randomizer(525);
  const flecks = Array.from({length:235}, (_,i) => ({
    x:rng(), y:rng(), speed: .004+rng()*.014, phase:rng()*tau,
    size:rng(), kind:i%12
  }));
  function sparkle(ctx,x,y,r) {
    ctx.beginPath();
    ctx.moveTo(x,y-r);
    for (let i=0; i<4; i++) {
      const a=i*Math.PI/2;
      ctx.quadraticCurveTo(x,y,x+r*Math.cos(a),y+r*Math.sin(a));
    }
    ctx.fillStyle='#fff1be';
    ctx.fill();
  }
  function sky(c,t) {
    const scale = Math.min(devicePixelRatio,1.5);
    const w=c.clientWidth, h=c.clientHeight;
    if (!w || !h) return;
    if (c.width!==Math.round(w*scale) || c.height!==Math.round(h*scale)) {
      c.width=Math.round(w*scale); c.height=Math.round(h*scale);
    }
    const ctx=c.getContext('2d');
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.clearRect(0,0,w,h);
    const count = Math.min(235,Math.max(88,w*h/5300));
    for (let i=0;i<count;i++) {
      const f=flecks[i];
      const phase=f.phase+t*f.speed*80;
      const x=f.x*w+Math.cos(phase*.48)*16;
      const y=((f.y+t*f.speed)%1)*(h+64)-32;
      const quiet = Math.abs(x/w-.5)<.31 && Math.abs(y/h-.5)<.31;
      ctx.globalAlpha=(quiet?.2:.85)*(.75+.25*Math.sin(phase));
      const s=f.size;
      if (f.kind===0 && petal.naturalWidth) {
        const size=12+24*s;
        ctx.save();
        ctx.translate(x,y);
        ctx.rotate(phase*.76);
        ctx.scale(1,.7+.3*Math.sin(phase));
        ctx.drawImage(petal,-size/2,-size/4,size,size*.5);
        ctx.restore();
      } else if(f.kind<=3) {
        const size=15+s*47;
        ctx.drawImage(f.kind===3?pink:gold,x-size/2,y-size/2,size,size);
        if (f.kind===1) sparkle(ctx,x,y,4+s*7);
      } else {
        ctx.fillStyle=f.kind%2?'#ffe7ac':'#ffbdb5';
        ctx.beginPath();
        ctx.arc(x,y,.5+s*1.3,0,tau);
        ctx.fill();
      }
    }
    ctx.globalAlpha=1;
  }
  const tree = $('#lights');
  const garland = canvas(650,1110);
  const thread=garland.getContext('2d');
  const strands=[[250,311,395,296,355],[190,427,460,401,528],[135,600,516,532,716],[78,808,575,721,929]];
  const beads=[];
  thread.strokeStyle='rgba(243,198,104,.8)';
  thread.lineWidth=2;
  strands.forEach(([x,y,end,bottom,dip],n)=>{
    thread.beginPath();
    thread.moveTo(x,y);
    thread.quadraticCurveTo((x+end)/2,dip,end,bottom);
    thread.stroke();
    for(let step=0;step<10+n*5;step++) {
      const u=step/(10+n*5);
      beads.push([x+(end-x)*u,(1-u)**2*y+2*(1-u)*u*dip+u*u*bottom]);
    }
  });
  const bulbs = [[.52,.055,160],[.47,.16],[.58,.21],[.44,.25],[.51,.28],[.38,.38],
    [.61,.38],[.44,.43],[.67,.48],[.32,.46],[.48,.5],[.29,.55],[.6,.57],
    [.37,.6],[.52,.64],[.25,.68],[.72,.64],[.54,.72],[.16,.75],[.8,.75],
    [.53,.8,93],[.33,.79],[.65,.84],[.22,.88],[.37,.92],[.72,.91]];
  function treeLights(t) {
    const ctx=tree.getContext('2d');
    ctx.clearRect(0,0,650,1110);
    ctx.drawImage(garland,0,0);
    beads.forEach(([x,y],i)=>{
      ctx.globalAlpha=.72+.26*Math.cos(t*1.9+i);
      ctx.drawImage(gold,x-23,y-23,46,46);
      ctx.beginPath();
      ctx.arc(x,y,3.5,0,tau);
      ctx.fillStyle='#fff2ac';
      ctx.fill();
    });
    bulbs.forEach(([x,y,size=55],i)=>{
      ctx.globalAlpha=.64+.35*Math.sin(t*2.15+i*9.2);
      ctx.drawImage(gold,x*650-size/2,y*1110-size/2,size,size);
      if (i%4===0) sparkle(ctx,x*650,y*1110,11);
    });
    ctx.globalAlpha=1;
  }
  let scene=$('#petals'), loop, last=0, seconds=0, unlocking=false;
  function ambience(now) {
    loop=0;
    if (!scene || document.hidden || unlocking) return;
    if (!last || now-last>32) {
      if (last && !still()) seconds+=Math.min(70,now-last)/1000;
      last=now;
      if (scene===tree) treeLights(seconds);
      else sky(scene,seconds);
    }
    if (!still()) loop=requestAnimationFrame(ambience);
  }
  function refresh() {
    cancelAnimationFrame(loop);
    last=0;
    loop=requestAnimationFrame(ambience);
  }
  document.addEventListener('visibilitychange',refresh);
  window.addEventListener('resize',refresh);
  petal.onload=refresh;
  refresh();

  function switchPanel(next) {
    const previous=next===password?welcome:password;
    previous.inert=true;
    next.hidden=false;
    next.inert=true;
    next.classList.add('waiting');
    gate.classList.toggle('unlocking',next===password);
    void next.offsetWidth;
    next.classList.remove('waiting');
    next.inert=false;
    (next===password ? $('#passwordTitle') : $('#openGift')).focus({preventScroll:true});
    const exits = previous.getAnimations().map(animation => animation.finished);
    Promise.allSettled(exits).then(() => {
      if (previous.inert) previous.hidden = true;
    });
  }
  $('#openGift').onclick=()=>switchPanel(password);
  const passcode='060525';
  let pin='', failedAttempts=0;
  function updateDots() {
    [...dots.children].forEach((dot,i)=>dot.classList.toggle('filled',i<pin.length));
    $('#progress').textContent=pin.length+' of 6 digits';
  }
  function type(value) {
    if (unlocking || password.hidden || password.inert) return;
    if (value==='back') { pin=''; switchPanel(welcome); }
    else if (value==='delete') pin=pin.slice(0,-1);
    else pin+=value;
    updateDots();
    const key=$('[data-key="'+value+'"]');
    key.classList.add('pressed');
    setTimeout(()=>key.classList.remove('pressed'),130);
    if (pin.length!==passcode.length) return;
    if (pin===passcode) {
      unlocking=true;
      status.textContent='';
      startBloom();
    } else {
      pin='';
      // Keep the hint visible as she retypes. Edits don't count as guesses.
      failedAttempts++;
      status.classList.toggle('code-hint',failedAttempts>=2);
      status.textContent=failedAttempts===1?'Hint: our anniversary':passcode;
      animate(dots,[0,-10,9,-6,5,0].map(x=>({transform:'translateX('+x+'px)'})),410);
      if (failedAttempts>=2) {
        animate(status,[
          {transform:'translateX(-4px) scale(.94)',opacity:.55},
          {transform:'translateX(4px) scale(1.09)',textShadow:'0 0 21px #ffd279'},
          {transform:'translateX(-2px) scale(1.03)'},
          {transform:'none',opacity:1}
        ],560);
      }
      setTimeout(updateDots,350);
    }
  }
  $('#keypad').onclick=e=>{
    const key=e.target.closest('button');
    if (key) type(key.dataset.key);
  };
  document.addEventListener('keydown',e=>{
    if (e.ctrlKey||e.altKey||e.metaKey||e.repeat||gate.hidden||password.inert||password.hidden) return;
    const value={Backspace:'delete',Delete:'delete',Escape:'back'}[e.key] || e.key;
    if (/^(\d|delete|back)$/.test(value)) { e.preventDefault(); type(value); }
  });
  document.addEventListener('paste',e=>{
    const code=e.clipboardData.getData('text').trim();
    if (/^\d{6}$/.test(code) && !password.hidden && !gate.hidden) {
      pin=''; [...code].forEach(type);
    }
  });

  // Bake the shadows once. The animated pass only rotates and draws bitmaps.
  const blooms=[];
  async function loadFlower(name) {
    const img = new Image();
    img.src='assets/flowers/'+name+'.png';
    try { await img.decode(); } catch {
      if (!img.naturalWidth) throw new Error('Missing bloom: '+name);
    }
    const sheet=canvas(384,384);
    const ctx=sheet.getContext('2d');
    ctx.shadowColor='rgba(52,3,16,.7)';
    ctx.shadowBlur=16;
    ctx.shadowOffsetY=9;
    ctx.drawImage(img,30,28,324,324);
    blooms.push(sheet);
  }
  const flowersReady=Promise.any(['ivory','coral','blush','pink','crimson'].map(loadFlower)).catch(()=>null);
  const bloom=$('#bloom');
  const ctx=bloom.getContext('2d');
  const spread=1100, hold=500, parting=1100;
  let swarm=[], width, height, elapsed=0, lastFrame;
  function arrangeFlowers() {
    width=innerWidth; height=innerHeight;
    const dpr=Math.min(devicePixelRatio,1.65,Math.sqrt(1710000/(width*height)));
    bloom.width=Math.round(width*dpr);
    bloom.height=Math.round(height*dpr);
    const radius=Math.hypot(width,height)/2;
    const pitch=Math.max(Math.min(width,height)*.154,radius*.125);
    const rand=randomizer(52525);
    const goldenAngle=Math.PI*(3-Math.sqrt(5));
    swarm=[];
    for(let i=0; ; i++) {
      const angle=i*goldenAngle+.31;
      const distance=Math.sqrt(i+.15)*pitch*.56;
      if (distance>radius+pitch*.8) break;
      const dx=Math.cos(angle), dy=Math.sin(angle);
      const diameter=pitch*(2.08+rand()*.38);
      const edge=Math.min((width/2+diameter)/Math.abs(dx),(height/2+diameter)/Math.abs(dy));
      swarm.push({angle,distance,diameter,edge,rotation:rand()*tau,spin:rand()-.5,
        delay:.35*distance/(radius+pitch), image:blooms[Math.floor(rand()*blooms.length)]});
    }
    swarm.reverse();
  }
  function drawBloom(ms) {
    const scale=bloom.width/width;
    const expansion=clamp(ms/spread);
    const part=smooth((ms-spread-hold)/parting);
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,bloom.width,bloom.height);
    for (const b of swarm) {
      const grow=smooth((expansion-b.delay)/(1-b.delay));
      if (grow===0) continue;
      const angle=b.angle-3.8*(1-grow)+.12*part;
      const distance=b.distance*grow+Math.max(0,b.edge-b.distance)*part;
      const size=b.diameter*grow**.78;
      const x=width/2+distance*Math.cos(angle);
      const y=height/2+distance*Math.sin(angle);
      if (x < -size || x>width+size || y < -size || y>height+size) continue;
      const spin=b.rotation+2*(grow-1)+b.spin*part*1.6+.055*ms/(spread+hold+parting);
      const u=Math.cos(spin)*scale, v=Math.sin(spin)*scale;
      ctx.setTransform(u,v,-v,u,x*scale,y*scale);
      ctx.drawImage(b.image,-size/2,-size/2,size,size);
    }
  }
  function showGift() {
    if (!gift.hidden) return;
    gift.hidden=false;
    gate.hidden=true;
    body.classList.add('unlocked');
    window.scrollTo({top:0,behavior:'instant'});
  }
  function finishBloom() {
    if (!unlocking) return;
    unlocking=false;
    showGift();
    bloom.width=bloom.height=1;
    swarm=[];
    blooms.length=0;
    body.classList.remove('opening');
    gift.inert=false;
    $('#heroTitle').focus({preventScroll:true});
    if (onWeb) youtubeApi().catch(()=>{});
    observeGift();
  }
  function tick(time) {
    if (!unlocking) return;
    if (still()) return finishBloom();
    // Never skip the reveal after a background tab or a stalled first paint.
    const before=elapsed;
    elapsed+=lastFrame===undefined?16:Math.min(64,Math.max(0,time-lastFrame));
    lastFrame=time;
    if (innerWidth!==width || innerHeight!==height) arrangeFlowers();
    drawBloom(elapsed);
    // Swap only inside the opaque hold. Keep the stagger for the parting.
    if (before<spread && elapsed>=spread) showGift();
    if (before<spread+hold && elapsed>=spread+hold) $('#hero').classList.add('landing');
    if (elapsed<spread+hold+parting) requestAnimationFrame(tick);
    else finishBloom();
  }
  async function startBloom() {
    if (!unlocking || still()) return finishBloom();
    body.classList.add('opening');
    gate.inert=true;
    if (!blooms.length) await flowersReady;
    if (!unlocking) return;
    if (!blooms.length || still() || !ctx) return finishBloom();
    arrangeFlowers();
    requestAnimationFrame(tick);
  }

  // Hero prints and album share their order and alt text.
  const order=[11,1,2,7,4,8,3,6,9,13,10,12,5];
  const desktop=[
    [12,19,-11,21],[31,17,7,14],[49,17,-4,17],[68,17,-9,16],[86,20,10,19],
    [10,53,8,15],[89,52,-9,15],[14,82,-8,17],[29,83,7,15],[42,78,-9,13],
    [60,81,6,14],[74,82,-6,16],[89,82,11,16]
  ];
  const portrait=[
    [23,19,-10,40],null,[54,15,6,33],null,[80,30,10,33],null,
    [17,36,8,25],null,[18,72,-9,32],null,null,[49,76,6,36],[81,68,-9,30]
  ];
  const cards=order.map((n,index)=>{
    const card=document.createElement('button');
    card.className='polaroid';
    card.dataset.n=n;
    card.append(print(n));
    card.onclick=()=>{
      const raised=card.classList.contains('lift');
      all('.polaroid').forEach(c=>c.classList.remove('lift'));
      if (!raised) card.classList.add('lift');
    };
    $('#hero .polaroid-field').append(card);
    return card;
  });
  function positionCards() {
    const tall=innerWidth<=700 || innerWidth<innerHeight*1.02;
    let seq=0;
    cards.forEach((card,i)=>{
      const coords=(tall?portrait:desktop)[i];
      card.hidden=!coords;
      if (!coords) return;
      const [x,y,r,w]=coords;
      card.style.cssText='--x:'+x+'%;--y:'+y+'%;--w:'+w+'cqw;--r:'+r+'deg;--drop:'+(seq++*(tall?110:69))+'ms';
    });
  }
  positionCards();
  addEventListener('resize',positionCards);
  const papers=order.map(n=>{
    const paper=document.createElement('figure');
    paper.append(print(n));
    $('#prints').append(paper);
    return paper;
  });
  let current=0;
  function album(step) {
    current=(current+step+papers.length)%papers.length;
    papers.forEach((paper,i)=>{
      const distance=(i-current+19)%13-6;
      const away=Math.abs(distance);
      const side=Math.sign(distance);
      paper.setAttribute('aria-hidden',String(away!==0));
      paper.style.cssText='--alpha:'+(away>1?0:1)+';--dx:'+
        (side*(away>1?57:28))+'vw;--tilt:'+(side*10+(away?0:-1.5))+'deg;z-index:'+(4-away);
    });
    $('#count').textContent=String(current+1).padStart(2,'0')+' / '+papers.length;
  }
  album(0);
  all('[data-step]').forEach(b=>b.onclick=()=>album(Number(b.dataset.step)));
  $('.album').onkeydown=e=>{
    if (['ArrowLeft','ArrowRight'].includes(e.key)) album(e.key==='ArrowLeft'?-1:1);
  };
  let drag;
  $('#prints').onpointerdown=e=>{ drag=e.clientX; e.currentTarget.setPointerCapture(e.pointerId); };
  $('#prints').onpointerup=e=>{ if (Math.abs(e.clientX-drag)>35) album(Math.sign(drag-e.clientX)); };

  // Mirror the embedded player's events, including pauses made in its own UI.
  const songs=all('.song-card');
  const player=$('#songPlayer');
  const video=$('#video');
  const fallback=$('#youtubeFallback');
  const sleeveControl=$('.sleeve-control');
  sleeveControl.onclick=()=>choose(selected);
  let selected, controller, state='idle', attempt=0, deadline, api;
  const photos=songs.map(card=>{
    const photo=print(card.dataset.photo);
    photo.setAttribute('aria-hidden','true');
    $('#cover').append(photo);
    return photo;
  });
  function showPhoto(index) {
    photos.forEach((photo,i)=>{
      photo.classList.toggle('current',i===index);
      photo.setAttribute('aria-hidden',String(i!==index));
    });
  }
  showPhoto(0);
  const help=$('#playerHelp');
  let ready=false;
  const onWeb=/^https?:$/.test(location.protocol);
  function setState(next,message='') {
    clearTimeout(deadline);
    state=next;
    const active=['playing','loading','buffering'].includes(next);
    player.classList.toggle('playing',next==='playing');
    $('#playerState').textContent={
      playing:'Playing',paused:'Paused',ended:'Play again',loading:'Starting',buffering:'Buffering',
      blocked:'Tap play in the video',error:'Video unavailable'
    }[next];
    help.textContent=message;
    help.hidden=!message;
    for (const song of songs) {
      const button=song.querySelector('button');
      const playing=song===selected && active;
      const word=playing?'Pause':'Play';
      button.classList.toggle('active',playing);
      song.classList.toggle('selected',song===selected);
      button.querySelector('.play-label').textContent=word;
      button.setAttribute('aria-label',word+' '+song.querySelector('h3').textContent);
      if (song===selected) {
        sleeveControl.hidden=false;
        sleeveControl.classList.toggle('active',playing);
        sleeveControl.setAttribute('aria-label',button.getAttribute('aria-label'));
      }
    }
    if (next==='loading'||next==='buffering') {
      deadline=setTimeout(()=>{
        if (controller?.getPlayerState?.()===1) setState('playing');
        else if (ready) setState('blocked','If playback won’t start here, open the song on YouTube.');
        else fail('YouTube didn’t respond. Try again or use the link below.');
      },next==='loading'?6500:9000);
    }
  }

  // Warm only the player library. No video iframe exists until a Play press.
  function youtubeApi() {
    if (window.YT?.Player) return Promise.resolve(window.YT);
    if (!api) {
      api=new Promise((resolve,reject)=>{
        const tag=document.createElement('script');
        let timeout;
        function done() {
          clearTimeout(timeout);
          if (window.YT?.Player) return resolve(window.YT);
          tag.remove();
          api=null;
          reject(new Error('YouTube library unavailable'));
        }
        window.onYouTubeIframeAPIReady=done;
        tag.onerror=done;
        tag.async=true;
        tag.src='https://www.youtube.com/iframe_api';
        timeout=setTimeout(done,6000);
        document.head.append(tag);
      });
    }
    return api;
  }
  function discard() {
    attempt++;
    clearTimeout(deadline);
    ready=false;
    controller?.destroy?.();
    controller=null;
    video.replaceChildren();
    video.hidden=true;
  }
  function fail(reason) {
    discard();
    setState('error',reason);
  }
  function syncPlayer(code) {
    if (code===1) setState('playing');
    if (code===2) setState('paused');
    if (code===0) setState('ended');
    if (code===3 && state!=='buffering') setState('buffering');
  }
  function selectTrack(song) {
    const {video:id,start}=song.dataset;
    selected=song;
    $('#nowPlaying').textContent=song.querySelector('h3').textContent;
    showPhoto(songs.indexOf(song));
    animate($('.track-info'),[{opacity:.3,transform:'translateY(4px)'},{opacity:1,transform:'none'}]);
    fallback.href='https://www.youtube.com/watch?v='+id+'&t='+start+'s';
    fallback.hidden=false;
  }
  function choose(song) {
    const same=song===selected;
    if (same && ['loading','buffering','playing'].includes(state)) {
      if (ready) controller.pauseVideo();
      else discard();
      setState('paused');
      return;
    }
    const {video:id,start,end}=song.dataset;
    selectTrack(song);
    if (!onWeb) return fail('Open the site over HTTP or HTTPS to use the player, or listen on YouTube.');
    if (ready) {
      const resume=same && (state==='paused'||state==='blocked');
      setState('loading');
      if (resume) controller.playVideo();
      else {
        video.firstChild.title=$('#nowPlaying').textContent+' on YouTube';
        controller.loadVideoById({videoId:id,startSeconds:+start,endSeconds:+end});
      }
    } else {
      discard();
      setState('loading');
      mountPlayer(id,start,end);
    }
    if (innerWidth<=820 || innerHeight<=500) {
      player.scrollIntoView({block:'center',behavior:still()?'instant':'smooth'});
    }
  }
  function mountPlayer(id,start,end) {
    const token=attempt;
    const frame=document.createElement('iframe');
    frame.title=$('#nowPlaying').textContent+' on YouTube';
    frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.referrerPolicy='strict-origin-when-cross-origin';
    const params=new URLSearchParams({start,end,rel:0,playsinline:1,enablejsapi:1,autoplay:1,origin:location.origin});
    // Set src inside the click handler, even if the library is still downloading.
    frame.src='https://www.youtube-nocookie.com/embed/'+id+'?'+params;
    video.hidden=false;
    video.replaceChildren(frame);
    function attach(YT) {
      if (token!==attempt) return;
      controller=new YT.Player(frame,{host:'https://www.youtube-nocookie.com',events:{
        onReady({target}) {
          if (token!==attempt) return;
          ready=true;
          if (target.getPlayerState()===1) setState('playing');
          else if (state==='loading') target.playVideo();
        },
        onStateChange({data}) {
          if (token===attempt) syncPlayer(data);
        },
        onError({data}) {
          if (token!==attempt) return;
          fail([101,150].includes(data)?'This song can only play on YouTube.':
            'YouTube couldn’t play this song here. Try the link below.');
        },
        onAutoplayBlocked() {
          if (token===attempt) setState('blocked','Your browser needs another tap to start sound.');
        }
      }});
    }
    youtubeApi().then(attach).catch(()=>{
      if (token===attempt) fail('The YouTube player couldn’t load. Try again or open the song below.');
    });
  }
  songs.forEach(song=>song.querySelector('button').onclick=()=>choose(song));

  const envelope=$('#envelope');
  const page=$('#letterPage');
  let unsealTimer, textReady=false;
  const heartObserver=new IntersectionObserver(([entry])=>{
    if (!entry.isIntersecting||!textReady) return;
    if (!still()) entry.target.classList.add('pop');
    heartObserver.disconnect();
  },{rootMargin:'0px 0px -72px 0px',threshold:.65});
  function textSettled() {
    if (page.querySelector('.line')||!page.querySelector('.letter-final').dataset.read) return;
    textReady=true;
    heartObserver.observe($('#letterHeart'));
  }
  const lineObserver=new IntersectionObserver(entries=>{
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const p=entry.target;
      lineObserver.unobserve(p);
      p.dataset.read='true';
      if (still()) { textSettled(); continue; }
      // Group the browser's actual line breaks. Restore the plain text afterwards
      // so wrapping stays native when the window, font or reading size changes.
      const text=p.textContent;
      const lines=[];
      const range=document.createRange();
      let top;
      for (const word of text.matchAll(/\S+\s*/g)) {
        range.setStart(p.firstChild,word.index);
        range.setEnd(p.firstChild,word.index+1);
        const y=range.getBoundingClientRect().top;
        if (top===undefined||Math.abs(top-y)>4) {
          lines.push(document.createElement('span'));
          top=y;
        }
        lines.at(-1).textContent+=word[0];
      }
      const offset=page.classList.contains('unfold')?390+(p.classList.contains('letter-final')?420:0):0;
      lines.forEach((span,i)=>{
        span.className='line';
        span.style.setProperty('--line-delay',(offset+i*69)+'ms');
      });
      p.replaceChildren(...lines);
      setTimeout(()=>{p.textContent=text; textSettled()},offset+lines.length*69+560);
    }
  },{rootMargin:'0px 0px -45px'});
  function openNote() {
    clearTimeout(unsealTimer);
    const wasVisible=envelope.getBoundingClientRect();
    const inView=wasVisible.bottom>0 && wasVisible.top<innerHeight;
    envelope.hidden=true;
    envelope.classList.remove('breaking');
    page.hidden=false;
    if (!still()) {
      page.classList.add('unfold');
      setTimeout(()=>page.classList.remove('unfold'),970);
    }
    if (inView) {
      $('#letterTitle').focus({preventScroll:true});
      $('#letter').scrollIntoView({block:'start',behavior:still()?'instant':'smooth'});
    }
    all('.letter-paragraph').forEach(p=>lineObserver.observe(p));
  }
  envelope.onclick=()=>{
    if (envelope.classList.contains('breaking')) return;
    envelope.setAttribute('aria-expanded','true');
    if (still()) return openNote();
    envelope.classList.add('breaking');
    unsealTimer=setTimeout(openNote,1150);
  };

  const ornaments=all('.tree-heart');
  const anchors=[
    [52,21,'en'],[44,31,'tl'],[59,34,'es'],[37,42,'fr'],[52,45,'it'],[67,45,'pt'],
    [28,56,'de'],[44,58,'ja'],[60,57,'ko'],[76,59,'tr'],
    [23,74,'el'],[49,77,'sv'],[75,76,'zh']
  ];
  const message=$('#treeMessage');
  const words=message.querySelector('.wish-text');
  const languageLabel=words.querySelector('.message-language');
  const phraseText=words.querySelector('.message-phrase');
  message.addEventListener('animationend',event=>{
    if (event.animationName==='wish-light') message.classList.remove('changing');
  });
  function clearWishEffects() {
    message.classList.remove('changing');
    for (const el of all('#tree .departing,#tree .ripple,#tree .wish-burst')) el.remove();
  }
  function sprinkle(ornament) {
    const group=document.createElement('span');
    group.className='wish-burst';
    group.setAttribute('aria-hidden','true');
    const start=Math.random()*tau;
    for (let i=0;i<12;i++) {
      const angle=start+i*tau/12;
      const radius=53+Math.random()*34;
      const mote=i%2?document.createElement('i'):document.createElementNS('http://www.w3.org/2000/svg','svg');
      if (i%2===0) mote.innerHTML='<use href="#heart"/>';
      mote.style.setProperty('--x',Math.cos(angle)*radius+'px');
      mote.style.setProperty('--y',Math.sin(angle)*radius-9+'px');
      mote.style.setProperty('--size',(i%2?15:11)+Math.random()*6+'px');
      mote.style.setProperty('--tilt',(i%3===0?-23:25)+'deg');
      mote.style.setProperty('--lag',i%3*48+'ms');
      group.append(mote);
    }
    ornament.append(group);
    setTimeout(()=>group.remove(),1100);
  }
  function wish(ornament,react=true) {
    clearWishEffects();
    const moving=react && !still();
    if (moving) {
      // The old words leave on a separate layer. Only the new text is announced.
      const previous=words.cloneNode(true);
      previous.classList.add('departing');
      previous.removeAttribute('role');
      previous.setAttribute('aria-hidden','true');
      previous.onanimationend=()=>previous.remove();
      message.append(previous);
    }
    ornaments.forEach(o=>o.setAttribute('aria-pressed',String(o===ornament)));
    languageLabel.textContent=ornament.dataset.language;
    phraseText.textContent=ornament.dataset.phrase;
    phraseText.lang=anchors[ornaments.indexOf(ornament)][2];
    if (!react) return;
    $('.guide').classList.add('retired');
    const rail=document.querySelector('nav').getBoundingClientRect();
    const limit=rail.width>rail.height ? rail.top-17 : innerHeight-12;
    // Measuring the new phrase also commits the reset before a repeated tap.
    const rect=message.getBoundingClientRect();
    if (moving) {
      message.classList.add('changing');
      burst(ornament,'ripple');
      sprinkle(ornament);
    }
    if (rect.bottom>limit || rect.top<0) {
      window.scrollBy({top:rect.bottom>limit ? rect.bottom-limit : rect.top-12,
        behavior:moving?'smooth':'instant'});
    }
  }
  ornaments.forEach((o,i)=>{
    const [x,y]=anchors[i];
    o.style.left=x+'%';
    o.style.top=y+'%';
    o.onclick=()=>wish(o);
  });
  wish(ornaments[1],false);
  let blinkTimer;
  function blink() {
    if (still() || document.hidden || mina.inert) return;
    mina.classList.add('blink');
    clearTimeout(blinkTimer);
    blinkTimer=setTimeout(()=>mina.classList.remove('blink'),165);
  }
  setInterval(blink,5350);
  const tuxedo=$('#tuxedo');
  const sprite=tuxedo.querySelector('.mina-sprite');
  let walkFrame, walkLast, walkX, stride=0, direction=-1, rest=0, turning=false;
  let currentFrame=-1;
  let trackLength=0, catWidth=0;
  function fitWalk() {
    const fraction=trackLength>0?walkX/trackLength:.62;
    catWidth=tuxedo.offsetWidth;
    trackLength=Math.max(0,tuxedo.parentElement.clientWidth-catWidth);
    walkX=trackLength*clamp(fraction);
    tuxedo.style.transform='translateX('+walkX+'px)';
  }
  function faceInwards() {
    direction=walkX<trackLength/2?1:-1;
    sprite.style.setProperty('--facing',-direction);
    turning=false;
  }
  function walk(now) {
    if (still()||document.hidden||activeSection?.id!=='ending') return;
    const dt=walkLast===undefined?0:Math.min(65,now-walkLast);
    walkLast=now;
    let frame;
    if (rest>0) {
      rest-=dt;
      // Look up, blink, change direction with eyes closed, then set off again.
      if (turning && rest<405) faceInwards();
      frame=rest>315&&rest<495?13:12;
    } else {
      // Match the travel speed to the planted paw's displacement per cycle.
      const delta=dt/970;
      stride=(stride+delta)%1;
      walkX+=direction*delta*catWidth*36/96;
      if (walkX<=0||walkX>=trackLength) {
        walkX=Math.max(0,Math.min(trackLength,walkX));
        turning=true;
        rest=840;
      }
      frame=Math.floor(stride*12);
      tuxedo.style.transform='translateX('+walkX.toFixed(2)+'px)';
    }
    // Cels 0–11 walk, 12 looks up and 13 blinks. CSS reserves 14 for Pause.
    if (currentFrame!==frame) {
      sprite.style.setProperty('--frame',frame*100/14+'%');
      currentFrame=frame;
    }
    walkFrame=requestAnimationFrame(walk);
  }
  function updateWalk(){
    cancelAnimationFrame(walkFrame);
    if (activeSection?.id!=='ending'||document.hidden) return;
    fitWalk();
    walkLast=undefined;
    if (!still()) walkFrame=requestAnimationFrame(walk);
  }
  window.addEventListener('resize',updateWalk);
  document.addEventListener('visibilitychange',updateWalk);
  tuxedo.onpointerenter=()=>{if (!still()&&!turning) rest=700};
  for (const cat of [mina,tuxedo]) cat.onclick=()=>{
    if (cat===tuxedo && !still()) rest=980;
    burst(cat,'kiss');
    blink();
    animate(cat,[{translate:'0 0'},{translate:'0 -8px'},{translate:'0 0'}],470);
  };
  const links=all('nav a');
  let activeSection;
  function observeGift() {
    const observer=new IntersectionObserver(entries=>{
      for (const {target,isIntersecting} of entries) {
        if (!isIntersecting) continue;
        if (!still()) target.classList.add('enter');
        observer.unobserve(target);
      }
    },{threshold:.12});
    all('.reveal').forEach(el=>{
      const index=[...el.parentElement.children].indexOf(el);
      el.style.setProperty('--delay',Math.min(4,index)*100+'ms');
      observer.observe(el);
    });
    const sections=all('main>section');
    function update() {
      const middle=(innerHeight-(matchMedia('(max-width:820px), (max-height:500px)').matches?64:0))*.5;
      const visible=sections.find(el=>el.getBoundingClientRect().bottom>middle)||sections.at(-1);
      if (activeSection===visible) return;
      activeSection=visible;
      for (const link of links) {
        if (link.hash==='#'+visible.id) link.setAttribute('aria-current','location');
        else link.removeAttribute('aria-current');
      }
      const end=visible.id==='ending';
      mina.inert=end;
      mina.classList.toggle('rest',end);
      scene=end?$('#snow'):visible.id==='tree'?tree:null;
      updateWalk();
      refresh();
    }
    window.addEventListener('scroll',update,{passive:true});
    window.addEventListener('resize',update);
    update();
  }
  function motionChanged() {
    if (!still()) {
      if (turning) faceInwards();
      rest=0;
    }
    updateWalk();
    if (still()) {
      clearWishEffects();
      if (envelope.classList.contains('breaking')) openNote();
      document.getAnimations().filter(a=>a.id==='detail').forEach(a=>a.finish());
      all('.landing,.enter,.pop').forEach(el=>el.classList.remove('landing','enter','pop'));
      if (unlocking) finishBloom();
    }
    refresh();
  }
  pause.onclick=()=>{
    const paused=body.classList.toggle('paused');
    const label=paused?'Resume animations':'Pause animations';
    pause.setAttribute('aria-pressed',String(paused));
    pause.setAttribute('aria-label',label);
    pause.title=label;
    $('.pause-text').textContent=label;
    motionChanged();
  };
})();
