use crate::models::user::Role;

pub fn require_roles(role: Role, allowed: &[Role]) -> bool {
    allowed.contains(&role)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn rbac_four_roles() {
        assert!(require_roles(Role::Rw, &[Role::Rt, Role::Rw]));
        assert!(!require_roles(Role::Warga, &[Role::Rt, Role::Rw]));
    }
}
