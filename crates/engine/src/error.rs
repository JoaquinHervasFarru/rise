use thiserror::Error;

#[derive(Debug, Error)]
pub enum EngineError {
    #[error("error de E/S: {0}")]
    Io(#[from] std::io::Error),
    #[error("lectura fuera de rango: offset {offset}, longitud {len}, tamaño {size}")]
    OutOfRange { offset: u64, len: usize, size: u64 },
    #[error("no se encontró un sistema de archivos reconocible")]
    NoFileSystem,
    #[error("no implementado todavía: {0}")]
    NotImplemented(&'static str),
}

pub type Result<T> = std::result::Result<T, EngineError>;
