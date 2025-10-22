const { vistaClient } = require('./vistaClient');
const db = require('./db');
const dotenv = require('dotenv');

dotenv.config();

class NoteProcessor {
    constructor() {
        this.isProcessing = false;
        this.processedCount = 0;
        this.errorCount = 0;
    }

    // Get Vista note content for a specific document
    async fetchVistaNote(stationNo, duz, dfn, documentIEN) {
        try {
            // RPC call to get note content - using correct Vista context
            const noteContent = await vistaClient(
                stationNo,
                duz,
                'OR CPRS GUI CHART', // Correct context for CPRS
                'TIU GET RECORD TEXT', // RPC to get note text
                [documentIEN] // Parameters for the RPC
            );

            return noteContent;
        } catch (error) {
            console.error(`Error fetching Vista note ${documentIEN}:`, error);
            throw error;
        }
    }

    // Process a single note
    async processSingleNote(noteData) {
        try {
            const { Id, dfn, Sta3n, TIUDocumentIEN } = noteData;
            
            // Processing note (logging disabled)
            
            // Use DUZ from environment file, not from database
            const duzFromEnv = process.env.DUZ;
            
            // Fetch the note content from Vista using the DUZ from .env file
            const vistaContent = await this.fetchVistaNote(
                Sta3n,
                duzFromEnv,
                dfn,
                TIUDocumentIEN
            );

            // Update the database with the fetched content
            const updated = await db.updateNoteContent(Id, vistaContent, 'Processed');
            
            if (updated) {
                this.processedCount++;
                // Note processed successfully
                return { success: true, noteId: Id, content: vistaContent };
            } else {
                throw new Error('Failed to update database');
            }
        } catch (error) {
            this.errorCount++;
            console.error(`Error processing note ${noteData.Id}:`, error);
            
            // Mark as error in database
            try {
                await db.updateNoteContent(noteData.Id, `Error: ${error.message}`, 'Error');
            } catch (dbError) {
                console.error('Failed to update error status:', dbError);
            }
            
            return { success: false, noteId: noteData.Id, error: error.message };
        }
    }

    // Process multiple notes in batch
    async processBatch(batchSize = 5) {
        if (this.isProcessing) {
            console.log('Processing already in progress...');
            return { message: 'Processing already in progress', isProcessing: true };
        }

        this.isProcessing = true;
        this.processedCount = 0;
        this.errorCount = 0;

        try {
            const notesToProcess = await db.getNotesNeedingVistaContent(batchSize);
            
            if (notesToProcess.length === 0) {
                console.log('No notes found that need processing');
                this.isProcessing = false;
                return { message: 'No notes to process', processed: 0, errors: 0 };
            }

            console.log(`Starting batch processing of ${notesToProcess.length} notes`);
            
            const results = [];
            
            // Process notes one by one to avoid overwhelming the Vista system
            for (const note of notesToProcess) {
                const result = await this.processSingleNote(note);
                results.push(result);
                
                // Small delay between requests to be gentle on the Vista system
                await new Promise(resolve => setTimeout(resolve, 1000));
            }

            this.isProcessing = false;
            
            console.log(`Batch processing complete. Processed: ${this.processedCount}, Errors: ${this.errorCount}`);
            
            return {
                message: 'Batch processing complete',
                processed: this.processedCount,
                errors: this.errorCount,
                results: results
            };
        } catch (error) {
            this.isProcessing = false;
            console.error('Batch processing error:', error);
            throw error;
        }
    }

    // Get a specific note's content (fetch if not cached)
    async getNote(noteId) {
        try {
            const note = await db.getNoteById(noteId);
            
            if (!note) {
                throw new Error('Note not found');
            }

            // Check if we have processed content for this note
            const processedContent = await db.getProcessedNoteContent(noteId);
            
            if (processedContent) {
                // Merge the original note data with processed content
                note.VistaContent = processedContent.VistaContent;
                note.ProcessingStatus = processedContent.Status;
                note.ProcessedDate = processedContent.Modified;
                return note;
            }

            // If we don't have Vista content yet, try to fetch it
            // Fetching Vista content
            
            const result = await this.processSingleNote(note);
            
            if (result.success) {
                // Fetch the updated processed content
                const updatedProcessedContent = await db.getProcessedNoteContent(noteId);
                if (updatedProcessedContent) {
                    note.VistaContent = updatedProcessedContent.VistaContent;
                    note.ProcessingStatus = updatedProcessedContent.Status;
                    note.ProcessedDate = updatedProcessedContent.Modified;
                }
                return note;
            } else {
                // Return the note with error information
                note.VistaContent = `Error fetching content: ${result.error}`;
                note.ProcessingStatus = 'Error';
                return note;
            }
        } catch (error) {
            console.error(`Error getting note ${noteId}:`, error);
            throw error;
        }
    }

    // Get processing status
    getStatus() {
        return {
            isProcessing: this.isProcessing,
            processedCount: this.processedCount,
            errorCount: this.errorCount
        };
    }

    // Start continuous processing (useful for background processing)
    async startContinuousProcessing(intervalMinutes = 5, batchSize = 10) {
        console.log(`Starting continuous processing every ${intervalMinutes} minutes`);
        
        const processLoop = async () => {
            try {
                if (!this.isProcessing) {
                    await this.processBatch(batchSize);
                }
            } catch (error) {
                console.error('Error in continuous processing:', error);
            }
        };

        // Run immediately
        processLoop();
        
        // Set up interval
        setInterval(processLoop, intervalMinutes * 60 * 1000);
    }
}

module.exports = new NoteProcessor();