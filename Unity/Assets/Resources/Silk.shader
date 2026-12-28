Shader "Gangho/Silk" {
 Properties{
  _BaseMap("Pigment",2D)="white"{}
  _BaseColor("Tint",Color)=(1,1,1,1)
  _Wind("Wind",Float)=0
  _Glow("Radiance",Float)=0
  _Cull("Cull",Float)=0
 }
 SubShader{
  Tags{"RenderType"="Opaque" "RenderPipeline"="UniversalPipeline"}
  Pass{
   Tags{"LightMode"="UniversalForward"}
   Cull Off
   HLSLPROGRAM
   #pragma vertex vert
   #pragma fragment frag
   #pragma multi_compile_instancing
   #pragma multi_compile_fog
   #pragma multi_compile _ _MAIN_LIGHT_SHADOWS _MAIN_LIGHT_SHADOWS_CASCADE
   #pragma multi_compile_fragment _ _SHADOWS_SOFT
   #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"
   TEXTURE2D(_BaseMap);SAMPLER(sampler_BaseMap);
   CBUFFER_START(UnityPerMaterial)
   float4 _BaseMap_ST;
   float4 _BaseColor;
   float _Wind, _Glow;
   CBUFFER_END
   struct In {float4 pos:POSITION;float3 n:NORMAL;half4 color:COLOR;float2 uv:TEXCOORD0; UNITY_VERTEX_INPUT_INSTANCE_ID};
   struct Out {float4 pos:SV_POSITION;float3 n:TEXCOORD0;half4 color:COLOR;float3 ws:TEXCOORD1;float2 uv:TEXCOORD2;half fog:TEXCOORD3;};
   Out vert(In v){
    UNITY_SETUP_INSTANCE_ID(v);
    Out o;
    o.ws=TransformObjectToWorld(v.pos.xyz);
    o.ws.x+=_Wind*v.pos.y*v.pos.y*sin(_Time.y*2.7+o.ws.x*1.45-o.ws.z*.72)*.75;
    o.pos=TransformWorldToHClip(o.ws);
    o.n=TransformObjectToWorldNormal(v.n);
    o.color=v.color*_BaseColor;
    o.uv=TRANSFORM_TEX(v.uv,_BaseMap);
    o.fog=ComputeFogFactor(o.pos.z);
    return o;
   }
   half4 frag(Out i):SV_Target{
    half3 baseCol=i.color.rgb*SAMPLE_TEXTURE2D(_BaseMap,sampler_BaseMap,i.uv).rgb;
    Light sun=GetMainLight(TransformWorldToShadowCoord(i.ws));
    half3 n=SafeNormalize(i.n);
    half d=saturate(dot(n,sun.direction)*.78+.22);
    half rim=pow(1-saturate(abs(dot(n,GetWorldSpaceNormalizeViewDir(i.ws)))),4);
    half3 lit=half3(.34,.31,.30)+saturate(n.y)*half3(.14,.19,.24)+sun.color*d*sun.shadowAttenuation;
    return half4(MixFog(baseCol*(lit+_Glow)+rim*d*.09,i.fog),1);
   }
   ENDHLSL
  }
  UsePass "Universal Render Pipeline/Lit/ShadowCaster"
 }
}
