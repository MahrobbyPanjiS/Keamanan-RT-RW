use axum::{body::Body, http::{header, Request}, middleware::Next, response::Response};

pub async fn apply(request: Request<Body>, next: Next) -> Response {
    let mut response = next.run(request).await;
    let headers = response.headers_mut();
    headers.insert("x-content-type-options", "nosniff".parse().unwrap());
    headers.insert("x-frame-options", "DENY".parse().unwrap());
    headers.insert(header::REFERRER_POLICY, "strict-origin-when-cross-origin".parse().unwrap());
    headers.insert("permissions-policy", "geolocation=(self)".parse().unwrap());
    response
}
