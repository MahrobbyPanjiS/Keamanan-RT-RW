mod config;
mod error;
mod state;
mod db;
mod middleware;
mod models;
mod routes;
mod services;
mod utils;

use axum::{Router, routing::{get, post, put}};
use tower_http::cors::{AllowOrigin, Any, CorsLayer};
use std::{fs, net::SocketAddr};

use crate::{db::pool::create_pool, state::AppState};

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    dotenvy::dotenv().ok();
    let config = config::Config::from_env().map_err(|message| std::io::Error::new(std::io::ErrorKind::InvalidInput, message))?;
    for directory in [
        format!("{}/data", config.storage_dir),
        format!("{}/uploads/reports", config.storage_dir),
        format!("{}/uploads/avatars", config.storage_dir),
        format!("{}/backups", config.storage_dir),
        format!("{}/logs", config.storage_dir),
    ] { fs::create_dir_all(directory)?; }
    let pool = create_pool(&config.database_url).await?;
    sqlx::migrate::Migrator::new(std::path::Path::new("backend/migrations")).await?.run(&pool).await?;
    db::seed::seed_initial_rw(&pool, &config).await.map_err(|message| std::io::Error::new(std::io::ErrorKind::Other, message))?;
    let state = AppState {
        pool,
        config: config.clone(),
        login_limiter: std::sync::Arc::new(middleware::rate_limit::RateLimiter::new(10, 60)),
        register_limiter: std::sync::Arc::new(middleware::rate_limit::RateLimiter::new(5, 60)),
    };

    let origins = config.allowed_origins.iter().filter_map(|origin| origin.parse().ok()).collect::<Vec<_>>();
    let cors = CorsLayer::new().allow_origin(AllowOrigin::list(origins)).allow_credentials(true).allow_methods(Any).allow_headers(Any);
    let api = Router::new()
        .route("/health", get(routes::health::health))
        .route("/auth/register", post(routes::auth::register))
        .route("/auth/login", post(routes::auth::login))
        .route("/auth/logout", post(routes::auth::logout))
        .route("/auth/me", get(routes::auth::me))
        .route("/users/me", get(routes::users::me).put(routes::users::update_me));
    let app = Router::new()
        .nest("/api/v1", api)
        .fallback_service(ServeDir::new(&config.web_dir))
        .with_state(state)
        .layer(cors)
        .layer(axum::middleware::from_fn(middleware::security_headers::apply));

    let address: SocketAddr = config.bind_address().parse()?;
    tracing_subscriber::fmt().with_env_filter(tracing_subscriber::EnvFilter::from_default_env()).init();
    tracing::info!("Server berjalan pada http://{}", address);
    let listener = tokio::net::TcpListener::bind(address).await?;
    axum::serve(listener, app).await?;
    Ok(())
}
