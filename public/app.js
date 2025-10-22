class NotesApp {
    constructor() {
        this.currentPage = 1;
        this.currentSearch = '';
        this.selectedNoteId = null;
        this.notesPerPage = 50;
        
        this.init();
    }

    async init() {
        await this.loadStats();
        await this.loadNotes();
        
        // Set up search input handler
        const searchInput = document.getElementById('searchInput');
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.searchNotes();
            }
        });
    }

    async loadStats() {
        try {
            const response = await fetch('/api/stats');
            const stats = await response.json();
            
            document.getElementById('headerTotalNotes').textContent = stats.total || 0;
        } catch (error) {
            console.error('Error loading stats:', error);
        }
    }

    async loadNotes(page = 1, search = '') {
        try {
            const container = document.getElementById('notesContainer');
            container.innerHTML = '<div class="loading">Loading notes...</div>';

            const params = new URLSearchParams({
                page: page,
                limit: this.notesPerPage,
                search: search
            });

            const response = await fetch(`/api/notes?${params}`);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Failed to load notes');
            }

            this.currentPage = page;
            this.currentSearch = search;

            this.renderNotes(data.notes);
            this.renderPagination(data.pagination);

        } catch (error) {
            console.error('Error loading notes:', error);
            document.getElementById('notesContainer').innerHTML = 
                `<div class="error">Error loading notes: ${error.message}</div>`;
        }
    }

    renderNotes(notes) {
        const container = document.getElementById('notesContainer');
        
        if (!notes || notes.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <h3>No notes found</h3>
                    <p>Try adjusting your search criteria or check if there are any unsigned notes in the database.</p>
                </div>
            `;
            return;
        }

        const notesHtml = notes.map(note => `
            <div class="note-item" onclick="app.selectNote(${note.Id})" data-note-id="${note.Id}">
                <div class="note-title">${note.PatientName || 'Unknown Patient'} (Last4: ${note.Last4 || 'N/A'})</div>
                <div class="note-meta">
                    <div><strong>TIU Document IEN:</strong> ${note.TIUDocumentIEN || 'N/A'}</div>
                    <div><strong>Patient DFN:</strong> ${note.dfn || 'N/A'}</div>
                    <div><strong>Entry Date:</strong> ${this.formatDate(note.EntryDateTime)}</div>
                    <div><strong>Author DUZ:</strong> ${note.duz || 'Unknown'}</div>
                    <div><strong>TIU Status:</strong> ${note.tiuStatus || 'Unknown'}</div>
                    <div><strong>Station:</strong> ${note.Sta3n || 'N/A'}</div>
                </div>
            </div>
        `).join('');

        container.innerHTML = notesHtml;
    }

    renderPagination(pagination) {
        const paginationHtml = `
            <button class="btn btn-secondary" ${pagination.page <= 1 ? 'disabled' : ''} 
                    onclick="app.loadNotes(${pagination.page - 1}, '${this.currentSearch}')">
                Previous
            </button>
            <span>Page ${pagination.page} of ${pagination.totalPages} (${pagination.total} total notes)</span>
            <button class="btn btn-secondary" ${pagination.page >= pagination.totalPages ? 'disabled' : ''} 
                    onclick="app.loadNotes(${pagination.page + 1}, '${this.currentSearch}')">
                Next
            </button>
        `;

        document.getElementById('topPagination').innerHTML = paginationHtml;
        document.getElementById('bottomPagination').innerHTML = paginationHtml;
    }

    async selectNote(noteId) {
        try {
            // Update UI to show selected note
            document.querySelectorAll('.note-item').forEach(item => {
                item.classList.remove('selected');
            });
            document.querySelector(`[data-note-id="${noteId}"]`).classList.add('selected');
            
            this.selectedNoteId = noteId;
            
            // Show loading state
            document.getElementById('noteContent').innerHTML = '<div class="loading">Loading note content...</div>';

            // Fetch note content
            const response = await fetch(`/api/notes/${noteId}`);
            const note = await response.json();

            if (!response.ok) {
                throw new Error(note.error || 'Failed to load note');
            }

            this.renderNoteContent(note);

        } catch (error) {
            console.error('Error loading note:', error);
            document.getElementById('noteContent').innerHTML = 
                `<div class="error">Error loading note: ${error.message}</div>`;
        }
    }

    renderNoteContent(note) {
        const contentDiv = document.getElementById('noteContent');
        
        let content = '';

        if (note.VistaContent) {
            if (note.VistaContent.startsWith('Error:')) {
                content = `<div class="error" style="margin: 0;">${this.escapeHtml(note.VistaContent)}</div>`;
            } else {
                content = this.escapeHtml(note.VistaContent);
            }
        } else {
            content = '<div style="color: #999; font-style: italic; text-align: center; padding: 2rem;">No Vista content available yet. Select a note and click "Fetch Vista Content" to retrieve from Vista.</div>';
        }
        
        contentDiv.innerHTML = content;
    }

    async searchNotes() {
        const searchTerm = document.getElementById('searchInput').value.trim();
        await this.loadNotes(1, searchTerm);
    }

    async clearSearch() {
        document.getElementById('searchInput').value = '';
        await this.loadNotes(1, '');
    }

    async refreshNotes() {
        await this.loadStats();
        await this.loadNotes(this.currentPage, this.currentSearch);
    }

    async fetchVistaContent() {
        if (!this.selectedNoteId) {
            alert('Please select a note first');
            return;
        }

        try {
            const response = await fetch(`/api/notes/${this.selectedNoteId}/vista-content`, {
                method: 'POST'
            });

            const result = await response.json();
            
            if (!response.ok) {
                throw new Error(result.error || 'Failed to fetch Vista content');
            }

            alert('Vista content fetched successfully!');
            
            // Refresh the selected note to show the new content
            await this.selectNote(this.selectedNoteId);
            
        } catch (error) {
            console.error('Error fetching Vista content:', error);
            alert(`Error fetching Vista content: ${error.message}`);
        }
    }

    formatDate(dateString) {
        if (!dateString) return 'N/A';
        try {
            // Parse the SQL datetime string directly without timezone conversion
            // Expected format: "2025-10-16 08:47:08" or "2025-10-16T08:47:08"
            const cleanDateString = dateString.replace('T', ' ');
            const match = cleanDateString.match(/(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})/);
            
            if (match) {
                const [, year, month, day, hour, minute, second] = match;
                
                // Format as MM/DD/YYYY HH:MM AM/PM without any timezone conversion
                const hour12 = parseInt(hour) === 0 ? 12 : 
                              parseInt(hour) > 12 ? parseInt(hour) - 12 : 
                              parseInt(hour);
                const ampm = parseInt(hour) >= 12 ? 'PM' : 'AM';
                
                return `${month}/${day}/${year} ${hour12}:${minute} ${ampm}`;
            } else {
                // Fallback - just return the original string if format doesn't match
                return dateString;
            }
        } catch (error) {
            console.error('Date formatting error:', error);
            return dateString;
        }
    }

    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize the app when the page loads
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new NotesApp();
});

// Global functions for onclick handlers
function searchNotes() {
    app.searchNotes();
}

function clearSearch() {
    app.clearSearch();
}

function refreshNotes() {
    app.refreshNotes();
}

function fetchVistaContent() {
    app.fetchVistaContent();
}