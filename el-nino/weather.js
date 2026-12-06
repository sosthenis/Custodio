// Decorative rainfall and rising heat; not meteorological observations.
const canvas=document.querySelector('.weather-art'),ctx=canvas.getContext('2d');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let width=0,height=0,raf=0,last=0,time=0,visible=true;
const drops=Array.from({length:105},()=>({x:Math.random()*.64,y:Math.random(),speed:.22+Math.random()*.45,length:9+Math.random()*16,alpha:.12+Math.random()*.26}));
function draw(dt=0){
 ctx.clearRect(0,0,width,height);
 // Rain falls diagonally only across the wet side.
 for(const d of drops){d.y=(d.y+dt*d.speed)%1;const x=d.x*width,y=d.y*height;ctx.strokeStyle=`rgba(185,222,255,${d.alpha})`;ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-4,y+d.length);ctx.stroke()}
 // Fine upward thermal ribbons on the hot side.
 for(let i=0;i<13;i++){
  ctx.beginPath();const base=width*(.69+i*.025);
  for(let y=height*.98;y>height*.12;y-=5){const x=base+Math.sin(y/39-time*1.6+i)*9+Math.sin(y/90+time)*5;if(y===height*.98)ctx.moveTo(x,y);else ctx.lineTo(x,y)}
  ctx.strokeStyle=`rgba(255,205,120,${.08+.07*(1+Math.sin(time+i))/2})`;ctx.lineWidth=1.3;ctx.stroke();
 }
 // Small ripples beneath the rain.
 for(let i=0;i<8;i++){const phase=(time*.55+i*.17)%1;ctx.beginPath();ctx.ellipse(width*(.10+i*.067),height*(.82+(i%3)*.05),4+phase*15,1+phase*3,0,0,Math.PI*2);ctx.strokeStyle=`rgba(180,220,245,${(1-phase)*.22})`;ctx.lineWidth=.7;ctx.stroke()}
}
function tick(now){if(motion.matches||document.hidden||!visible){raf=0;return}if(now-last>=33){const dt=Math.min((now-last)/1000,.06);time+=dt;draw(dt);last=now}raf=requestAnimationFrame(tick)}
function resume(){if(!raf&&!motion.matches&&!document.hidden&&visible){last=performance.now();raf=requestAnimationFrame(tick)}}
new ResizeObserver(()=>{width=canvas.clientWidth;height=canvas.clientHeight;const ratio=Math.min(devicePixelRatio,2);canvas.width=width*ratio;canvas.height=height*ratio;ctx.setTransform(ratio,0,0,ratio,0,0);draw()}).observe(canvas);
new IntersectionObserver(es=>{visible=es[0].isIntersecting;resume()}).observe(canvas);
motion.addEventListener('change',resume);document.addEventListener('visibilitychange',resume);resume();
