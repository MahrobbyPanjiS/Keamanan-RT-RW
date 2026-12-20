use axum::{extract::State, Json};
use crate::{error::success, state::AppState};

pub async fn health(State(state): State<AppState>) -> Json<serde_json::Value> {
    let database = sqlx::query_scalar::<_, i64>("SELECT 1").fetch_one(&state.pool).await.is_ok();
    success(serde_json::json!({
        "status": "ok",
        "database": if database {"connected"} else {"unavailable"},
        "timestamp": crate::utils::time::now_rfc3339()
    }))
}
