-- Vista EMR Progress Notes Database Schema
-- This script creates the ProcessedNotes tracking table
-- The main unsigned notes table already exists: [Your_Schema].[App].[Your_Unsigned_Notes_Table]

-- Current structure of the unsigned notes table:
-- TIUDocumentSID (Primary Key)
-- TIUDocumentIEN 
-- Sta3n (Station Number)
-- TIUDocumentDefinitionSID
-- PatientSID
-- dfn (Patient DFN - Data File Number)
-- EnteredByStaffSID
-- duz (Author DUZ - Data User Zone)
-- VisitSID
-- ParentTIUDocumentDefinitionSID
-- TIUStatusSID
-- tiuStatus
-- EntryDateTime
-- AuthorDictatorStaffSID

-- Create the ProcessedNotes tracking table for Vista content
CREATE TABLE ProcessedNotes (
    TIUDocumentSID INT PRIMARY KEY,
    VistaContent NVARCHAR(MAX),
    Status NVARCHAR(50) DEFAULT 'Processed',
    Created DATETIME DEFAULT GETDATE(),
    Modified DATETIME DEFAULT GETDATE()
);

-- Create indexes for better performance
CREATE INDEX IX_ProcessedNotes_Status ON ProcessedNotes(Status);
CREATE INDEX IX_ProcessedNotes_Modified ON ProcessedNotes(Modified);

-- Verify the main unsigned notes table structure
SELECT 
    TABLE_NAME,
    COLUMN_NAME,
    DATA_TYPE,
    IS_NULLABLE,
    COLUMN_DEFAULT
FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_NAME = 'Your_Unsigned_Notes_Table'
ORDER BY ORDINAL_POSITION;

-- If PatientIEN column is missing from your unsigned notes table, you'll need to add it:
-- ALTER TABLE [Your_Schema].[App].[Your_Unsigned_Notes_Table] ADD PatientIEN NVARCHAR(50);

-- Sample query to check your data structure:
-- SELECT TOP 5 
--     TIUDocumentSID,
--     TIUDocumentIEN,
--     Sta3n,
--     TIUDocumentDefinitionSID,
--     PatientSID,
--     dfn,
--     EnteredByStaffSID,
--     duz,
--     VisitSID,
--     ParentTIUDocumentDefinitionSID,
--     TIUStatusSID,
--     tiuStatus,
--     EntryDateTime,
--     AuthorDictatorStaffSID
-- FROM [Your_Schema].[App].[Your_Unsigned_Notes_Table];