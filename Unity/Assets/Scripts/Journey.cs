using System;
using System.Collections;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;
using UnityEngine.Rendering;
using Object=UnityEngine.Object;

namespace Gangho {
 public sealed class Journey:MonoBehaviour {
  sealed class Fighter {
   public readonly Transform root;
   public readonly Dictionary<string,Transform> bones=new Dictionary<string,Transform>();
   public float frozen,attack=-10,cooldown,walk,dash;
   public int hp=100;
   public Vector3 Pos { get=>root.position; set=>root.position=value; }
   readonly bool hero;
   public Fighter(MartialLibrary lib,Transform world,string role,Vector3 p){
    root=new GameObject(role).transform;root.SetParent(world,false);Pos=p;hero=role=="Hero";
    void Joint(string name,float x,float y,float z){
     var t=new GameObject(name).transform;t.SetParent(root,false);t.localPosition=new Vector3(x,y,z);
     var part=lib.Model(role+"/"+name,t).transform;part.localPosition=-t.localPosition;
     bones.Add(name,t);
    }
    Joint("Torso",0,0,0);Joint("Head",0,1.08f,0);Joint("Tail",-.12f,1.04f,-.21f);
    Joint("ArmL",-.226f,.969f,0);Joint("ArmR",.226f,.969f,0);
    Joint("LegL",-.128f,.556f,0);Joint("LegR",.128f,.556f,0);
    var blade=lib.Model(role+"/Blade",bones["ArmR"]).transform;
    blade.localPosition=-bones["ArmR"].localPosition;bones.Add("Blade",blade);
    if(!hero)root.rotation=Quaternion.Euler(0,180,0);
   }
   public void Animate(bool moving){
    if(frozen>Time.time)return;
    if(moving)walk+=10*Time.deltaTime;
    float cycle=moving?Mathf.Sin(walk):0;
    float hit=Mathf.Clamp01(1-Mathf.Abs(Time.time-attack-.155f)*5.2f);
    float t=Time.time+Pos.x*.6f;
    Pos=new Vector3(Pos.x,.032f*Mathf.Abs(cycle)+.012f*Mathf.Sin(3*t),Pos.z);
    bones["ArmL"].localRotation=Quaternion.Euler(29*cycle-6,0,0);
    bones["ArmR"].localRotation=Quaternion.Euler(-29*cycle-10-78*hit,-80*hit,25*hit);
    bones["LegL"].localRotation=Quaternion.Euler(-42*cycle,0,0);
    bones["LegR"].localRotation=Quaternion.Euler(42*cycle,0,0);
    bones["Head"].localRotation=Quaternion.Euler(0,6*Mathf.Sin(t*2)-8*cycle,0);
    bones["Tail"].localRotation=Quaternion.Euler(-19*Mathf.Sin(t*5)-(moving?24:0),12*Mathf.Sin(t*4),0);
    bones["Blade"].gameObject.SetActive(!hero||Time.time-attack<.56f);
   }
  }
  sealed class Batch {
   public Mesh mesh;
   public Material material;
   public Matrix4x4[] instances;
   public bool cast;
   public float radius;
   public void Reveal(Vector3 p,Vector3 eye){
    if(radius==0)return;
    var d=eye-p;d.y=0;d.Normalize();
    for(int i=0;i<instances.Length;i++){
     var m=instances[i];
     float x=m.m03-p.x,z=m.m23-p.z,depth=x*d.x+z*d.z;
     instances[i].m13=depth>.04f&&depth<9&&Mathf.Abs(z*d.x-x*d.z)<m.m11*radius+.21f?-90:0;
    }
   }
   public void Draw(){
    var rp=new RenderParams(material){shadowCastingMode=cast?ShadowCastingMode.On:ShadowCastingMode.Off,receiveShadows=true};
    Graphics.RenderMeshInstanced(rp,mesh,0,instances);
   }
  }
  MartialLibrary lib;
  Camera eye;
  GameObject sky;
  Material back;
  Light sunlight;
  Fighter hero;
  readonly List<Fighter> enemies=new List<Fighter>();
  readonly List<Batch> patches=new List<Batch>();
  readonly List<Object> transient=new List<Object>();
  Transform world;
  Region map;
  Font font;
  float angle,clock,available,until;
  int phase;
  string call="";
  Vector2 scroll;
  bool travel,replay;
  public bool autoPlay;
  public string startMap="valley";

