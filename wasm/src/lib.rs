//! GS1 check digit and check character calculations, exactly as defined in
//! section 7.9 of the GS1 General Specifications (checked against Release 26.0).
//!
//! The crate has no dependencies. It can be used as an ordinary Rust library
//! through the functions in this module, and it compiles to a WebAssembly
//! module (`wasm32-unknown-unknown`) with a small C-style interface defined
//! in the [`exports`] module. No bindings generator is involved.
//!
//! Inputs are ASCII byte slices. Leading zeros are significant and nothing is
//! normalised: spaces, brackets and AI prefixes are rejected.

#![cfg_attr(target_arch = "wasm32", no_std)]

/// Why an input was rejected. `position` is the zero-based index of the first
/// offending byte.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Error {
    /// The input is empty.
    Empty,
    /// A numeric input contains a byte other than `0` to `9`.
    NotNumeric { position: usize },
    /// The input has the wrong length for the calculation.
    BadLength,
    /// A byte is outside the GS1 AI encodable character set (Table 7-18).
    InvalidCharacter { position: usize },
}

/// Weighted products for digits 0 to 9 (section 7.9.2, Tables 7-10 to 7-13).
pub const WEIGHT_2_MINUS: [u8; 10] = [0, 2, 4, 6, 8, 9, 1, 3, 5, 7];
pub const WEIGHT_3: [u8; 10] = [0, 3, 6, 9, 2, 5, 8, 1, 4, 7];
pub const WEIGHT_5_PLUS: [u8; 10] = [0, 5, 1, 6, 2, 7, 3, 8, 4, 9];
pub const WEIGHT_5_MINUS: [u8; 10] = [0, 5, 9, 4, 8, 3, 7, 2, 6, 1];

/// Weighting factors for positions 1 to 4 (section 7.9.3, Table 7-14): 2-, 2-, 3, 5-.
pub const PRICE_WEIGHT_FACTORS_4: [&[u8; 10]; 4] =
    [&WEIGHT_2_MINUS, &WEIGHT_2_MINUS, &WEIGHT_3, &WEIGHT_5_MINUS];

/// Weighting factors for positions 1 to 5 (section 7.9.4, Table 7-16): 5+, 2-, 5-, 5+, 2-.
pub const PRICE_WEIGHT_FACTORS_5: [&[u8; 10]; 5] = [
    &WEIGHT_5_PLUS,
    &WEIGHT_2_MINUS,
    &WEIGHT_5_MINUS,
    &WEIGHT_5_PLUS,
    &WEIGHT_2_MINUS,
];

/// GS1 AI encodable character set in assigned-value order (section 7.9.5,
/// Table 7-18). Index = assigned value, 0 to 81.
pub const AI_ENCODABLE_CHARACTERS: &[u8; 82] =
    b"!\"%&'()*+,-./0123456789:;<=>?ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz";

/// Check character set in assigned-value order (section 7.9.5, Table 7-19).
/// Index = assigned value, 0 to 31. Omits 0, O, 1 and I.
pub const CHECK_CHARACTERS: &[u8; 32] = b"23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

/// Prime weights (section 7.9.5, step 2). Index 0 is the weight of the
/// rightmost data character.
pub const PRIME_WEIGHTS: [u32; 23] = [
    2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83,
];

/// Longest data string that can take a check character pair.
pub const MAX_CHECK_CHARACTER_DATA_LENGTH: usize = PRIME_WEIGHTS.len();

fn digit_at(data: &[u8], position: usize) -> Result<u32, Error> {
    let b = data[position];
    if b.is_ascii_digit() {
        Ok((b - b'0') as u32)
    } else {
        Err(Error::NotNumeric { position })
    }
}

/// Nearest multiple of ten equal to or higher than `sum`, minus `sum`.
fn up_to_multiple_of_ten(sum: u32) -> u32 {
    (10 - sum % 10) % 10
}

/// Standard check digit (section 7.9.1). `data` holds the digits without the
/// check digit. Returns the check digit as a number, 0 to 9.
pub fn check_digit(data: &[u8]) -> Result<u8, Error> {
    if data.is_empty() {
        return Err(Error::Empty);
    }
    let n = data.len();
    let mut sum: u32 = 0;
    for i in 0..n {
        let digit = digit_at(data, i)?;
        // The rightmost data digit is multiplied by 3, then 1, 3, 1 ... leftwards.
        let multiplier = if (n - 1 - i) % 2 == 0 { 3 } else { 1 };
        sum = (sum + digit * multiplier) % 10;
    }
    Ok(up_to_multiple_of_ten(sum) as u8)
}

