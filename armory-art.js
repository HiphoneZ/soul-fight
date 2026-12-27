// Side views for the requisition paper and the archive, outside the battle loop.
export function drawSurplus(canvas, model, halo) {
  const c = canvas.getContext('2d', {willReadFrequently: Boolean(halo)})
  c.setTransform(canvas.width / 300,0,0,canvas.height / 100,0,0)
  c.clearRect(0,0,300,100)
  c.lineCap = c.lineJoin = 'round'
  const ink = '#0a0c13', rim = '#c1c4ba'
  const blued = ['#5b6877','#a5adb1','#535d67','#333b47','#1d2430','#50555a']
  const silver = ['#82868d','#fff4d6','#a3abb1','#626972','#353d49','#b9b7a9']
  const dark = ['#59616a','#383f46','#272c32','#15171a','#333435']
  const walnut = ['#693222','#d19858','#99502a','#763623','#441e17','#a36540']
  const beech = ['#95502c','#f0b870','#be713f','#8c4525','#66331e','#ba7247']
  function line(color, width, d) {
    c.strokeStyle=color
    c.lineWidth=width
    c.stroke(new Path2D(d))
  }
  function plate(d, material, top, height, outline=2) {
    const path=new Path2D(d)
    const gradient=c.createLinearGradient(0,top,0,top+height)
    material.forEach((color,i)=>gradient.addColorStop(i/(material.length-1),color))
    c.fillStyle=gradient
    c.fill(path)
    c.strokeStyle=ink
    c.lineWidth=outline
    c.stroke(path)
    if (material===walnut || material===beech) {
      c.save()
      c.clip(path)
      for(let y=top+2;y<top+height;y+=2.6) {
        const k=Math.sin(y*9.3)*5
        line(y%4<2?'#30161161':'#ffcd853f',0.9,
          `M0 ${y} q20 ${k} 38 0 t35 0 q26 ${-k} 55 0 t62 0 t80 -3`)
      }
      c.restore()
    }
  }
  function part(x,y,w,h,material=blued) {
    plate(`M${x} ${y}h${w}v${h}h-${w}Z`,material,y,h,1.55)
  }
  function pin(x,y,r=2) {
    c.fillStyle=ink
    c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill()
    c.fillStyle=rim
    c.beginPath();c.arc(x-0.4,y-0.65,r*0.54,0,2*Math.PI);c.fill()
  }
  function crosshatch(d,x,y,w,h) {
    c.save()
    c.clip(new Path2D(d))
    for(let n=-h;n<w+h;n+=3.2) {
      line('#080b0d9a',1.25,`M${x+n} ${y}l${h} ${h}`)
      line('#fff4cb42',0.95,`M${x+n} ${y}l-${h} ${h}`)
    }
    c.restore()
  }
  function trigger(x,y,k=1) {
    c.save()
    c.translate(x,y)
    c.scale(k,k)
    line(ink,3.3,'M0 1 L5 10 Q6 13 12 13 H20 Q27 12 24 1 M12 2 Q10 9 15 9')
    line('#858886',1,'M6 11 Q10 12 20 12 Q25 12 24 5')
    c.restore()
  }
  function stock(timber) {
    plate('M14 45 L68 41 Q76 40 81 45 L100 38 L117 42 L111 55 Q102 51 96 57 L89 63 L73 61 L24 79 L15 80 Z',timber,41,39)
    plate('M11 45 L17 44 L21 79 L14 81 Z',dark,44,36)
    line('#ffd397aa',1.5,'M23 47 L66 44 Q74 43 78 47 M23 75 L59 63')
    line('#3a1b17',1.4,'M28 56 L60 51 L72 53 L55 55')
    pin(27,66)
  }
  function muzzle(x,y) {
    part(x,y,10,8)
    part(x+8,y+1,3,6,dark)
    plate(`M${x-12} ${y}l4 -8 h3 l2 8 Z`,dark,y-8,8)
  }
  function barrel(x,y,w) {
    part(x,y,w,5)
    line('#dfdacf',0.85,`M${x+2} ${y+1.2}h${w-4}`)
  }
  function slide(x,y,w,h) {
    part(x,y,w,h)
    part(x+6,y+3,w*0.38,4,dark)
    line('#fff2d5',0.9,`M${x+8} ${y+6}h${w*0.32}`)
    pin(x+4,y+h-4)
    pin(x+w-5,y+h-4)
  }
  if(model==='guardSmg' || model==='guardSmgRed') {
    // The two close-ups share one silhouette. Match the stripes on the
    // rooftop and boarding sprites, including the small low-mounted optic.
    const stripe=model==='guardSmgRed'?['#ffb9a7','#fb5242','#c20e20','#75132a']:['#fff4aa','#ffce4a','#e68b11','#804322']
    const steel=['#827d83','#d6c9b6','#616270','#3f4352','#272939','#1b1c27','#5b5260']
    const rubber=['#343445','#4b4b57','#252531','#10111a','#282333']
    part(59,30,42,16,steel)
    plate('M23 27 H69 L78 35 V48 L60 50 L34 64 H22 Z',rubber,26,37)
    plate('M17 25 H25 L28 64 L19 66 L16 54Z',dark,25,41)
    line('#a4998e',1.2,'M20 28 L22 60 M29 31 H65 L70 35 M30 57 L61 44')
    line(ink,2.4,'M34 38 H63 M38 43 H53')
    part(74,27,10,23,dark)
    pin(34,50)
    trigger(115,51,1.17)
    plate('M101 45 L132 48 L112 91 L84 88 L98 58Z',dark,48,44)
    crosshatch('M104 58 L120 58 L109 84 L92 82Z',88,59,32,28)
    plate('M86 84 L113 87 L111 93 L83 91 Z',rubber,84,10)
    plate('M158 51 L183 49 Q182 72 194 90 L169 95 Q159 81 158 51 Z',steel,49,46)
    line(ink,2.2,'M164 62 Q166 79 173 89 M170 61 Q173 80 179 87 M176 59 Q179 79 185 85')
    plate('M167 90 L194 85 L196 91 L169 96Z',dark,86,10)
    part(220,31,57,14,dark)
    part(248,29,12,18,steel)
    part(263,30,20,16,steel)
    part(280,31,4,14,rubber)
    line(ink,2.3,'M268 36 V41 M272 36 V41 M276 36 V41')
    plate('M82 26 L94 20 H221 L227 27 L246 29 V47 L232 55 H194 L188 60 H150 L145 55 H117 L108 50 H83 Z',steel,20,41,2.4)
    plate('M84 34 L95 28 H181 L187 34 V50 L177 54 H117 L107 48 H84 Z',rubber,26,31,1.4)
    part(94,22,89,4,blued)
    line('#f4e3cc',1.2,'M96 22 H122 M146 22 H181 M187 24 H218 M87 36 H121')
    part(95,31,37,5,dark)
    part(110,30,11,7,steel)
    part(147,52,40,7,dark)
    for (const x of [133,147]) plate(`M${x} 49 l14 -20 h11 l-14 20 Z`,stripe,29,20,1)
    part(188,29,55,21,blued)
    for(let x=196;x<239;x+=8) {
      line('#bcb5a9',3.6,`M${x} 35 l-4 10`)
      line(ink,3.4,`M${x} 34 l-4 10`)
    }
    part(111,15,41,6,rubber)
    plate('M104 9 L113 5 H137 L147 8 H158 V16 H107Z',steel,5,11)
    part(101,5,9,13,dark)
    part(152,6,8,13,dark)
    line('#7dffec',2,'M159 8 V13')
    line('#f88a61',1.5,'M102 8 V12')
    part(126,3,11,5,dark)
    for (const [x,y] of [[79,39],[92,43],[117,44],[177,40],[179,55],[239,42]]) pin(x,y,2.6)
    line('#e3c4a6',1,'M96 48 H107 M124 50 H132 M165 49 H172 M203 49 H225 M249 31 H258 M265 32 H280')
    return
  }

  const sand = ['#b68c5c','#f5dda0','#c19461','#805937','#513827','#b68f6b']
  const olive = ['#868575','#d9d7a7','#8a926b','#606043','#373d30','#798064']
  function ribs(x,y,count,step,h,slant=0) {
    for(let i=0;i<count;i++,x+=step) {
      line('#fff4d688',1.7,`M${x+.9} ${y+.8}l${slant} ${h}`)
      line(ink,2,`M${x} ${y}l${slant} ${h}`)
    }
  }
  function rail(x,y,count) {
    part(x,y,count*4,4,dark)
    ribs(x+2,y,count,4,1)
  }
  function grip(x,y,mat=dark) {
    const path=`M${x} ${y}h16l-11 34h-18l12 -29Z`
    plate(path,mat,y,34)
    crosshatch(path,x-13,y+7,29,25)
    pin(x-1,y+24)
  }
  function curvedMag(x,y,mat) {
    c.save()
    c.translate(x,y)
    plate('M0 0H19Q20 21 32 36L14 43Q3 32 0 0Z',mat,0,42)
    line(ink,2,'M5 6Q8 27 16 37 M10 6Q13 27 21 35 M15 6Q17 24 26 33 M14 40l16 -6')
    c.restore()
  }
  function scope(x,y) {
    part(x+8,y+7,19,9,dark)
    part(x,y,34,10)
    part(x-2,y-1,7,12,dark)
    part(x+29,y-2,7,14,dark)
    part(x+13,y-4,9,5)
    line('#75e6f2',2,`M${x+36} ${y+1}v8`)
  }
  function collapsible(mat) {
    part(24,36,69,10)
    plate('M10 32H58L68 38V47H56L14 67Z',mat,32,35)
    plate('M17 47H43L19 59Z',dark,46,14,1)
    part(7,30,8,39,dark)
    line(rim,1,'M19 36H55M21 61L47 49')
    pin(50,42)
    part(71,34,7,15,dark)
  }
  function handguard(x,y,w,mat) {
    plate(`M${x} ${y}h${w-5}l5 4v12l-5 4h-${w-5}Z`,mat,y,20)
    for(let i=x+6;i<x+w-6;i+=10) part(i,y+5,6,3,dark)
    line(ink,2,`M${x+4} ${y+13}h${w-9}`)
    line(rim,.9,`M${x+4} ${y+15}h${w-9}`)
  }
  if(model==='m4' || model==='hk' || model==='g36') {
    const g36=model==='g36', hk=model==='hk'
    const mat=hk?sand:blued
    barrel(192,40,87)
    muzzle(275,39)
    if(g36) {
      plate('M8 30H83V54L12 67Z M20 40L22 56L60 46V40Z',dark,30,37)
      part(7,30,7,39,dark)
      part(72,29,10,27)
      plate('M78 35L93 10H175L183 35H167L163 20H104L96 35Z',blued,10,25)
      part(91,8,86,7,dark)
      line(rim,1.7,'M21 32H65 M21 61L64 52 M94 10H169')
    } else {
      collapsible(hk?sand:dark)
      rail(83,26,17)
      if(hk) scope(106,10)
      else {
        plate('M85 30V16H140L150 30H141L136 21H98V30Z',dark,16,14)
        line(ink,4,'M206 34L218 19V43 M217 19V14')
      }
    }
    trigger(106,52)
    grip(97,53,hk?sand:dark)
    curvedMag(133,51,g36?olive:blued)
    plate('M80 30H162V59H131L127 54H97L94 50H80Z',mat,30,29)
    part(84,34,63,7,dark)
    part(115,35,29,5,silver)
    part(129,46,29,11,mat)
    pin(90,46);pin(113,47)
    line(rim,1.3,'M100 46l-4 -3 M136 49h17')
    if(hk) rail(150,26,22)
    handguard(158,30,g36?77:hk?80:50,g36?dark:mat)
    if(!hk&&!g36) ribs(161,33,11,4,14)
  } else if(model==='ef') {
    barrel(203,40,78)
    muzzle(276,38)
    curvedMag(75,50,blued)
    trigger(127,49,1.55)
    grip(118,51,olive)
    plate('M10 31L135 29L168 40L165 57H153L135 53H107L101 60L74 56L58 52L16 65Z',olive,30,35)
    part(8,29,8,38,dark)
    part(54,36,37,8,dark)
    line('#ddd8ad',1.5,'M23 35H47 M24 57L47 49H74 M59 40H85')
    pin(34,46);pin(97,40);pin(122,43)
    plate('M114 33L124 25H216L230 37V51H159L144 45H113Z',blued,25,27)
    rail(113,21,26)
    scope(135,6)
    part(162,37,59,12,olive)
    ribs(169,39,9,6,5,-2)
    plate('M183 51H199L195 74H182Z',dark,51,23)
    ribs(187,55,3,4,15,-2)
  } else if(model==='r870' || model==='m3' || model==='m10' || model==='m26') {
    const pump=model==='r870', box=model==='m26'
    const barrelEnd=box?244:282
    const end=box?211:pump?224:268
    if(box)c.translate(20,0)
    if(pump || model==='m3') stock(pump?walnut:blued)
    else if(box) collapsible(dark)
    else {
      part(14,38,78,8,blued)
      plate('M9 32H46L55 41L32 47L14 65Z',dark,32,33)
      part(7,31,8,37,dark)
      line(rim,1.3,'M16 35H43 M16 59L31 45')
      pin(39,41)
    }
    barrel(141,37,barrelEnd-141)
    part(149,44,end-149,8,dark)
    part(end-5,40,7,13)
    part(barrelEnd-12,32,5,6,dark)
    line('#ff844a',2,`M${barrelEnd-9} 32h3`)
    trigger(103,54)
    if(!pump) {
      grip(97,50)
      rail(99,28,14)
      part(96,24,9,7)
    }
    if(box) {
      part(128,51,27,35)
      ribs(134,56,4,5,25)
      part(125,83,32,6,dark)
      part(234,34,18,12,dark)
      ribs(240,36,3,4,4)
    }
    slide(pump?95:80,34,pump?66:82,21)
    part(119,38,31,8,dark)
    line(rim,2,'M123 43H145')
    if(pump) {
      plate('M164 42H217V54L211 59H168L163 55Z',beech,42,17)
      ribs(171,44,10,4,11)
    } else if(box) {
      part(162,34,42,22,dark)
      ribs(167,38,7,5,14)
      line(silver[1],2,'M164 49H188')
    } else {
      const length=model==='m3'?58:81
      plate(`M156 41h${length}l-6 12l-12 4h-${length-17}Z`,model==='m3'?dark:olive,41,17)
      ribs(167,44,model==='m3'?8:12,5,8,-3)
      pin(151,48)
    }
  } else if(['p8','g17','m17','b92'].includes(model)) {
    const beretta=model==='b92', sig=model==='m17', glock=model==='g17'
    const mat=sig?sand:glock?dark:beretta?silver:blued
    c.translate(150,50)
    c.scale(1.09,1.09)
    c.translate(-150,-50)
    const back=beretta?78:glock?85:80
    const front=beretta?219:glock?212:208
    trigger(117,46,1.57)
    plate(`M${back} 36H${front-2}V48H154L144 51H125L110 88H78L94 52L${back-4} 46Z`,mat,36,53)
    const gripPath=glock?'M96 47H123L107 90H75Z':beretta?'M97 43Q123 42 124 51L109 89H77Q80 64 97 43Z':'M96 45H125L121 56L116 59L115 68L109 89H79Q79 70 96 45Z'
    plate(gripPath,sig?sand:beretta?walnut:dark,44,45)
    crosshatch(gripPath,75,49,50,38)
    part(76,88,36,5,dark)
    if(!glock&&!sig) {
      plate('M85 18L73 11L70 17L81 27Z',blued,11,16)
      pin(75,16)
      pin(103,55,3);pin(92,81,3)
    }
    part(back+4,9,12,6,dark)
    part(front-12,9,6,6,dark)
    line(sig?'#70ebcf':'#ffb17d',2,`M${front-12} 10h4`)
    plate(`M${back} 14H${front-3}L${front} 19V36H${back}Z`,mat,14,22)
    line('#fff3d8',1.25,`M${back+5} 18H${front-5}`)
    ribs(back+8,20,6,4,13,glock?0:-4)
    if(beretta) {
      part(116,15,108,11,dark)
      plate('M113 13H145L150 23H200L204 13H217V34H113Z',silver,13,21)
      line(rim,1.6,'M149 17H198 M118 30H211')
      part(94,24,18,6,dark)
      pin(96,27,3)
      line('#ea4433',2,'M104 22h3')
      pin(99,68,5)
    } else {
      part(125,15,36,11,sig?blued:silver)
      if(sig) ribs(186,20,5,4,13,-4)
      if(!glock) ribs(178,44,4,6,3)
      if(model==='p8') {
        part(85,32,19,7,dark)
        line('#d2d3d2',2,'M86 34H100')
        line('#ff5c4a',2,'M93 29h3')
      }
    }
    part(117,37,23,5,dark)
    pin(111,41,2.7);pin(133,40)
    line(rim,1.1,'M161 39H200')
  } else if(model==='mp7') {
    part(35,35,65,8)
    part(30,28,8,34,dark)
    part(222,36,44,10)
    muzzle(260,37)
    trigger(145,53)
    part(121,72,21,20)
    part(119,91,25,4,dark)
    plate('M125 47H149L144 82H117Z',dark,47,35)
    ribs(127,61,4,4,17,-3)
    plate('M187 50H204L200 80H185Z',dark,50,30)
    ribs(191,57,3,4,18,-2)
    plate('M88 27L104 21H232L242 29V50L222 56H168L162 52H88Z',blued,21,35)
    rail(97,17,34)
    part(100,11,9,5);part(218,11,6,5)
    part(111,28,47,9,dark)
    part(119,29,21,6,silver)
    part(179,33,52,14,dark)
    ribs(186,36,9,5,8,-3)
    pin(99,40);pin(151,44)
    line(rim,1.5,'M106 43H142 M176 27H229')
  } else if(model==='mp5' || model==='evo' || model==='pmx') {
    const mp5=model==='mp5', cz=model==='evo'
    const mat=cz?olive:blued
    barrel(206,36,67)
    part(262,34,12,10,dark)
    trigger(116,54,1.1)
    grip(106,51)
    if(mp5) {
      plate('M12 30H80V49L59 52L22 69H13Z',dark,30,39)
      part(11,29,6,42)
      line('#8a8f96',1.4,'M21 35H68 M24 63L58 48')
      barrel(127,25,119)
      part(240,15,8,31,dark)
      part(90,19,16,10,dark)
      curvedMag(152,51,blued)
      plate('M75 30H175V55L167 61H144L139 53H99L91 47H75Z',blued,30,31)
      part(84,32,80,9,dark)
      part(135,32,23,8,silver)
      plate('M169 30H241V42L180 54H169Z',dark,30,24)
      line('#92999c',1.5,'M174 34H236 M178 48L228 40')
      part(78,28,7,22)
    } else {
      if(cz) {
        collapsible(olive)
        curvedMag(150,49,dark)
        scope(107,7)
      } else {
        plate('M14 28H89V49L15 67Z M23 39V55L74 43V39Z',blued,28,39)
        part(10,28,7,41,dark)
        plate('M147 48H167L174 92H154Z',blued,48,44)
        ribs(154,60,3,5,27,5)
        part(153,87,22,6,dark)
      }
      plate('M75 32L94 25H230L246 33V49H192L176 61H146L139 54H94L76 46Z',mat,25,36)
      rail(93,22,35)
      part(84,28,8,24,dark)
      part(122,31,49,8,dark)
      part(128,32,25,6,silver)
      if(cz) handguard(176,29,67,olive)
      else {
        part(101,16,9,6);part(224,15,7,7)
        part(184,31,56,22,dark)
        ribs(191,34,9,5,14,-2)
        rail(184,51,14)
      }
      pin(170,52)
    }
    pin(100,43);pin(131,47)
    line(rim,1.3,'M109 45H121')
    line('#ff5f33',2,'M108 48h5')
  }
  if (halo) {
    // Read this small raster twice to bake the contact shadow and rarity glow.
    c.resetTransform()
    c.globalCompositeOperation = 'destination-over'
    c.shadowOffsetY = 12
    c.shadowBlur = 10
    c.shadowColor = '#060c15'
    c.drawImage(canvas,0,0)
    c.shadowOffsetY = 0
    c.shadowBlur = 48
    c.shadowColor = halo
    c.drawImage(canvas,0,0)
  }
}
