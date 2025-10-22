# Vista EMR Progress Notes Viewer

A web application for browsing and viewing unsigned Vista Electronic Medical Record progress notes stored in an MSSQL database.

## Features

- **Browse Notes**: View all unsigned progress notes with pagination and search functionality
- **Advanced Search**: Filter notes by Patient Name, Last4 SSN, TIU Document IEN, Patient DFN, Author DUZ, Station, or Author Staff SID
- **Note Content**: Fetch and display individual note contents from Vista system using Vista API
- **Responsive UI**: USWDS-compliant design that works on desktop, tablet, and mobile devices
- **Real-time Statistics**: View total count of unsigned notes in the header

## Prerequisites

- Node.js (v14 or higher)
- Access to MSSQL server with unsigned notes table
- Vista API access credentials
- Network access to Vista system

## Installation

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment**:
   - Copy `.env.template` to `.env`
   - Update database connection settings in `.env`:
     ```
     DB_SERVER=your_mssql_server
     DB_DATABASE=your_database_name  
     ```
   - Vista API settings are configured from your environment files

3. **Database Table Structure**:
   The application uses your existing MSSQL table `[Your_Schema].[App].[Your_Unsigned_Notes_Table]` with the structure:
   - `TIUDocumentSID` (Primary Key)
   - `TIUDocumentIEN` 
   - `Sta3n` (Station Number)
   - `PatientSID`
   - `PatientIEN` (DFN)
   - `PatientName` - Patient full name for search
   - `PatientLast4` - Last 4 digits of SSN for identification
   - `VisitSID`
   - `TIUStatusSID`
   - `tiuStatus`
   - `EntryDateTime`
   - `AuthorDictatorStaffSID`
   - `TIUDocumentDefinitionSID`
   - `ParentTIUDocumentDefinitionSID`
   
   Vista content is cached in memory for individual note viewing.

## Usage

1. **Start the server**:
   ```bash
   npm start
   ```
   
   For development with auto-restart:
   ```bash
   npm run dev
   ```

2. **Access the application**:
   - Open http://localhost:3001 in your web browser
   - The web interface will load with the notes list

3. **Using the Interface**:
   - **Search**: Enter Patient Name, Last4 SSN, TIU Document IEN, Patient DFN, Author DUZ, Station, or Author Staff SID in the search box
   - **Browse**: Use pagination to navigate through notes (50 notes per page)
   - **View Content**: Click on any note to view its details and fetch Vista content on-demand
   - **Refresh**: Use the refresh button to reload the notes list

## API Endpoints

The application provides a REST API:

- `GET /api/notes` - Get paginated list of notes with search functionality
- `GET /api/notes/:id/vista-content` - Get Vista content for a specific note
- `GET /api/stats` - Get total notes count
- `GET /api/health` - Health check endpoint

## Vista Integration

The application uses your existing `vistaClient.js` to fetch individual note content from Vista on-demand:

- **RPC Context**: `OR CPRS GUI CHART` (CPRS GUI context)
- **RPC Call**: `TIU GET RECORD TEXT` (gets note text content)  
- **Parameters**: Document IEN from the database
- **Authentication**: Uses your existing Vista API credentials
- **Caching**: Vista content is cached in memory to improve performance

### Vista RPC Configuration

The Vista integration fetches content when a user clicks on a note:

```javascript
// In vistaClient.js:
const noteContent = await vistaClient(
    stationNo,           // Sta3n from database
    duz,                 // From environment configuration  
    'OR CPRS GUI CHART', // Vista context for CPRS
    'TIU GET RECORD TEXT', // RPC to get note text
    [documentIEN]        // TIUDocumentIEN from database
);
```

## Configuration

### Environment Variables

- `PORT` - Server port (default: 3001)
- `DB_SERVER` - MSSQL server address
- `DB_DATABASE` - Database name
- Vista API settings from your existing configuration

### Application Settings

- **Notes per Page**: 50 notes displayed per page
- **Search Fields**: Patient Name, Last4 SSN, TIU Document IEN, Patient DFN, Author DUZ, Station, Author Staff SID
- **Vista Content**: Fetched on-demand with in-memory caching

## Monitoring

The application provides:

- **Total Notes Count**: Displayed in the header 
- **Real-time Search**: Instant filtering across multiple fields
- **Error Handling**: Failed Vista API calls are handled gracefully
- **Console Logging**: Minimal logging for essential operations only

## Security Considerations

- Database credentials in environment variables
- Vista API certificates included for secure connections
- HTTPS recommended for production deployment
- Consider IP restrictions for Vista API access

## Troubleshooting

### Common Issues

1. **Database Connection Failed**:
   - Verify MSSQL server accessibility
   - Check credentials in `.env` file
   - Ensure database and table exist

2. **Vista API Errors**:
   - Verify Vista API endpoint is accessible
   - Check certificates are valid
   - Confirm RPC context and name are correct
   - Verify DUZ has proper permissions

3. **No Notes Displayed**:
   - Check if the unsigned notes table has data
   - Verify table structure matches expected schema with PatientName and PatientLast4 fields
   - Check for SQL query errors in console

4. **Vista Content Not Loading**:
   - Check Vista API rate limits
   - Verify DocumentIEN values are valid in the database
   - Review browser console for Vista API errors
   - Ensure Vista certificates and credentials are valid

### Development

For development with auto-restart:
```bash
npm install -g nodemon
npm run dev
```

### Production Deployment

1. Set `NODE_ENV=production`
2. Use process manager like PM2
3. Configure reverse proxy (nginx/Apache)
4. Set up SSL certificates
5. Configure database connection pooling
6. Set up log rotation

## File Structure

```
avsdocfix/
├── package.json          # Dependencies and scripts
├── server.js            # Express server and API routes
├── db.js               # Database connection and queries
├── vistaClient.js      # Vista API client for note content
├── noteProcessor.js    # Legacy processing module (minimal use)
├── config.js           # Environment configuration management
├── .env               # Environment configuration
├── .env.template      # Environment template
├── .env.prod          # Production environment
├── .env.staging       # Staging environment  
├── public/            # Frontend files
│   ├── index.html     # Main web interface (USWDS styled)
│   └── app.js         # Frontend JavaScript for viewer
├── test-db.js         # Database connectivity test
├── test-note-content.js # Vista content test
└── README.md         # This file
```

## License

Internal use only - VA Medical Center application.