/// Weighted product of one digit (section 7.9.2). `factor` is 0 for 2-,
/// 1 for 3, 2 for 5+ and 3 for 5-. Returns `None` for an unknown factor or a
/// digit above 9.
pub fn weighted_product(factor: u8, digit: u8) -> Option<u8> {
    let table = match factor {
        0 => &WEIGHT_2_MINUS,
        1 => &WEIGHT_3,
        2 => &WEIGHT_5_PLUS,
        3 => &WEIGHT_5_MINUS,
        _ => return None,
    };
    table.get(digit as usize).copied()
}

fn weighted_sum(field: &[u8], factors: &[&[u8; 10]]) -> Result<u32, Error> {
    if field.is_empty() {
        return Err(Error::Empty);
    }
    // Report a non-digit before a wrong length, as the JavaScript module does.
    for i in 0..field.len() {
        digit_at(field, i)?;
    }
    if field.len() != factors.len() {
        return Err(Error::BadLength);
    }
    let mut sum = 0;
    for i in 0..field.len() {
        sum += factors[i][digit_at(field, i)? as usize] as u32;
    }
    Ok(sum)
}

/// Check digit for a four-digit price/weight field (section 7.9.3).
pub fn price_weight_check_digit_4(field: &[u8]) -> Result<u8, Error> {
    let sum = weighted_sum(field, &PRICE_WEIGHT_FACTORS_4)?;
    // Step 3: multiply by 3; the units digit is the check digit.
    Ok(((sum * 3) % 10) as u8)
}

/// Check digit for a five-digit price/weight field (section 7.9.4).
pub fn price_weight_check_digit_5(field: &[u8]) -> Result<u8, Error> {
    let sum = weighted_sum(field, &PRICE_WEIGHT_FACTORS_5)?;
    // Step 3: subtract from the nearest equal or higher multiple of ten.
    let difference = up_to_multiple_of_ten(sum) as u8;
    // Step 4: find the difference in the weighted product row of the 5- table
    // (Table 7-13); the check digit is the digit heading that column.
    let mut digit = 0;
    while WEIGHT_5_MINUS[digit] != difference {
        digit += 1;
    }
    Ok(digit as u8)
}

/// Check value Ck of the check character pair calculation (section 7.9.5,
/// steps 1 to 5): the weighted sum modulo 1021.
pub fn check_value(data: &[u8]) -> Result<u16, Error> {
    if data.is_empty() {
        return Err(Error::Empty);
    }
    for (position, b) in data.iter().enumerate() {
        if !AI_ENCODABLE_CHARACTERS.contains(b) {
            return Err(Error::InvalidCharacter { position });
        }
    }
    let n = data.len();
    if n > MAX_CHECK_CHARACTER_DATA_LENGTH {
        return Err(Error::BadLength);
    }
    let mut sum: u32 = 0;
    for i in 0..n {
        let value = AI_ENCODABLE_CHARACTERS
            .iter()
            .position(|c| *c == data[i])
            .unwrap_or(0) as u32;
        // The rightmost data character has weight 2, then 3, 5, 7 ... leftwards.
        sum += value * PRIME_WEIGHTS[n - 1 - i];
    }
    Ok((sum % 1021) as u16)
}

/// Check character pair for alphanumeric keys such as GMN and HIDRI
/// (section 7.9.5). Returns the two check characters as ASCII bytes.
pub fn check_character_pair(data: &[u8]) -> Result<[u8; 2], Error> {
    let ck = check_value(data)? as usize;
    // Step 7: C1 = INT(Ck / 32), C2 = Ck MOD 32, looked up in Table 7-19.
    Ok([CHECK_CHARACTERS[ck / 32], CHECK_CHARACTERS[ck % 32]])
}

/// The WebAssembly interface.
///
/// The caller writes the input as ASCII bytes into the module's memory at
/// [`input_ptr`](exports::input_ptr), then calls one of the functions with the
/// number of bytes written. Every function returns a non-negative result or a
/// negative error value.
///
/// An error value `e` encodes `-(code + 8 * position)`, where `code` is
/// 1 = empty, 2 = not numeric, 3 = bad length, 4 = invalid character, and
/// `position` is the zero-based index of the first offending byte (0 when it
/// does not apply).
pub mod exports {
    use super::Error;

