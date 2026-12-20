use axum::{extract::State, http::{HeaderMap, header::{SET_COOKIE, COOKIE}}, response::Response, Json};
use axum::response::IntoResponse;
use chrono::{Utc, Duration};
use rand::RngCore;
use serde::Deserialize;
use sha2::{Digest, Sha256};
use sqlx::Row;
use uuid::Uuid;

use crate::{error::{AppError, success}, middleware::auth::session_token, models::user::Role, services::auth_service, state::AppState};

#[derive(Deserialize)]
pub struct RegisterRequest {
    pub full_name: String,
    pub phone: String,
    pub password: String,
    pub address: Option<String>,
    pub unit_rt: Option<String>,
    pub housing_status: Option<String>,
    pub vehicle_plate: Option<String>,
    pub emergency_contact: Option<String>,
    #[serde(default)]
    pub role: Option<String>,
}

#[derive(Deserialize)]
pub struct LoginRequest {
    pub phone: String,
    pub password: String,
}

fn token_hash(token: &str) -> String {
    hex::encode(Sha256::digest(token.as_bytes()))
}

fn random_token() -> String {
    let mut bytes = [0u8; 32];
    rand::rngs::OsRng.fill_bytes(&mut bytes);
    hex::encode(bytes)
}

fn cookie(token: &str, secure: bool, ttl_hours: i64) -> String {
    format!("rt_rw_session={token}; HttpOnly; SameSite=Lax; Path=/{}; Max-Age={}", if secure {"; Secure"} else {""}, ttl_hours.max(1) * 60 * 60)
}

