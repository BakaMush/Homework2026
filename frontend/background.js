// 两条沿正弦曲线流动的彩色粒子带
const canvas = document.querySelector('canvas')
const ctx = canvas.getContext('2d')
const colors = ['#507eff','#8562ff','#1eb8cd','#fc8066','#f6b539']
const particles = Array.from({length:1800}, () => ({
  start: Math.random(), spread: Math.random()+Math.random()-1,
  speed: .009 + Math.random()*.018, size: 1+Math.random()*2,
  color: colors[Math.floor(Math.random()*colors.length)]
}))
let mouseX = -500, mouseY = -500
window.onpointermove = e => { mouseX=e.clientX; mouseY=e.clientY }
const still = matchMedia('(prefers-reduced-motion: reduce)').matches
function draw(ms) {
  const t = ms/1000
  ctx.clearRect(0,0,innerWidth,innerHeight)
  particles.forEach((p,i) => {
    const u = (p.start+t*p.speed)%1
    const angle = u*5 + t*.17 + (i%2)*Math.PI
    let x = u*(innerWidth+40)-20
    let y = innerHeight*(.5+.36*Math.sin(angle)+p.spread*.27)
    const dx=x-mouseX, dy=y-mouseY
    const force=Math.max(0,1-Math.hypot(dx,dy)/150)
    x+=dx*force; y+=dy*force
    ctx.fillStyle=p.color
    ctx.globalAlpha=.78-.56*Math.abs(p.spread)
    ctx.beginPath()
    ctx.ellipse(x,y,p.size*1.6,p.size*.56,Math.atan2(1.8*innerHeight*Math.cos(angle),innerWidth),0,Math.PI*2)
    ctx.fill()
  })
  if (!still) requestAnimationFrame(draw)
}
function resize() {
  const scale=Math.min(devicePixelRatio,2)
  canvas.width=innerWidth*scale
  canvas.height=innerHeight*scale
  canvas.style.width=innerWidth+'px'
  canvas.style.height=innerHeight+'px'
  ctx.scale(scale,scale)
  if (still) draw(0)
}
window.onresize=resize
resize()
if (!still) requestAnimationFrame(draw)
