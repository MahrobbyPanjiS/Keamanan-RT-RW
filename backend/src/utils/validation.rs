pub fn require_text(value: &str, label: &str) -> Result<String, String> {
    let trimmed = value.trim();
    if trimmed.is_empty() { Err(format!("{label} wajib diisi.")) } else { Ok(trimmed.to_string()) }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn rejects_blank_required_text() { assert!(require_text("   ", "Nama").is_err()); }
}
