const { getEnvironmentInfo, setEnvironment } = require('./config');

function showCurrentEnvironment() {
    const envInfo = getEnvironmentInfo();
    console.log('🔧 Current Environment Configuration:');
    console.log(`   Name: ${envInfo.name}`);
    console.log(`   Environment: ${envInfo.environment}`);
    console.log('');
    console.log('Vista Configuration:');
    console.log(`   URL: ${envInfo.vista.url}`);
    console.log(`   Station: ${envInfo.vista.station}`);
    console.log(`   DUZ: ${envInfo.vista.duz}`);
    console.log(`   Has Key: ${envInfo.vista.hasKey}`);
    console.log(`   Has Certificates: ${envInfo.vista.hasCertificates}`);
    console.log('');
    console.log('Database Configuration:');
    console.log(`   Server: ${envInfo.database.server}`);
    console.log(`   Database: ${envInfo.database.database}`);
    console.log(`   Domain: ${envInfo.database.domain}`);
    console.log('');
}

function main() {
    const args = process.argv.slice(2);
    
    if (args.length === 0) {
        console.log('Environment Manager');
        console.log('===================');
        showCurrentEnvironment();
        console.log('Usage:');
        console.log('  node env-manager.js staging    # Switch to staging environment (default)');
        console.log('  node env-manager.js production # Switch to production environment');
        console.log('  node env-manager.js show       # Show current environment');
        return;
    }
    
    const command = args[0].toLowerCase();
    
    switch (command) {
        case 'staging':
        case 'stage':
        case 'test':
            console.log('🔄 Switching to Staging/Test environment...');
            setEnvironment('staging');
            showCurrentEnvironment();
            console.log('✅ Now using staging environment. Your production Vista system is protected.');
            break;
            
        case 'production':
        case 'prod':
            console.log('⚠️  WARNING: Switching to Production environment!');
            console.log('This will use your live production Vista system.');
            console.log('Press Ctrl+C now if you did not intend this.');
            setTimeout(() => {
                setEnvironment('production');
                showCurrentEnvironment();
                console.log('⚠️  Now using PRODUCTION environment. Be careful with testing!');
            }, 3000);
            break;
            
        case 'show':
        case 'status':
        case 'info':
            showCurrentEnvironment();
            break;
            
        default:
            console.log('❌ Unknown command:', command);
            console.log('Valid commands: staging, production, show');
            break;
    }
}

main();