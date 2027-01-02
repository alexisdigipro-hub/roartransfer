// RoarPhotos updates itself, like the other Roar apps. It reads latest.json from the GitHub release `roarphotos`
// (the files are signed with our Developer ID and notarized by Apple: README.md, Build),
// downloads the new app as a zip in the background with the Mac's own curl, unpacks it with ditto, and the
// window shows "Restart to update". Restarting (or simply quitting) swaps the app: a small script waits for
// RoarPhotos to close, puts the new app where the old one was and (on restart) opens it. Where the app may not
// replace itself (opened from the .dmg, a folder it may not write to) it offers the .dmg instead.
// The only thing that goes online is this check: no photo, name or path is ever sent.
use serde::Serialize;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::sync::Mutex;
use std::time::Duration;
use tauri::{AppHandle, Emitter, Manager};
use tauri_plugin_dialog::{DialogExt, MessageDialogButtons, MessageDialogKind};

const LATEST: &str = "https://github.com/alexisdigipro-hub/roartransfer/releases/download/roarphotos/latest.json";
const DMG: &str = "https://hub.themadlions.com/get/roartransfer/roarphotos/RoarPhotos.dmg";
/// Only an app signed by us (our Apple team) ever takes this one's place.
const OURS: &str = "=anchor apple generic and certificate leaf[subject.OU] = \"U56B8UZ9SQ\"";
const EVERY: Duration = Duration::from_secs(2 * 3600);

#[derive(Clone, Serialize, Default)]
pub struct UpState {
    pub status: String, // idle, checking, downloading, ready, manual, error
    pub version: String,
    pub error: String,
}

#[derive(Default)]
pub struct Updater {
    pub state: Mutex<UpState>,
    ready_app: Mutex<Option<PathBuf>>,
    busy: Mutex<bool>,
    looked: Mutex<Option<std::time::Instant>>,
}

fn send(app: &AppHandle, patch: impl FnOnce(&mut UpState)) {
    let up = app.state::<Updater>();
    let s = {
        let mut st = up.state.lock().unwrap();
        patch(&mut st);
        st.clone()
    };
    let _ = app.emit("update", s);
}

fn newer(a: &str, b: &str) -> bool {
    let p = |s: &str| s.split('.').map(|x| x.trim().parse::<u64>().unwrap_or(0)).collect::<Vec<_>>();
    let (x, y) = (p(a), p(b));
    for i in 0..3 {
        let (m, n) = (*x.get(i).unwrap_or(&0), *y.get(i).unwrap_or(&0));
        if m != n {
            return m > n;
        }
    }
    false
}

/// The RoarPhotos.app this process runs from, when it runs from one.
pub fn bundle() -> Option<PathBuf> {
    let exe = std::env::current_exe().ok()?;
    let mut p = exe.as_path();
    while let Some(parent) = p.parent() {
        if p.extension().map(|e| e == "app").unwrap_or(false) {
            return Some(p.to_path_buf());
        }
        p = parent;
    }
    None
}

fn translocated(b: &Path) -> bool {
    let s = b.to_string_lossy();
    s.contains("/AppTranslocation/") || s.starts_with("/Volumes/")
}

fn writable(dir: &Path) -> bool {
    let probe = dir.join(".roarphotos-write-test");
    let ok = std::fs::write(&probe, b"x").is_ok();
    let _ = std::fs::remove_file(&probe);
    ok
}

fn curl(url: &str, out: Option<&Path>) -> Result<Vec<u8>, String> {
    let mut c = Command::new("/usr/bin/curl");
    c.args(["-fsSL", "--max-time", "900", "-A", "RoarPhotos", url]);
    if let Some(o) = out {
        c.arg("-o").arg(o);
    }
    let r = c.output().map_err(|e| e.to_string())?;
    if !r.status.success() {
        return Err(format!("download failed ({})", String::from_utf8_lossy(&r.stderr).trim()));
    }
    Ok(r.stdout)
}

