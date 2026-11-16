//! Deep Scan: reconstrucción de archivos por firmas.

use serde::Serialize;

/// Firma de un tipo de archivo. Espejo de la tabla `file_signatures`.
#[derive(Debug, Clone, Serialize)]
pub struct FileSignature {
    pub name: &'static str,
    pub extension: &'static str,
    pub category: &'static str,
    pub header: &'static [u8],
    pub footer: Option<&'static [u8]>,
    pub max_size: u64,
}

const MB: u64 = 1024 * 1024;

/// Firmas integradas del MVP.
pub const BUILTIN_SIGNATURES: &[FileSignature] = &[
    FileSignature { name: "JPEG", extension: "jpg", category: "image", header: &[0xFF, 0xD8, 0xFF], footer: Some(&[0xFF, 0xD9]), max_size: 64 * MB },
    FileSignature { name: "PNG", extension: "png", category: "image", header: &[0x89, b'P', b'N', b'G', 0x0D, 0x0A, 0x1A, 0x0A], footer: Some(&[b'I', b'E', b'N', b'D', 0xAE, 0x42, 0x60, 0x82]), max_size: 64 * MB },
    FileSignature { name: "PDF", extension: "pdf", category: "document", header: b"%PDF-", footer: Some(b"%%EOF"), max_size: 512 * MB },
    FileSignature { name: "ZIP / Office", extension: "zip", category: "archive", header: &[b'P', b'K', 0x03, 0x04], footer: None, max_size: 2048 * MB },
    FileSignature { name: "MP3 (ID3)", extension: "mp3", category: "audio", header: b"ID3", footer: None, max_size: 256 * MB },
];

/// Devuelve la firma cuyo encabezado coincide con el inicio de `block`.
pub fn match_header(block: &[u8]) -> Option<&'static FileSignature> {
    BUILTIN_SIGNATURES.iter().find(|s| block.starts_with(s.header))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn detects_known_headers() {
        assert_eq!(match_header(&[0xFF, 0xD8, 0xFF, 0xE0]).unwrap().extension, "jpg");
        assert_eq!(match_header(b"%PDF-1.7").unwrap().extension, "pdf");
        assert!(match_header(&[0u8; 8]).is_none());
    }
}
