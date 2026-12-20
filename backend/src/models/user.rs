use serde::{Deserialize, Serialize};

#[derive(Clone, Debug, Serialize, Deserialize, sqlx::FromRow, PartialEq)]
pub struct User {
    pub id: String,
    pub full_name: String,
    pub phone: String,
    pub address: Option<String>,
    pub unit_rt: Option<String>,
    pub role: Role,
    pub housing_status: Option<String>,
    pub vehicle_plate: Option<String>,
    pub emergency_contact: Option<String>,
    pub verification_status: String,
    pub is_active: i64,
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize, sqlx::Type, PartialEq, Eq)]
#[sqlx(type_name = "TEXT", rename_all = "lowercase")]
pub enum Role {
    Warga,
    Keamanan,
    Rt,
    Rw,
}

impl Role {
    pub fn parse(value: &str) -> Option<Self> {
        match value { "warga" => Some(Self::Warga), "keamanan" => Some(Self::Keamanan), "rt" => Some(Self::Rt), "rw" => Some(Self::Rw), _ => None }
    }
}