pub fn check(app: &AppHandle) {
    let up = app.state::<Updater>();
    {
        let mut b = up.busy.lock().unwrap();
        if *b || up.state.lock().unwrap().status == "ready" {
            return;
        }
        *b = true;
    }
    *up.looked.lock().unwrap() = Some(std::time::Instant::now());
    let res = check_inner(app);
    if let Err(err) = res {
        send(app, |s| {
            s.status = "error".into();
            s.error = err;
        });
    }
    *up.busy.lock().unwrap() = false;
}

fn check_inner(app: &AppHandle) -> Result<(), String> {
    let Some(me) = bundle() else { return Ok(()) }; // `tauri dev`: nothing to replace
    send(app, |s| {
        s.status = "checking".into();
        s.error.clear();
    });
    let body = curl(LATEST, None)?;
    let j: serde_json::Value = serde_json::from_slice(&body).map_err(|e| e.to_string())?;
    let version = j["version"].as_str().unwrap_or("").to_string();
    let zip = j["zip"].as_str().unwrap_or("").to_string();
    let current = app.package_info().version.to_string();
    if version.is_empty() || zip.is_empty() || !newer(&version, &current) {
        send(app, |s| {
            s.status = "idle".into();
            s.version.clear();
        });
        return Ok(());
    }
    let parent = me.parent().map(Path::to_path_buf).unwrap_or_default();
    if translocated(&me) || !writable(&parent) {
        send(app, |s| {
            s.status = "manual".into();
            s.version = version.clone();
        });
        return Ok(());
    }
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?.join("updates");
    let _ = std::fs::remove_dir_all(&dir); // anything older left from before goes
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    send(app, |s| {
        s.status = "downloading".into();
        s.version = version.clone();
    });
    let file = dir.join(format!("RoarPhotos-{version}.zip"));
    curl(&zip, Some(&file))?;
    let out = dir.join(&version);
    let r = Command::new("/usr/bin/ditto").arg("-x").arg("-k").arg(&file).arg(&out).status().map_err(|e| e.to_string())?;
    if !r.success() {
        return Err("could not unpack the update".into());
    }
    let new_app = out.join("RoarPhotos.app");
    if !new_app.join("Contents/MacOS").is_dir() {
        return Err("the update has no app in it".into());
    }
    let signed = Command::new("/usr/bin/codesign")
        .args(["--verify", "--deep", "--strict", "-R", OURS])
        .arg(&new_app)
        .status()
        .map_err(|e| e.to_string())?;
    if !signed.success() {
        let _ = std::fs::remove_dir_all(&dir);
        return Err("the update is not signed by The Mad Lions".into());
    }
    let _ = Command::new("/usr/bin/xattr").arg("-dr").arg("com.apple.quarantine").arg(&new_app).status();
    let _ = std::fs::remove_file(&file);
    *app.state::<Updater>().ready_app.lock().unwrap() = Some(new_app);
    send(app, |s| s.status = "ready".into());
    Ok(())
}

/// Swaps the app for the downloaded one once this process has quit; opens it again when `reopen`.
pub fn apply(app: &AppHandle, reopen: bool) -> bool {
    let Some(new_app) = app.state::<Updater>().ready_app.lock().unwrap().take() else { return false };
    let Some(me) = bundle() else { return false };
    let q = |p: &Path| format!("'{}'", p.to_string_lossy().replace('\'', "'\\''"));
    let script = format!(
        "while kill -0 {pid} 2>/dev/null; do sleep 0.3; done\n\
         rm -rf {old}.old && mv {old} {old}.old && /usr/bin/ditto {new} {old} && rm -rf {old}.old || {{ rm -rf {old}; mv {old}.old {old}; }}\n\
         {open}",
        pid = std::process::id(),
        old = q(&me),
        new = q(&new_app),
        open = if reopen { format!("/usr/bin/open {}", q(&me)) } else { String::new() },
    );
    Command::new("/bin/sh").arg("-c").arg(script).spawn().is_ok()
}

