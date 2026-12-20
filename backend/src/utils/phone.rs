pub fn normalize_phone(input: &str) -> String {
    let digits: String = input.chars().filter(|ch| ch.is_ascii_digit()).collect();
    if digits.starts_with("62") { format!("0{}", &digits[2..]) }
    else if digits.starts_with("8") { format!("0{}", digits) }
    else { digits }
}

pub fn is_valid_indonesian_phone(input: &str) -> bool {
    let normalized = normalize_phone(input);
    normalized.starts_with('0') && (10..=14).contains(&normalized.len())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn normalizes_indonesian_numbers() {
        assert_eq!(normalize_phone("0812-3456-7890"), "081234567890");
        assert_eq!(normalize_phone("+62 812 3456 7890"), "081234567890");
        assert_eq!(normalize_phone("6281234567890"), "081234567890");
    }
}
