// ==========================================
// IMPORT — Error per baris
// ==========================================
export interface ImportRowError {
    row: number;
    nip?: string;
    error: string;
}

// ==========================================
// IMPORT — Response preview (dry-run)
// ==========================================
export interface ImportPreviewResponse {
    total: number;
    inserted: number;
    skipped: number;
    errors: ImportRowError[];
}

// ==========================================
// IMPORT — Response commit
// ==========================================
export interface ImportCommitResponse {
    total: number;
    inserted: number;
    skipped: number;
    errors: ImportRowError[];
}