pub fn start(app: &AppHandle) {
    let app = app.clone();
    std::thread::spawn(move || {
        std::thread::sleep(Duration::from_secs(8));
        loop {
            check(&app);
            std::thread::sleep(EVERY);
        }
    });
}

/// The window came to the front: look again if the last time was more than ten minutes ago, so nobody waits hours for a version.
pub fn front(app: &AppHandle) {
    let old = app.state::<Updater>().looked.lock().unwrap().map(|t| t.elapsed() > Duration::from_secs(600)).unwrap_or(false);
    if old {
        let app = app.clone();
        std::thread::spawn(move || check(&app));
    }
}

/// Opened from the .dmg or Downloads, RoarPhotos cannot update itself: once per start it offers to move to Applications.
pub fn offer_applications(app: &AppHandle) {
    let Some(me) = bundle() else { return };
    let s = me.to_string_lossy().to_string();
    let home_apps = std::env::var("HOME").map(|h| format!("{h}/Applications/")).unwrap_or_default();
    if s.starts_with("/Applications/") || (!home_apps.is_empty() && s.starts_with(&home_apps)) {
        return;
    }
    let app = app.clone();
    std::thread::spawn(move || {
        std::thread::sleep(Duration::from_millis(900));
        let yes = app
            .dialog()
            .message("RoarPhotos keeps itself up to date when it lives in the Applications folder.")
            .title("Move RoarPhotos to Applications?")
            .kind(MessageDialogKind::Info)
            .buttons(MessageDialogButtons::OkCancelCustom("Move to Applications".into(), "Not now".into()))
            .blocking_show();
        if !yes {
            return;
        }
        let dest = PathBuf::from("/Applications/RoarPhotos.app");
        let q = |p: &Path| format!("'{}'", p.to_string_lossy().replace('\'', "'\\''"));
        let script = format!(
            "while kill -0 {pid} 2>/dev/null; do sleep 0.3; done\n\
             rm -rf {dest} && /usr/bin/ditto {me} {dest} && /usr/bin/xattr -dr com.apple.quarantine {dest}; /usr/bin/open {dest}",
            pid = std::process::id(),
            dest = q(&dest),
            me = q(&me),
        );
        if !writable(Path::new("/Applications")) {
            app.dialog()
                .message("Drag RoarPhotos into the Applications folder yourself and open it from there.")
                .title("RoarPhotos could not move itself")
                .kind(MessageDialogKind::Warning)
                .blocking_show();
            return;
        }
        if Command::new("/bin/sh").arg("-c").arg(script).spawn().is_ok() {
            app.exit(0);
        }
    });
}

// ---- what the window asks

#[tauri::command]
pub fn update_state(up: tauri::State<'_, Updater>) -> UpState {
    up.state.lock().unwrap().clone()
}

/// Answers when the look is over (a download too), so the window can say what it found.
#[tauri::command]
pub async fn update_check(app: AppHandle) {
    let _ = tauri::async_runtime::spawn_blocking(move || check(&app)).await;
}

#[tauri::command]
pub fn update_install(app: AppHandle) -> Result<(), String> {
    let manual = app.state::<Updater>().state.lock().unwrap().status == "manual";
    if manual {
        let _ = Command::new("/usr/bin/open").arg(DMG).status();
        return Ok(());
    }
    if apply(&app, true) {
        app.exit(0);
        Ok(())
    } else {
        Err("The update is not ready yet.".into())
    }
}

#[cfg(test)]
mod tests {
    use super::newer;
    #[test]
    fn versions() {
        assert!(newer("0.1.12", "0.1.9"));
        assert!(newer("0.2.0", "0.1.40"));
        assert!(!newer("0.1.0", "0.1.0"));
        assert!(!newer("0.1.3", "0.1.12"));
    }
}
