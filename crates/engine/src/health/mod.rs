//! Salud del disco: prueba de superficie (velocidad de lectura por tramos) y veredicto.
//! La lectura de S.M.A.R.T. y el muestreo real están pendientes; aquí vive la
//! clasificación, que no depende del hardware.

use serde::Serialize;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum SegmentStatus {
    Ok,
    Slow,
    Unreadable,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Verdict {
    Good,
    Warning,
    Failing,
}

/// Un tramo es lento si lee por debajo de esta fracción de la mediana del disco.
/// Se compara con la mediana y no con un valor fijo porque un HDD sano lee la mitad
/// de rápido al final que al principio, y un SSD es 20 veces más rápido que ambos.
const SLOW_FRACTION: f64 = 0.35;

pub fn classify_segment(bytes_per_sec: u64, median_bytes_per_sec: u64, read_errors: u32) -> SegmentStatus {
    if bytes_per_sec == 0 {
        SegmentStatus::Unreadable
    } else if read_errors > 0 || (bytes_per_sec as f64) < median_bytes_per_sec as f64 * SLOW_FRACTION {
        SegmentStatus::Slow
    } else {
        SegmentStatus::Ok
    }
}

/// Cualquier tramo ilegible significa que el disco ya está perdiendo datos.
pub fn verdict(segments: &[SegmentStatus]) -> Verdict {
    if segments.contains(&SegmentStatus::Unreadable) {
        Verdict::Failing
    } else if segments.contains(&SegmentStatus::Slow) {
        Verdict::Warning
    } else {
        Verdict::Good
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn classifies_relative_to_the_disk_median() {
        let median = 100_000_000;
        assert_eq!(classify_segment(70_000_000, median, 0), SegmentStatus::Ok);
        assert_eq!(classify_segment(20_000_000, median, 0), SegmentStatus::Slow);
        assert_eq!(classify_segment(90_000_000, median, 2), SegmentStatus::Slow);
        assert_eq!(classify_segment(0, median, 9), SegmentStatus::Unreadable);
    }

    #[test]
    fn worst_segment_decides_the_verdict() {
        use SegmentStatus::*;
        assert_eq!(verdict(&[Ok, Ok]), Verdict::Good);
        assert_eq!(verdict(&[Ok, Slow]), Verdict::Warning);
        assert_eq!(verdict(&[Slow, Unreadable, Ok]), Verdict::Failing);
        assert_eq!(verdict(&[]), Verdict::Good);
    }
}
