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
  // A terraced retaining face on the eastern slope, simplified from the Area G section.
  const stone = 0xcbb08b, tan = 0xe2c694;
  const masonry = [0xa89b83, 0xb1a58f, 0xbab09c, 0xc2b398, 0xa3957d];
  const backEdge=-17, course=1.25, courses=14;
  for(let row=0;row<courses;row++){
    const faceX=13.2-row*.67, centerZ=Math.sin(row*.62)*1.5;
    const span=19+Math.sin(row*.66)*1.9, y=row*course+course/2;
    box(faceX-backEdge,course,span,(faceX+backEdge)/2,y,centerZ,0xb5a48d,areaG);
    const count=11+row%3;
    for(let j=0;j<count;j++){
      const dz=span/count;
      const z=centerZ-span/2+(j+.5)*dz;
      const color=masonry[(row*7+j*3)%masonry.length];
      const stoneHeight=course*(.77+.16*Math.sin(j*3.4+row));
      box(.46+.31*Math.cos(j*1.7+row),stoneHeight,dz*.95,faceX+.09,y,z,color,areaG);
    }
  }
  const firstTemple = new T.Group();
  firstTemple.name = 'Solomon temple, textual reconstruction';
  const templeSite = [35.236, 31.77812];
  const [templeX, templeZ] = xz(...templeSite);
  firstTemple.position.set(templeX, elevAt(...templeSite) + .7, templeZ);
  const exterior = new T.Group();
  firstTemple.add(exterior);

  // Use a display cubit of .45 m. The east-facing porch and room proportions follow 1 Kings 6.
  const cubit = .45;
  const length = 60*cubit, width = 20*cubit, height = 30*cubit, porch = 10*cubit, inner = 20*cubit;
  const front = length/2, back = -front, half = width/2;
  const thickness = .56, floor = .45;
  const wall = 0xe5d1ab, roof = 0xb59163, wood = 0x895f36, gold = 0xb98030;
  box(length+porch+.6, floor, width+.7, porch/2, -floor/2, 0, stone, firstTemple);
  box(inner, .11, width, back+inner/2, .06, 0, 0xd6aa58, firstTemple);
  box(length-inner, .11, width, inner/2, .06, 0, tan, firstTemple);
  box(porch, .11, width, front+porch/2, .06, 0, stone, firstTemple);
  box(thickness, height, width+thickness, back-thickness/2, height/2, 0, wall, firstTemple);
  box(length, height, thickness, 0, height/2, -half-thickness/2, wall, firstTemple);
  box(length, height, thickness, 0, height/2, half+thickness/2, wall, exterior);
  const door = 2.25, jamb = (width-door)/2;
  for (const side of [-1,1]) {
    const z = side*(door+jamb)/2;
    box(thickness, height, jamb, front+thickness/2, height/2, z, wall, exterior);
    box(.29, 3.1, jamb, back+inner, 1.55, z, wood, firstTemple);
    box(porch, 6, .53, front+porch/2, 3, side*(half+.17), wall, exterior);
  }
  box(thickness, height-4.8, door, front+thickness/2, 4.8+(height-4.8)/2, 0, wall, exterior);
  box(length+.7, .62, width+1.2, 0, height+.29, 0, roof, exterior);
  box(porch+.65, .45, width+1.2, front+porch/2, 6.25, 0, roof, exterior);

  // The lateral rooms are shown as three tiers. Exterior detail is schematic.
  for (let level=0; level<3; level++) {
    const depth=(5+level)*cubit, tier=5*cubit;
    for (const side of [-1,1]) {
      const g=side<0 ? firstTemple : exterior;
      const z=side*(half+thickness+depth/2);
      box(length+.25,tier,depth,0,level*tier+tier/2,z,level%2?tan:stone,g);
      box(length+.4,.14,depth+.15,0,(level+1)*tier+.025,z,roof,g);
    }
  }
  for (const z of [-2.7,2.7]) {
    const x=front+porch+.65, shaft=18*cubit, capital=5*cubit;
    cylinder(.32,.39,shaft,x,shaft/2,z,gold,firstTemple,14);
    cylinder(.57,.32,capital,x,shaft+capital/2,z,gold,firstTemple,14);
  }

  const worldPoint = (group, x, y, z) => group.localToWorld(new T.Vector3(x,y,z));
  return {
    davidOutline, solomonOutline, areaG, firstTemple, exterior,
    areaGLabel: worldPoint(areaG,0,19,0),
    templeLabel: worldPoint(firstTemple,0,height+2,0),
    rooms: [
      ['지성소',worldPoint(firstTemple,back+inner/2,.4,0)],
      ['성소',worldPoint(firstTemple,inner/2,.4,0)],
      ['현관',worldPoint(firstTemple,front+porch/2,.4,0)],
    ]
  };
};
