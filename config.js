const dotenv = require('dotenv');
const path = require('path');

// Load environment variables from .env file
dotenv.config({ path: path.resolve(__dirname, '.env') });

// Simple configuration object that reads from current environment variables
const config = {
    vista: {
        url: process.env.VISTA_URL || process.env.URL,
        station: process.env.VISTA_STATION || process.env.STN,
        duz: process.env.VISTA_DUZ || process.env.DUZ,
        key: process.env.VISTA_KEY || process.env.KEY_X,
        certificates: {
            s2rca2: process.env.S2RCA2,
            s2ica11: process.env.S2ICA11
        }
    },
    database: {
        server: process.env.DB_SERVER,
        database: process.env.DB_DATABASE,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        domain: process.env.DB_DOMAIN,
        tableName: process.env.DB_TABLE_NAME || '[OVAC_VEText].[App].[__TEMP_VIX_Unsigned_626]',
        options: {
            encrypt: true,
            trustServerCertificate: true,
            enableArithAbort: true
        },
        pool: {
            max: 10,
            min: 0,
            idleTimeoutMillis: 30000
        }
    }
};

// Get Vista configuration
function getVistaConfig() {
    return config.vista;
}

// Get Database configuration
function getDatabaseConfig() {
    return config.database;
}

// Get environment info
function getEnvironmentInfo() {
    // Determine environment based on which file is loaded
    const envType = process.env.VISTA_URL ? 
        (process.env.VISTA_URL.includes('staging') ? 'Staging/Test' : 'Production') : 
        'Unknown';
    
    return {
        name: envType,
        vista: {
            url: config.vista.url,
            station: config.vista.station,
            duz: config.vista.duz,
            hasKey: !!config.vista.key,
            hasCertificates: !!(config.vista.certificates.s2rca2 && config.vista.certificates.s2ica11)
        },
        database: {
            server: config.database.server,
            database: config.database.database,
            domain: config.database.domain
        }
    };
}

module.exports = {
    getVistaConfig,
    getDatabaseConfig,
    getEnvironmentInfo
};