// The subscription (Alex, 2 Jan 2027). The same rules, store and words as RoarMorph's src/licence.js (repository roarverter), in
// Rust: a change there is a change here. It speaks to the store's licence service with the Mac's own curl: Paddle takes the order,
// its webhook makes the key and mails it, and a key works on two computers.
//
//   no key              RoarPhotos opens, adds folders and shows everything; stars, colours, albums and Compare ask for it
//   key, online         asked at the start and every 12 hours
//   key, no internet    works for OFFLINE_DAYS after the last yes, then asks to go online once
//   subscription over   the same as no key. What was made stays, and seeing, searching, hiding, opening and exporting never
//                       stop: nobody loses the way to their own photos
//   the store is down   counts as no internet: nobody is locked out for a fault of ours
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::io::Write;
use std::path::PathBuf;
use std::process::{Command, Stdio};
use std::sync::Mutex;
use std::time::{Duration, SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Emitter, Manager};

/// false until the order can be paid on roarstars.com: everything is open and nothing of this shows. True the day the sale
/// opens, never before, or those who have RoarPhotos are asked for something they cannot buy.
pub const SELLING: bool = false;

const PRODUCT: &str = "roarphotos";
const PAGE: &str = "https://roarstars.com/products/roarphotos/#plans";
const API: &str = "https://naibamqexcqnqhbbqafa.supabase.co/functions/v1/store-license";
const DAY: i64 = 86_400_000;
const OFFLINE_DAYS: i64 = 14;
const EVERY: Duration = Duration::from_secs(12 * 3600);

// the words the window knows (words.js has their Greek)
const NO_STORE: &str = "Could not reach the store. Check the internet and try again.";

/// What the file licence.json holds.
#[derive(Clone, Default, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
struct Kept {
    key: String,
    ok_at: i64,
    stop: String,
    offline: bool,
    seen: i64,
    device: String,
}

/// What the window is told. Never the whole key.
#[derive(Clone, Default, Serialize, Debug, PartialEq)]
pub struct View {
    pub selling: bool,
    pub ok: bool,
    pub state: String, // none, active, offline, ended, revoked, unknown, device
    pub key: String,
    pub offline: bool,
    pub days: i64,
}

fn clock() -> i64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_millis() as i64).unwrap_or(0)
}

fn view(s: &Kept, now: i64) -> View {
    let mut v = View { selling: SELLING, state: "none".into(), ..View::default() };
    if s.key.is_empty() {
        return v;
    }
    v.key = format!("RFX-••••-••••-••••-{}", &s.key[s.key.len() - 4..]);
    if !s.stop.is_empty() {
        v.state = s.stop.clone();
        return v;
    }
    // a clock turned back does not add days
    let (at, until) = (now.max(s.seen), s.ok_at + OFFLINE_DAYS * DAY);
    v.ok = at < until;
    v.state = if v.ok { "active" } else { "offline" }.into();
    if v.ok {
        v.offline = s.offline;
        v.days = (until - at + DAY - 1) / DAY;
    }
    v
}

/// An answer of the store: "yes", a reason to stop, or "unsure" (no internet, the store in trouble, too many tries).
fn verdict(status: u16, j: &Value) -> &'static str {
    let ok = j["ok"].as_bool();
    match (status, ok) {
        (200, Some(true)) => "yes",
        (200, Some(false)) => "device", // this Mac was taken off the licence
        (404, Some(false)) => "unknown",
        (403, Some(false)) if j["error"].as_str().unwrap_or("").to_lowercase().contains("has ended") => "ended",
        (403, Some(false)) => "revoked",
        _ => "unsure",
    }
}

fn is_key(k: &str) -> bool {
    let p: Vec<&str> = k.split('-').collect();
    p.len() == 5 && p[0] == "RFX" && p[1..].iter().all(|x| x.len() == 4 && x.bytes().all(|b| b.is_ascii_uppercase() || (b'2'..=b'9').contains(&b)))
}

type Ask = Box<dyn Fn(Value) -> (u16, Value) + Send + Sync>;

pub struct Licence {
    file: PathBuf,
    ask: Ask,
    kept: Mutex<Kept>,
}

