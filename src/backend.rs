use serde_json::{json, Value};
use std::{
    collections::HashMap,
    sync::{Arc, Mutex, OnceLock},
    time::{Duration, Instant},
};

type Memo = Mutex<HashMap<String, Arc<Mutex<Option<(Instant, String)>>>>>;
static CACHE: OnceLock<Memo> = OnceLock::new();
static CLIENT: OnceLock<ureq::Agent> = OnceLock::new();

fn get(url: &str) -> Option<String> {
    let agent = CLIENT.get_or_init(|| {
        ureq::Agent::config_builder()
            .timeout_global(Some(Duration::from_secs(12)))
            .timeout_connect(Some(Duration::from_secs(5)))
            .build()
            .into()
    });
    agent
        .get(url)
        .call()
        .ok()?
        .body_mut()
        .with_config()
        .limit(8_000_000)
        .read_to_string()
        .ok()
}

fn charts(key: &str) -> Option<String> {
    let mut parts = key.split('-');
    let kind = parts.next()?;
    let market = parts.next()?;
    if market.len() != 2 || !market.bytes().all(|b| b.is_ascii_lowercase()) {
        return None;
    }
    let page = match kind {
        "trend" => get(&format!(
            "https://rss.marketingtools.apple.com/api/v2/{market}/music/most-played/50/music-videos.json"
        ))?,
        "top" => get(&format!(
            "https://rss.marketingtools.apple.com/api/v2/{market}/music/most-played/100/songs.json"
        ))?,
        "genre" => {
            let genre = parts.next()?.parse::<u16>().ok()?;
            get(&format!(
                "https://itunes.apple.com/{market}/rss/topsongs/limit=100/genre={genre}/json"
            ))?
        }
        _ => return None,
    };
    let data: Value = serde_json::from_str(&page).ok()?;
    let feed = &data["feed"];
    let (date, rows) = if kind == "genre" {
        (&feed["updated"]["label"], &feed["entry"])
    } else {
        (&feed["updated"], &feed["results"])
    };
    let mut items = vec![];
    for r in rows.as_array()? {
        let (id, title, artist, cover) = if kind == "genre" {
            (
                &r["id"]["attributes"]["im:id"],
                &r["im:name"]["label"],
                &r["im:artist"]["label"],
                &r["im:image"][2]["label"],
            )
        } else {
            (&r["id"], &r["name"], &r["artistName"], &r["artworkUrl100"])
        };
        if let (Some(id), Some(title), Some(artist), Some(art)) =
            (id.as_str(), title.as_str(), artist.as_str(), cover.as_str())
        {
            if !art.starts_with("https://") || !art.contains(".mzstatic.com/") {
                continue;
            }
            items.push(json!({"id":format!("am{id}"),"artist":artist,"title":title,"art":art.replace("100x100bb.jpg","240x240bb.jpg").replace("170x170bb.png","240x240bb.jpg").replace("100x56mv.jpg","480x270mv.jpg")}));
        }
    }
    if items.is_empty() {
        return None;
    }
    Some(json!({"items":items,"date":date}).to_string())
}

pub fn request(url: &str) -> Option<String> {
    if url.len() > 1020 {
        return None;
    }
    let key = url.to_ascii_lowercase();
    // Collapse concurrent misses for the same query without blocking other searches.
    let slot = {
        let mut map = CACHE.get_or_init(Default::default).lock().ok()?;
        if map.len() >= 128 && !map.contains_key(&key) {
            map.retain(|_, v| {
                v.try_lock()
                    .map(|s| s.as_ref().is_some_and(|(t, _)| t.elapsed().as_secs() < 900))
                    .unwrap_or(true)
            });
            if map.len() >= 128 {
                if let Some(oldest) = map
                    .iter()
                    .filter_map(|(k, v)| Some((k.clone(), v.try_lock().ok()?.as_ref()?.0)))
                    .min_by_key(|x| x.1)
                {
                    map.remove(&oldest.0);
                }
            }
        }
        map.entry(key).or_default().clone()
    };
    let mut val = slot.lock().ok()?;
    let ttl = 1800;
    if let Some((time, body)) = val.as_ref() {
        if time.elapsed().as_secs() < ttl {
            return Some(body.clone());
        }
    }
    let result = charts(url.strip_prefix("/feed/")?);
    if let Some(ref body) = result {
        if body != "[]" {
            *val = Some((Instant::now(), body.clone()))
        }
    }
    result
}
