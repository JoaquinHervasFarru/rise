//! Motor de recuperación de Rise from the Graveyard.
//!
//! Independiente de la UI: todo se prueba contra imágenes de disco en `fixtures/`.
//! Regla de oro: el origen se abre SIEMPRE en solo lectura.

pub mod carving;
pub mod clone;
pub mod error;
pub mod fs;
pub mod health;
pub mod io;
pub mod partitions;
pub mod recover;

pub use error::{EngineError, Result};