impl Licence {
    fn open(file: PathBuf, ask: Ask, device: impl Fn() -> String) -> Self {
        let mut s: Kept = std::fs::read(&file).ok().and_then(|b| serde_json::from_slice(&b).ok()).unwrap_or_default();
        if !is_key(&s.key) {
            s.key.clear();
        }
        let l = Licence { file, ask, kept: Mutex::default() };
        if s.device.is_empty() {
            s.device = device();
        }
        l.put(s);
        l
    }
    fn get(&self) -> Kept {
        self.kept.lock().unwrap().clone()
    }
    fn put(&self, mut s: Kept) {
        s.seen = s.seen.max(clock());
        let new = self.file.with_extension("new");
        if serde_json::to_vec(&s).ok().and_then(|b| std::fs::write(&new, b).ok()).is_some() {
            let _ = std::fs::rename(&new, &self.file); // a full disk: kept in memory
        }
        *self.kept.lock().unwrap() = s;
    }
    fn store(&self, action: &str, key: &str, more: Value) -> (u16, Value) {
        let mut b = json!({ "action": action, "key": key, "device_id": self.get().device });
        if let (Some(b), Some(m)) = (b.as_object_mut(), more.as_object()) {
            b.extend(m.clone());
        }
        (self.ask)(b)
    }
    pub fn state(&self) -> View {
        view(&self.get(), clock())
    }
    /// May the work be done: stars, colours, albums.
    pub fn may(&self) -> bool {
        !SELLING || self.state().ok
    }
    pub fn check(&self) -> View {
        let key = self.get().key;
        if !key.is_empty() {
            let (status, j) = self.store("check", &key, json!({}));
            let mut v = verdict(status, &j);
            if v == "yes" && j["product"] != PRODUCT {
                v = "unknown";
            }
            let mut s = self.get();
            // the key may have been taken off while the store was being asked
            if s.key == key {
                match v {
                    "yes" => {
                        s.ok_at = clock();
                        s.stop.clear();
                        s.offline = false;
                    }
                    "unsure" => s.offline = true,
                    why => s.stop = why.into(),
                }
                self.put(s);
            }
        }
        self.state()
    }
    /// Asked first, used second: a key of another program must not use up one of its two computers.
    pub fn activate(&self, raw: &str, name: &str) -> Result<View, String> {
        let key = raw.trim().to_uppercase();
        if !is_key(&key) {
            return Err("This is not a licence key. It looks like RFX-XXXX-XXXX-XXXX-XXXX.".into());
        }
        let (status, j) = self.store("check", &key, json!({}));
        if j["product"].as_str().map(|p| p != PRODUCT).unwrap_or(false) {
            return Err("This key is for another Roar program.".into());
        }
        match verdict(status, &j) {
            "unsure" => return Err(NO_STORE.into()),
            "unknown" => return Err("This licence key does not exist.".into()),
            "ended" => return Err("This subscription has ended.".into()),
            "revoked" => return Err("This licence is no longer active.".into()),
            _ => {}
        }
        let (status, j) = self.store("activate", &key, json!({ "device_name": name }));
        if status == 409 {
            return Err("This key is already used on two computers. Free one of them first.".into());
        }
        if verdict(status, &j) != "yes" {
            return Err(NO_STORE.into());
        }
        let s = self.get();
        self.put(Kept { key, ok_at: clock(), stop: String::new(), offline: false, ..s });
        Ok(self.state())
    }
    /// Gives the seat back; without an answer of the store the key stays, or the seat would be lost.
    pub fn leave(&self) -> Result<View, String> {
        let s = self.get();
        if !s.key.is_empty() {
            let (status, j) = self.store("deactivate", &s.key, json!({}));
            if !["yes", "ended", "revoked", "unknown"].contains(&verdict(status, &j)) {
                return Err(NO_STORE.into());
            }
            self.put(Kept { device: s.device, seen: s.seen, ..Kept::default() });
        }
        Ok(self.state())
    }
    fn portal(&self, go: &str) -> String {
        let (_, j) = self.store("portal", &self.get().key, json!({ "go": go }));
        let url = j["url"].as_str().unwrap_or("");
        if paddle(url) { url.into() } else { "https://paddle.net/".into() }
    }
}

/// Only Paddle's own pages are ever opened from an answer.
fn paddle(url: &str) -> bool {
    let Some(rest) = url.strip_prefix("https://") else { return false };
    let host = rest.split(['/', '?', '#']).next().unwrap_or("");
    ["paddle.com", "paddle.net"].iter().any(|d| host == *d || host.strip_suffix(d).map(|h| h.ends_with('.') && !h.contains(['@', ':', '\\'])).unwrap_or(false))
}

/// The body goes in by stdin, so the key is never among the words of a running command.
fn curl(body: Value) -> (u16, Value) {
    let run = || -> Option<(u16, Value)> {
        let mut c = Command::new("/usr/bin/curl")
            .args(["-sS", "--max-time", "15", "-A", "RoarPhotos", "-H", "content-type: application/json", "--data-binary", "@-", "-w", "\n%{http_code}", API])
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::null())
            .spawn()
            .ok()?;
        c.stdin.take()?.write_all(body.to_string().as_bytes()).ok()?;
        let o = String::from_utf8(c.wait_with_output().ok()?.stdout).ok()?;
        let (j, status) = o.rsplit_once('\n')?;
        Some((status.trim().parse().ok()?, serde_json::from_str(j).unwrap_or(Value::Null)))
    };
    run().unwrap_or((0, Value::Null))
}

