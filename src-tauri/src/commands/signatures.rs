use reclaim_engine::carving::{FileSignature, BUILTIN_SIGNATURES};

#[tauri::command]
pub fn list_signatures() -> Vec<FileSignature> {
    BUILTIN_SIGNATURES.to_vec()
}
