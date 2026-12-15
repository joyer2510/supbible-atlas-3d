window.buildJerusalemEarlyModels = function (T, box, cylinder, xz, ll, elevAt) {
  // Keep these school-map outlines in sync with jerusalem-david-wall and jerusalem-solomon-wall.
  const outlines = {
  david: [
    [35.23524,31.77558], [35.2352,31.77491], [35.23506,31.7742], [35.23496,31.7735],
    [35.23489,31.7728], [35.23482,31.7721], [35.23486,31.77153], [35.23514,31.77119],
    [35.23547,31.77133], [35.23572,31.77174], [35.236,31.77235], [35.23629,31.77305],
    [35.23657,31.77365], [35.23651,31.77431], [35.23636,31.77492], [35.23611,31.77548],
    [35.23524,31.77558]
  ],
  solomon: [
    [35.23525,31.77865], [35.23645,31.77872], [35.23672,31.77842], [35.23678,31.7777],
    [35.23665,31.7769], [35.2364,31.7762], [35.2371,31.77585], [35.23715,31.77525],
    [35.2369,31.77475], [35.23649,31.7743], [35.23627,31.77305], [35.23598,31.77235],
    [35.2357,31.77175], [35.23545,31.77135], [35.23515,31.77122], [35.23488,31.77155],
    [35.23484,31.7721], [35.23491,31.7728], [35.23498,31.7735], [35.23508,31.7742],
    [35.23522,31.7749], [35.23525,31.77555], [35.2352,31.7762], [35.2351,31.7771],
    [35.23515,31.778], [35.23525,31.77865]
  ]
  };
  function cityOutline(coordinates) {
    const points = [];
    for (let i = 1; i < coordinates.length; i++) {
      const [x0, z0] = xz(...coordinates[i - 1]);
      const [x1, z1] = xz(...coordinates[i]);
      const pieces = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 7);
      for (let step = 0; step <= pieces; step++) {
        if (i > 1 && step === 0) continue;
        const x = T.MathUtils.lerp(x0, x1, step / pieces);
        const z = T.MathUtils.lerp(z0, z1, step / pieces);
        points.push(new T.Vector3(x, elevAt(...ll(x, z)) + 1.4, z));
      }
    }
    const line = new T.Line(
      new T.BufferGeometry().setFromPoints(points),
      new T.LineDashedMaterial({color:0xffe0a0, dashSize:11, gapSize:7})
    );
    line.computeLineDistances();
    return line;
  }
  const davidOutline = cityOutline(outlines.david);
  davidOutline.name = 'jerusalem-david-wall';
  const solomonOutline = cityOutline(outlines.solomon);
  solomonOutline.name = 'jerusalem-solomon-wall';
  const areaG = new T.Group();
  areaG.name = 'City of David, Area G';
  const areaGSite = [35.235953, 31.773705];
  const areaGLevel = elevAt(...areaGSite);
  const [areaGX, areaGZ] = xz(...areaGSite);
  areaG.position.set(areaGX, areaGLevel - 9, areaGZ);
  // Irregular rubble faces over the stepped retaining mass. The neighboring low walls
  // evoke the exposed foundations in Loffreda's Area G plan, not one dated building phase.
  const rubble = [0xa19786,0xb2a691,0xc1b7a2,0xc7bca5,0xd1c6ae];
  const rocks = [], backEdge=-19, course=1.24, courses=14;
  for(let row=0;row<courses;row++){
    const faceX=14.1-row*.78+Math.sin(row*.72)*.65;
    const centerZ=Math.sin(row*.61)*2.15, span=22+Math.sin(row*.53)*2.8;
    const y=row*course+course/2;
    box(faceX-backEdge,course,span,(faceX+backEdge)/2,y,centerZ,0xa99d84,areaG);
    for(let column=0;column<16;column++){
      const step=span/16, z=centerZ-span/2+(column+.48+.17*Math.sin(column*9+row))*step;
      rocks.push({x:faceX+.04,y:y+.17*Math.sin(row*4+column*2.7),z,
        w:.75+Math.sin(row+column*4.8)*.28,h:.74+Math.cos(column*2.1+row)*.21,d:step*.65,
        color:rubble[(row*3+column*7)%rubble.length]});
    }
    if(row===courses-1){
      for(let i=0;i<42;i++){
        const spanX=faceX-backEdge;
        const x=backEdge+1+spanX*(.10+.79*((i*17)%43)/43);
        const z=centerZ+span*(((i*23)%43)/43-.5)*.88;
        rocks.push({x,y:(row+1)*course+.02,z,w:.78,h:.12+((i*5)%7)*.045,d:.64,
          color:rubble[i%rubble.length]});
      }
    }
  }
  const foundations=[
    [[14,-15],[27,-15],[29,-6],[22,-5],[22,5]],
    [[17,-6],[22,-5],[28,-5]],
    [[17,9],[26,9],[28,15],[18,18]],
    [[27,-13],[30,-13],[32,-3]],
    [[13,13],[20,19],[23,18]]
  ];
  for(const points of foundations){
    for(let i=1;i<points.length;i++){
      const [ax,az]=points[i-1], [bx,bz]=points[i];
      const count=Math.ceil(Math.hypot(bx-ax,bz-az)/.9);
      for(let j=0;j<count;j++){
        const fraction=(j+.5)/count, x=T.MathUtils.lerp(ax,bx,fraction), z=T.MathUtils.lerp(az,bz,fraction);
        const ground=elevAt(...ll(areaGX+x,areaGZ+z))-areaG.position.y;
        const wallCore=box(1.02,.64,.75,x,ground+.20,z,0xb4a892,areaG);
        wallCore.rotation.y=-Math.atan2(bz-az,bx-ax);
        const rows=2+(i+j)%2;
        for(let row=0;row<rows;row++){
          rocks.push({x:x+row*.08,y:ground+.27+row*.39,z:z-row*.09,w:.53,h:.28,d:.59,
            color:rubble[(j+row*2)%rubble.length]});
        }
      }
    }
  }
  const stoneMesh=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),new T.MeshStandardMaterial({roughness:1}),rocks.length);
  const stonePose=new T.Object3D();
  rocks.forEach(({x,y,z,w,h,d,color},i)=>{
    stonePose.position.set(x,y,z);
    stonePose.rotation.set(Math.sin(i*4.1)*.25,i*1.7,Math.cos(i*2.6)*.35);
    stonePose.scale.set(w,h,d);
    stonePose.updateMatrix();
    stoneMesh.setMatrixAt(i,stonePose.matrix);
    stoneMesh.setColorAt(i,new T.Color(color));
  });
  areaG.add(stoneMesh);

  const firstTemple = new T.Group();
  firstTemple.name = 'Solomon temple, textual reconstruction';
  const templeSite = [35.236, 31.77812];
  const [templeX, templeZ] = xz(...templeSite);
  firstTemple.position.set(templeX, elevAt(...templeSite) + .85, templeZ);
  const exterior = new T.Group();
  firstTemple.add(exterior);

  // 1 Kings 6–7 gives the floor plan and principal heights in cubits. Facade details
  // are a schematic reading of Garfinkel and Mumcuoglu, figs. 7–10 (CC BY 4.0).
  const cubit=.45;
  const length=60*cubit, width=20*cubit, height=30*cubit, porch=10*cubit, inner=20*cubit;
  const front=length/2, back=-front, half=width/2;
  const stone=0xcbb38f, tan=0xe8cf9e, wall=0xe9d5b0, shadow=0x9d7956;
  const roof=0xb08056, wood=0x755136, bronze=0x777249, patina=0x5a6044;
  const thickness=.6, opening=2.65, entry=front+porch, porticoHeight=18*cubit+5*cubit;
  box(length+porch+1.8,.45,width+3.1,porch/2,-.45,0,shadow,firstTemple);
  box(length+porch+1,.3,width+2.2,porch/2,-.13,0,stone,firstTemple);
  for(let step=0;step<3;step++){
    box(1.6-step*.37,.18,7-step*.19,entry+1.0-step*.19,-.55+step*.17,0,stone,firstTemple);
  }
  box(inner,.12,width,back+inner/2,.07,0,0xd8aa57,firstTemple);
  box(length-inner,.12,width,inner/2,.07,0,tan,firstTemple);
  box(porch,.12,width,front+porch/2,.07,0,0xc6a77b,firstTemple);
  const rearWall=box(thickness,height,width+thickness,back-thickness/2,height/2,0,wall,firstTemple);
  rearWall.name='west end wall';
  box(length,height,thickness,0,height/2,-half-thickness/2,wall,firstTemple);
  box(length,height,thickness,0,height/2,half+thickness/2,wall,exterior);

  const jamb=(width-opening)/2;
  for(const side of [-1,1]){
    const z=side*(opening+jamb)/2;
    box(thickness,height,jamb,front+thickness/2,height/2,z,wall,exterior);
    box(.30,3.4,jamb,back+inner,1.7,z,wood,firstTemple);
    box(porch,porticoHeight,.54,front+porch/2,porticoHeight/2,side*(half+.2),wall,exterior);
    // The lintels and staggered frames create a recessed entrance instead of a blank end wall.
    for(let n=0;n<3;n++){
      const x=front+.75+n*.25, w=opening+.34+n*.68, h=5.7+n*.62;
      box(.27,h,.28,x,h/2,side*w/2,n===0?wood:stone,exterior);
      if(side===1)box(.27,.32,w+.27,x,h,0,n===0?wood:stone,exterior);
    }
  }
  box(thickness,height-6.2,opening,front+thickness/2,6.2+(height-6.2)/2,0,wall,exterior);
  for(const z of [-2.4,-.8,.8,2.4]){
    box(.12,.70,.57,front+thickness+.04,height-1.40,z,shadow,exterior);
    box(.20,.12,.74,front+thickness+.08,height-1.79,z,stone,exterior);
  }
  for(const [l,y,w,x] of [[length+1.0,height,width+1.35,0],[porch+.65,porticoHeight,width+1.5,front+porch/2]]){
    box(l,.42,w,x,y+.18,0,wood,exterior);
    box(l+.21,.27,w+.26,x,y+.47,0,stone,exterior);
    box(l-.14,.15,w-.18,x,y+.66,0,roof,exterior);
  }
  // Cedar beam ends and recessed accents are visual interpretation, not recovered elevations.
  for(const side of [-1,1]){
    const g=side<0?firstTemple:exterior, z=side*(half+thickness+1.38);
    const wingLength=length+.28, wingHeight=20*cubit;
    box(wingLength,wingHeight,2.84,-.06,wingHeight/2,z,stone,g);
    box(wingLength+.34,.2,3.13,-.06,wingHeight+.06,z,shadow,g);
    const faceZ=z+side*1.43;
    for(let course=1;course<9;course++){
      box(wingLength,.035,.045,-.06,course*.91,faceZ,shadow,g);
    }
    for(let level=1;level<=3;level++){
      box(wingLength+.1,.14,.23,-.06,level*wingHeight/3,faceZ,roof,g);
      for(let p=0;p<8;p++){
        const x=back+2.2+p*3.15;
        box(.50,.66,.09,x,level*wingHeight/3-.95,faceZ+side*.04,shadow,g);
        box(.62,.12,.20,x,level*wingHeight/3-1.31,faceZ+side*.10,tan,g);
      }
    }
    for(let bay=0;bay<8;bay++)for(let peg=-1;peg<=1;peg++){
      box(.16,.21,.43,back+1.8+bay*3.3+peg*.26,height-.24,side*(half+.62),wood,exterior);
    }
  }
  for(const z of [-2.65,2.65]){
    const x=entry-.28, shaft=18*cubit, capital=5*cubit;
    cylinder(.56,.60,.20,x,.1,z,patina,firstTemple,16);
    cylinder(.35,.41,shaft-.2,x,shaft/2+.10,z,bronze,firstTemple,18);
    for (const [rt,rb,h,dy] of [[.42,.36,.24,.12],[.60,.42,.46,.47],[.64,.60,.14,.77],[.50,.64,.63,1.15],[.54,.50,.24,1.58]]){
      cylinder(rt,rb,h,x,shaft+dy,z,patina,firstTemple,18);
    }
    cylinder(.49,.54,.46,x,shaft+1.88,z,patina,firstTemple,18);
    box(1,.22,1,x,porticoHeight-.12,z,bronze,firstTemple);
  }

  // The SUP Bible phase envelopes remain the only plan constraints. The streets,
  // roof footprints and masonry heights below are illustrative urban massing.
  const unitBox = new T.BoxGeometry();
  const massingMaterial = new T.MeshStandardMaterial({roughness: .92});
  const ground = (x, z) => elevAt(...ll(x, z));
  function massing(name, build) {
    const parts = [];
    build((x, y, z, w, h, d, angle, color) => parts.push({x, y, z, w, h, d, angle, color}));
    const mesh = new T.InstancedMesh(unitBox, massingMaterial, parts.length);
    const dummy = new T.Object3D();
    const tint = new T.Color();
    for (const [i, part] of parts.entries()) {
      dummy.position.set(part.x, part.y, part.z);
      dummy.scale.set(part.w, part.h, part.d);
      dummy.rotation.y = part.angle;
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, tint.setHex(part.color));
    }
    mesh.name = name;
    return mesh;
  }
  function walk(coordinates, spacing, visit) {
    const path = coordinates.map(point => xz(...point));
    for (let i = 1, offset = spacing / 2; i < path.length; i++) {
      const [x, z] = path[i - 1], [endX, endZ] = path[i];
      const length = Math.hypot(endX - x, endZ - z);
      const dx = (endX - x) / length, dz = (endZ - z) / length;
      for (; offset < length; offset += spacing) visit(x + dx * offset, z + dz * offset, dx, dz);
      offset -= length;
    }
  }
  function inside(x, z, polygon) {
    let hit = false;
    for (let i = 1; i < polygon.length; i++) {
      const [a, b] = polygon[i - 1], [c, d] = polygon[i];
      if ((b > z) !== (d > z) && x < a + (z - b) * (c - a) / (d - b)) hit = !hit;
    }
    return hit;
  }
  function buildNeighborhood(name, extent, route, clearings) {
    const polygon = extent.map(point => xz(...point));
    const roofColors = [0xb88b62, 0xc8a47a, 0xd3b18c, 0xa67e59];
    return massing(name, add => {
      let seed = 181;
      const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
      function building(x, z, width, depth, height, angle, color, dx, dz) {
        const platform = Math.max(ground(x,z), ground(x-dx*depth/2,z-dz*depth/2), ground(x+dx*depth/2,z+dz*depth/2));
        const foundation = platform - Math.min(ground(x,z),ground(x-dx*depth/2,z-dz*depth/2),ground(x+dx*depth/2,z+dz*depth/2)) + 2;
        add(x, platform + (height-foundation)/2, z, width, height+foundation, depth, angle, 0xcfb99c);
        add(x, platform+height, z, width+.32, .32, depth+.32, angle, color);
      }
      walk(route, 5, (x,z,dx,dz) => {
        add(x,ground(x,z)+.15,z,3.4,.25,5.2,Math.atan2(dx,dz),0xb5a086);
      });
      walk(route, 13, (x,z,dx,dz) => {
        const angle = Math.atan2(dx,dz);
        for (const side of [-1,1]) {
          for (const offset of [8,20,32,44,56,68]) {
            if (random() < (offset > 32 ? .52 : .17)) continue;
            const w = 6 + random()*4, d = 6 + random()*4;
            const lateral = side*(offset+(random()-.5)*4);
            const forward = (random()-.5)*5;
            const xc = x + dz*lateral + dx*forward, zc = z - dx*lateral + dz*forward;
            if (clearings.some(([cx,cz,r]) => Math.hypot(xc-cx,zc-cz)<r)) continue;
            if (![-1,1].every(f => [-1,1].every(g =>
              inside(xc+dz*f*(w/2+4)+dx*g*(d/2+2),zc-dx*f*(w/2+4)+dz*g*(d/2+2),polygon)))) continue;
            if (Math.abs(ground(xc+dz*w/2,zc-dx*w/2)-ground(xc-dz*w/2,zc+dx*w/2)) > 5) continue;
            const color = roofColors[Math.floor(random()*roofColors.length)];
            const height = 3.1+random()*2.5;
            const buildingAngle = angle+(random()-.5)*.28;
            if (random() < .27) {
              building(xc-dz*w*.18,zc+dx*w*.18,w*.62,d,height,buildingAngle,color,dx,dz);
              building(xc+dz*w*.32+dx*d*.26,zc-dx*w*.32+dz*d*.26,w*.38,d*.48,height-.8,buildingAngle,color,dx,dz);
            } else {
              building(xc,zc,w,d,height,buildingAngle,color,dx,dz);
            }
          }
        }
      });
    });
  }
  function cityWalls(name, polygon) {
    return massing(name, add => {
      walk(polygon, 5, (x,z,dx,dz) => {
        const y = ground(x,z), angle = Math.atan2(dx,dz);
        add(x,y+.10,z,2.7,3.7,5.5,angle,0xbeb1a2);
        add(x,y+1.95,z,2.9,.22,5.35,angle,0xe2ccb1);
      });
    });
  }
  const davidWalls = cityWalls('SUP Bible · David wall hypothesis', outlines.david);
  const solomonWalls = cityWalls('SUP Bible · Solomon wall hypothesis', outlines.solomon);
  const davidTown = buildNeighborhood('David ridge · illustrative dwellings', outlines.david, [
    [35.23517,31.77139], [35.23533,31.77207], [35.23554,31.77308],
    [35.23563,31.77392], [35.23566,31.77474], [35.23568,31.77540]
  ], [[areaGX,areaGZ,32]]);
  const royalSite = [35.23594,31.77691];
  const [royalX,royalZ] = xz(...royalSite);
  const solomonTown = buildNeighborhood('Ophel · illustrative dwellings', outlines.solomon, [
    [35.23568,31.77529], [35.23580,31.77587], [35.23591,31.77648],
    [35.23594,31.77691], [35.23598,31.77739], templeSite
  ], [[royalX,royalZ,28],[templeX,templeZ,37]]);
  const royalCourt = massing('Royal and temple precincts · schematic setting', add => {
    const y = ground(royalX,royalZ);
    add(royalX,y-2,royalZ,44,5,35,0,0xbda584);
    add(royalX-10,y+2,royalZ+2,17,9,25,0,0xe3c8a4);
    add(royalX+10,y+1,royalZ+8,14,6,11,0,0xd9c09d);
    add(royalX+6,y-1,royalZ-10,23,5,4,0,0xccaa83);
    // Small forecourt for visual context, with no Herodian retaining platform.
    const templeCourtY = firstTemple.position.y-1.2;
    add(templeX+10,templeCourtY-1.4,templeZ,58,3,36,0,0xdcc6a5);
  });

  const worldPoint = (group, x, y, z) => group.localToWorld(new T.Vector3(x,y,z));
  return {
    davidOutline, solomonOutline, areaG, firstTemple, exterior,
    davidTown, solomonTown, davidWalls, solomonWalls, royalCourt,
    royalLabel: new T.Vector3(royalX, ground(royalX,royalZ)+9, royalZ),
    areaGLabel: worldPoint(areaG,0,19,0),
    templeLabel: worldPoint(firstTemple,0,height+2,0),
    rooms: [
      ['지성소',worldPoint(firstTemple,back+inner/2,.4,0)],
      ['성소',worldPoint(firstTemple,inner/2,.4,0)],
      ['현관',worldPoint(firstTemple,front+porch/2,.4,0)],
    ]
  };
};