/// The same Mac is the same seat, also after the app was removed and put back.
fn machine() -> String {
    let o = Command::new("/usr/sbin/ioreg").args(["-rd1", "-c", "IOPlatformExpertDevice"]).output().map(|o| String::from_utf8_lossy(&o.stdout).to_string()).unwrap_or_default();
    let raw = o.split("IOPlatformUUID\" = \"").nth(1).and_then(|x| x.split('"').next()).map(str::to_string);
    let raw = raw.unwrap_or_else(|| format!("{}-{}", clock(), std::process::id()));
    let hex: String = Sha256::digest(format!("roar:{raw}")).iter().map(|b| format!("{b:02x}")).collect();
    hex[..40].into()
}

fn mac_name() -> String {
    let o = Command::new("/usr/sbin/scutil").args(["--get", "ComputerName"]).output().map(|o| String::from_utf8_lossy(&o.stdout).trim().to_string()).unwrap_or_default();
    if o.is_empty() { "Mac".into() } else { o }
}

pub fn start(app: &AppHandle, file: PathBuf) {
    app.manage(Licence::open(file, Box::new(curl), machine));
    if !SELLING {
        return;
    }
    let app = app.clone();
    std::thread::spawn(move || loop {
        let v = app.state::<Licence>().check();
        let _ = app.emit("licence", v);
        std::thread::sleep(EVERY);
    });
}

fn open_url(url: &str) {
    let _ = Command::new("/usr/bin/open").arg(url).status();
}

// ---- what the window asks

