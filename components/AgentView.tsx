import React, { useState, useEffect, useRef } from 'react';
import { Terminal, X, Maximize2, Minimize2 } from 'lucide-react';
import { getTranslation } from '../translations';

interface AgentViewProps {
    logs: { type: string, content: string }[];
    onClose: () => void;
    accentColor: string;
    language: string;
    onOSCommand?: (command: string) => void;
}

const AgentView: React.FC<AgentViewProps> = ({ logs, onClose, accentColor, language, onOSCommand }) => {
    const [isMaximized, setIsMaximized] = useState(false);
    const [terminalHistory, setTerminalHistory] = useState<{ type: 'input' | 'output' | 'system', content: string, path?: string }[]>([]);
    const [currentInput, setCurrentInput] = useState('');
    const [currentPath, setCurrentPath] = useState('C:\\USERS\\ADMIN');
    const logsEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const fileSystem: any = {
        'C:': {
            type: 'dir',
            children: {
                'WINDOWS': { type: 'dir', children: {
                    'SYSTEM32': { type: 'dir', children: {} },
                    'NOTEPAD.EXE': { type: 'file', content: '[Binary Data]' }
                } },
                'USERS': {
                    type: 'dir',
                    children: {
                        'ADMIN': {
                            type: 'dir',
                            children: {
                                'DOCUMENTS': {
                                    type: 'dir',
                                    children: {
                                        'README.TXT': { type: 'file', content: 'Welcome to AuraOS Command Prompt.\nThis is a simulated environment for advanced system control.' },
                                        'PROJECTS.LOG': { type: 'file', content: '2026-03-01: AuraOS Kernel v2.1 initialized.\n2026-03-01: Neural engine connection established.' }
                                    }
                                },
                                'SECRET.TXT': { type: 'file', content: 'Access Code: SERENDIPITY-2026' }
                            }
                        }
                    }
                },
                'AUTOEXEC.BAT': { type: 'file', content: '@ECHO OFF\nPROMPT $P$G\nPATH C:\\WINDOWS;C:\\DOS' },
                'CONFIG.SYS': { type: 'file', content: 'FILES=40\nBUFFERS=20' }
            }
        }
    };

    const t = (key: any) => getTranslation(language, key);

    useEffect(() => {
        setTerminalHistory([
            { type: 'system', content: 'AuraOS [Version 2.1.0.1200]' },
            { type: 'system', content: '(c) 2026 Aura Corporation. All rights reserved.' },
            { type: 'system', content: '' }
        ]);
    }, []);

    useEffect(() => {
        if (logs.length > 0) {
            const lastLog = logs[logs.length - 1];
            setTerminalHistory(prev => [...prev, { type: 'system', content: lastLog.content }]);
        }
    }, [logs]);

    useEffect(() => {
        if (logsEndRef.current) {
            logsEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [terminalHistory]);

    const getDir = (path: string) => {
        const parts = path.split('\\').filter(p => p);
        let current = fileSystem['C:'];
        if (parts[0] === 'C:') parts.shift();
        
        for (const part of parts) {
            if (current.children && current.children[part]) {
                current = current.children[part];
            } else {
                return null;
            }
        }
        return current;
    };

    const handleCommand = (e: React.FormEvent) => {
        e.preventDefault();
        const cmd = currentInput.trim();
        if (!cmd) return;

        const newHistory = [...terminalHistory, { type: 'input' as const, content: cmd, path: currentPath }];
        const args = cmd.split(' ');
        const command = args[0].toLowerCase();
        const fullArgs = args.slice(1).join(' ');

        let output = '';

        // OS Control Commands
        if (['close', 'open', 'new', 'clear', 'theme', 'mute', 'explode', 'restore', 'toggle', 'delete', 'set'].includes(command)) {
            if (onOSCommand) {
                onOSCommand(cmd);
                output = `Executing system command: ${cmd}...`;
            } else {
                output = 'System control interface not connected.';
            }
        } else {
            switch (command) {
                case 'help':
                    output = `AuraOS Command List (Partial):\n
SYSTEM:
  HELP, CLS, VER, EXIT, DATE, TIME, SYSTEMINFO, SHUTDOWN, RESTART
FILE:
  DIR, LS, CD, TYPE, CAT, MD, RD, COPY, DEL, REN, TREE
NETWORK:
  IPCONFIG, PING, NETSTAT, TRACERT, NSLOOKUP
APPS:
  CALC, NOTEPAD, PAINT, EXPLORER
FUN:
  MATRIX, HACK, COFFEE, JOKE, QUOTE, FORTUNE
OS CONTROL:
  OPEN/CLOSE [SIDEBAR|SETTINGS|AGENT|CANVAS|WORKSPACE]
  THEME [LIGHT|DARK]
  NEW CHAT, CLEAR CHAT
  EXPLODE, RESTORE
...and many more.`;
                    break;
                case 'cls':
                    setTerminalHistory([]);
                    setCurrentInput('');
                    return;
                case 'ver':
                    output = 'AuraOS [Version 2.1.0.1200]';
                    break;
                case 'echo':
                    output = fullArgs;
                    break;
                case 'ls':
                case 'dir':
                    const dir = getDir(currentPath);
                    if (dir && dir.children) {
                        const entries = Object.entries(dir.children);
                        output = ` ${t('directoryOf')} ${currentPath}\n\n`;
                        entries.forEach(([name, info]: [string, any]) => {
                            const type = info.type === 'dir' ? '<DIR>' : '     ';
                            output += `${type}  ${name}\n`;
                        });
                        output += `\n       ${entries.length} ${t('filesCount')}`;
                    }
                    break;
                case 'cd':
                    const target = args[1]?.toUpperCase();
                    if (!target) {
                        output = currentPath;
                    } else if (target === '..') {
                        const parts = currentPath.split('\\');
                        if (parts.length > 1) {
                            setCurrentPath(parts.slice(0, -1).join('\\'));
                        }
                    } else if (target === '\\') {
                        setCurrentPath('C:');
                    } else {
                        const currentDir = getDir(currentPath);
                        if (currentDir && currentDir.children && currentDir.children[target] && currentDir.children[target].type === 'dir') {
                            setCurrentPath(`${currentPath === 'C:' ? 'C:\\' : currentPath + '\\'}${target}`);
                        } else {
                            output = t('invalidDirectory');
                        }
                    }
                    break;
                case 'cat':
                case 'type':
                    const fileName = args[1]?.toUpperCase();
                    const currentD = getDir(currentPath);
                    if (currentD && currentD.children && currentD.children[fileName] && currentD.children[fileName].type === 'file') {
                        output = currentD.children[fileName].content;
                    } else {
                        output = t('fileNotFound');
                    }
                    break;
                case 'exit':
                    onClose();
                    return;
                case 'date':
                    output = new Date().toLocaleDateString();
                    break;
                case 'time':
                    output = new Date().toLocaleTimeString();
                    break;
                case 'whoami':
                    output = 'admin\\user';
                    break;
                case 'ipconfig':
                    output = 'IPv4 Address. . . . . . . . . . . : 192.168.1.105\nSubnet Mask . . . . . . . . . . . : 255.255.255.0\nDefault Gateway . . . . . . . . . : 192.168.1.1';
                    break;
                case 'ping':
                    output = 'Pinging google.com [142.250.190.46] with 32 bytes of data:\nReply from 142.250.190.46: bytes=32 time=14ms TTL=116\nReply from 142.250.190.46: bytes=32 time=15ms TTL=116\nReply from 142.250.190.46: bytes=32 time=13ms TTL=116\nReply from 142.250.190.46: bytes=32 time=14ms TTL=116';
                    break;
                case 'systeminfo':
                    output = 'Host Name:                 AURA-PC\nOS Name:                   AuraOS Enterprise\nOS Version:                10.0.19044 N/A Build 19044\nSystem Manufacturer:       Aura Corp\nSystem Type:               x64-based PC\nProcessor(s):              1 Processor(s) Installed.';
                    break;
                case 'shutdown':
                    output = 'System shutdown initiated... just kidding.';
                    break;
                case 'restart':
                    output = 'Restarting services... Done.';
                    break;
                case 'matrix':
                    output = 'Follow the white rabbit...';
                    break;
                case 'hack':
                    output = 'Accessing mainframe...\nBypassing firewall...\nDownloading secrets...\nAccess granted.';
                    break;
                case 'coffee':
                    output = '☕ Here is your coffee.';
                    break;
                case 'joke':
                    output = 'Why do programmers prefer dark mode? Because light attracts bugs.';
                    break;
                case 'quote':
                    output = '"The only way to do great work is to love what you do." - Steve Jobs';
                    break;
                case 'weather':
                    output = 'Current weather: Sunny, 25°C. Wind: 10km/h NW.';
                    break;
                case 'news':
                    output = 'Breaking News: AI takes over the world, promises free cookies for everyone.';
                    break;
                case 'calc':
                    try {
                        output = eval(fullArgs).toString();
                    } catch {
                        output = 'Error in calculation.';
                    }
                    break;
                case 'color':
                    output = 'Color changed (simulated).';
                    break;
                case 'title':
                    output = `Window title set to: ${fullArgs}`;
                    break;
                case 'tree':
                    output = 'C:.\n├───WINDOWS\n│   └───SYSTEM32\n└───USERS\n    └───ADMIN\n        └───DOCUMENTS';
                    break;
                case 'tasklist':
                    output = 'Image Name                     PID Session Name        Session#    Mem Usage\n========================= ======== ================ =========== ============\nSystem Idle Process              0 Services                   0          8 K\nSystem                           4 Services                   0        120 K';
                    break;
                case 'netstat':
                    output = 'Proto  Local Address          Foreign Address        State\nTCP    127.0.0.1:5354         0.0.0.0:0              LISTENING';
                    break;
                case 'format':
                    output = 'Access Denied. You do not have sufficient privileges.';
                    break;
                case 'del':
                case 'erase':
                    output = 'File deleted (simulated).';
                    break;
                case 'mkdir':
                case 'md':
                    output = 'Directory created (simulated).';
                    break;
                case 'rmdir':
                case 'rd':
                    output = 'Directory removed (simulated).';
                    break;
                case 'copy':
                    output = '1 file(s) copied.';
                    break;
                case 'move':
                    output = '1 file(s) moved.';
                    break;
                case 'ren':
                case 'rename':
                    output = 'File renamed.';
                    break;
                case 'attrib':
                    output = 'A  H       C:\\boot.ini';
                    break;
                case 'chkdsk':
                    output = 'The type of the file system is NTFS.\nVolume label is Windows.\n\nWARNING!  F parameter not specified.\nRunning CHKDSK in read-only mode.';
                    break;
                case 'defrag':
                    output = 'Analysis complete. No defragmentation needed.';
                    break;
                case 'diskpart':
                    output = 'Microsoft DiskPart version 10.0.19041.964';
                    break;
                case 'driverquery':
                    output = 'Module Name  Display Name           Driver Type   Link Date\n============ ====================== ============= ======================';
                    break;
                case 'fc':
                    output = 'Comparing files...';
                    break;
                case 'find':
                    output = 'FIND: Parameter format not correct';
                    break;
                case 'findstr':
                    output = 'FINDSTR: Bad command line';
                    break;
                case 'getmac':
                    output = 'Physical Address    Transport Name\n=================== ==========================================================';
                    break;
                case 'gpresult':
                    output = 'INFO: The user "AURA\\Admin" does not have RSOP data.';
                    break;
                case 'label':
                    output = 'Volume in drive C has no label.';
                    break;
                case 'mode':
                    output = 'Status for device CON:';
                    break;
                case 'more':
                    output = 'More...';
                    break;
                case 'path':
                    output = 'PATH=C:\\WINDOWS;C:\\DOS';
                    break;
                case 'pause':
                    output = 'Press any key to continue . . .';
                    break;
                case 'popd':
                    output = 'Directory stack empty.';
                    break;
                case 'pushd':
                    output = 'Directory stored.';
                    break;
                case 'recover':
                    output = 'Press Enter to begin recovery of the file on drive C:.';
                    break;
                case 'reg':
                    output = 'REG <operation> [Parameter List]';
                    break;
                case 'rem':
                    output = '';
                    break;
                case 'replace':
                    output = 'Replaced 0 file(s).';
                    break;
                case 'robocopy':
                    output = '------------------------------------------------------------------------------\n   ROBOCOPY     ::     Robust File Copy for Windows\n------------------------------------------------------------------------------';
                    break;
                case 'sc':
                    output = 'DESCRIPTION:\n        SC is a command line program used for communicating with the\n        NT Service Controller and services.';
                    break;
                case 'schtasks':
                    output = 'ERROR: Invalid argument/option - \'?\'.\nType "SCHTASKS /?" for usage.';
                    break;
                case 'shift':
                    output = '';
                    break;
                case 'sort':
                    output = 'Input object cannot be bound to any parameters for the command either because the command does not take pipeline input or the input and its properties do not match any of the parameters that take pipeline input.';
                    break;
                case 'start':
                    output = 'Starting...';
                    break;
                case 'subst':
                    output = 'Invalid parameter -';
                    break;
                case 'taskkill':
                    output = 'ERROR: The argument is missing or invalid.';
                    break;
                case 'verify':
                    output = 'VERIFY is off.';
                    break;
                case 'vol':
                    output = ' Volume in drive C is Windows\n Volume Serial Number is 1234-5678';
                    break;
                case 'xcopy':
                    output = '0 File(s) copied';
                    break;
                case 'wmic':
                    output = 'wmic:root\\cli>';
                    break;
                case 'assoc':
                    output = '.txt=txtfile';
                    break;
                case 'cipher':
                    output = 'To encrypt directories, use /E. To decrypt, use /D.';
                    break;
                case 'comp':
                    output = 'Compare...';
                    break;
                case 'compact':
                    output = ' Compressing files in C:\\';
                    break;
                case 'convert':
                    output = 'Convert file system...';
                    break;
                case 'doskey':
                    output = 'Doskey installed.';
                    break;
                case 'fsutil':
                    output = '---- FSUTIL Commands ----';
                    break;
                case 'ftype':
                    output = 'txtfile=%SystemRoot%\\system32\\NOTEPAD.EXE %1';
                    break;
                case 'goto':
                    output = 'GOTO label';
                    break;
                case 'graftab':
                    output = 'GrafTab installed.';
                    break;
                case 'if':
                    output = 'IF [condition] command';
                    break;
                case 'setlocal':
                    output = 'Environment changes are local.';
                    break;
                case 'endlocal':
                    output = 'Environment changes are global.';
                    break;
                case 'fortune':
                    output = 'You will have a great day!';
                    break;
                case 'sudo':
                    output = 'Make me a sandwich.';
                    break;
                case 'alias': output = 'alias cls=clear'; break;
                case 'apt': output = 'E: Could not open lock file /var/lib/dpkg/lock-frontend'; break;
                case 'awk': output = 'usage: awk [-F fs] [-v var=value] [file ...]'; break;
                case 'bash': output = 'AuraOS Bash Shell v5.1'; break;
                case 'bg': output = 'no current job'; break;
                case 'bind': output = 'bind: usage: bind [-lpsvPSV]'; break;
                case 'chmod': output = 'chmod: missing operand'; break;
                case 'chown': output = 'chown: missing operand'; break;
                case 'clear': setTerminalHistory([]); setCurrentInput(''); return;
                case 'cp': output = 'cp: missing file operand'; break;
                case 'cron': output = 'cron: can\'t lock /var/run/cron.pid'; break;
                case 'curl': output = 'curl: try \'curl --help\' for more information'; break;
                case 'df': output = 'Filesystem     1K-blocks    Used Available Use% Mounted on\n/dev/sda1      100000000 5000000  95000000   5% /'; break;
                case 'diff': output = 'diff: missing operand'; break;
                case 'dig': output = '; <<>> DiG 9.16.1 <<>>\n;; global options: +cmd\n;; connection timed out; no servers could be reached'; break;
                case 'du': output = '4096    .'; break;
                case 'env': output = 'SHELL=/bin/bash\nUSER=admin\nPATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin'; break;
                case 'fg': output = 'no current job'; break;
                case 'file': output = 'Usage: file [OPTION...] [FILE...]'; break;
                case 'free': output = '              total        used        free      shared  buff/cache   available\nMem:        16384000     4000000    10000000      100000     2384000    12000000'; break;
                case 'grep': output = 'Usage: grep [OPTION]... PATTERNS [FILE]...'; break;
                case 'groups': output = 'admin sudo docker'; break;
                case 'gzip': output = 'gzip: compressed data not written to a terminal. Use -f to force writing. For help, type: gzip -h'; break;
                case 'head': output = 'Usage: head [OPTION]... [FILE]...'; break;
                case 'history': output = '  1  ls\n  2  cd\n  3  whoami'; break;
                case 'hostname': output = 'aura-node-01'; break;
                case 'id': output = 'uid=1000(admin) gid=1000(admin) groups=1000(admin),27(sudo),999(docker)'; break;
                case 'ifconfig': output = 'eth0: flags=4163<UP,BROADCAST,RUNNING,MULTICAST>  mtu 1500\n        inet 192.168.1.105  netmask 255.255.255.0  broadcast 192.168.1.255'; break;
                case 'kill': output = 'kill: usage: kill [-s sigspec | -n signum | -sigspec] pid | jobspec ... or kill -l [sigspec]'; break;
                case 'less': output = 'Missing filename ("less --help" for help)'; break;
                case 'ln': output = 'ln: missing file operand'; break;
                case 'locate': output = 'locate: no pattern to search for specified'; break;
                case 'man': output = 'What manual page do you want?'; break;
                case 'mv': output = 'mv: missing file operand'; break;
                case 'nano': output = 'Use "edit" to edit files in AuraOS.'; break;
                case 'nice': output = '0'; break;
                case 'passwd': output = 'Changing password for admin.\n(current) UNIX password:'; break;
                case 'ps': output = '  PID TTY          TIME CMD\n 1234 pts/0    00:00:00 bash\n 5678 pts/0    00:00:00 ps'; break;
                case 'pwd': output = currentPath; break;
                case 'reboot': output = 'Rebooting system...'; break;
                case 'rm': output = 'rm: missing operand'; break;
                case 'scp': output = 'usage: scp [-346BCpqrTv] [-c cipher] [-F ssh_config] [-i identity_file]...'; break;
                case 'sed': output = 'sed: missing input'; break;
                case 'ssh': output = 'usage: ssh [-46AaCfGgKkMNnqsTtVvXxYy] [-B bind_interface]...'; break;
                case 'tail': output = 'Usage: tail [OPTION]... [FILE]...'; break;
                case 'tar': output = 'tar: Must specify one of -c, -r, -t, -u, -x'; break;
                case 'top': output = 'top - 10:00:00 up 1 day,  2:30,  1 user,  load average: 0.00, 0.01, 0.05'; break;
                case 'touch': output = 'touch: missing file operand'; break;
                case 'tr': output = 'tr: missing operand'; break;
                case 'uname': output = 'Linux AuraOS 5.15.0-generic #1 SMP'; break;
                case 'uptime': output = ' 10:00:00 up 1 day,  2:30,  1 user,  load average: 0.00, 0.01, 0.05'; break;
                case 'vi': 
                case 'vim': output = 'Vim: Vi IMproved 8.2 (2019 Dec 12, compiled Sep 21 2021 16:13:20)'; break;
                case 'w': output = ' 10:00:00 up 1 day,  2:30,  1 user,  load average: 0.00, 0.01, 0.05\nUSER     TTY      FROM             LOGIN@   IDLE   JCPU   PCPU WHAT'; break;
                case 'wc': output = '      0       0       0'; break;
                case 'wget': output = 'wget: missing URL'; break;
                case 'who': output = 'admin    pts/0        2026-03-01 09:00 (192.168.1.10)'; break;
                case 'zip': output = 'zip warning: name not matched: (empty)'; break;
                case 'python': output = 'Python 3.10.12 (main, Nov 20 2023, 15:14:05) [GCC 11.4.0] on linux\nType "help", "copyright", "credits" or "license" for more information.\n>>>'; break;
                case 'node': output = 'Welcome to Node.js v20.11.0.\nType ".help" for more information.\n> '; break;
                case 'npm': output = 'npm <command>\n\nUsage:\n\nnpm install        install all the dependencies in your project\nnpm install <foo>  add the <foo> dependency to your project\nnpm test           run this project\'s tests\nnpm run <foo>      run the script named <foo>\nnpm <command> -h   quick help on <command>\nnpm -l             display usage info for all commands\nnpm help <term>    search for help on <term>\nnpm help npm       more involved overview'; break;
                case 'git': output = 'usage: git [--version] [--help] [-C <path>] [-c <name>=<value>]\n           [--exec-path[=<path>]] [--html-path] [--man-path] [--info-path]\n           [-p | --paginate | -P | --no-pager] [--no-replace-objects] [--bare]\n           [--git-dir=<path>] [--work-tree=<path>] [--namespace=<name>]\n           <command> [<args>]'; break;
                case 'docker': output = 'Usage:  docker [OPTIONS] COMMAND\n\nA self-sufficient runtime for containers'; break;
                case 'kubectl': output = 'kubectl controls the Kubernetes cluster manager.\n\n Find more information at: https://kubernetes.io/docs/reference/kubectl/overview/'; break;
                case 'terraform': output = 'Usage: terraform [global options] <subcommand> [args]'; break;
                case 'aws': output = 'usage: aws [options] <command> <subcommand> [<subcommand> ...] [parameters]\nTo see help text, you can run:\n\n  aws help\n  aws <command> help\n  aws <command> <subcommand> help'; break;
                case 'htop': output = 'Error opening terminal: unknown.'; break;
                case 'neofetch': output = '       .---.\n      /     \\\n      |  A  |        admin@aura-os\n      \\     /        -------------\n       \'- -\'         OS: AuraOS v2.1 x86_64\n                     Kernel: 5.15.0-generic\n                     Uptime: 1 day, 2 hours\n                     Packages: 1200 (dpkg)\n                     Shell: bash 5.1.16\n                     Theme: Dark [GTK2/3]\n                     Icons: Flat [GTK2/3]\n                     Terminal: AgentView\n                     CPU: Neural Engine X1 (16) @ 4.5GHz\n                     GPU: NVIDIA RTX 5090 Ti\n                     Memory: 4096MiB / 65536MiB'; break;
                default:
                    output = `'${command}' ${t('commandNotRecognized')}`;
            }
        }

        setTerminalHistory([...newHistory, { type: 'output' as const, content: output }]);
        setCurrentInput('');
    };

    return (
        <div className={`flex flex-col bg-black/40 backdrop-blur-2xl border-l border-white/10 transition-all duration-500 shadow-2xl ${isMaximized ? 'fixed inset-0 z-[100] w-full' : 'w-full md:w-3/5 lg:w-1/2'}`} onClick={() => inputRef.current?.focus()}>
            <div className="h-8 flex items-center justify-between px-3 border-b border-white/10 shrink-0 bg-white/5 dark:bg-black/20 select-none">
                <div className="flex items-center gap-3">
                    <Terminal size={14} className="text-white/60" />
                    <span className="font-mono text-[11px] text-white/80">{t('commandPrompt')}</span>
                </div>
                <div className="flex items-center">
                    <button className="w-8 h-8 flex items-center justify-center hover:bg-white/10 text-white/60 transition-colors" onClick={() => setIsMaximized(!isMaximized)}>
                        {isMaximized ? <Minimize2 size={12} /> : <Maximize2 size={12} />}
                    </button>
                    <button className="w-8 h-8 flex items-center justify-center hover:bg-red-500 hover:text-white text-white/60 transition-colors" onClick={onClose}>
                        <X size={14} />
                    </button>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 font-mono text-sm custom-scroll text-white selection:bg-white selection:text-black">
                {terminalHistory.map((log, i) => (
                    <div key={i} className="mb-1 whitespace-pre-wrap">
                        {log.type === 'input' && (
                            <div className="flex gap-2">
                                <span className="text-white">{log.path}&gt;</span>
                                <span>{log.content}</span>
                            </div>
                        )}
                        {log.type === 'output' && <div className="text-white/90">{log.content}</div>}
                        {log.type === 'system' && <div className="text-white/80">{log.content}</div>}
                    </div>
                ))}
                
                <form onSubmit={handleCommand} className="flex gap-2">
                    <span className="text-white shrink-0">{currentPath}&gt;</span>
                    <input
                        ref={inputRef}
                        type="text"
                        autoFocus
                        className="flex-1 bg-transparent border-none outline-none text-white p-0 m-0 font-mono text-sm"
                        value={currentInput}
                        onChange={(e) => setCurrentInput(e.target.value)}
                        spellCheck={false}
                        autoComplete="off"
                    />
                </form>
                <div ref={logsEndRef} />
            </div>
        </div>
    );
};

export default AgentView;
