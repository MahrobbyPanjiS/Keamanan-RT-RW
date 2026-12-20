use std::env;

#[derive(Clone, Debug)]
pub struct Config {
    pub app_host: String,
    pub app_port: u16,
    pub database_url: String,
    pub storage_dir: String,
    pub web_dir: String,
    pub jwt_secret: String,
    pub session_ttl_hours: i64,
    pub cookie_secure: bool,
    pub allowed_origins: Vec<String>,
    pub max_upload_bytes: usize,
    pub initial_rw_name: Option<String>,
    pub initial_rw_phone: Option<String>,
    pub initial_rw_address: Option<String>,
    pub initial_rw_password: Option<String>,
}

impl Config {
    pub fn from_env() -> Result<Self, String> {
        let jwt_secret = env::var("JWT_SECRET").unwrap_or_default();
        if jwt_secret.is_empty() || jwt_secret.chars().count() < 32
            || jwt_secret.eq_ignore_ascii_case("GANTI_DENGAN_RAHASIA_LOKAL_MINIMAL_32_BYTE")
        {
            return Err("JWT_SECRET wajib diisi dengan rahasia lokal minimal 32 karakter dan tidak boleh memakai nilai contoh.".into());
        }
        let cookie_secure = env::var("COOKIE_SECURE").unwrap_or_else(|_| "false".into())
            .parse::<bool>().map_err(|_| "COOKIE_SECURE harus bernilai true atau false.".to_string())?;
        let app_port = env::var("APP_PORT").unwrap_or_else(|_| "8080".into())
            .parse::<u16>().map_err(|_| "APP_PORT harus berupa angka port yang valid.".to_string())?;
        let session_ttl_hours = env::var("SESSION_TTL_HOURS").unwrap_or_else(|_| "24".into())
            .parse::<i64>().map_err(|_| "SESSION_TTL_HOURS harus berupa angka.".to_string())?;
        let max_upload_bytes = env::var("MAX_UPLOAD_BYTES").unwrap_or_else(|_| "5242880".into())
            .parse::<usize>().map_err(|_| "MAX_UPLOAD_BYTES harus berupa angka.".to_string())?;
        Ok(Self {
            app_host: env::var("APP_HOST").unwrap_or_else(|_| "127.0.0.1".into()),
            app_port,
            database_url: env::var("DATABASE_URL").unwrap_or_else(|_| "sqlite://storage/data/keamanan_rtrw.db?mode=rwc".into()),
            storage_dir: env::var("STORAGE_DIR").unwrap_or_else(|_| "storage".into()),
            web_dir: env::var("WEB_DIR").unwrap_or_else(|_| "web".into()),
            jwt_secret,
            session_ttl_hours,
            cookie_secure,
            allowed_origins: env::var("ALLOWED_ORIGINS").unwrap_or_default().split(',')
                .map(str::trim).filter(|item| !item.is_empty()).map(ToString::to_string).collect(),
            max_upload_bytes,
            initial_rw_name: optional_env("INITIAL_RW_NAME"),
            initial_rw_phone: optional_env("INITIAL_RW_PHONE"),
            initial_rw_address: optional_env("INITIAL_RW_ADDRESS"),
            initial_rw_password: optional_env("INITIAL_RW_PASSWORD"),
        })
    }

    pub fn bind_address(&self) -> String {
        format!("{}:{}", self.app_host, self.app_port)
    }
}

fn optional_env(name: &str) -> Option<String> {
    env::var(name).ok().map(|value| value.trim().to_string()).filter(|value| !value.is_empty())
}
