import { spawn, exec } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
function compareVersions(v1, v2) {
    const parts1 = v1.replace('v', '').split('.').map(Number);
    const parts2 = v2.replace('v', '').split('.').map(Number);
    const len = Math.max(parts1.length, parts2.length);
    for (let i = 0; i < len; i++) {
        const p1 = parts1[i] || 0;
        const p2 = parts2[i] || 0;
        if (p1 > p2)
            return 1;
        if (p1 < p2)
            return -1;
    }
    return 0;
}
async function getGoplsVersion(goplsPath) {
    return new Promise((resolve) => {
        exec(`${goplsPath} version`, (error, stdout, stderr) => {
            if (error || stderr) {
                resolve(null);
                return;
            }
            const match = stdout.match(/gopls v(\d+\.\d+\.\d+)/);
            if (!match || !match[1]) {
                resolve(null);
                return;
            }
            resolve(match[1]);
        });
    });
}
async function installGopls() {
    return new Promise((resolve, reject) => {
        if (!process.env.HOME) {
            reject(new Error('HOME environment variable not set, cannot install gopls.'));
            return;
        }
        const goBin = path.join(process.env.HOME, 'go', 'bin');
        const env = {
            ...process.env,
            GOTOOLCHAIN: 'auto',
            GOBIN: goBin,
        };
        exec('go install golang.org/x/tools/gopls@latest', { env }, (error, stdout, stderr) => {
            if (error) {
                reject(new Error(`Failed to install gopls: ${error.message}`));
                return;
            }
            if (stderr) {
                console.warn(`gopls installation stderr: ${stderr}`);
            }
            console.log('gopls installed successfully.');
            resolve();
        });
    });
}
async function checkGoplsVersion() {
    const goplsPaths = ['gopls'];
    if (process.env.HOME) {
        goplsPaths.push(path.join(process.env.HOME, 'go', 'bin', 'gopls'));
    }
    for (const goplsPath of goplsPaths) {
        const version = await getGoplsVersion(goplsPath);
        if (version && compareVersions(version, '0.20.0') >= 0) {
            console.log(`Found supported gopls version v${version} at ${goplsPath}.`);
            return goplsPath;
        }
    }
    console.log('No supported gopls found. Trying to install it...');
    await installGopls();
    if (!process.env.HOME) {
        throw new Error('HOME environment variable not set, cannot find installed gopls.');
    }
    const goplsPath = path.join(process.env.HOME, 'go', 'bin', 'gopls');
    const version = await getGoplsVersion(goplsPath);
    if (version && compareVersions(version, '0.20.0') >= 0) {
        console.log(`Found supported gopls version v${version} at ${goplsPath}.`);
        return goplsPath;
    }
    throw new Error('Could not find a supported version of gopls, and failed to install it. Please install gopls v0.20.0 or newer manually.');
}
async function checkGoModExists() {
    return new Promise((resolve, reject) => {
        const goModPath = path.join(process.cwd(), 'go.mod');
        fs.access(goModPath, fs.constants.F_OK, (err) => {
            if (err) {
                reject(new Error('go.mod not found in the current directory.'));
            }
            else {
                resolve();
            }
        });
    });
}
// Start gopls MCP server
async function startGoplsMcp() {
    try {
        const goplsPath = await checkGoplsVersion();
        await checkGoModExists();
        console.log('Starting gopls MCP server...');
        // Use spawn to directly run gopls mcp command
        const goplsProcess = spawn(goplsPath, ['mcp'], {
            stdio: ['inherit', 'inherit', 'inherit']
        });
        // Handle errors
        goplsProcess.on('error', (error) => {
            console.error('Error starting gopls MCP server:', error);
            process.exit(1);
        });
        // Handle exit
        goplsProcess.on('exit', (code) => {
            console.log(`gopls MCP server exited with code: ${code}`);
            process.exit(code || 0);
        });
        // Forward signals
        process.on('SIGINT', () => {
            console.log('Received SIGINT, shutting down gopls MCP server...');
            goplsProcess.kill('SIGINT');
        });
        process.on('SIGTERM', () => {
            console.log('Received SIGTERM, shutting down gopls MCP server...');
            goplsProcess.kill('SIGTERM');
        });
    }
    catch (error) {
        console.error(`Failed to start gopls: ${error.message}`);
        process.exit(1);
    }
}
// Start the server
startGoplsMcp();
