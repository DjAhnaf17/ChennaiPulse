import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type {VehicleFilter} from '../types/pilot'

// Vehicles face +X. Distances are relative to a four-metre sedan.
function vehicle(auto:boolean) {
  const group=new T.Group()
  const yellow=0xffad0b, black=0x132233, glass=0x24566a, white=0xf7ffff
  function part(shape:T.BufferGeometry,color:number,x:number,y:number,z:number){
    const mesh=new T.Mesh(shape,new T.MeshStandardMaterial({color,roughness:.46,metalness:.12}))
    mesh.position.set(x,y,z)
    group.add(mesh)
    return mesh
  }
  function box(color:number,x:number,y:number,z:number,w:number,h:number,d:number,r=.03){
    return part(new RoundedBoxGeometry(w,h,d,2,r),color,x,y,z)
  }
  function wheel(x:number,z:number){
    for(const [r,w,c] of [[.34,.22,0x080e16],[.205,.24,0xbad0de],[.085,.25,black]]){
      part(new T.CylinderGeometry(r,r,w,24),c,x,.34,z).rotation.x=Math.PI/2
    }
  }
  for(const side of [-1,1]){
    wheel(auto?-.87:-1.28,side*(auto?.65:.82))
    if(!auto)wheel(1.28,.82*side)
  }
  if(auto){
    wheel(1.23,0)
    box(yellow,-.18,.62,0,2.44,.53,1.43,.14)
    box(black,-.28,.88,0,1.58,.12,1.45)
    box(yellow,-1.08,1.08,0,.62,.77,1.44,.12)
    box(black,-1.18,1.46,0,.33,.77,1.42,.13)
    box(black,-.71,1,0,.42,.37,1.22,.1)
    box(black,.31,1,0,.39,.35,.57,.12)
    box(yellow,.91,.98,0,.48,.58,1.32,.19)
    box(black,.94,1.49,0,.15,.75,1.38).rotation.z=.23
    box(glass,1.02,1.49,0,.06,.6,1.24).rotation.z=.23
    box(black,-.2,1.92,0,2.47,.35,1.59,.17)
    box(yellow,1.31,.72,0,.57,.15,.36,.07)
    box(white,1.17,1,0,.09,.25,.33,.1)
    for(const s of [-1,1]){
      box(black,-.04,1.4,s*.67,.064,.99,.07)
      box(yellow,.91,1.5,s*.66,.055,.73,.065).rotation.z=.23
      box(black,.87,1.31,s*.79,.16,.15,.17,.06)
      box(0xff5510,1.13,1.02,s*.49,.09,.12,.14)
      box(0xef3524,-1.39,.88,s*.52,.07,.25,.15)
    }
  }else{
    box(white,0,.74,0,4.02,.82,1.79,.26)
    box(glass,-.16,1.23,0,2.57,.86,1.68,.4)
    box(white,-.24,1.61,0,1.75,.16,1.44,.08)
    box(yellow,-.2,1.79,0,.44,.21,.55,.07)
    box(black,1.99,.68,0,.05,.29,.86)
    box(yellow,2.026,.61,0,.03,.13,.43)
    for(const s of [-1,1]){
      box(black,-.19,1.27,.837*s,.095,.6,.05)
      box(yellow,0,.84,.896*s,3.68,.12,.022)
      box(white,.78,1.18,.926*s,.23,.13,.21,.06)
      box(0xfff1a4,1.954,.91,s*.59,.1,.19,.39,.07)
      box(0xff322b,-1.96,.87,s*.61,.09,.23,.37)
      for(const x of [-.85,.13])box(black,x,.989,s*.88,.22,.05,.03)
    }
  }
  return group
}

export function fleet(canvas:HTMLCanvasElement){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
  const scene=new T.Scene()
  const camera=new T.OrthographicCamera(-5,5,3,-3,.1,100)
  camera.position.set(0,4,11)
  camera.lookAt(0,.92,0)
  const sun=new T.DirectionalLight(0xfff3dd,3)
  sun.position.set(5,7,4)
  const rim=new T.DirectionalLight(0x87dfff,3)
  rim.position.set(-4,3,-3)
  const auto=vehicle(true),cab=vehicle(false)
  scene.add(new T.HemisphereLight(0xffffff,0x657a9c,1.7),sun,rim,auto,cab)
  function draw(mode:VehicleFilter,degrees:number,width:number,height:number){
    const both=mode==='All'
    auto.visible=mode!=='Cab'
    cab.visible=mode!=='Auto'
    auto.position.x=both?-2.17:0
    cab.position.x=both?1.91:0
    auto.rotation.y=-degrees*Math.PI/180
    cab.rotation.y=both?Math.PI-auto.rotation.y:auto.rotation.y
    const half=Math.max(both?4.6:2.64,1.66*width/height)
    camera.left=-half;camera.right=half
    camera.top=half*height/width;camera.bottom=-camera.top
    camera.updateProjectionMatrix()
    renderer.setSize(width,height,false)
    renderer.render(scene,camera)
  }
  const icons={} as Record<VehicleFilter,string>
  for(const mode of ['All','Auto','Cab'] as const){
    draw(mode,33,mode==='All'?240:130,90)
    icons[mode]=canvas.toDataURL()
  }
  return {draw,icons,dispose(){
    scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose()}})
    renderer.dispose()
  }}
}
