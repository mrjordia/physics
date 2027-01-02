/// <reference types="node" />
/**
 * 示例浏览器 smoke 工具。
 *
 * 用法（仓库根目录）：
 *   node test/smoke/run-smoke.cjs [选项]
 *
 * 选项：
 *   --samples=a,b       只运行指定样例（key 或索引，逗号分隔；默认跑配置里的全部样例）
 *   --build             运行前先执行 npm run sample:build（否则要求 samples/dist 已存在）
 *   --headful           有头模式（调试用）
 *   --browser=<path>    指定 Chromium 内核浏览器可执行文件（默认自动探测 Edge / Chrome）
 *   --timeout=<ms>      覆盖等待样例 ready 的超时时间
 *   --no-screenshots    不保存截图（默认保存到 test/smoke/.artifacts/<key>.png）
 *   --strict            WebGPU 不可用时视为失败（默认跳过并成功退出）
 *   --help              打印帮助
 *
 * 流程：静态服务 `samples/dist` → 本地 Edge/Chrome（headless）打开
 * `index.html?test=<sampleIndex>` → 等待 `window.__physicsSmoke.ready` → 稳定运行一段时间 →
 * 校验 `error === null`、`renderContext === true`、canvas 尺寸有效、无未捕获异常与 console.error，
 * 并按样例保存截图与 `summary.json` 到 `test/smoke/.artifacts/`。
 */
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const SMOKE_DIR = __dirname;
const REPO_ROOT = path.resolve(SMOKE_DIR, '../..');
const DIST_DIR = path.join(REPO_ROOT, 'samples/dist');
const ARTIFACT_DIR = path.join(SMOKE_DIR, '.artifacts');
const CONFIG_PATH = path.join(SMOKE_DIR, 'smoke-config.json');

const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.map': 'application/json; charset=utf-8',
};

function parseArgs(argv) {
    const options = {
        samples: null,
        build: false,
        headful: false,
        browser: null,
        timeout: null,
        screenshots: true,
        strict: false,
        help: false,
    };
    for (const arg of argv) {
        if (arg === '--build') options.build = true;
        else if (arg === '--headful') options.headful = true;
        else if (arg === '--no-screenshots') options.screenshots = false;
        else if (arg === '--strict') options.strict = true;
        else if (arg === '--help' || arg === '-h') options.help = true;
        else if (arg.startsWith('--samples=')) {
            options.samples = arg.slice('--samples='.length).split(',').map(s => s.trim()).filter(Boolean);
        } else if (arg.startsWith('--browser=')) {
            options.browser = arg.slice('--browser='.length);
        } else if (arg.startsWith('--timeout=')) {
            const value = Number(arg.slice('--timeout='.length));
            if (!Number.isFinite(value) || value <= 0) throw new Error(`无效的 --timeout 值: ${arg}`);
            options.timeout = Math.trunc(value);
        } else {
            throw new Error(`未知参数: ${arg}`);
        }
    }
    return options;
}

function printHelp() {
    console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0].replace(/^\/\*\*?/, '').replace(/^ \* ?/gm, ''));
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function findBrowser(explicit) {
    const candidates = [
        explicit,
        process.env.SMOKE_BROWSER,
        'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
        'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
        'C:/Program Files/Google/Chrome/Application/chrome.exe',
        'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
        '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
        '/usr/bin/google-chrome',
        '/usr/bin/google-chrome-stable',
        '/usr/bin/chromium',
        '/usr/bin/chromium-browser',
        '/usr/bin/microsoft-edge',
    ].filter(Boolean);
    for (const candidate of candidates) {
        if (fs.existsSync(candidate)) return candidate;
    }
    throw new Error('未找到可用的 Chromium 内核浏览器，请用 --browser=<path> 或环境变量 SMOKE_BROWSER 指定');
}

function startStaticServer(rootDir) {
    const server = http.createServer((req, res) => {
        const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
        if (urlPath === '/__webgpu-probe.html') {
            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
            res.end('<!DOCTYPE html><html><body></body></html>');
            return;
        }
        let relative = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
        const filePath = path.normalize(path.join(rootDir, relative));
        if (!filePath.startsWith(rootDir)) {
            res.writeHead(403);
            res.end('forbidden');
            return;
        }
        if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
            res.writeHead(404);
            res.end(`not found: ${urlPath}`);
            return;
        }
        const type = MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
        res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' });
        fs.createReadStream(filePath).pipe(res);
    });
    return new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', () => {
            const address = server.address();
            resolve({ server, port: address.port });
        });
    });
}

