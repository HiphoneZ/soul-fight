// Side views for the requisition paper and the archive, outside the battle loop.
export function drawSurplus(canvas, model) {
  const c = canvas.getContext('2d')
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
  } else if(model==='hunter') {
    stock(walnut)
    trigger(99,53,0.82)
    barrel(157,34,128)
    slide(93,33,70,16)
    plate('M89 48 L209 41 V46 L191 50 L127 54 H101 L93 59 L82 55 Z',walnut,42,17)
    crosshatch('M154 46 H193 L187 49 L153 51Z',154,46,42,6)
    part(109,23,7,12,dark)
    part(145,23,7,12,dark)
    part(87,16,77,9)
    plate('M150 16 L166 10 H185 V30 H166 L150 25 Z',blued,10,20)
    part(80,13,18,14,dark)
    part(182,10,4,20,dark)
    part(124,10,12,7)
    for(const x of [97,109,144,167])part(x,14,4,13,dark)
    line(ink,4,'M117 41 L112 53')
    pin(111,54,4)
    part(282,33,5,7,dark)
  } else if(model==='drum') {
    c.translate(0,-7)
    stock(beech)
    trigger(97,54)
    barrel(166,37,112)
    part(268,34,20,10,dark)
    part(160,33,86,14)
    for(let i=174;i<243;i+=8)part(i,37,4,6,dark)
    plate('M237 44 L251 37 H255 L252 46 L244 48 L267 91 H250 L249 87 H259 L238 50 Z',blued,42,47)
    line(ink,4,'M239 45 L217 85 L207 86')
    slide(86,35,84,20)
    part(136,50,51,9,walnut)
    part(91,28,12,8)
    plate('M98 24 Q108 16 143 16 Q178 16 191 24 V30 Q172 35 142 35 Q113 35 98 30 Z',blued,16,19)
    for(let x=103;x<190;x+=5)line('#0c1117',2,`M${x} 24v6`)
    line('#cbc9bb',1.2,'M101 23 Q139 27 189 23')
    part(251,30,5,9)
    muzzle(277,34)
  } else if(model==='double') {
    stock(beech)
    trigger(101,51,0.84)
    barrel(131,33,154)
    barrel(131,39,154)
    plate('M89 37 L121 33 H147 L138 44 L130 53 H98 L85 48 Z',silver,33,20)
    plate('M136 44 L228 43 Q222 51 197 52 H133 Z',walnut,43,10)
    line('#352b29',1.5,'M95 41 Q103 35 113 44 T131 42 M99 49 Q113 42 121 46')
    line('#fff4a8',1.3,'M151 34 H282')
    part(104,29,18,5,dark)
    pin(129,45,3)
    pin(278,31,1.6)
  } else if(model==='folding') {
    c.translate(10,-1)
    line(ink,8,'M10 77 L5 42 L86 33 L102 36 M9 75 L103 43')
    line('#747b82',3,'M10 77 L5 42 L86 33 L102 36 M9 75 L103 43')
    part(1,39,9,41,dark)
    trigger(114,51,1.15)
    barrel(197,31,50)
    muzzle(245,30)
    part(233,27,11,14,dark)
    part(81,18,16,10)
    slide(77,25,139,22)
    part(167,26,57,21,dark)
    for(let x=174;x<223;x+=6)part(x,29,3,15)
    plate('M98 47 H153 L148 56 H121 L112 86 H85 L96 62 L91 56 Z',dark,47,39)
    crosshatch('M99 57 H116 L108 83 H90Z',87,55,32,30)
    plate('M144 46 L159 46 Q159 74 174 90 L154 94 Q143 77 144 46 Z',blued,46,46)
    line(ink,2,'M150 53 Q150 76 162 88 M155 53 Q155 71 166 85')
    pin(120,49)
    pin(88,36,5)
  } else if(model==='carbine') {
    stock(walnut)
    trigger(105,52,0.8)
    barrel(181,32,95)
    muzzle(272,31)
    part(222,37,46,4)
    part(103,27,17,7,dark)
    slide(91,32,91,17)
    plate('M84 48 L211 43 L206 52 L158 53 L144 56 H97 L85 59 Z',walnut,41,19)
    plate('M174 32 H225 Q235 32 237 38 L232 49 L173 51Z',beech,32,20)
    for(let i=180;i<=216;i+=10)part(i,36,6,4,dark)
    part(223,31,8,20)
    plate('M136 54 L159 52 L163 74 L142 77Z',blued,51,26)
    part(240,31,5,13)
    line('#f3d4a4',1,'M94 48 H150 M180 46 H218')
    pin(94,51)
  } else if(model==='pump') {
    stock(walnut)
    trigger(104,53,0.94)
    barrel(151,32,133)
    part(157,40,94,9)
    part(245,38,7,12,dark)
    slide(87,33,79,21)
    plate('M166 39 H226 L232 45 L226 55 H166 L161 48Z',beech,39,16)
    for(let x=168;x<228;x+=5)line('#27160f',1.8,`M${x} 42v10`)
    line('#ffcd8c',1.2,'M167 42 H225')
    part(268,28,5,5,dark)
    pin(101,45,3)
  } else if(model==='revolver') {
    trigger(119,48,1.3)
    plate('M110 20 L235 19 L236 43 H160 L150 54 L112 59 L100 50 L113 34 Z',silver,19,39)
    part(164,26,73,10,silver)
    part(232,25,6,16,dark)
    plate('M216 19 L226 10 H232 V19 Z',dark,10,10)
    plate('M102 30 L85 13 L78 17 L93 32 L86 44 L68 82 L100 88 Q100 59 127 49 L116 25Z',silver,17,65)
    const grip='M93 41 Q112 36 115 50 Q97 59 98 81 L102 90 L66 86 Q60 71 78 51Z'
    plate(grip,walnut,40,50)
    crosshatch(grip,62,41,51,47)
    pin(86,67,4)
    part(112,16,48,37,silver)
    for(let y=19;y<=46;y+=11)part(127,y,27,6,dark)
    line('#eee7d9',1.9,'M167 25 H230 M91 44 L103 42')
    pin(108,35,4)
  } else {
    trigger(130,48,1.48)
    plate('M77 25 L207 25 V48 L176 54 L136 55 L117 91 H76 L95 56 L87 46 L69 43 Z',blued,25,45)
    part(70,16,18,9,dark)
    part(189,17,8,8,dark)
    part(203,23,8,16)
    slide(69,22,137,20)
    for(let x=78;x<109;x+=5)line(ink,2.6,`M${x} 26l-5 12`)
    const grip='M101 49 L133 50 L114 87 H82Z'
    plate(grip,dark,49,38)
    crosshatch(grip,80,49,53,38)
    part(74,88,44,5,dark)
    part(133,28,35,9,dark)
    line('#d9cdb5',1.2,'M115 25 H200 M80 45 H139')
    pin(111,57,3)
    pin(99,80,3)
    pin(123,46)
  }
}
