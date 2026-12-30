#![windows_subsystem = "windows"]
use std::{
    io::{BufRead, BufReader},
    os::windows::process::CommandExt,
    path::PathBuf,
    process::{Command, Stdio},
};
use tauri::{Emitter, Manager};
#[tauri::command]
fn folder(app: tauri::AppHandle) -> Result<PathBuf, String> {
    app.path().download_dir().map_err(|e| e.to_string())
}
#[tauri::command]
async fn choose() -> Option<PathBuf> {
    rfd::AsyncFileDialog::new()
        .pick_folder()
        .await
        .map(|x| x.path().to_owned())
}
#[tauri::command]
fn open(path: PathBuf) {
    if path.is_dir() && path.is_absolute() {
        let _ = Command::new("explorer.exe").arg(path).spawn();
    }
}
fn valid(link: &str) -> bool {
    url::Url::parse(link).is_ok_and(|u| {
        matches!(u.scheme(), "https" | "http")
            && u.username().is_empty()
            && u.password().is_none()
            && u.port().is_none()
            && matches!(
                u.host_str(),
                Some(
                    "youtube.com"
                        | "www.youtube.com"
                        | "m.youtube.com"
                        | "music.youtube.com"
                        | "youtu.be"
                        | "www.instagram.com"
                        | "vimeo.com"
                        | "www.vimeo.com"
                        | "player.vimeo.com"
                        | "www.tiktok.com"
                        | "tiktok.com"
                        | "m.tiktok.com"
                        | "vm.tiktok.com"
                        | "vt.tiktok.com"
                )
            )
    })
}
#[tauri::command]
async fn download(
    app: tauri::AppHandle,
    id: String,
    link: String,
    path: PathBuf,
    format: String,
    height: u32,
    list: bool,
    batch: Option<bool>,
) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move||{
 if !valid(&link)||!path.is_dir()||!path.is_absolute(){return Err("Confira o link e a pasta de destino.".to_string())}
 let vimeo=url::Url::parse(&link).unwrap().host_str().unwrap().ends_with("vimeo.com");
 let tiktok=url::Url::parse(&link).unwrap().host_str().unwrap().ends_with("tiktok.com");
 let mut c=Command::new(std::env::current_exe().unwrap().with_file_name("yt-dlp.exe"));

 let tools=std::env::current_exe().unwrap().with_file_name("distrib");
 if !["ffmpeg.exe","ffprobe.exe","node.exe"].iter().all(|file|tools.join(file).is_file()){return Err("Extraia o pacote completo ou reinstale o Maré Baixa.".to_string())}
 c.creation_flags(0x08000000).args(["--ignore-config","--ffmpeg-location"]).arg(&tools).args(["--no-js-runtimes","--js-runtimes",&format!("node:{}",tools.join("node.exe").display()),"--encoding","utf-8","--windows-filenames","--no-overwrites","--newline","--progress","--progress-delta","0.5","--no-simulate","--print","before_dl:T:%(title)s","--print","after_move:F:%(filepath)s","--progress-template","download:P:%(progress._percent_str)s | %(progress._speed_str)s | ETA %(progress._eta_str)s","--color","never","-P"]).arg(&path).args(["-o","%(title).110s [%(id)s].%(ext)s",if list && !tiktok{"--yes-playlist"}else{"--no-playlist"}]);
 let batch=batch.unwrap_or(false);
 if batch {c.args(["--retries","0","--extractor-retries","0","--fragment-retries","0","--abort-on-error","--abort-on-unavailable-fragments","--concurrent-fragments","1","--sleep-requests","1","--trim-filenames","150"]);}
 if tiktok {c.args(["--playlist-end","1"]);}
 match format.as_str(){
 "Todos" if link.starts_with("https://www.instagram.com/p/")=>{},
 "MP4" if batch=>{c.args(["-f",&format!("bv[width<={height}]+ba/bv[height<={height}]+ba/b[width<={height}]/b[height<={height}]"),"-S",&format!("res:{height},vcodec:h264,acodec:aac"),"--merge-output-format","mp4","--remux-video","mp4"]);},
 "MP4" if tiktok=>{c.args(["-f",&format!("b[width<={height}]/b[height<={height}]/b[width<=?{height}][height<=?{height}]"),"-S",&format!("res:{height},vcodec:h264,acodec:aac"),"--remux-video","mp4"]);},
 "MP4"=>{c.args(["-f",&format!("bv[height<={height}]+ba/b[height<={height}]"),"-S","vcodec:h264,acodec:aac","--merge-output-format","mp4","--remux-video","mp4"]);},
 "MP3"|"WAV"=>{c.args(["-x","--audio-format",&format.to_lowercase(),"--audio-quality","0"]);},
 _=>return Err("Formato inválido".into())}
 if url::Url::parse(&link).unwrap().host_str()==Some("www.instagram.com") {
 c=Command::new(tools.join("node.exe"));
 c.creation_flags(0x08000000).arg(tools.join("instagram.mjs")).arg(&link).arg(&path).arg(&format).arg(height.to_string());
 }else if vimeo {
   let info=Command::new(tools.join("node.exe")).creation_flags(0x08000000)
    .arg(tools.join("vimeo.mjs")).arg(&link).arg(height.to_string()).output().map_err(|e|e.to_string())?;
   if let Ok(meta)=serde_json::from_slice::<serde_json::Value>(&info.stdout){
    match meta["issue"].as_str(){
      Some("connection")=>return Err("O Vimeo não conseguiu verificar a segurança da conexão do Maré Baixa. Abra o vídeo no Vimeo e veja se a opção Baixar está disponível.".into()),
      Some("denied")=>return Err("O player do Vimeo recusou o acesso. Abra a página do vídeo para conferir as opções disponíveis.".into()),
      _=>{}
    }
    let title=meta["title"].as_str().ok_or("Título indisponível")?;
    let video=meta["id"].as_str().ok_or("Vídeo indisponível")?;
    let source=meta["url"].as_str().ok_or("Fonte indisponível")?;
    c.args(["--force-generic-extractor","--no-playlist","--replace-in-metadata","title","(?s)^.*$", &title.replace("\\","\\\\"),
    "-o",&format!("%(title).100s [Vimeo {video}].%(ext)s"),"--",source]);
   }else{c.args(["--no-playlist","--",&link]);}
 }else{c.args(["--",&link]);}
 let mut child=c.stdout(Stdio::piped()).stderr(Stdio::piped()).spawn().map_err(|e|e.to_string())?;
 let out=child.stdout.take().unwrap();
 let reader=std::thread::spawn(move||{
 let mut saved=String::new();
 for line in BufReader::new(out).lines().map_while(Result::ok){
 if let Some(file)=line.strip_prefix("F:"){saved=file.to_string();}
 if line.starts_with("P:")||line.starts_with("T:")||line.starts_with("F:"){let _=app.emit("progress",serde_json::json!({"id":id,"line":line}));}
 }saved});
 let result=child.wait_with_output().map_err(|e|e.to_string())?;
 let saved=reader.join().unwrap_or_default();
 if result.status.success()&&!saved.is_empty(){Ok(saved)}else{let err=String::from_utf8_lossy(&result.stderr);if batch{Err(yt_error(&err))}else if vimeo && err.contains("Requested format"){Err("Qualidade indisponível no Vimeo. Tente uma resolução maior.".into())}else if vimeo && (err.contains("403")||err.contains("401")||err.contains("login")||err.contains("logged-in")||err.contains("password")||err.contains("private")){Err("O Vimeo recusou a solicitação. Abra a página do vídeo para conferir as opções disponíveis.".into())}else if vimeo{Err("Não foi possível baixar do Vimeo. Verifique o link, a conexão e a pasta de destino.".into())}else if tiktok && err.contains("Unsupported URL"){Err("Esse link do TikTok não abriu um vídeo. Copie o link direto da publicação.".into())}else if tiktok && err.contains("Requested format is not available"){Err("Qualidade indisponível. Tente uma resolução máxima maior.".into())}else{Err(err.lines().last().unwrap_or("Nenhum arquivo salvo. Verifique o link.").to_owned())}}
 }).await.map_err(|e|e.to_string())?
}