function selectSamples(allSamples, selector) {
    if (!selector || selector.length === 0) return allSamples;
    const selected = [];
    for (const token of selector) {
        const byKey = allSamples.find(sample => sample.key === token);
        const byIndex = /^\d+$/.test(token)
            ? allSamples.find(sample => sample.sampleIndex === Number(token))
            : undefined;
        const sample = byKey || byIndex;
        if (!sample) throw new Error(`未找到样例: ${token}`);
        if (!selected.includes(sample)) selected.push(sample);
    }
    return selected;
}

async function probeWebGpu(page, baseUrl) {
    await page.goto(`${baseUrl}/__webgpu-probe.html`, { waitUntil: 'load', timeout: 30000 });
    return page.evaluate(async () => {
        if (!navigator.gpu) {
            return { available: false, reason: 'navigator.gpu 不存在' };
        }
        try {
            const adapter = await navigator.gpu.requestAdapter();
            if (!adapter) return { available: false, reason: 'requestAdapter() 返回 null' };
            return { available: true, reason: '' };
        } catch (error) {
            return { available: false, reason: String(error) };
        }
    });
}

async function waitForSmokeState(page, timeoutMs) {
    const deadline = Date.now() + timeoutMs;
    let lastState = null;
    while (Date.now() < deadline) {
        try {
            lastState = await page.evaluate(() => window.__physicsSmoke || null);
        } catch {
            lastState = null;
        }
        if (lastState && (lastState.ready || lastState.error)) return lastState;
        await sleep(100);
    }
    return lastState;
}

async function runSample(page, config, sample, options, baseUrl) {
    const reasons = [];
    const consoleErrors = [];
    const consoleWarnings = [];
    const pageErrors = [];

    const onConsole = message => {
        if (message.type() === 'error') consoleErrors.push(message.text());
        else if (message.type() === 'warning') consoleWarnings.push(message.text());
    };
    const onPageError = error => {
        pageErrors.push(error && error.stack ? error.stack : String(error));
    };

    page.on('console', onConsole);
    page.on('pageerror', onPageError);
    let screenshotPath = null;
    try {
        const timeout = config.readyTimeoutMs;
        await page.goto(`${baseUrl}/index.html?test=${sample.sampleIndex}`, { waitUntil: 'load', timeout });

        const state = await waitForSmokeState(page, timeout);
        if (!state) {
            reasons.push(`等待 __physicsSmoke 超时（${timeout}ms）`);
        } else {
            if (state.index !== sample.sampleIndex) {
                reasons.push(`样例索引不匹配: 期望 ${sample.sampleIndex}，实际 ${state.index}`);
            }
            if (state.error) {
                reasons.push(`样例初始化失败: ${state.error}`);
            } else if (!state.ready) {
                reasons.push(`等待样例 ready 超时（${timeout}ms）`);
            } else if (state.renderContext !== true) {
                reasons.push('渲染上下文未就绪（renderContext !== true）');
            }
        }

        if (reasons.length === 0) {
            await sleep(config.settleMs);
            const settled = await page.evaluate(() => window.__physicsSmoke || null);
            if (!settled || !settled.ready) reasons.push('稳定运行后 __physicsSmoke 状态丢失');
            else if (settled.error) reasons.push(`运行期间报错: ${settled.error}`);

            const canvasInfo = await page.evaluate(() => {
                const canvas = document.querySelector('canvas');
                if (!canvas) return null;
                return { width: canvas.width, height: canvas.height };
            });
            if (!canvasInfo || canvasInfo.width <= 0 || canvasInfo.height <= 0) {
                reasons.push(`canvas 尺寸无效: ${JSON.stringify(canvasInfo)}`);
            }

            if (options.screenshots) {
                screenshotPath = path.join(ARTIFACT_DIR, `${sample.key}.png`);
                await page.screenshot({ path: screenshotPath });
            }
        }
    } catch (error) {
        reasons.push(`执行异常: ${error && error.stack ? error.stack : String(error)}`);
    } finally {
        page.off('console', onConsole);
        page.off('pageerror', onPageError);
        await page.goto('about:blank').catch(() => { });
    }

    if (pageErrors.length > 0) {
        reasons.push(`页面未捕获异常: ${pageErrors[0]}`);
    }
    if (consoleErrors.length > 0) {
        reasons.push(`console.error: ${consoleErrors[0]}`);
    }

    return {
        key: sample.key,
        sampleIndex: sample.sampleIndex,
        name: sample.name,
        title: sample.title,
        ok: reasons.length === 0,
        reasons,
        screenshot: screenshotPath ? path.relative(REPO_ROOT, screenshotPath) : null,
        pageErrors: pageErrors.slice(0, 5),
        consoleErrors: consoleErrors.slice(0, 5),
        consoleWarnings: consoleWarnings.slice(0, 5),
    };
}

