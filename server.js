const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const dotenv = require('dotenv');

const db = require('./db');
const noteProcessor = require('./noteProcessor');
const { getTIUContent } = require('./vistaClient');
const { getDatabaseConfig } = require('./config');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Serve static files (HTML, CSS, JS)
app.use(express.static(path.join(__dirname, 'public')));

// API Routes

// Get list of unsigned notes with pagination and search
app.get('/api/notes', async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 50;
        const search = req.query.search || '';

        const result = await db.getUnsignedNotes(page, limit, search);
        res.json(result);
    } catch (error) {
        console.error('Error fetching notes:', error);
        res.status(500).json({ error: 'Failed to fetch notes', details: error.message });
    }
});

// Get a specific note by ID (with Vista content)
app.get('/api/notes/:id', async (req, res) => {
    try {
        const noteId = req.params.id; // Keep as string to handle large numbers
        const note = await noteProcessor.getNote(noteId);
        
        if (!note) {
            return res.status(404).json({ error: 'Note not found' });
        }

        res.json(note);
    } catch (error) {
        console.error('Error fetching note:', error);
        res.status(500).json({ error: 'Failed to fetch note', details: error.message });
    }
});

// Fetch Vista content for a specific note
app.post('/api/notes/:id/vista-content', async (req, res) => {
    try {
        const noteId = req.params.id;
        
        // Get the note details first
        const note = await db.getNoteById(noteId);
        if (!note) {
            return res.status(404).json({ error: 'Note not found' });
        }

        // Fetch Vista content
        const vistaContent = await getTIUContent(note.TIUDocumentIEN);
        
        // Store in cache
        await db.updateNoteContent(noteId, vistaContent, 'Success');
        
        res.json({ 
            success: true, 
            message: 'Vista content fetched successfully',
            contentLength: vistaContent ? vistaContent.length : 0
        });
    } catch (error) {
        console.error('Error fetching Vista content:', error);
        
        // Store error in cache
        await db.updateNoteContent(req.params.id, `Error: ${error.message}`, 'Error');
        
        res.status(500).json({ error: 'Failed to fetch Vista content', details: error.message });
    }
});

// Process batch of notes
app.post('/api/process-batch', async (req, res) => {
    try {
        const batchSize = parseInt(req.body.batchSize) || 5;
        const result = await noteProcessor.processBatch(batchSize);
        res.json(result);
    } catch (error) {
        console.error('Error processing batch:', error);
        res.status(500).json({ error: 'Failed to process batch', details: error.message });
    }
});

// Get processing status
app.get('/api/status', (req, res) => {
    const status = noteProcessor.getStatus();
    res.json(status);
});

// Start continuous processing
app.post('/api/start-continuous', async (req, res) => {
    try {
        const intervalMinutes = parseInt(req.body.intervalMinutes) || 5;
        const batchSize = parseInt(req.body.batchSize) || 10;
        
        noteProcessor.startContinuousProcessing(intervalMinutes, batchSize);
        
        res.json({ 
            message: 'Continuous processing started',
            intervalMinutes,
            batchSize
        });
    } catch (error) {
        console.error('Error starting continuous processing:', error);
        res.status(500).json({ error: 'Failed to start continuous processing', details: error.message });
    }
});

// Get statistics
app.get('/api/stats', async (req, res) => {
    try {
        // Get basic stats from database
        await db.connect();
        const pool = db.pool;
        
        const tableName = getDatabaseConfig().tableName;
        const statsQuery = `
            SELECT COUNT(u.TIUDocumentSID) as total
            FROM ${tableName} u
        `;
        
        const result = await pool.request().query(statsQuery);
        const stats = result.recordset[0];
        
        // Get cached content stats from database manager
        const contentStats = await db.getProcessedNotesStats();
        
        res.json({
            total: stats.total,
            hasContent: contentStats.successful,
            processing: noteProcessor.getStatus()
        });
    } catch (error) {
        console.error('Error fetching stats:', error);
        res.status(500).json({ error: 'Failed to fetch statistics', details: error.message });
    }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Serve the main HTML page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Error handling middleware
app.use((error, req, res, next) => {
    console.error('Unhandled error:', error);
    res.status(500).json({ error: 'Internal server error', details: error.message });
});

// Handle 404
app.use((req, res) => {
    res.status(404).json({ error: 'Not found' });
});

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('Shutting down gracefully...');
    try {
        await db.disconnect();
        process.exit(0);
    } catch (error) {
        console.error('Error during shutdown:', error);
        process.exit(1);
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Web interface: http://localhost:${PORT}`);
    console.log(`API endpoints available at: http://localhost:${PORT}/api`);
});

module.exports = app;