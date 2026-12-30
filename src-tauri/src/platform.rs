use std::{path::PathBuf, process::Command};
pub const OPEN: &str = if cfg!(windows) {
    "explorer.exe"
} else {
    "/usr/bin/open"
};
pub const REVEAL: &str = if cfg!(windows) { "/select," } else { "-R" };
pub const SOURCE_ERROR: &str = if cfg!(windows) {
    "Confira o Visual C++ 2015–2022 x64 e o Media Foundation."
} else {
    "Permita a gravação de tela em Ajustes do Sistema → Privacidade e Segurança e reabra o app."
};
pub fn tools_dir() -> PathBuf {
    std::env::current_exe()
        .unwrap()
        .with_file_name(if cfg!(windows) {
            "distrib"
        } else {
            "../Resources/distrib"
        })
}
pub fn binary(name: &str) -> String {
    format!("{}{}", name, std::env::consts::EXE_SUFFIX)
}
pub fn engine() -> PathBuf {
    if cfg!(windows) {
        std::env::current_exe()
            .unwrap()
            .with_file_name("yt-dlp.exe")
    } else {
        tools_dir().join("yt-dlp")
    }
}
pub trait Background {
    fn background(&mut self) -> &mut Self;
}
impl Background for Command {
    fn background(&mut self) -> &mut Self {
        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            self.creation_flags(0x08000000);
        }
        self
    }
}
pub fn notify_user(title: &str, body: &str) -> bool {
    #[cfg(windows)]
    {
        crate::alerts::show(title, body).unwrap_or(false)
    }
    #[cfg(not(windows))]
    {
        Command::new("/usr/bin/osascript")
            .args([
                "-e",
                "on run argv",
                "-e",
                "display notification (item 2 of argv) with title (item 1 of argv)",
                "-e",
                "end run",
                "--",
                title,
                body,
            ])
            .status()
            .is_ok_and(|s| s.success())
    }
}
