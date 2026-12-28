using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
using System;
using System.IO;

namespace Gangho.Editor {
 public static class Setup {
  const string PathToScene="Assets/Scenes/Cheongpung.unity";
  const string PathToURP="Assets/JianghuURP.asset";
  [InitializeOnLoadMethod]
  static void AfterImport(){
   if(!Application.isBatchMode)EditorApplication.delayCall+=FirstOpen;
  }
  static void FirstOpen(){
   if(EditorApplication.isCompiling||EditorApplication.isUpdating){
    EditorApplication.delayCall+=FirstOpen;return;
   }
   if(File.Exists(PathToURP)||EditorApplication.isPlayingOrWillChangePlaymode)return;
   Configure();
   var scene=EditorSceneManager.GetActiveScene();
   if(!scene.isDirty&&string.IsNullOrEmpty(scene.path))EditorSceneManager.OpenScene(PathToScene);
  }
  [MenuItem("Gangho/Configure URP")]
  public static void Configure(){
   var urp=AssetDatabase.LoadAssetAtPath<UniversalRenderPipelineAsset>(PathToURP);
   if(!urp){
    urp=UniversalRenderPipelineAsset.Create();
    urp.LoadBuiltinRendererData();
    urp.msaaSampleCount=4;urp.shadowDistance=47;
    AssetDatabase.CreateAsset(urp,PathToURP);
   }
   GraphicsSettings.defaultRenderPipeline=urp;
   QualitySettings.renderPipeline=urp;
   EditorBuildSettings.scenes=new[]{new EditorBuildSettingsScene(PathToScene,true)};
   AssetDatabase.SaveAssets();
  }
  [MenuItem("Gangho/Build current platform")]
  public static void Build(){
   Configure();
   var target=EditorUserBuildSettings.activeBuildTarget;
   string path=target==BuildTarget.WebGL?"Builds/Web":target==BuildTarget.StandaloneWindows64?"Builds/Windows/Gangho.exe":
    target==BuildTarget.StandaloneOSX?"Builds/Gangho.app":target==BuildTarget.StandaloneLinux64?"Builds/Linux/Gangho.x86_64":
    throw new NotSupportedException(target.ToString());
   Directory.CreateDirectory(Path.GetDirectoryName(path));
   var result=BuildPipeline.BuildPlayer(new[]{PathToScene},path,target,BuildOptions.None);
   if(result.summary.result!=UnityEditor.Build.Reporting.BuildResult.Succeeded)
    throw new Exception("Gangho player build failed: "+result.summary.result);
  }
 }
}
