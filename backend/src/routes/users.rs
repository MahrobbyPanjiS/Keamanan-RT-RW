use axum::{extract::State, http::HeaderMap, response::{IntoResponse, Response}, Json};
use chrono::{DateTime, Utc};
use serde::Deserialize;
use sha2::{Digest, Sha256};
use sqlx::Row;

use crate::{error::{AppError, success}, middleware::auth::session_token, state::AppState};

#[derive(Deserialize)]
pub struct UpdateProfile {
    pub full_name: Option<String>,
    pub phone: Option<String>,
    pub address: Option<String>,
    pub unit_rt: Option<String>,
    pub housing_status: Option<String>,
    pub vehicle_plate: Option<String>,
    pub emergency_contact: Option<String>,
}

fn token_hash(token: &str) -> String { hex::encode(Sha256::digest(token.as_bytes())) }

async fn active_user(state: &AppState, headers: &HeaderMap) -> Result<(String, String), AppError> {
    let token = session_token(headers).ok_or_else(|| AppError::Unauthorized("Sesi tidak ditemukan.".into()))?;
    let row = sqlx::query("SELECT u.id,u.role,s.expires_at FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.revoked_at IS NULL AND u.is_active=1")
        .bind(token_hash(&token)).fetch_optional(&state.pool).await.map_err(|_| AppError::Internal)?
        .ok_or_else(|| AppError::Unauthorized("Sesi tidak valid.".into()))?;
    let expires: String = row.try_get("expires_at").map_err(|_| AppError::Internal)?;
    let parsed = DateTime::parse_from_rfc3339(&expires).ok();
    if parsed.map(|v| v.with_timezone(&Utc) <= Utc::now()).unwrap_or(true) { return Err(AppError::Unauthorized("Sesi telah kedaluwarsa.".into())); }
    Ok((row.try_get("id").map_err(|_| AppError::Internal)?, row.try_get("role").map_err(|_| AppError::Internal)?))
}

pub async fn me(State(state): State<AppState>, headers: HeaderMap) -> Result<Response, AppError> {
    let (user_id, _) = active_user(&state, &headers).await?;
    let row = sqlx::query("SELECT id,full_name,phone,address,unit_rt,role,housing_status,vehicle_plate,emergency_contact,verification_status FROM users WHERE id=?")
        .bind(user_id).fetch_optional(&state.pool).await.map_err(|_| AppError::Internal)?.ok_or_else(|| AppError::Unauthorized("Pengguna tidak ditemukan.".into()))?;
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

pub async fn update_me(State(state): State<AppState>, headers: HeaderMap, Json(body): Json<UpdateProfile>) -> Result<Response, AppError> {
    let (user_id, _) = active_user(&state, &headers).await?;
    if let Some(full_name) = &body.full_name { if full_name.trim().is_empty() { return Err(AppError::BadRequest("Nama lengkap tidak boleh kosong.".into())); } }
    let mut query = sqlx::QueryBuilder::<sqlx::Sqlite>::new("UPDATE users SET ");
    let mut separated = query.separated(", ");
    if let Some(value) = &body.full_name { separated.push("full_name = ").push_bind(value.trim().to_string()); }
    if let Some(value) = &body.phone {
        let phone = crate::utils::phone::normalize_phone(value);
        if !crate::utils::phone::is_valid_indonesian_phone(&phone) { return Err(AppError::BadRequest("Nomor telepon tidak valid.".into())); }
        separated.push("phone = ").push_bind(phone);
    }
    if let Some(value) = &body.address { separated.push("address = ").push_bind(value.trim().to_string()); }
    if let Some(value) = &body.unit_rt { separated.push("unit_rt = ").push_bind(value.trim().to_string()); }
    if let Some(value) = &body.housing_status { separated.push("housing_status = ").push_bind(value.trim().to_string()); }
    if let Some(value) = &body.vehicle_plate { separated.push("vehicle_plate = ").push_bind(value.trim().to_uppercase()); }
    if let Some(value) = &body.emergency_contact { separated.push("emergency_contact = ").push_bind(value.trim().to_string()); }
    separated.push("updated_at = ").push_bind(Utc::now().to_rfc3339());
    query.push(" WHERE id = ").push_bind(user_id);
    query.build().execute(&state.pool).await.map_err(|_| AppError::Internal)?;
    Ok(success(serde_json::json!({"updated": true})).into_response())
}
