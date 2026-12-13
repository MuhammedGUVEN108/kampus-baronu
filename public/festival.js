// Tamamen yerel ses sentezi. Ses bağlamı ilk kullanıcı hareketinde açılır.
const Festival = (() => {
  const pref = (k, fallback) => Number(localStorage.getItem('yp_'+k) ?? fallback);
  const settings = { music:pref('music',0), fx:pref('fx',42), speed:pref('speed',1),
    time:'auto', weather:'auto', cinema:pref('cinema',1) };
  let ctx, music, fx, noise, beat=0;
  function tone(hz, duration, volume, dest, delay=0, type='sine', end=hz) {
    const t=ctx.currentTime+delay, osc=ctx.createOscillator(), gain=ctx.createGain();
    osc.type=type; osc.frequency.setValueAtTime(hz,t);
    osc.frequency.exponentialRampToValueAtTime(end,t+duration);
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(volume,t+.012);
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
    osc.connect(gain).connect(dest); osc.start(t); osc.stop(t+duration+.02);
  }
  function rustle(duration,frequency,volume,dest,delay=0) {
    const src=ctx.createBufferSource(), filter=ctx.createBiquadFilter(), gain=ctx.createGain();
    src.buffer=noise; filter.type='bandpass'; filter.frequency.value=frequency;
    const t=ctx.currentTime+delay;
    gain.gain.setValueAtTime(volume,t); gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
    src.connect(filter).connect(gain).connect(dest); src.start(t); src.stop(t+duration);
  }
  function tick() {
    if (!settings.music || document.hidden) return;
    const chord=[[130.81,196,246.94,329.63],[110,164.81,220,261.63],[87.31,174.61,220,261.63],[98,196,246.94,293.66]][Math.floor(beat/8)%4];
    if (!(beat%4)) chord.forEach((v,i)=>tone(v,1.9,.105,music,i*.032,'triangle'));
    if (!(beat%4)) tone(115,.22,.24,music,0,'sine',42);
    if (beat%4===2) rustle(.18,950,.14,music);
    rustle(.08,5400,.045,music,.03);
    const note=[2,0,3,1,0,3,2,0,1,0,2,3,0,2,0,1][beat%16];
    if (note) tone(chord[note]*2,.86,.066,music,.08);
    if (beat%32===7) for(let i=0;i<3;i++) tone(1560,.13,.022,music,i*.19,'sine',2350-i*100);
    rustle(.75,530,.018,music);
    beat++;
  }
  function unlock() {
    if (!window.AudioContext) return;
    if (ctx) { if(ctx.state==='suspended') ctx.resume().catch(()=>{}); return; }
    ctx=new AudioContext();
    music=ctx.createGain(); fx=ctx.createGain();
    for(const [key,bus] of Object.entries({music,fx})) {
      bus.gain.value=settings[key]/100; bus.connect(ctx.destination);
    }
    noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
    const data=noise.getChannelData(0);
    for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
    setInterval(tick,405); tick();
  }
  document.addEventListener('pointerdown',unlock,{passive:true});
  document.addEventListener('keydown',unlock);
  document.addEventListener('visibilitychange',()=>{ if(ctx) (document.hidden?ctx.suspend():ctx.resume()).catch(()=>{}); });
  function sound(key) {
    if(!ctx || !settings.fx || document.hidden) return;
    if(key==='dice') {
      [0,.1,.27,.42,.6,.72].forEach((t,i)=>{
        rustle(.082,1450+i*275,.45,fx,t/settings.speed);
        tone(280+i*40,.07,.18,fx,t/settings.speed,'triangle',105);
      });
      return;
    }
    if(key==='card') rustle(.42,2800,.45,fx);
    const notes=({card:[392,587],money:[988,1319],purchase:[523,659,784],build:[330,494,659],
      win:[392,523,659,784,659,784,1047],lose:[392,311,233,196],hop:[285],double:[784,988,1175]})[key];
    notes?.forEach((n,i)=>tone(n,key==='hop'?.085:.55,key==='hop'?.06:.16,fx,i*(key==='win'?.16:.09),'triangle',key==='hop'?400:n));
  }
  function change(key,value) {
    settings[key]=value;
    if(!['time','weather'].includes(key)) localStorage.setItem('yp_'+key,value);
    const bus=key==='music'?music:key==='fx'?fx:null;
    if(bus) bus.gain.setTargetAtTime(value/100,ctx.currentTime,.03);
  }
  function climate(turn) {
    const t=Math.max(0,(turn||1)-1)%40+1;
    return {
      period:settings.time==='auto'?(t<10?'Sabah':t<20?'Öğle':t<30?'Gün batımı':'Gece'):settings.time,
      rain:settings.weather==='auto'?t>=13&&t<=16:settings.weather==='rain',
      exam:t>=17&&t<=21
    };
  }
  return {sound,settings,change,climate};
})();
