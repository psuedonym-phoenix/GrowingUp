use std::{env,io,path::{Path,PathBuf},process::{Command,ExitCode}};
fn launch() -> io::Result<bool> {
    let home = PathBuf::from(env::var_os("LOCALAPPDATA").ok_or_else(|| io::Error::new(io::ErrorKind::NotFound,"Local profile missing"))?).join(r"GrowingUp\AudioV1");
    let exe = env::current_exe()?;
    let node = home.join(r"node-v24.14.0-win-x64\node.exe");
    let app = home.join(r"app\main.js");
    if !node.is_file() || !app.is_file() || !home.join("ready-v3").is_file() {
        let windows=env::var_os("SystemRoot").unwrap_or_else(||r"C:\Windows".into());
        let shell=Path::new(&windows).join(r"System32\WindowsPowerShell\v1.0\powershell.exe");
        if !Command::new(shell).env("GU_PROGRAM",&exe)
            .args(["-NoProfile","-NoLogo","-NonInteractive","-Command",include_str!("first_run.ps1")])
            .status()?.success() { return Ok(false); }
    }
    Ok(Command::new(node).env("GU_PROGRAM",&exe).arg(app).args(env::args_os().skip(1)).status()?.success())
}
fn main()->ExitCode {
    match launch() {
        Ok(true)=>return ExitCode::SUCCESS,
        Err(e)=>eprintln!("Growing Up could not start. {e}"),
        _=>eprintln!("Growing Up stopped. See the message above."),
    }
    eprintln!("Press Enter to close.");
    let _=io::stdin().read_line(&mut String::new());
    ExitCode::FAILURE
}
