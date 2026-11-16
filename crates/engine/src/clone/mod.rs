//! Clonado tolerante a errores de lectura. El destino puede ser un archivo de imagen
//! o un disco físico. La copia en sí está pendiente; aquí viven las reglas que deciden
//! si un destino es aceptable, que no dependen del hardware.

use std::path::PathBuf;

use thiserror::Error;

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum CloneTarget {
    /// Archivo de imagen. `free_bytes` es el espacio libre del volumen que lo aloja.
    Image { path: PathBuf, free_bytes: u64 },
    /// Disco físico completo: todo su contenido se sobrescribe.
    Disk { device_id: String, size_bytes: u64, is_boot_disk: bool },
}

#[derive(Debug, Error, PartialEq, Eq)]
pub enum TargetError {
    #[error("el destino es el propio disco de origen")]
    SameAsSource,
    #[error("la imagen se guardaría dentro del disco que se está clonando")]
    ImageOnSource,
    #[error("faltan {missing} bytes en el destino")]
    TooSmall { missing: u64 },
    #[error("el disco de arranque no puede ser el destino")]
    BootDisk,
}

/// Comprueba el destino antes de copiar un solo byte.
/// `image_on_source` indica que la ruta de la imagen cae en un volumen del disco de origen.
pub fn validate_target(
    source_device_id: &str,
    source_size: u64,
    target: &CloneTarget,
    image_on_source: bool,
) -> Result<(), TargetError> {
    let available = match target {
        CloneTarget::Image { free_bytes, .. } => {
            if image_on_source {
                return Err(TargetError::ImageOnSource);
            }
            *free_bytes
        }
        CloneTarget::Disk { device_id, size_bytes, is_boot_disk } => {
            if device_id == source_device_id {
                return Err(TargetError::SameAsSource);
            }
            if *is_boot_disk {
                return Err(TargetError::BootDisk);
            }
            *size_bytes
        }
    };
    if available < source_size {
        return Err(TargetError::TooSmall { missing: source_size - available });
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn image(free_bytes: u64) -> CloneTarget {
        CloneTarget::Image { path: "/tmp/copia.img".into(), free_bytes }
    }

    fn disk(id: &str, size_bytes: u64, is_boot_disk: bool) -> CloneTarget {
        CloneTarget::Disk { device_id: id.into(), size_bytes, is_boot_disk }
    }

    #[test]
    fn image_needs_room_and_must_live_elsewhere() {
        assert_eq!(validate_target("a", 100, &image(100), false), Ok(()));
        assert_eq!(validate_target("a", 100, &image(60), false), Err(TargetError::TooSmall { missing: 40 }));
        assert_eq!(validate_target("a", 100, &image(500), true), Err(TargetError::ImageOnSource));
    }

    #[test]
    fn disk_must_be_another_big_enough_non_boot_disk() {
        assert_eq!(validate_target("a", 100, &disk("b", 120, false), false), Ok(()));
        assert_eq!(validate_target("a", 100, &disk("a", 120, false), false), Err(TargetError::SameAsSource));
        assert_eq!(validate_target("a", 100, &disk("b", 120, true), false), Err(TargetError::BootDisk));
        assert_eq!(validate_target("a", 100, &disk("b", 99, false), false), Err(TargetError::TooSmall { missing: 1 }));
    }
}