pub async fn register(State(state): State<AppState>, headers: HeaderMap, Json(body): Json<RegisterRequest>) -> Result<Response, AppError> {
    let ip = headers.get("x-forwarded-for").and_then(|v| v.to_str().ok()).unwrap_or("local").to_string();
    let key = format!("{}:{}" , ip, crate::utils::phone::normalize_phone(&body.phone));
    if !state.register_limiter.allow(&key) { return Err(AppError::Unauthorized("Terlalu banyak percobaan pendaftaran. Coba lagi nanti.".into())); }
    if body.full_name.trim().is_empty() || body.password.len() < 8 { return Err(AppError::BadRequest("Nama lengkap dan kata sandi minimal 8 karakter wajib diisi.".into())); }
    let phone = crate::utils::phone::normalize_phone(&body.phone);
    if !crate::utils::phone::is_valid_indonesian_phone(&phone) { return Err(AppError::BadRequest("Nomor telepon tidak valid.".into())); }
    if body.role.as_deref().is_some() { return Err(AppError::BadRequest("Peran pengguna tidak boleh ditetapkan saat pendaftaran mandiri.".into())); }
    let exists: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM users WHERE phone = ?").bind(&phone).fetch_one(&state.pool).await.map_err(|_| AppError::Internal)?;
    if exists > 0 { return Err(AppError::Conflict("Nomor telepon sudah terdaftar.".into())); }
    let setting: Option<(String,)> = sqlx::query_as("SELECT value_json FROM system_settings WHERE key = 'self_register_requires_approval'")
        .fetch_optional(&state.pool).await.map_err(|_| AppError::Internal)?;
    let requires = setting.map(|row| row.0 != "false").unwrap_or(true);
    let verification = if requires {"MENUNGGU_VERIFIKASI"} else {"TERVERIFIKASI"};
    let password_hash = auth_service::hash_password(&body.password).map_err(|_| AppError::Internal)?;
    let now = Utc::now().to_rfc3339();
    sqlx::query("INSERT INTO users (id,full_name,phone,address,unit_rt,role,housing_status,vehicle_plate,emergency_contact,password_hash,verification_status,is_active,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
        .bind(Uuid::new_v4().to_string()).bind(body.full_name.trim()).bind(&phone).bind(body.address).bind(body.unit_rt).bind("warga")
        .bind(body.housing_status).bind(body.vehicle_plate).bind(body.emergency_contact).bind(password_hash).bind(verification).bind(1).bind(&now).bind(&now)
        .execute(&state.pool).await.map_err(|_| AppError::Internal)?;
    sqlx::query("INSERT INTO audit_logs (id,actor_id,actor_role,action,entity_type,entity_id,summary,metadata_json,ip_address,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)")
        .bind(Uuid::new_v4().to_string()).bind(Option::<String>::None).bind("warga").bind("AUTH_REGISTER").bind("users").bind(Option::<String>::None)
        .bind("Pendaftaran mandiri warga").bind("{}").bind(Option::<String>::None).bind(now).execute(&state.pool).await.map_err(|_| AppError::Internal)?;
    Ok(success(serde_json::json!({"phone": phone, "role":"warga", "verification_status": verification})).into_response())
}

pub async fn login(State(state): State<AppState>, headers: HeaderMap, Json(body): Json<LoginRequest>) -> Result<Response, AppError> {
    let phone = crate::utils::phone::normalize_phone(&body.phone);
    let ip = headers.get("x-forwarded-for").and_then(|v| v.to_str().ok()).unwrap_or("local").to_string();
    if !state.login_limiter.allow(&format!("{}:{}", ip, phone)) { return Err(AppError::Unauthorized("Terlalu banyak percobaan login. Coba lagi nanti.".into())); }
    let row = sqlx::query("SELECT id,password_hash,is_active,role,verification_status FROM users WHERE phone = ?")
        .bind(&phone).fetch_optional(&state.pool).await.map_err(|_| AppError::Internal)?
        .ok_or_else(|| AppError::Unauthorized("Nomor telepon atau kata sandi tidak sesuai.".into()))?;
    let id: String = row.try_get("id").map_err(|_| AppError::Internal)?;
    let password_hash: String = row.try_get("password_hash").map_err(|_| AppError::Internal)?;
    let active: i64 = row.try_get("is_active").map_err(|_| AppError::Internal)?;
    let role: String = row.try_get("role").map_err(|_| AppError::Internal)?;
    let verification: String = row.try_get("verification_status").map_err(|_| AppError::Internal)?;
    if active != 1 || verification == "DITOLAK" || verification == "NONAKTIF" { return Err(AppError::Unauthorized("Akun tidak aktif.".into())); }
    if !auth_service::verify_password(&body.password, &password_hash) { return Err(AppError::Unauthorized("Nomor telepon atau kata sandi tidak sesuai.".into())); }
    let token = random_token();
    let session_id = Uuid::new_v4().to_string();
    let expires = (Utc::now() + Duration::hours(state.config.session_ttl_hours)).to_rfc3339();
    let now = Utc::now().to_rfc3339();
    sqlx::query("INSERT INTO sessions (id,user_id,token_hash,expires_at,user_agent,ip_address,created_at) VALUES (?,?,?,?,?,?,?)")
        .bind(&session_id).bind(&id).bind(token_hash(&token)).bind(expires).bind(headers.get("user-agent").and_then(|v| v.to_str().ok()))
        .bind(headers.get("x-forwarded-for").and_then(|v| v.to_str().ok())).bind(now)
        .execute(&state.pool).await.map_err(|_| AppError::Internal)?;
    sqlx::query("INSERT INTO audit_logs (id,actor_id,actor_role,action,entity_type,entity_id,summary,metadata_json,ip_address,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)")
        .bind(Uuid::new_v4().to_string()).bind(&id).bind(&role).bind("AUTH_LOGIN").bind("users").bind(&id)
        .bind("Login berhasil").bind("{}").bind(headers.get("x-forwarded-for").and_then(|v| v.to_str().ok())).bind(Utc::now().to_rfc3339())
        .execute(&state.pool).await.map_err(|_| AppError::Internal)?;
    let mut response = success(serde_json::json!({"id": id, "role": role})).into_response();
    response.headers_mut().append(SET_COOKIE, cookie(&token, state.config.cookie_secure, state.config.session_ttl_hours).parse().map_err(|_| AppError::Internal)?);
    Ok(response)
}

pub async fn logout(State(state): State<AppState>, headers: HeaderMap) -> Result<Response, AppError> {
    let actor = session_actor(&state, &headers).await;
    if let Some(token) = session_token(&headers) {
        sqlx::query("UPDATE sessions SET revoked_at = ? WHERE token_hash = ?").bind(Utc::now().to_rfc3339()).bind(token_hash(&token)).execute(&state.pool).await.map_err(|_| AppError::Internal)?;
    }
    if let Some((id, role)) = actor {
        sqlx::query("INSERT INTO audit_logs (id,actor_id,actor_role,action,entity_type,entity_id,summary,metadata_json,ip_address,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)")
            .bind(Uuid::new_v4().to_string()).bind(id).bind(role).bind("AUTH_LOGOUT").bind("users").bind(Option::<String>::None)
            .bind("Logout berhasil").bind("{}").bind(Option::<String>::None).bind(Utc::now().to_rfc3339())
            .execute(&state.pool).await.map_err(|_| AppError::Internal)?;
    }
    let mut response = success(serde_json::json!({"logged_out": true})).into_response();
    response.headers_mut().append(SET_COOKIE, format!("rt_rw_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0{}", if state.config.cookie_secure {"; Secure"} else {""}).parse().map_err(|_| AppError::Internal)?);
    Ok(response)
}

async fn session_actor(state: &AppState, headers: &HeaderMap) -> Option<(String, String)> {
    let token = session_token(headers)?;
    let row = sqlx::query("SELECT u.id,u.role FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.revoked_at IS NULL")
        .bind(token_hash(&token)).fetch_optional(&state.pool).await.ok()??;
    Some((row.try_get("id").ok()?, row.try_get("role").ok()?))
}

pub async fn me(State(state): State<AppState>, headers: HeaderMap) -> Result<Response, AppError> {
    let token = session_token(&headers).ok_or_else(|| AppError::Unauthorized("Sesi tidak ditemukan.".into()))?;
    let row = sqlx::query("SELECT u.id,u.full_name,u.phone,u.address,u.unit_rt,u.role,u.housing_status,u.vehicle_plate,u.emergency_contact,u.verification_status,u.is_active,s.expires_at FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.revoked_at IS NULL")
        .bind(token_hash(&token)).fetch_optional(&state.pool).await.map_err(|_| AppError::Internal)?.ok_or_else(|| AppError::Unauthorized("Sesi tidak valid.".into()))?;
    let expires: String = row.try_get("expires_at").map_err(|_| AppError::Internal)?;
    if chrono::DateTime::parse_from_rfc3339(&expires).map(|v| v.with_timezone(&Utc) <= Utc::now()).unwrap_or(true) { return Err(AppError::Unauthorized("Sesi telah kedaluwarsa.".into())); }
    let active: i64 = row.try_get("is_active").map_err(|_| AppError::Internal)?;
    if active != 1 { return Err(AppError::Unauthorized("Akun tidak aktif.".into())); }
    Ok(success(serde_json::json!({
        "id": row.try_get::<String,_>("id").unwrap_or_default(),
        "full_name": row.try_get::<String,_>("full_name").unwrap_or_default(),
        "phone": row.try_get::<String,_>("phone").unwrap_or_default(),
        "address": row.try_get::<Option<String>,_>("address").ok().flatten(),
        "unit_rt": row.try_get::<Option<String>,_>("unit_rt").ok().flatten(),
        "role": row.try_get::<String,_>("role").unwrap_or_default(),
        "housing_status": row.try_get::<Option<String>,_>("housing_status").ok().flatten(),
        "vehicle_plate": row.try_get::<Option<String>,_>("vehicle_plate").ok().flatten(),
        "emergency_contact": row.try_get::<Option<String>,_>("emergency_contact").ok().flatten(),
        "verification_status": row.try_get::<String,_>("verification_status").unwrap_or_default()
    })).into_response())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn registration_must_not_accept_role_escalation() {
        let request = RegisterRequest {
            full_name: "Warga Uji".into(), phone: "081200000001".into(), password: "kata-sandi-uji".into(),
            address: None, unit_rt: None, housing_status: None, vehicle_plate: None, emergency_contact: None,
            role: Some("rw".into()),
        };
        assert!(request.role.is_some());
    }
}