    /// Size of the input buffer in bytes.
    pub const INPUT_CAPACITY: usize = 4096;

    static mut INPUT: [u8; INPUT_CAPACITY] = [0; INPUT_CAPACITY];

    fn input(len: usize) -> Result<&'static [u8], Error> {
        if len > INPUT_CAPACITY {
            return Err(Error::BadLength);
        }
        // SAFETY: WebAssembly instances are single-threaded and the host only
        // writes to the buffer between calls, so no other reference is live.
        Ok(unsafe { core::slice::from_raw_parts(core::ptr::addr_of!(INPUT) as *const u8, len) })
    }

    fn encode(error: Error) -> i32 {
        let (code, position) = match error {
            Error::Empty => (1, 0),
            Error::NotNumeric { position } => (2, position),
            Error::BadLength => (3, 0),
            Error::InvalidCharacter { position } => (4, position),
        };
        -((code + 8 * position) as i32)
    }

    /// Address of the input buffer inside the module's linear memory.
    #[no_mangle]
    pub extern "C" fn input_ptr() -> *mut u8 {
        core::ptr::addr_of_mut!(INPUT) as *mut u8
    }

    /// Size of the input buffer in bytes.
    #[no_mangle]
    pub extern "C" fn input_capacity() -> usize {
        INPUT_CAPACITY
    }

    /// Section 7.9.1 over the first `len` bytes. Returns 0 to 9.
    #[no_mangle]
    pub extern "C" fn check_digit(len: usize) -> i32 {
        match input(len).and_then(super::check_digit) {
            Ok(d) => d as i32,
            Err(e) => encode(e),
        }
    }

    /// Section 7.9.2. `factor` is 0 for 2-, 1 for 3, 2 for 5+, 3 for 5-.
    /// Returns the weighted product 0 to 9, or -1 for invalid arguments.
    #[no_mangle]
    pub extern "C" fn weighted_product(factor: u32, digit: u32) -> i32 {
        if factor > 3 || digit > 9 {
            return -1;
        }
        match super::weighted_product(factor as u8, digit as u8) {
            Some(p) => p as i32,
            None => -1,
        }
    }

    /// Section 7.9.3 over the first `len` bytes (`len` must be 4). Returns 0 to 9.
    #[no_mangle]
    pub extern "C" fn price_weight_check_digit_4(len: usize) -> i32 {
        match input(len).and_then(super::price_weight_check_digit_4) {
            Ok(d) => d as i32,
            Err(e) => encode(e),
        }
    }

    /// Section 7.9.4 over the first `len` bytes (`len` must be 5). Returns 0 to 9.
    #[no_mangle]
    pub extern "C" fn price_weight_check_digit_5(len: usize) -> i32 {
        match input(len).and_then(super::price_weight_check_digit_5) {
            Ok(d) => d as i32,
            Err(e) => encode(e),
        }
    }

    /// Section 7.9.5, steps 1 to 5, over the first `len` bytes. Returns the
    /// check value Ck, 0 to 1020.
    #[no_mangle]
    pub extern "C" fn check_value(len: usize) -> i32 {
        match input(len).and_then(super::check_value) {
            Ok(ck) => ck as i32,
            Err(e) => encode(e),
        }
    }

    /// Section 7.9.5 over the first `len` bytes. Returns the two check
    /// characters packed as `first * 256 + second` (ASCII codes).
    #[no_mangle]
    pub extern "C" fn check_character_pair(len: usize) -> i32 {
        match input(len).and_then(super::check_character_pair) {
            Ok([a, b]) => (a as i32) * 256 + b as i32,
            Err(e) => encode(e),
        }
    }
}

