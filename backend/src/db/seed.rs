use sqlx::SqlitePool;
use crate::{config::Config, services::auth_service};
use chrono::Utc;
use uuid::Uuid;

pub async fn seed_initial_rw(pool: &SqlitePool, config: &Config) -> Result<(), String> {
    let (Some(name), Some(phone), Some(address), Some(password)) = (
        config.initial_rw_name.as_ref(), config.initial_rw_phone.as_ref(),
        config.initial_rw_address.as_ref(), config.initial_rw_password.as_ref()
    ) else { return Ok(()); };
    let normalized = crate::utils::phone::normalize_phone(phone);
    let exists: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM users WHERE role = 'rw' AND is_active = 1")
        .fetch_one(pool).await.map_err(|_| "Gagal memeriksa akun RW awal.".to_string())?;
    if exists > 0 { return Ok(()); }
    let password_hash = auth_service::hash_password(password).map_err(|_| "Gagal membuat hash kata sandi awal.".to_string())?;
    let now = Utc::now().to_rfc3339();
    sqlx::query("INSERT INTO users (id,full_name,phone,address,role,password_hash,verification_status,is_active,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)")
        .bind(Uuid::new_v4().to_string()).bind(name).bind(normalized).bind(address).bind("rw")
        .bind(password_hash).bind("TERVERIFIKASI").bind(1).bind(&now).bind(&now)
        .execute(pool).await.map_err(|_| "Gagal membuat akun RW awal.".to_string())?;
    Ok(())
}
