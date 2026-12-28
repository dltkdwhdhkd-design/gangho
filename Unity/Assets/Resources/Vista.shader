Shader "Gangho/Vista"{
 Properties{_BaseMap("Vista",2D)="white"{}}
 SubShader{
  Tags{"RenderType"="Opaque" "Queue"="Background" "RenderPipeline"="UniversalPipeline"}
  Pass{
   ZWrite Off
   Cull Off
   HLSLPROGRAM
   #pragma vertex vert
   #pragma fragment frag
   #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
   TEXTURE2D(_BaseMap);SAMPLER(sampler_BaseMap);
   float4 _BaseMap_ST;
   struct Out{float4 p:SV_POSITION;float2 uv:TEXCOORD0;};
   Out vert(float3 position:POSITION,float2 uv:TEXCOORD0){
    Out o;o.p=TransformObjectToHClip(position);o.uv=TRANSFORM_TEX(uv,_BaseMap);return o;
   }
   half4 frag(Out i):SV_Target{return SAMPLE_TEXTURE2D(_BaseMap,sampler_BaseMap,i.uv);}
   ENDHLSL
  }
 }
}