async function main() {
    const options = parseArgs(process.argv.slice(2));
    if (options.help) {
        printHelp();
        return 0;
    }

    const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
    if (options.timeout !== null) config.readyTimeoutMs = options.timeout;

    if (options.build) {
        const build = spawnSync('npm', ['run', 'sample:build'], { cwd: REPO_ROOT, stdio: 'inherit', shell: true });
        if (build.status !== 0) throw new Error('npm run sample:build 失败');
    }
    if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
        throw new Error(`未找到构建产物 ${path.relative(REPO_ROOT, DIST_DIR)}/index.html；请先执行 npm run sample:build 或加 --build`);
    }

    const samples = selectSamples(config.samples, options.samples);
    fs.mkdirSync(ARTIFACT_DIR, { recursive: true });

    const { chromium } = require('playwright-core');
    const executablePath = findBrowser(options.browser);
    console.log(`[smoke] browser: ${executablePath}`);

    const { server, port } = await startStaticServer(DIST_DIR);
    const baseUrl = `http://127.0.0.1:${port}`;

    const browser = await chromium.launch({
        executablePath,
        headless: !options.headful,
        args: ['--hide-scrollbars', '--enable-unsafe-webgpu'],
    });

    const results = [];
    let skippedReason = null;
    try {
        const context = await browser.newContext({
            viewport: config.viewport,
            deviceScaleFactor: 1,
        });
        const probePage = await context.newPage();
        const webgpu = await probeWebGpu(probePage, baseUrl);
        await probePage.close();
        if (!webgpu.available) {
            skippedReason = webgpu.reason;
            console.warn(`[smoke] SKIP WebGPU 不可用: ${skippedReason}`);
            if (options.strict) {
                throw new Error(`WebGPU 不可用: ${skippedReason}`);
            }
        } else {
            const page = await context.newPage();
            for (const sample of samples) {
                console.log(`[smoke] ${sample.key} (#${sample.sampleIndex} ${sample.name}) ...`);
                const result = await runSample(page, config, sample, options, baseUrl);
                results.push(result);
                console.log(`[smoke] ${result.ok ? 'OK  ' : 'FAIL'} ${sample.key}`);
                for (const reason of result.reasons) {
                    console.log(`[smoke]      - ${reason.split('\n')[0]}`);
                }
            }
            await page.close();
        }
        await context.close();
    } finally {
        await browser.close().catch(() => { });
        await new Promise(resolve => server.close(resolve));
    }

    const failed = results.filter(result => !result.ok);
    const summary = {
        generatedAt: new Date().toISOString(),
        browser: executablePath,
        viewport: config.viewport,
        skippedReason,
        total: results.length,
        passed: results.length - failed.length,
        failed: failed.length,
        results,
    };
    fs.writeFileSync(path.join(ARTIFACT_DIR, 'summary.json'), JSON.stringify(summary, null, 2), 'utf8');

    if (skippedReason) {
        return 0;
    }
    console.log(`\n[smoke] ${results.length - failed.length}/${results.length} 通过；产物: ${path.relative(REPO_ROOT, ARTIFACT_DIR)}`);
    if (failed.length > 0) {
        console.error(`[smoke] 失败样例: ${failed.map(result => result.key).join(', ')}`);
        return 1;
    }
    return 0;
}

main().then(code => {
    process.exitCode = code;
}).catch(error => {
    console.error('[smoke] ERROR', error && error.stack ? error.stack : error);
    process.exitCode = 1;
});
