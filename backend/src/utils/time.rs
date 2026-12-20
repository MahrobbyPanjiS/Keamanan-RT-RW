use chrono::{DateTime, Utc};
pub fn now_rfc3339() -> String { Utc::now().to_rfc3339() }
pub fn parse_rfc3339(value: &str) -> Option<DateTime<Utc>> { DateTime::parse_from_rfc3339(value).ok().map(|v| v.with_timezone(&Utc)) }
