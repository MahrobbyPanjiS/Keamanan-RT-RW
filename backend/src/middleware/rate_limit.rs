use std::{collections::HashMap, sync::Mutex, time::{Duration, Instant}};

pub struct RateLimiter { entries: Mutex<HashMap<String, (Instant, u32)>>, window: Duration, limit: u32 }

impl RateLimiter {
    pub fn new(limit: u32, seconds: u64) -> Self { Self { entries: Mutex::new(HashMap::new()), window: Duration::from_secs(seconds), limit } }
    pub fn allow(&self, key: &str) -> bool {
        let mut entries = self.entries.lock().unwrap();
        let now = Instant::now();
        entries.retain(|_, (start, _)| now.duration_since(*start) < self.window);
        let entry = entries.entry(key.to_string()).or_insert((now, 0));
        if now.duration_since(entry.0) >= self.window { *entry = (now, 0); }
        entry.1 += 1;
        entry.1 <= self.limit
    }
}