#[tauri::command]
async fn update_engine() -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(|| {
        let result = Command::new(
            std::env::current_exe()
                .unwrap()
                .with_file_name("yt-dlp.exe"),
        )
        .creation_flags(0x08000000)
        .args(["--ignore-config", "-U"])
        .output()
        .map_err(|e| e.to_string())?;
        if result.status.success() {
            Ok("yt-dlp atualizado.".to_string())
        } else {
            Err(
                "Não foi possível atualizar. Verifique a conexão e a permissão de escrita."
                    .to_string(),
            )
        }
    })
    .await
    .map_err(|e| e.to_string())?
}
#[tauri::command]
fn open_vimeo(link: String) -> Result<(), String> {
    let u = url::Url::parse(&link).map_err(|_| "Link inválido")?;
    if !valid(&link)
        || !matches!(
            u.host_str(),
            Some("vimeo.com" | "www.vimeo.com" | "player.vimeo.com")
        )
    {
        return Err("Link inválido".into());
    }
    let path = u
        .path()
        .trim_matches('/')
        .strip_prefix("video/")
        .unwrap_or(u.path().trim_matches('/'));
    let mut parts = path.split('/');
    let id = parts.next().unwrap_or("");
    if id.is_empty() || !id.bytes().all(|b| b.is_ascii_digit()) {
        return Err("Vídeo inválido".into());
    }
    let mut target = format!("https://vimeo.com/{id}");
    if let Some(key) = parts.next().map(str::to_owned).or_else(|| {
        u.query_pairs()
            .find(|(k, _)| k == "h")
            .map(|(_, v)| v.into_owned())
    }) {
        if !key.bytes().all(|b| b.is_ascii_alphanumeric()) {
            return Err("Link inválido".into());
        }
        target.push('/');
        target.push_str(&key);
    }
    Command::new("explorer.exe")
        .arg(target)
        .spawn()
        .map(|_| ())
        .map_err(|_| "Não foi possível abrir o navegador.".into())
}
use std::io::Write;
use std::process::ChildStdin;
use std::sync::Mutex;
static CAPTURE: Mutex<Option<ChildStdin>> = Mutex::new(None);
fn helper() -> Command {
    let mut c = Command::new(
        std::env::current_exe()
            .unwrap()
            .with_file_name("distrib")
            .join("Capture.exe"),
    );
    c.creation_flags(0x08000000);
    c
}
#[tauri::command]
async fn sources() -> Result<serde_json::Value, String> {
    tauri::async_runtime::spawn_blocking(||{
 let out=helper().arg("list").output().map_err(|e|e.to_string())?;
 serde_json::from_slice(&out.stdout).map_err(|_|"Não foi possível listar janelas. Confira o Visual C++ 2015–2022 x64 e o Media Foundation.".to_string())
 }).await.map_err(|e|e.to_string())?
}
#[tauri::command]
fn control(action: String) -> Result<(), String> {
    if !matches!(action.as_str(), "pause" | "resume" | "stop") {
        return Err("Ação inválida".into());
    }
    let mut lock = CAPTURE.lock().unwrap();
    let input = lock.as_mut().ok_or("A captura ainda não iniciou.")?;
    writeln!(input, "{}", action).map_err(|e| e.to_string())
}
#[tauri::command]
async fn record(
    app: tauri::AppHandle,
    path: PathBuf,
    source: String,
    fps: u32,
    size: u32,
    audio: bool,
    gpu: bool,
) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || {
        if !path.is_absolute()
            || !path.is_dir()
            || !(source.starts_with("w:") || source.starts_with("d:"))
            || !matches!(fps, 30 | 60)
            || !matches!(size, 720 | 1080 | 2160)
        {
            return Err("Confira a origem e a pasta.".to_string());
        }
        let stamp = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_millis();
        let name = format!("MareBaixa-{}.mp4", stamp);
        let file = path.join(&name);
        let mut child = {
            let mut lock = CAPTURE.lock().unwrap();
            if lock.is_some() || file.exists() {
                return Err("Já existe uma gravação.".into());
            }
            let mut child = helper()
                .arg(source)
                .arg(&file)
                .arg(fps.to_string())
                .arg(size.to_string())
                .arg(if audio { "1" } else { "0" })
                .arg(if gpu { "1" } else { "0" })
                .stdin(Stdio::piped())
                .stderr(Stdio::piped())
                .stdout(Stdio::piped())
                .spawn()
                .map_err(|e| e.to_string())?;
            *lock = child.stdin.take();
            child
        };
        let out = child.stdout.take().unwrap();
        let listener = std::thread::spawn(move || {
            for line in BufReader::new(out).lines().map_while(Result::ok) {
                if matches!(line.as_str(), "Recording" | "Paused" | "Finishing") {
                    let _ = app.emit("capture-status", line);
                }
            }
        });
        let res = child.wait_with_output();
        *CAPTURE.lock().unwrap() = None;
        let _ = listener.join();
        let res = res.map_err(|e| e.to_string())?;
        if res.status.success() && file.metadata().is_ok_and(|m| m.len() > 100) {
            Ok(name)
        } else {
            Err(format!(
                "Falha na captura. Restaure a janela ou desative a aceleração. {}",
                String::from_utf8_lossy(&res.stderr)
                    .chars()
                    .take(200)
                    .collect::<String>()
            ))
        }
    })
    .await
    .map_err(|e| e.to_string())?
}
mod alerts;
#[tauri::command]
fn notify(title: String, body: String) -> bool {
    alerts::show(&title, &body).unwrap_or(false)
}
#[tauri::command]
fn reveal(path: PathBuf) -> Result<(), String> {
    if !path.is_absolute() || !path.exists() {
        return Err("O arquivo foi movido ou excluído.".to_string());
    }
    let mut explorer = Command::new("explorer.exe");
    if path.is_file() {
        explorer.arg("/select,");
    }
    explorer
        .arg(path)
        .spawn()
        .map(|_| ())
        .map_err(|_| "Não foi possível abrir o Explorador.".into())
}
fn yt_error(text: &str) -> String {
    let t = text.to_lowercase();
    if [
        "429",
        "too many requests",
        "rate limit",
        "sign in to confirm",
        "not a bot",
        "try again later",
        "http error 403",
        "temporarily blocked",
    ]
    .iter()
    .any(|s| t.contains(s))
    {
        return "O YouTube limitou ou recusou o acesso. Aguarde antes de retomar o lote.".into();
    }
    text.lines()
        .last()
        .unwrap_or("Não foi possível consultar o YouTube.")
        .chars()
        .take(260)
        .collect()
}
#[tauri::command]
async fn shorts_list(
    link: String,
    path: PathBuf,
    format: String,
    height: u32,
) -> Result<serde_json::Value, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let channel = link
            .strip_prefix("https://www.youtube.com/")
            .and_then(|p| p.strip_suffix("/shorts"))
            .ok_or("Link inválido")?;
        let name = channel
            .strip_prefix("channel/")
            .or_else(|| channel.strip_prefix('@'))
            .ok_or("Canal inválido")?;
        if name.is_empty()
            || name.len() > 100
            || !name
                .chars()
                .all(|c| c.is_alphanumeric() || "._-".contains(c))
            || !path.is_absolute()
            || !path.is_dir()
            || !matches!(format.as_str(), "MP4" | "MP3" | "WAV")
        {
            return Err("Confira o canal e a pasta.".into());
        }
        let opt = if format == "MP4" {
            format!("MP4 {height}p")
        } else {
            format.clone()
        };
        let folder = path.join(format!(
            "Shorts - {} - {opt}",
            channel.replace("channel/", "ID-")
        ));
        let result = Command::new(
            std::env::current_exe()
                .unwrap()
                .with_file_name("yt-dlp.exe"),
        )
        .creation_flags(0x08000000)
        .args([
            "--ignore-config",
            "--encoding",
            "utf-8",
            "--flat-playlist",
            "--simulate",
            "--sleep-requests",
            "2",
            "--retries",
            "0",
            "--extractor-retries",
            "0",
            "--abort-on-error",
            "--print",
            "%(id)s",
            "--",
            &link,
        ])
        .output()
        .map_err(|e| e.to_string())?;
        if !result.status.success() {
            return Err(yt_error(&String::from_utf8_lossy(&result.stderr)));
        }
        let raw = String::from_utf8_lossy(&result.stdout);
        let mut seen = std::collections::HashSet::new();
        let ids: Vec<_> = raw
            .lines()
            .map(str::trim)
            .filter(|id| {
                id.len() == 11
                    && id
                        .bytes()
                        .all(|b| b.is_ascii_alphanumeric() || b == b'-' || b == b'_')
                    && seen.insert(*id)
            })
            .collect();
        if ids.is_empty() {
            return Err("Nenhum Short público encontrado.".into());
        }
        std::fs::create_dir_all(&folder).map_err(|e| e.to_string())?;
        let suffix = format!("].{}", format.to_lowercase());
        let mut existing = Vec::new();
        for file in std::fs::read_dir(&folder)
            .map_err(|e| e.to_string())?
            .flatten()
        {
            if !file.metadata().is_ok_and(|m| m.is_file() && m.len() > 0) {
                continue;
            }
            let filename = file.file_name();
            let filename = filename.to_string_lossy();
            if let Some((_, id)) = filename
                .strip_suffix(&suffix)
                .and_then(|s| s.rsplit_once('['))
            {
                existing.push(id.to_string())
            }
        }
        Ok(serde_json::json!({"folder":folder,"ids":ids,"existing":existing}))
    })
    .await
    .map_err(|e| e.to_string())?
}
fn main() {
    tauri::Builder::default()
        .on_window_event(|w, e| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = e {
                if CAPTURE.lock().unwrap().is_some() {
                    api.prevent_close();
                    let _ = control("stop".into());
                    let _ = w.set_focus();
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            folder,
            choose,
            open,
            download,
            shorts_list,
            open_vimeo,
            sources,
            notify,
            reveal,
            control,
            record,
            update_engine
        ])
        .run(tauri::generate_context!())
        .expect("Maré Baixa - Sunset Edition");
}

