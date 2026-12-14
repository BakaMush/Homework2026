// 低分辨率绘制流动光雾，浏览器放大后自然柔化
const canvas = document.querySelector('canvas')
const ctx = canvas.getContext('2d')
canvas.width = 240
canvas.height = 144
const frame = ctx.createImageData(canvas.width, canvas.height)
const still = matchMedia('(prefers-reduced-motion: reduce)').matches

function draw() {
  const t = performance.now() / 4000
  const dark = document.body.classList.contains('dark')
  const palette = dark
    ? [[1,3,8],[5,21,48],[32,74,126],[119,127,137],[180,202,228]]
    : [[234,240,251],[204,224,252],[145,184,239],[201,224,255],[250,252,255]]
  for (let y=0; y<144; y++) {
    for (let x=0; x<240; x++) {
      const u=x/240, v=y/144
      const wave=Math.sin(6*u+3*v+t)+.5*Math.cos(9*v-t)
      const swirl=Math.sin(8*v+wave*2-t)+.4*Math.sin(16*u+wave*3+t)
      const right=Math.hypot(u-.82+.09*swirl,v-.42+.14*wave)
      const left=Math.hypot(u-.14-.12*wave,v-.6+.18*swirl)
      const glow=3.7-4.6*right+.35*swirl
      const mist=2.65-4*left-.32*wave
      const light=Math.min(3.99,Math.hypot(Math.max(0,glow),Math.max(0,mist))*(1-.45*v**2))
      const k=Math.floor(light)
      const offset=(y*240+x)*4
      for(let c=0;c<3;c++){
        frame.data[offset+c]=palette[k][c]+(palette[k+1][c]-palette[k][c])*(light-k)
      }
      frame.data[offset+3]=255
    }
  }
  ctx.putImageData(frame,0,0)
}
draw()
if (!still) setInterval(draw,50)
new MutationObserver(draw).observe(document.body,{attributes:true,attributeFilter:['class']})
