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

fn collect(v: &Value, out: &mut Vec<Value>) {
    match v {
        Value::Array(a) => {
            for x in a {
                collect(x, out)
            }
        }
        Value::Object(m) => {
            if let Some(r) = m.get("videoRenderer") {
                let id = &r["videoId"];
                if id.is_string() && !out.iter().any(|x| x["id"] == *id) {
                    out.push(json!({"id":id,"artist":r["ownerText"]["runs"][0]["text"],"title":r["title"]["runs"][0]["text"],"time":r["lengthText"]["simpleText"]}));
                }
            } else {
                for x in m.values() {
                    collect(x, out)
                }
            }
        }
        _ => (),
    }
}
fn search(q: &str) -> Option<String> {
    if q.len() > 1000
        || q.is_empty()
        || !q
            .bytes()
            .all(|c| c.is_ascii_alphanumeric() || b"%_-.".contains(&c))
    {
        return None;
    }
    let page = get(&format!(
        "https://www.youtube.com/results?search_query={q}&hl=es&gl=AR"
    ))?;
    let data = page
        .split_once("var ytInitialData = ")?
        .1
        .split_once(";</script>")?
        .0;
    let root: Value = serde_json::from_str(data).ok()?;
    let mut rows = vec![];
    collect(&root["contents"], &mut rows);
    serde_json::to_string(&rows).ok()
}

fn trending(page: &str) -> Option<String> {
    let date = page
        .split_once("Videos trending in ")?
        .1
        .split_once(" | ")?
        .1
        .split_once('<')?
        .0;
    let rows = page
        .split_once("class=\"music\"")?
        .1
        .split_once("</table>")?
        .0;
    let mut items = Vec::new();
    for line in rows.split("watch?v=").skip(1) {
        let Some((id, rest)) = line.split_once("\">") else {
            continue;
        };
        if id.len() != 11
            || !id
                .bytes()
                .all(|x| x.is_ascii_alphanumeric() || x == b'-' || x == b'_')
        {
            continue;
        }
        let Some((title, _)) = rest.split_once("</a>") else {
            continue;
        };
        let title = title
            .replace("&amp;", "&")
            .replace("&#39;", "'")
            .replace("&quot;", "\"")
            .replace("&nbsp;", " ");
        items.push(json!({"id":id,"title":title,"artist":"YouTube"}))
    }
    if items.is_empty() {
        return None;
    }
    Some(json!({"date":date,"items":items}).to_string())
}

fn charts(key: &str) -> Option<String> {
    let mut parts = key.split('-');
    let kind = parts.next()?;
    let market = parts.next()?;
    if market.len() != 2 || !market.bytes().all(|b| b.is_ascii_lowercase()) {
        return None;
    }
    let page = match kind {
        "trend" => {
            return trending(&get(&format!(
                "https://kworb.net/youtube/trending/{market}.html"
            ))?)
        }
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
            items.push(json!({"id":format!("am{id}"),"artist":artist,"title":title,"art":art.replace("100x100bb.jpg","240x240bb.jpg").replace("170x170bb.png","240x240bb.jpg")}));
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
    let ttl = if url.starts_with("/feed/") { 1800 } else { 900 };
    if let Some((time, body)) = val.as_ref() {
        if time.elapsed().as_secs() < ttl {
            return Some(body.clone());
        }
    }
    let result = if let Some(q) = url.strip_prefix("/search?q=") {
        search(q)
    } else {
        charts(url.strip_prefix("/feed/")?)
    };
    if let Some(ref body) = result {
        if body != "[]" {
            *val = Some((Instant::now(), body.clone()))
        }
    }
    result
}