#[tauri::command]
pub async fn licence_state(l: tauri::State<'_, Licence>) -> Result<View, String> {
    Ok(l.state())
}
#[tauri::command]
pub async fn licence_activate(l: tauri::State<'_, Licence>, key: String) -> Result<View, String> {
    l.activate(&key, &mac_name())
}
#[tauri::command]
pub async fn licence_leave(l: tauri::State<'_, Licence>) -> Result<View, String> {
    l.leave()
}
/// The plan and its dates.
#[tauri::command]
pub async fn licence_manage(l: tauri::State<'_, Licence>) -> Result<Value, String> {
    let (status, j) = l.store("manage", &l.get().key, json!({}));
    Ok(if status == 200 { j } else { Value::Null })
}
#[tauri::command]
pub async fn licence_resume(l: tauri::State<'_, Licence>) -> Result<(), String> {
    let (status, j) = l.store("resume", &l.get().key, json!({}));
    if verdict(status, &j) == "yes" { Ok(()) } else { Err(NO_STORE.into()) }
}
/// Paddle's page for the card or the cancel, or the shop.
#[tauri::command]
pub async fn licence_go(l: tauri::State<'_, Licence>, to: String) -> Result<(), String> {
    match to.as_str() {
        "card" | "cancel" => open_url(&l.portal(&to)),
        _ => open_url(PAGE),
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::HashMap;
    use std::sync::Arc;
    const K: &str = "RFX-ABCD-EFGH-JKLM-NPQR";
    const OTHER: &str = "RFX-ABCD-EFGH-JKLM-NPQS";

    #[derive(Default)]
    struct Shop {
        down: bool,
        sick: bool,
        url: String,
        lic: HashMap<String, (String, String, Vec<String>)>, // product, status, seats
    }
    // the same words and numbers as the live function
    fn answer(sh: &mut Shop, b: Value) -> (u16, Value) {
        if sh.down {
            return (0, Value::Null);
        }
        if sh.sick {
            return (500, json!({ "error": "x" }));
        }
        let (key, dev) = (b["key"].as_str().unwrap(), b["device_id"].as_str().unwrap().to_string());
        let Some(l) = sh.lic.get_mut(key) else { return (404, json!({ "ok": false, "error": "This licence key does not exist." })) };
        if b["action"] == "portal" {
            return (200, json!({ "ok": true, "url": sh.url }));
        }
        if l.1 == "ended" {
            return (403, json!({ "ok": false, "error": "This subscription has ended. You can subscribe again at roarstars.com." }));
        }
        if l.1 != "active" {
            return (403, json!({ "ok": false, "error": "This licence is no longer active (refunded or cancelled)." }));
        }
        let mine = l.2.contains(&dev);
        match b["action"].as_str().unwrap() {
            "check" => (200, json!({ "ok": mine, "product": l.0 })),
            "activate" if !mine && l.2.len() >= 2 => (409, json!({ "ok": false, "error": "used" })),
            "activate" => {
                if !mine {
                    l.2.push(dev);
                }
                (200, json!({ "ok": true, "product": l.0 }))
            }
            _ => {
                l.2.retain(|x| *x != dev);
                (200, json!({ "ok": true }))
            }
        }
    }

    #[test]
    fn every_answer_of_the_store() {
        let file = std::env::temp_dir().join(format!("rp-licence-{}.json", std::process::id()));
        let _ = std::fs::remove_file(&file);
        let sh = Arc::new(Mutex::new(Shop::default()));
        sh.lock().unwrap().lic.insert(K.into(), (PRODUCT.into(), "active".into(), vec![]));
        sh.lock().unwrap().lic.insert(OTHER.into(), ("roarfx-zoom".into(), "active".into(), vec![]));
        let begin = || {
            let s = sh.clone();
            Licence::open(file.clone(), Box::new(move |b| answer(&mut s.lock().unwrap(), b)), || "me".into())
        };
        let status = |x: &str| sh.lock().unwrap().lic.get_mut(K).unwrap().1 = x.into();
        let seats = |k: &str| sh.lock().unwrap().lic[k].2.clone();
        let l = begin();
        assert_eq!((l.state().ok, l.state().state.as_str()), (false, "none"));
        assert!(l.activate("hello", "Mac").is_err());
        assert!(l.activate("RFX-ÄÄ-ÄÄ-ÄÄ-ÄÄ", "Mac").is_err());
        assert_eq!(l.activate("RFX-ZZZZ-ZZZZ-ZZZZ-ZZZZ", "Mac").unwrap_err(), "This licence key does not exist.");
        // a key of another program, and its seat stays free
        assert_eq!(l.activate(OTHER, "Mac").unwrap_err(), "This key is for another Roar program.");
        assert!(seats(OTHER).is_empty());
        assert!(l.activate(&format!(" {} ", K.to_lowercase()), "Mac").unwrap().ok);
        assert!(l.activate(K, "Mac").is_ok());
        assert_eq!(seats(K), ["me"]);
        assert_eq!(l.state().key, "RFX-••••-••••-••••-NPQR");
        assert!(begin().state().ok, "opened again, it remembers");
        // no internet
        sh.lock().unwrap().down = true;
        let v = l.check();
        assert_eq!((v.ok, v.offline, v.days), (true, true, 14));
        let s = l.get();
        assert!(view(&s, clock() + 13 * DAY).ok);
        assert_eq!(view(&s, clock() + 15 * DAY).state, "offline");
        assert_eq!(view(&Kept { seen: clock() + 15 * DAY, ..s.clone() }, clock()).state, "offline", "the clock turned back");
        assert!(l.leave().is_err() && l.state().ok, "the seat is not lost");
        sh.lock().unwrap().down = false;
        sh.lock().unwrap().sick = true;
        assert!(l.check().ok, "the store in trouble locks nobody");
        sh.lock().unwrap().sick = false;
        // over, paid again, refunded, taken off
        status("ended");
        assert_eq!(l.check().state, "ended");
        sh.lock().unwrap().down = true;
        assert!(!l.check().ok);
        sh.lock().unwrap().down = false;
        status("active");
        assert!(l.check().ok, "paid again, it opens by itself");
        status("revoked");
        assert_eq!(l.check().state, "revoked");
        status("active");
        sh.lock().unwrap().lic.get_mut(K).unwrap().2.clear();
        assert_eq!(l.check().state, "device");
        sh.lock().unwrap().lic.get_mut(K).unwrap().2 = vec!["a".into(), "b".into()];
        assert!(l.activate(K, "Mac").unwrap_err().contains("two computers"));
        sh.lock().unwrap().lic.get_mut(K).unwrap().2 = vec!["a".into()];
        l.activate(K, "Mac").unwrap();
        for (u, want) in [("https://customer-portal.paddle.com/x", "https://customer-portal.paddle.com/x"), ("https://evilpaddle.com/x", "https://paddle.net/"), ("https://evil.com@x.paddle.com:1/", "https://paddle.net/"), ("file:///etc/passwd", "https://paddle.net/")] {
            sh.lock().unwrap().url = u.into();
            assert_eq!(l.portal("cancel"), want);
        }
        assert_eq!(l.leave().unwrap().state, "none");
        assert_eq!(seats(K), ["a"]);
        let _ = std::fs::remove_file(&file);
    }
}
