// Aviso de versión nueva: compara la versión compilada con la última publicada en GitHub.
use serde_json::{json, Value};
use std::{
    sync::Mutex,
    time::{Duration, Instant},
};

const CURRENT: &str = env!("CARGO_PKG_VERSION");
const LATEST_API: &str = "https://api.github.com/repos/nazareno11414/bruma/releases/latest";
const DOWNLOAD: &str = "https://github.com/nazareno11414/bruma/releases/latest";

static CACHE: Mutex<Option<(Instant, u64, String)>> = Mutex::new(None);

fn parts(v: &str) -> Option<[u32; 3]> {
    let mut out = [0; 3];
    let mut count = 0;
    for piece in v.strip_prefix('v').unwrap_or(v).split('.') {
        if count == 3 || piece.is_empty() || !piece.bytes().all(|b| b.is_ascii_digit()) {
            return None;
        }
        out[count] = piece.parse().ok()?;
        count += 1;
    }
    Some(out)
}

/// Verdadero solo si `latest` es una versión estable mayor que `current`.
pub fn is_newer(latest: &str, current: &str) -> bool {
    match (parts(latest), parts(current)) {
        (Some(a), Some(b)) => a > b,
        _ => false,
    }
}

fn latest() -> Option<String> {
    let agent: ureq::Agent = ureq::Agent::config_builder()
        .timeout_global(Some(Duration::from_secs(5)))
        .build()
        .into();
    let body = agent
        .get(LATEST_API)
        .header("User-Agent", concat!("Bruma/", env!("CARGO_PKG_VERSION")))
        .header("Accept", "application/vnd.github+json")
        .call()
        .ok()?
        .body_mut()
        .with_config()
        .limit(200_000)
        .read_to_string()
        .ok()?;
    let data: Value = serde_json::from_str(&body).ok()?;
    Some(data["tag_name"].as_str()?.to_string())
}

/// JSON para `/version`. Nunca falla: sin red o sin versiones publicadas responde `update: false`.
pub fn status() -> String {
    let mut cache = CACHE.lock().unwrap_or_else(|e| e.into_inner());
    if let Some((at, ttl, body)) = cache.as_ref() {
        if at.elapsed().as_secs() < *ttl {
            return body.clone();
        }
    }
    // Un resultado válido dura un día; un fallo se reintenta a la hora.
    let (ttl, body) = match latest() {
        Some(tag) => (
            86_400,
            json!({"current": CURRENT, "latest": tag.trim_start_matches('v'), "update": is_newer(&tag, CURRENT), "url": DOWNLOAD}),
        ),
        None => (3_600, json!({"current": CURRENT, "update": false})),
    };
    let body = body.to_string();
    *cache = Some((Instant::now(), ttl, body.clone()));
    body
}

#[cfg(test)]
mod tests {
    use super::is_newer;

    #[test]
    fn mayor() {
        assert!(is_newer("v3.1.0", "3.0.0"));
        assert!(is_newer("3.0.1", "3.0.0"));
        assert!(is_newer("4.0", "3.9.9"));
    }
    #[test]
    fn igual_o_menor() {
        assert!(!is_newer("v3.0.0", "3.0.0"));
        assert!(!is_newer("2.9.9", "3.0.0"));
    }
    #[test]
    fn compara_numeros_no_texto() {
        assert!(is_newer("3.10.0", "3.9.0"));
    }
    #[test]
    fn invalidas() {
        for s in ["", "v", "abc", "3.1.0-beta", "3..1", "1.2.3.4", "-1.0.0"] {
            assert!(!is_newer(s, "3.0.0"), "{s}");
        }
    }
}
