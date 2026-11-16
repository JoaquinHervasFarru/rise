use serde::Serialize;
use tauri::State;

use crate::db::Database;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppInfo {
    version: &'static str,
    schema_version: i64,
}

#[tauri::command]
pub fn app_info(db: State<'_, Database>) -> Result<AppInfo, String> {
    Ok(AppInfo {
        version: env!("CARGO_PKG_VERSION"),
        schema_version: db.schema_version().map_err(|e| e.to_string())?,
    })
}
