use axum::http::HeaderMap;

pub const SESSION_COOKIE: &str = "rt_rw_session";

pub fn session_token(headers: &HeaderMap) -> Option<String> {
    headers.get("cookie")?.to_str().ok()?
        .split(';').filter_map(|part| part.trim().split_once('='))
        .find_map(|(name, value)| (name == SESSION_COOKIE).then(|| value.to_string()))
}
