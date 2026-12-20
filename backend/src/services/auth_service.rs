use argon2::{Argon2, PasswordHash, PasswordHasher, PasswordVerifier, password_hash::{SaltString, rand_core::OsRng}};

pub fn hash_password(password: &str) -> Result<String, String> {
    let salt = SaltString::generate(&mut OsRng);
    Argon2::default().hash_password(password.as_bytes(), &salt)
        .map(|hash| hash.to_string()).map_err(|_| "Gagal membuat hash kata sandi.".into())
}

pub fn verify_password(password: &str, encoded: &str) -> bool {
    let Ok(hash) = PasswordHash::new(encoded) else { return false; };
    Argon2::default().verify_password(password.as_bytes(), &hash).is_ok()
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn argon2_hash_verifies_correct_password_and_rejects_wrong_password() {
        let hash = hash_password("kata-sandi-uji").unwrap();
        assert!(verify_password("kata-sandi-uji", &hash));
        assert!(!verify_password("kata-sandi-salah", &hash));
    }
}
