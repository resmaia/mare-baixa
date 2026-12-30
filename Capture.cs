using System;
using System.IO;
using System.Linq;
using System.Threading;
using System.Text;
using System.Collections.Generic;
using System.Web.Script.Serialization;
using ScreenRecorderLib;
class Capture {
 [System.Runtime.InteropServices.DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr value);
 static string Key(RecordableWindow w){return "w:"+w.Handle.ToInt64()+":"+w.Pid;}
 static int Main(string[] a){
 Console.OutputEncoding=new UTF8Encoding(false);
 try{
 SetProcessDpiAwarenessContext(new IntPtr(-4));
 if(a[0]=="list"){
 var rows=new List<object>();
 foreach(var w in Recorder.GetWindows())if(!string.IsNullOrWhiteSpace(w.Title)&&w.Title!="Maré Baixa"&&w.Title!="Maré Baixa - Sunset Edition")rows.Add(new {id=Key(w),name="Janela · "+w.Title});
 foreach(var d in Recorder.GetDisplays())rows.Add(new {id="d:"+d.DeviceName,name="Monitor · "+d.FriendlyName+" "+d.DeviceName.Split('\\').Last()});
 Console.WriteLine(new JavaScriptSerializer().Serialize(rows));return 0;}
 var opt=RecorderOptions.Default;
 RecordingSourceBase src;
 if(a[0].StartsWith("w:")){
 var window=Recorder.GetWindows().FirstOrDefault(w=>Key(w)==a[0]);
 if(window==null)throw new Exception("Janela indisponível. Atualize a lista.");
 src=new WindowRecordingSource(window.Handle){IsBorderRequired=true,IsCursorCaptureEnabled=false};
 }else{
 var d=Recorder.GetDisplays().First(x=>"d:"+x.DeviceName==a[0]);
 src=new DisplayRecordingSource(d.DeviceName){IsCursorCaptureEnabled=false};
 }
 opt.SourceOptions=new SourceOptions{RecordingSources=new List<RecordingSourceBase>{src}};
 var dim=Recorder.GetOutputDimensionsForRecordingSources(opt.SourceOptions.RecordingSources).CombinedOutputSize;
 if(dim.Width<2||dim.Height<2)throw new Exception("Restaure a janela antes de gravar.");
 double scale=Math.Min(1,Int32.Parse(a[3])/Math.Min(dim.Height,dim.Width));
 int width=(int)(dim.Width*scale/2)*2,height=(int)(dim.Height*scale/2)*2;
 opt.OutputOptions=new OutputOptions{OutputFrameSize=new ScreenSize(width,height)};
 int fps=Int32.Parse(a[2]);
 opt.VideoEncoderOptions=new VideoEncoderOptions{Framerate=fps,IsFixedFramerate=true,IsHardwareEncodingEnabled=a[5]=="1",Bitrate=(int)Math.Min(64000000,Math.Max(4000000,width*(double)height*fps*0.16))};
 opt.AudioOptions=a[4]=="1"?AudioOptions.DefaultAudioPlaybackDevice:new AudioOptions{IsAudioEnabled=false};
 if(a[4]=="1")opt.AudioOptions.IsAudioEnabled=true;
 var done=new ManualResetEvent(false);
 var started=new ManualResetEvent(false);
 int result=1;
 using(var r=Recorder.CreateRecorder(opt)){
 r.OnRecordingComplete+=(s,e)=>{result=0;done.Set();};
 r.OnRecordingFailed+=(s,e)=>{Console.Error.WriteLine(e.Error);done.Set();};
 r.OnStatusChanged+=(s,e)=>{Console.WriteLine(e.Status.ToString());Console.Out.Flush();if(e.Status==RecorderStatus.Recording)started.Set();};
 r.Record(a[1]);
 var t=new Thread(()=>{try{
 WaitHandle.WaitAny(new WaitHandle[]{done,started},10000);
 while(!done.WaitOne(0)){
 string cmd=Console.ReadLine();
 if(cmd=="pause")r.Pause();
 else if(cmd=="resume")r.Resume();
 else {r.Stop();break;}
 }}catch(Exception e){Console.Error.WriteLine(e.Message);done.Set();}});
 t.IsBackground=true;t.Start();
 done.WaitOne();
 }
 return result;
 }catch(Exception e){Console.Error.WriteLine(e.Message);return 1;}
 }
}

