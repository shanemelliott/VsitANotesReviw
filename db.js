const sql = require('mssql');
const { getDatabaseConfig } = require('./config');

// Get database configuration from config system
const config = getDatabaseConfig();
const tableName = config.tableName;

class DatabaseManager {
    constructor() {
        this.pool = null;
    }

    async connect() {
        try {
            if (!this.pool) {
                this.pool = await sql.connect(config);
                console.log('✓ Database connected');
            }
            return this.pool;
        } catch (error) {
            console.error('Database connection error:', error);
            throw error;
        }
    }

    async disconnect() {
        try {
            if (this.pool) {
                await this.pool.close();
                this.pool = null;
                console.log('Disconnected from database');
            }
        } catch (error) {
            console.error('Database disconnection error:', error);
        }
    }

    // Get all unsigned notes with pagination
    async getUnsignedNotes(page = 1, limit = 50, searchTerm = '') {
        try {
            await this.connect();
            
            const offset = (page - 1) * limit;
            
            let query = `
                SELECT 
                    TIUDocumentSID as Id,
                    TIUDocumentIEN,
                    Sta3n,
                    TIUDocumentDefinitionSID,
                    PatientSID,
                    dfn,
                    EnteredByStaffSID,
                    duz,
                    VisitSID,
                    ParentTIUDocumentDefinitionSID,
                    TIUStatusSID,
                    tiuStatus,
                    EntryDateTime,
                    AuthorDictatorStaffSID,
                    PatientName,
                    Last4
                FROM ${tableName}
            `;
            
            if (searchTerm) {
                query += ` WHERE (
                    CAST(TIUDocumentIEN AS VARCHAR) LIKE @searchTerm 
                    OR CAST(PatientSID AS VARCHAR) LIKE @searchTerm 
                    OR CAST(dfn AS VARCHAR) LIKE @searchTerm
                    OR CAST(duz AS VARCHAR) LIKE @searchTerm
                    OR CAST(Sta3n AS VARCHAR) LIKE @searchTerm
                    OR CAST(AuthorDictatorStaffSID AS VARCHAR) LIKE @searchTerm
                    OR PatientName LIKE @searchTerm
                    OR Last4 LIKE @searchTerm
                )`;
            }
            
            query += ` ORDER BY EntryDateTime DESC OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY`;
            
            const request = this.pool.request();
            request.input('offset', sql.Int, offset);
            request.input('limit', sql.Int, limit);
            
            if (searchTerm) {
                request.input('searchTerm', sql.NVarChar, `%${searchTerm}%`);
            }
            
            const result = await request.query(query);
            
            // Get total count for pagination
            let countQuery = `SELECT COUNT(*) as total FROM ${tableName}`;
            if (searchTerm) {
                countQuery += ` WHERE (
                    CAST(TIUDocumentIEN AS VARCHAR) LIKE @searchTerm 
                    OR CAST(PatientSID AS VARCHAR) LIKE @searchTerm 
                    OR CAST(dfn AS VARCHAR) LIKE @searchTerm
                    OR CAST(duz AS VARCHAR) LIKE @searchTerm
                    OR CAST(Sta3n AS VARCHAR) LIKE @searchTerm
                    OR CAST(AuthorDictatorStaffSID AS VARCHAR) LIKE @searchTerm
                )`;
            }
            
            const countRequest = this.pool.request();
            if (searchTerm) {
                countRequest.input('searchTerm', sql.NVarChar, `%${searchTerm}%`);
            }
            
            const countResult = await countRequest.query(countQuery);
            const total = countResult.recordset[0].total;
            
            return {
                notes: result.recordset,
                pagination: {
                    page,
                    limit,
                    total,
                    totalPages: Math.ceil(total / limit)
                }
            };
        } catch (error) {
            console.error('Error fetching unsigned notes:', error);
            throw error;
        }
    }

    // Get a specific note by ID
    async getNoteById(noteId) {
        try {
            await this.connect();
            
            const request = this.pool.request();
            request.input('noteId', sql.BigInt, noteId);
            
            const query = `
                SELECT 
                    TIUDocumentSID as Id,
                    TIUDocumentIEN,
                    Sta3n,
                    TIUDocumentDefinitionSID,
                    PatientSID,
                    dfn,
                    EnteredByStaffSID,
                    duz,
                    VisitSID,
                    ParentTIUDocumentDefinitionSID,
                    TIUStatusSID,
                    tiuStatus,
                    EntryDateTime,
                    AuthorDictatorStaffSID,
                    PatientName,
                    Last4
                FROM ${tableName}
                WHERE TIUDocumentSID = @noteId
            `;
            
            const result = await request.query(query);
            return result.recordset[0];
        } catch (error) {
            console.error('Error fetching note by ID:', error);
            throw error;
        }
    }

    // Store note content in memory (since we can't create ProcessedNotes table)
    noteContentCache = new Map();

    // Update note with Vista content (store in memory cache)
    async updateNoteContent(noteId, vistaContent, status = 'Processed') {
        try {
            // Store in memory cache since we can't create tables
            this.noteContentCache.set(noteId.toString(), {
                vistaContent,
                status,
                modified: new Date()
            });
            return true;
        } catch (error) {
            console.error('Error updating note content:', error);
            throw error;
        }
    }

    // Get notes that need Vista content fetched
    async getNotesNeedingVistaContent(limit = 10) {
        try {
            await this.connect();
            
            const request = this.pool.request();
            request.input('limit', sql.Int, limit);
            
            const query = `
                SELECT TOP (@limit)
                    u.TIUDocumentSID as Id,
                    u.PatientSID,
                    u.dfn,
                    u.duz,
                    u.Sta3n,
                    u.TIUDocumentIEN,
                    u.AuthorDictatorStaffSID,
                    u.PatientName,
                    u.Last4
                FROM ${tableName} u
                ORDER BY u.EntryDateTime DESC
            `;
            
            const result = await request.query(query);
            // Filter out notes that are already cached
            return result.recordset.filter(note => 
                !this.noteContentCache.has(note.Id.toString())
            );
        } catch (error) {
            console.error('Error fetching notes needing Vista content:', error);
            throw error;
        }
    }

    // Get processed note content from cache
    async getProcessedNoteContent(noteId) {
        try {
            const cached = this.noteContentCache.get(noteId.toString());
            if (cached) {
                return {
                    TIUDocumentSID: noteId,
                    VistaContent: cached.vistaContent,
                    Status: cached.status,
                    Created: cached.modified,
                    Modified: cached.modified
                };
            }
            return null;
        } catch (error) {
            console.error('Error fetching processed note content:', error);
            return null;
        }
    }

    // Get stats about processed notes from cache
    async getProcessedNotesStats() {
        try {
            const total = this.noteContentCache.size;
            const successful = Array.from(this.noteContentCache.values())
                .filter(note => note.status === 'Processed').length;
            const errors = total - successful;
            
            return {
                total,
                successful,
                errors
            };
        } catch (error) {
            console.error('Error getting processed notes stats:', error);
            return { total: 0, successful: 0, errors: 0 };
        }
    }
}

module.exports = new DatabaseManager();