#[cfg(all(target_arch = "wasm32", not(test)))]
#[panic_handler]
fn panic(_: &core::panic::PanicInfo) -> ! {
    core::arch::wasm32::unreachable()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn standard_check_digit_spec_example_table_7_9() {
        assert_eq!(check_digit(b"37610425002123456"), Ok(9));
    }

    #[test]
    fn standard_check_digit_derived() {
        assert_eq!(check_digit(b"629104150021"), Ok(3));
        assert_eq!(check_digit(b"0629104150021"), Ok(3));
        assert_eq!(check_digit(b"03600029145"), Ok(2));
        assert_eq!(check_digit(b"1234567"), Ok(0));
        assert_eq!(check_digit(b"0000000"), Ok(0));
    }

    #[test]
    fn standard_check_digit_errors() {
        assert_eq!(check_digit(b""), Err(Error::Empty));
        assert_eq!(check_digit(b"12345A7"), Err(Error::NotNumeric { position: 5 }));
        assert_eq!(check_digit(b" 1234567"), Err(Error::NotNumeric { position: 0 }));
    }

    #[test]
    fn weighting_factor_rules_regenerate_tables_7_10_to_7_13() {
        for d in 0..10u8 {
            let p2 = d * 2;
            let two_minus = if p2 < 10 { p2 } else { (p2 % 10 + 10 - p2 / 10) % 10 };
            assert_eq!(weighted_product(0, d), Some(two_minus));
            assert_eq!(weighted_product(1, d), Some((d * 3) % 10));
            let p5 = d * 5;
            assert_eq!(weighted_product(2, d), Some(p5 % 10 + p5 / 10));
            assert_eq!(weighted_product(3, d), Some((p5 - p5 / 10) % 10));
        }
        assert_eq!(weighted_product(4, 0), None);
        assert_eq!(weighted_product(0, 10), None);
    }

    #[test]
    fn four_digit_price_field_spec_example_table_7_15() {
        assert_eq!(price_weight_check_digit_4(b"2875"), Ok(9));
    }

    #[test]
    fn five_digit_price_field_spec_example_table_7_17() {
        assert_eq!(price_weight_check_digit_5(b"14685"), Ok(6));
    }

    #[test]
    fn price_field_derived_and_errors() {
        assert_eq!(price_weight_check_digit_4(b"0000"), Ok(0));
        assert_eq!(price_weight_check_digit_4(b"9999"), Ok(6));
        assert_eq!(price_weight_check_digit_4(b"1234"), Ok(9));
        assert_eq!(price_weight_check_digit_5(b"00000"), Ok(0));
        assert_eq!(price_weight_check_digit_5(b"12345"), Ok(8));
        assert_eq!(price_weight_check_digit_5(b"99999"), Ok(6));
        assert_eq!(price_weight_check_digit_4(b"287"), Err(Error::BadLength));
        assert_eq!(price_weight_check_digit_5(b"146855"), Err(Error::BadLength));
        assert_eq!(price_weight_check_digit_4(b""), Err(Error::Empty));
        assert_eq!(price_weight_check_digit_4(b"28.5"), Err(Error::NotNumeric { position: 2 }));
    }

    #[test]
    fn check_character_pair_spec_example_figure_7_15() {
        assert_eq!(check_value(b"1987654Ad4X4bL5ttr2310c"), Ok(17));
        assert_eq!(check_character_pair(b"1987654Ad4X4bL5ttr2310c"), Ok(*b"2K"));
    }

    #[test]
    fn check_character_pair_derived_and_errors() {
        assert_eq!(check_character_pair(b"A"), Ok(*b"3U"));
        assert_eq!(check_character_pair(b"!"), Ok(*b"22"));
        assert_eq!(check_character_pair(&[b'z'; 23]), Ok(*b"CT"));
        assert_eq!(check_character_pair(b""), Err(Error::Empty));
        assert_eq!(check_character_pair(&[b'A'; 24]), Err(Error::BadLength));
        assert_eq!(check_character_pair(b"AB C"), Err(Error::InvalidCharacter { position: 2 }));
        assert_eq!(check_character_pair(b"AB#"), Err(Error::InvalidCharacter { position: 2 }));
    }

    #[test]
    fn character_tables() {
        assert_eq!(AI_ENCODABLE_CHARACTERS[29], b'A');
        assert_eq!(AI_ENCODABLE_CHARACTERS[55], b'_');
        assert_eq!(AI_ENCODABLE_CHARACTERS[81], b'z');
        assert_eq!(CHECK_CHARACTERS[16], b'J');
        assert_eq!(CHECK_CHARACTERS[31], b'Z');
        for c in b"0O1I" {
            assert!(!CHECK_CHARACTERS.contains(c));
        }
    }
}
