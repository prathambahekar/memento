use aes_gcm::{
    aead::{Aead, KeyInit},
    Aes256Gcm, Nonce,
};
use argon2::Argon2;
use base64::{engine::general_purpose::STANDARD as B64, Engine as _};
use flate2::{read::GzDecoder, write::GzEncoder, Compression};
use serde::{Deserialize, Serialize};
use std::io::{Read, Write};
use wasm_bindgen::prelude::*;

#[derive(Deserialize)]
struct SearchDocInput {
    id: String,
    title: String,
    text: String,
    category: String,
}

#[derive(Serialize)]
struct SearchMatchOutput {
    id: String,
    score: u32,
}

fn derive_key(passphrase: &str, salt: &[u8]) -> Result<[u8; 32], JsValue> {
    let mut key = [0u8; 32];
    Argon2::default()
        .hash_password_into(passphrase.as_bytes(), salt, &mut key)
        .map_err(|e| JsValue::from_str(&format!("Key derivation failed: {e}")))?;
    Ok(key)
}

#[wasm_bindgen]
pub fn encrypt_vault(plaintext: &str, passphrase: &str) -> Result<String, JsValue> {
    let mut salt = [0u8; 16];
    let mut nonce_bytes = [0u8; 12];
    getrandom::getrandom(&mut salt)
        .map_err(|e| JsValue::from_str(&format!("RNG salt failed: {e}")))?;
    getrandom::getrandom(&mut nonce_bytes)
        .map_err(|e| JsValue::from_str(&format!("RNG nonce failed: {e}")))?;

    let key = derive_key(passphrase, &salt)?;
    let cipher = Aes256Gcm::new_from_slice(&key)
        .map_err(|e| JsValue::from_str(&format!("Cipher init failed: {e}")))?;
    let nonce = Nonce::from_slice(&nonce_bytes);
    let ciphertext = cipher
        .encrypt(nonce, plaintext.as_bytes())
        .map_err(|e| JsValue::from_str(&format!("Encryption failed: {e}")))?;

    Ok(format!(
        "memento-wasm:v1:{}:{}:{}",
        B64.encode(salt),
        B64.encode(nonce_bytes),
        B64.encode(ciphertext)
    ))
}

#[wasm_bindgen]
pub fn decrypt_vault(payload: &str, passphrase: &str) -> Result<String, JsValue> {
    let parts: Vec<&str> = payload.split(':').collect();
    if parts.len() != 5 || parts[0] != "memento-wasm" || parts[1] != "v1" {
        return Err(JsValue::from_str("Unsupported encrypted vault format"));
    }

    let salt = B64
        .decode(parts[2])
        .map_err(|_| JsValue::from_str("Invalid salt encoding"))?;
    let nonce_bytes = B64
        .decode(parts[3])
        .map_err(|_| JsValue::from_str("Invalid nonce encoding"))?;
    let ciphertext = B64
        .decode(parts[4])
        .map_err(|_| JsValue::from_str("Invalid ciphertext encoding"))?;

    if nonce_bytes.len() != 12 {
        return Err(JsValue::from_str("Invalid nonce length"));
    }

    let key = derive_key(passphrase, &salt)?;
    let cipher = Aes256Gcm::new_from_slice(&key)
        .map_err(|e| JsValue::from_str(&format!("Cipher init failed: {e}")))?;
    let nonce = Nonce::from_slice(&nonce_bytes);
    let plaintext = cipher
        .decrypt(nonce, ciphertext.as_ref())
        .map_err(|_| JsValue::from_str("Incorrect vault passphrase"))?;

    String::from_utf8(plaintext)
        .map_err(|_| JsValue::from_str("Decrypted payload is not valid UTF-8"))
}

fn fuzzy_score(haystack: &str, needle: &str) -> u32 {
    if needle.is_empty() {
        return 1;
    }
    if haystack == needle {
        return 200;
    }
    if haystack.starts_with(needle) {
        return 140;
    }
    if haystack.contains(needle) {
        return 100;
    }

    let mut n_chars = needle.chars();
    let mut current = match n_chars.next() {
        Some(c) => c,
        None => return 0,
    };

    let mut matched = 0u32;
    let mut consecutive = 0u32;
    let mut max_consecutive = 0u32;

    for hc in haystack.chars() {
        if hc == current {
            matched += 1;
            consecutive += 1;
            if consecutive > max_consecutive {
                max_consecutive = consecutive;
            }
            match n_chars.next() {
                Some(next_c) => current = next_c,
                None => return 25 + matched * 2 + max_consecutive * 6,
            }
        } else {
            consecutive = 0;
        }
    }

    0
}

#[wasm_bindgen]
pub fn fuzzy_search_notes(
    docs_json: &str,
    query: &str,
    category: &str,
) -> Result<String, JsValue> {
    let docs: Vec<SearchDocInput> = serde_json::from_str(docs_json)
        .map_err(|e| JsValue::from_str(&format!("Invalid docs JSON: {e}")))?;
    let q = query.trim().to_lowercase();
    let tokens: Vec<&str> = q.split_whitespace().collect();

    let mut matches: Vec<SearchMatchOutput> = Vec::new();
    for doc in docs {
        if category != "all" && doc.category != category {
            continue;
        }
        if tokens.is_empty() {
            matches.push(SearchMatchOutput {
                id: doc.id,
                score: 1,
            });
            continue;
        }

        let title_lower = doc.title.to_lowercase();
        let text_lower = doc.text.to_lowercase();
        let mut total_score = 0u32;
        let mut all_tokens_matched = true;

        for token in &tokens {
            let t_score = fuzzy_score(&title_lower, token) * 2;
            let b_score = fuzzy_score(&text_lower, token);
            let best = t_score.max(b_score);
            if best == 0 {
                all_tokens_matched = false;
                break;
            }
            total_score += best;
        }

        if all_tokens_matched {
            matches.push(SearchMatchOutput {
                id: doc.id,
                score: total_score,
            });
        }
    }

    matches.sort_by(|a, b| b.score.cmp(&a.score));
    serde_json::to_string(&matches)
        .map_err(|e| JsValue::from_str(&format!("Serialize failed: {e}")))
}

#[wasm_bindgen]
pub fn compress_backup(json_str: &str) -> Result<Vec<u8>, JsValue> {
    let mut encoder = GzEncoder::new(Vec::new(), Compression::best());
    encoder
        .write_all(json_str.as_bytes())
        .map_err(|e| JsValue::from_str(&format!("Compression write failed: {e}")))?;
    encoder
        .finish()
        .map_err(|e| JsValue::from_str(&format!("Compression finish failed: {e}")))
}

#[wasm_bindgen]
pub fn decompress_backup(bytes: &[u8]) -> Result<String, JsValue> {
    let mut decoder = GzDecoder::new(bytes);
    let mut out = String::new();
    decoder
        .read_to_string(&mut out)
        .map_err(|e| JsValue::from_str(&format!("Decompression failed: {e}")))?;
    Ok(out)
}
