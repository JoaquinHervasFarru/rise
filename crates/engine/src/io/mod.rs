//! Acceso a bloques en solo lectura (dispositivos e imágenes de disco).

use std::fs::File;
use std::io::{Read, Seek, SeekFrom};
use std::path::Path;

use crate::{EngineError, Result};

/// Origen de bytes direccionable por offset. No expone ninguna operación de escritura.
pub trait BlockSource: Send {
    fn size(&self) -> u64;
    fn sector_size(&self) -> u32;
    fn read_at(&mut self, offset: u64, buf: &mut [u8]) -> Result<()>;
}

/// Imagen de disco (o dispositivo) abierta como archivo de solo lectura.
pub struct ImageSource {
    file: File,
    size: u64,
}

impl ImageSource {
    pub fn open(path: impl AsRef<Path>) -> Result<Self> {
        let mut file = File::open(path)?; // File::open = solo lectura
        let size = file.seek(SeekFrom::End(0))?;
        Ok(Self { file, size })
    }
}

impl BlockSource for ImageSource {
    fn size(&self) -> u64 {
        self.size
    }

    fn sector_size(&self) -> u32 {
        512
    }

    fn read_at(&mut self, offset: u64, buf: &mut [u8]) -> Result<()> {
        let end = offset.checked_add(buf.len() as u64);
        if end.is_none_or(|e| e > self.size) {
            return Err(EngineError::OutOfRange { offset, len: buf.len(), size: self.size });
        }
        self.file.seek(SeekFrom::Start(offset))?;
        self.file.read_exact(buf)?;
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;

    #[test]
    fn reads_within_bounds_and_rejects_overflow() {
        let path = std::env::temp_dir().join(format!("reclaim-io-{}.img", std::process::id()));
        File::create(&path).unwrap().write_all(&[7u8; 1024]).unwrap();

        let mut src = ImageSource::open(&path).unwrap();
        assert_eq!(src.size(), 1024);

        let mut buf = [0u8; 16];
        src.read_at(1008, &mut buf).unwrap();
        assert_eq!(buf, [7u8; 16]);
        assert!(src.read_at(1010, &mut buf).is_err());

        std::fs::remove_file(path).ok();
    }
}
