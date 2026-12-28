using UnityEngine;
using System;
using System.IO;
using System.Text;
using System.Collections.Generic;
using UnityEngine.Rendering;

namespace Gangho {
 [Serializable] public sealed class Atlas { public Region[] maps; }
 [Serializable] public sealed class Region {
  public string id,name;
  public int w,h,zone;
  public bool room;
  public int[] tiles,solids;
  public Item[] items;
  public Gate[] gates;
  public float[] grass;
  public bool Open(Vector3 p) {
   return p.x>.5f && p.z<-.5f && p.x<2*w-.5f && p.z> -2*h+.5f &&
    solids[(int)(-p.z*.5f)*w+(int)(p.x*.5f)]==0;
  }
  public Vector3 Spawn(){
   if(id=="valley")return new Vector3(26,0,-40);
   float best=float.MaxValue;
   Vector3 p=new Vector3(w,0,-h);
   for(int i=0;i<solids.Length;i++){
    if(solids[i]!=0)continue;
    var loc=new Vector3(i%w*2+1,0,-(i/w)*2-1);
    var d=(loc-new Vector3(w,0,-h*1.26f)).sqrMagnitude;
    if(d<best){best=d;p=loc;}
   }
   return p;
  }
 }
 [Serializable] public sealed class Item { public string key; public float x,z,s,ry; }
 [Serializable] public sealed class Gate { public string to; public float x,y,tx,ty; }

 public sealed class MartialLibrary : IDisposable {
  public readonly Dictionary<string,Mesh> meshes=new Dictionary<string,Mesh>();
  public readonly Material silk,wind,ice,shine;
  public readonly Region[] regions;
  static Vector3[] Vectors(BinaryReader b,int count) {
   var result=new Vector3[count];
   for(int i=0;i<count;i++)result[i]=new Vector3(b.ReadSingle(),b.ReadSingle(),b.ReadSingle());
   return result;
  }
  public MartialLibrary(){
   regions=JsonUtility.FromJson<Atlas>(Resources.Load<TextAsset>("World").text).maps;
   using(var b=new BinaryReader(new MemoryStream(Resources.Load<TextAsset>("Martial").bytes))){
    if(b.ReadUInt32()!=0x314d4847)throw new InvalidDataException("GHM1");
    int total=b.ReadInt32();
    for(int j=0;j<total;j++){
     string key=Encoding.ASCII.GetString(b.ReadBytes(32)).TrimEnd('\0');
     int n=b.ReadInt32(),l=b.ReadInt32();
     var mesh=new Mesh{name=key,vertices=Vectors(b,n),normals=Vectors(b,n)};
     var colors=new Color[n];
     for(int i=0;i<n;i++){
      Color s=new Color32(b.ReadByte(),b.ReadByte(),b.ReadByte(),b.ReadByte());
      colors[i]=QualitySettings.activeColorSpace==ColorSpace.Linear?s.linear:s;
     }
     mesh.colors=colors;
     var indices=new int[l];
     for(int i=0;i<l;i++)indices[i]=b.ReadInt32();
     mesh.triangles=indices;mesh.RecalculateBounds();meshes.Add(key,mesh);
    }
   }
   silk=new Material(Resources.Load<Shader>("Silk")){enableInstancing=true};
   wind=new Material(silk);wind.SetFloat("_Wind",1);
   ice=new Material(silk);ice.SetFloat("_Glow",1.6f);
   shine=new Material(silk);shine.SetFloat("_Glow",3f);
  }
  public GameObject Model(string key,Transform parent,Material material=null){
   var obj=new GameObject(key);
   obj.transform.SetParent(parent,false);
   obj.AddComponent<MeshFilter>().sharedMesh=meshes[key];
   obj.AddComponent<MeshRenderer>().sharedMaterial=material??silk;
   return obj;
  }
  public void Dispose(){
   foreach(var mesh in meshes.Values)UnityEngine.Object.Destroy(mesh);
   foreach(var m in new[]{silk,wind,ice,shine})UnityEngine.Object.Destroy(m);
  }
 }
}