  void Start(){
   Application.targetFrameRate=60;
   lib=new MartialLibrary();font=Resources.Load<Font>("Galmuri14");
   eye=new GameObject("Follow").AddComponent<Camera>();eye.tag="MainCamera";
   eye.nearClipPlane=.05f;eye.farClipPlane=150;eye.allowMSAA=true;
   eye.clearFlags=CameraClearFlags.SolidColor;eye.backgroundColor=new Color(.65f,.8f,.84f);
   sky=GameObject.CreatePrimitive(PrimitiveType.Quad);
   Destroy(sky.GetComponent<Collider>());sky.transform.SetParent(eye.transform,false);sky.transform.localPosition=Vector3.forward*99;
   sky.transform.localScale=new Vector3(232,138,1);
   back=new Material(Resources.Load<Shader>("Vista"));
   back.SetTexture("_BaseMap",Resources.Load<Texture2D>("Summit"));
   sky.GetComponent<Renderer>().sharedMaterial=back;sky.GetComponent<Renderer>().shadowCastingMode=ShadowCastingMode.Off;
   sunlight=new GameObject("Late morning").AddComponent<Light>();sunlight.type=LightType.Directional;
   sunlight.transform.rotation=Quaternion.LookRotation(new Vector3(-10,-15,-4));
   sunlight.color=new Color(1,.93f,.78f);sunlight.intensity=1.32f;
   sunlight.shadows=LightShadows.Soft;sunlight.shadowNormalBias=.29f;
   RenderSettings.sun=sunlight;RenderSettings.fog=true;RenderSettings.fogMode=FogMode.ExponentialSquared;
   RenderSettings.fogDensity=.016f;RenderSettings.fogColor=new Color(.81f,.91f,.8f);
   Enter(startMap,autoPlay);
  }
  void Ground(){
   var mesh=new Mesh{name="Walkable terrain",indexFormat=IndexFormat.UInt32};
   var verts=new List<Vector3>();var colors=new List<Color>();var uv=new List<Vector2>();var indices=new List<int>();
   for(int j=0;j<map.h;j++)for(int i=0;i<map.w;i++){
    int n=verts.Count,k=map.tiles[i+j*map.w];
    Color c=map.room?new Color(.44f,.23f,.11f):k==2?new Color(.12f,.39f,.5f):map.zone==2?new Color(.9f,.96f,1):
     map.zone==3?new Color(.95f,.66f,.28f):k!=0?new Color(.75f,.52f,.26f):new Color(.33f,.51f,.13f);
    for(int l=0;l<4;l++){
     float x=l%2,z=l/2;verts.Add(new Vector3((i+x)*2,-.017f,-(j+z)*2));colors.Add(c);uv.Add(new Vector2(x,1-z));
    }
    indices.AddRange(new[]{n,n+1,n+2,n+2,n+1,n+3});
   }
   mesh.SetVertices(verts);mesh.SetUVs(0,uv);mesh.SetColors(colors);mesh.SetTriangles(indices,0);mesh.RecalculateNormals();
   var obj=new GameObject("Floor");obj.transform.SetParent(world,false);
   obj.AddComponent<MeshFilter>().sharedMesh=mesh;
   var floor=new Material(lib.silk);floor.SetTexture("_BaseMap",Resources.Load<Texture2D>("Trail"));
   floor.SetColor("_BaseColor",Color.white*1.68f);
   obj.AddComponent<MeshRenderer>().sharedMaterial=floor;transient.Add(mesh);transient.Add(floor);
  }
  void Populate(){
   var groups=new Dictionary<string,List<Matrix4x4>>();
   void Place(string key,float x,float z,float scale,float yaw){
    if(!groups.TryGetValue(key,out var list)){list=new List<Matrix4x4>();groups[key]=list;}
    list.Add(Matrix4x4.TRS(new Vector3(x,0,z),Quaternion.Euler(0,yaw,0),Vector3.one*scale));
   }
   foreach(var p in map.items)Place(p.key,p.x,p.z,p.s,p.ry);
   if(map.grass!=null&&map.grass.Length>0){
    var g=map.grass;
    for(int j=0;j<g.Length;j+=5)Place(g[j+4]>0?"Bloom":"Grass",g[j],g[j+1],g[j+2],g[j+3]);
   }else if(!map.room){
    for(int i=0;i<map.tiles.Length;i++)if(map.tiles[i]==0&&map.solids[i]==0)for(int j=0;j<3;j++){
     int h=3*i+j;
     Place(map.zone==2?"Frostgrass":map.zone==3?"GoldGrass":"Grass",2*(i%map.w)+1+.85f*Mathf.Sin(h),-2*(i/map.w)-1+.82f*Mathf.Cos(h*4.5f),.55f,h%80);
    }
   }
   foreach(var pair in groups){
    bool grass=pair.Key.EndsWith("grass",StringComparison.OrdinalIgnoreCase)||pair.Key=="Bloom";
    float radius=pair.Key switch{
     "House"=>3.05f,"Panel"=>1.1f,"Ridge"=>1,"Maple"=>1.87f,"Pine"=>1.94f,
     "Plum"=>1.88f,"Fir"=>1.41f,"Shelf"=>.94f,_=>0
    };
    for(int k=0;k<pair.Value.Count;k+=500){
     var data=pair.Value.GetRange(k,Mathf.Min(500,pair.Value.Count-k)).ToArray();
     patches.Add(new Batch{radius=radius,instances=data,mesh=lib.meshes[pair.Key],material=grass?lib.wind:lib.silk,cast=!grass});
    }
   }
  }
  void Enter(string id,bool auto){
   StopAllCoroutines();
   if(world)Destroy(world.gameObject);
   foreach(var obj in transient)Destroy(obj);transient.Clear();enemies.Clear();patches.Clear();
   map=lib.regions.FirstOrDefault(m=>m.id==id)??lib.regions.First(m=>m.id=="valley");
   world=new GameObject(map.name).transform;
   back.SetTexture("_BaseMap",Resources.Load<Texture2D>(map.zone<0?"Summit":"Provinces"));
   back.SetTextureScale("_BaseMap",map.zone<0?Vector2.one:new Vector2(.475f,.232f));
   back.SetTextureOffset("_BaseMap",map.zone<0?Vector2.zero:new Vector2(.2625f,(3-map.zone)*.25f+.009f));
   sunlight.color=map.room?new Color(1,.76f,.52f):new Color(1,.93f,.78f);
   angle=0;phase=0;clock=Time.time;available=until=0;replay=auto;travel=false;
   Ground();Populate();hero=new Fighter(lib,world,"Hero",map.Spawn());
   if(!map.room){
    float[] xs={-1.6f,2.12f,-4.63f,.23f,5.2f,-2.5f},zs={7.2f,9.15f,10.45f,12.75f,12.81f,15.4f};
    string[] types={"Rogue","Guard","Monk"};
    for(int i=0;i<xs.Length;i++){
     var p=hero.Pos+new Vector3(xs[i],0,zs[i]);
     if(map.Open(p))enemies.Add(new Fighter(lib,world,types[i%3],p));
    }
   }
  }
  void Step(Fighter a,Vector3 motion){
   var dx=Vector3.right*motion.x;var dz=Vector3.forward*motion.z;
   if(map.Open(a.Pos+dx))a.Pos+=dx;
   if(map.Open(a.Pos+dz))a.Pos+=dz;
  }
  void Face(Fighter a,Vector3 d){d.y=0;if(d.sqrMagnitude>.0001f)a.root.rotation=Quaternion.LookRotation(d);}
  IEnumerator Freeze(Vector3 pos){
   var ice=lib.Model("Ice",world,lib.ice);ice.transform.position=pos;
   var ring=new GameObject("Frost wave").AddComponent<LineRenderer>();
   ring.transform.SetParent(world,false);ring.transform.position=pos+Vector3.up*.055f;
   ring.useWorldSpace=false;ring.sharedMaterial=lib.shine;ring.loop=true;ring.positionCount=42;
   ring.startColor=ring.endColor=new Color(.1f,.68f,.93f);
   for(int i=0;i<42;i++)ring.SetPosition(i,Quaternion.Euler(0,i*360f/42,0)*Vector3.forward);
   var shards=new Transform[12];
   for(int i=0;i<shards.Length;i++)shards[i]=lib.Model("Ice",world,lib.ice).transform;
   for(float t=0;t<2.25f;t+=Time.deltaTime){
    ice.transform.localScale=Vector3.one*Mathf.Min(1,t*4,(2.25f-t)*3);
    ring.transform.localScale=Vector3.one*(.23f+1.54f*Mathf.Sqrt(t));ring.widthMultiplier=.059f*Mathf.Max(0,1-t);
    for(int i=0;i<shards.Length;i++){
     var d=Quaternion.Euler(0,i*137+t*28,0)*Vector3.forward;
     shards[i].position=pos+d*(.28f+Mathf.Sqrt(t))+
      Vector3.up*(.2f+(2.9f+i%4*.64f)*t-2.84f*t*t);
     shards[i].localScale=Vector3.one*Mathf.Max(0,.052f-.03f*t);
     shards[i].rotation=Quaternion.Euler(i*30,t*112,47*t);
    }
    yield return null;
   }
   foreach(var shard in shards)Destroy(shard.gameObject);
   Destroy(ring.gameObject);Destroy(ice);
  }
  IEnumerator Arc(Fighter a,bool wide){
   var obj=new GameObject("Qi");obj.transform.SetParent(world,false);
   var ribbon=obj.AddComponent<LineRenderer>();ribbon.sharedMaterial=lib.shine;ribbon.positionCount=43;ribbon.useWorldSpace=false;
   ribbon.startColor=wide?Color.cyan:a==hero?new Color(1,.7f,.24f):new Color(1,.16f,.08f);ribbon.endColor=Color.white;
   obj.transform.SetPositionAndRotation(a.Pos+Vector3.up*.68f,a.root.rotation);
   for(int j=0;j<43;j++){
    float angle=(j/42f-.5f)*(wide?6.283185f:2.4f);
    ribbon.SetPosition(j,new Vector3(Mathf.Sin(angle),.11f*Mathf.Sin(angle),Mathf.Cos(angle)));
   }
   for(float t=0;t<.36f;t+=Time.deltaTime){
    obj.transform.localScale=Vector3.one*(1.35f+t*(wide?8:3));ribbon.widthMultiplier=.14f*(1-t/.36f);yield return null;
   }
   Destroy(obj);
  }
  void Attack(int k){
   if(Time.time<available)return;
   if(hero.hp<=0||(!map.room&&enemies.All(e=>e.hp<=0))){Enter(map.id,false);return;}
   available=Time.time+(k==0?.38f:k==1?.54f:k==2?.75f:1.14f);
   if(k==1){hero.dash=Time.time+.21f;return;}
   var targets=enemies.Where(e=>e.hp>0).OrderBy(e=>(e.Pos-hero.Pos).sqrMagnitude).ToList();
   if(targets.Count>0)Face(hero,targets[0].Pos-hero.Pos);
   hero.attack=Time.time;StartCoroutine(Arc(hero,k>1));
   if(k>1){call=k==2?"빙백신장":"빙하세계";until=Time.time+1;}
   foreach(var e in targets){
    if(Vector3.Distance(hero.Pos,e.Pos)>(k==0?2.5f:18))break;
    if(k>1){e.frozen=Time.time+2.25f;StartCoroutine(Freeze(e.Pos));}
    e.hp-=k==0?37:k==2?44:57;
    if(e.hp<=0)e.root.gameObject.SetActive(false);
    if(k==2)break;
   }
  }
  void Update(){
   if(Input.GetKeyDown(KeyCode.M))travel=!travel;
   if(Input.GetKeyDown(KeyCode.E)&&!travel){
    foreach(var gate in map.gates){
     if(Vector3.Distance(hero.Pos,new Vector3(gate.x*2,0,-gate.y*2))>3.4f)continue;
     if(!lib.regions.Any(m=>m.id==gate.to))continue;
     Enter(gate.to,false);
     var landing=new Vector3(gate.tx*2,0,-gate.ty*2);
     if(map.Open(landing))hero.Pos=landing;
     break;
    }
   }
   if(Input.GetKeyDown(KeyCode.R))Enter(map.id,false);
   if(Input.GetKeyDown(KeyCode.Space)){if(replay)replay=false;else Enter("valley",true);}
   if(travel)return;
   if(Input.GetMouseButton(1)){angle+=Input.GetAxisRaw("Mouse X")*3;replay=false;}
   var input=new Vector3(Input.GetAxisRaw("Horizontal"),0,Input.GetAxisRaw("Vertical")).normalized;
   if(Input.touchCount>0){
    var touch=Input.GetTouch(0);
    if(touch.position.x<Screen.width*.4f&&touch.position.y<Screen.height*.68f){
     var d=touch.position-new Vector2(Screen.width*.18f,Screen.height*.31f);
     input=Vector3.ClampMagnitude(new Vector3(d.x,0,d.y)/70,1);
    }
   }
   if(input.sqrMagnitude>0)replay=false;
   int k=Input.GetKeyDown(KeyCode.J)?0:Input.GetKeyDown(KeyCode.K)?1:Input.GetKeyDown(KeyCode.U)?2:Input.GetKeyDown(KeyCode.I)?3:-1;
   if(k>=0){replay=false;Attack(k);}
   if(replay){
    float elapsed=Time.time-clock;
    if(elapsed<1.43f)input.z=.68f;
    if(elapsed>1.6f&&phase==0){phase++;Attack(2);}
    if(elapsed>3.8f&&phase==1){phase++;Attack(3);}
    if(elapsed>6.8f)Enter("valley",true);
   }
   if(hero.hp>0){
    Vector3 dir=Quaternion.Euler(0,angle,0)*input;
    if(Time.time<hero.dash)Step(hero,hero.root.forward*(14*Time.deltaTime));
    else{Face(hero,dir);Step(hero,dir*(3.52f*Time.deltaTime));}
    hero.Animate(input.sqrMagnitude>0);
   }
   foreach(var e in enemies){
    if(e.hp<=0||e.frozen>Time.time)continue;
    var delta=hero.Pos-e.Pos;delta.y=0;Face(e,delta);
    bool follow=!replay&&hero.hp>0&&delta.magnitude<6.9f;
    bool run=follow&&delta.magnitude>1.39f;
    if(run)Step(e,delta.normalized*(1.18f*Time.deltaTime));
    else if(follow&&e.cooldown<Time.time){
     e.attack=Time.time;e.cooldown=Time.time+1.78f;
     StartCoroutine(Arc(e,false));if(Time.time>hero.dash)hero.hp=Math.Max(0,hero.hp-7);
    }
    e.Animate(run);
   }
  }
  void LateUpdate(){
   var forward=Quaternion.Euler(0,angle,0)*Vector3.forward;
   eye.fieldOfView=Screen.width<Screen.height?54:40;
   float height=200*Mathf.Tan(eye.fieldOfView*Mathf.Deg2Rad*.5f);
   sky.transform.localScale=new Vector3(height*eye.aspect,height,1);
   eye.transform.position=hero.Pos-forward*8.21f+Vector3.up*(map.room?5:3.17f);
   eye.transform.LookAt(hero.Pos+forward*2+Vector3.up*1.46f);
   foreach(var p in patches){p.Reveal(hero.Pos,eye.transform.position);p.Draw();}
  }
  void OnGUI(){
   if(map==null)return;
   GUI.skin.font=font;
   float scale=Mathf.Min(Screen.width/1100f,Screen.height/650f);
   GUI.matrix=Matrix4x4.Scale(Vector3.one*scale);
   float w=Screen.width/scale,h=Screen.height/scale;
   GUI.skin.button.fontSize=17;GUI.skin.box.fontSize=19;
   GUI.Box(new Rect(22,24,260,36),map.name+"    체력 "+hero.hp+" / 100");
   if(GUI.Button(new Rect(w-324,22,146,40),"지역 이동  M"))travel=!travel;
   if(GUI.Button(new Rect(w-168,22,146,40),replay?"직접 조작":"자동 시연")){
    if(replay)replay=false;else Enter("valley",true);
   }
   string[] acts={"J   베기","K   경공","U   빙백신장","I   빙하세계"};
   for(int i=0;i<4;i++)if(GUI.Button(new Rect(w-570+138*i,h-70,131,47),acts[i])){
    replay=false;Attack(i);
   }
   GUI.Box(new Rect(20,h-66,465,40),"WASD 이동   ·   우클릭 회전   ·   E 출입   ·   R 재시작");
   string title=hero.hp<=0?"패배 · R 다시 시작":!map.room&&enemies.All(a=>a.hp<=0)?"수련 완료 · R 다시 시작":Time.time<until?call:"";
   if(title!="")GUI.Box(new Rect(w/2-158,91,316,38),title);
   if(travel){
    GUI.Box(new Rect(w/2-360,83,720,h-171),"강호 유람");
    scroll=GUI.BeginScrollView(new Rect(w/2-346,124,694,h-225),scroll,new Rect(0,0,652,52*((lib.regions.Length+3)/4)));
    for(int i=0;i<lib.regions.Length;i++)if(GUI.Button(new Rect(i%4*165,i/4*52,160,45),lib.regions[i].name))Enter(lib.regions[i].id,false);
    GUI.EndScrollView();
   }
  }
  void OnDestroy(){lib?.Dispose();foreach(var obj in transient)Destroy(obj);}
 }
}
