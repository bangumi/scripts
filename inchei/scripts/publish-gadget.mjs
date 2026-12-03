#!/usr/bin/env node

import { execSync } from 'child_process';
import { readFileSync, existsSync, readdirSync } from 'fs';
import { resolve, relative, join } from 'path';
import { createServer } from 'http';
import { parse } from 'userscript-meta';
import process from 'process';

const PORT = 3000;
const dir = 'inchei/';
const gadgets = [];

// 解析命令行参数（脚本名前缀）
const args = process.argv.slice(2);
let targetPrefix = null;

if (args.length > 0) {
  targetPrefix = args[0];
}

// 根据前缀查找匹配的 userscript
function findFilesByPrefix(prefix) {
  const baseDir = resolve();
  if (!existsSync(baseDir)) {
    console.error(`目录不存在: ${baseDir}`);
    return [];
  }

  const files = [];

  try {
    const allFiles = readdirSync(baseDir);

    for (const file of allFiles) {
      // 检查文件名是否以前缀开头
      if (!file.startsWith(prefix)) continue;

      if (file.endsWith('.user.js')) files.push(resolve(join(baseDir, file)));
    }
  } catch (error) {
    console.error(`读取目录错误: ${error.message}`);
  }

  return files;
}

// 有补丁的脚本必须使用生成的 .gadget.js，避免把纯 userscript 版本发布到组件
function resolvePublishFile(userFile) {
  const baseName = userFile.replace(/\.user\.js$/, '');
  const gadgetFile = `${baseName}.gadget.js`;
  if (existsSync(gadgetFile)) return gadgetFile;
  if (existsSync(resolve('patches', `${baseName.split('/').pop()}.gadget.patch`))) {
    console.error(`跳过 ${baseName}.user.js：存在 gadget 补丁但缺少 .gadget.js，请先运行 pnpm run patch`);
    return null;
  }
  return userFile;
}

function getModifiedUserScriptFiles() {
  // 如果提供了前缀，查找匹配的文件
  if (targetPrefix) {
    const files = findFilesByPrefix(targetPrefix).map(resolvePublishFile).filter(Boolean);
    if (files.length === 0) {
      console.error(`未找到前缀为 "${targetPrefix}" 的可发布脚本`);
    }
    return files;
  }

  // 否则使用 git diff 获取修改的 userscript
  try {
    const output = execSync('git diff --name-only --diff-filter=AM origin/master...HEAD', {
      encoding: 'utf8'
    });
    const untracked = execSync('git ls-files --others --exclude-standard', { encoding: 'utf8' });
    const files = [...new Set(`${output}\n${untracked}`.split('\n'))]
      .filter(file => file.startsWith(dir) && file.endsWith('.user.js'))
      .map(file => resolve(file))
      .filter(file => existsSync(file))
      .map(resolvePublishFile)
      .filter(Boolean);
    return files;
  } catch (error) {
    console.error('获取修改文件错误:', error.message);
    return [];
  }
}

function getFileCommitHistory(filePath) {
  try {
    const relPath = relative(process.cwd(), filePath);
    const output = execSync(`git log --oneline --since="last push" -- "${relPath}"`, {
      encoding: 'utf8'
    });
    return output.split('\n')
      .filter(line => line.trim())
      .map(line => line.substring(line.indexOf(' ') + 1))
      .join('；');
  } catch {
    return '自动更新';
  }
}

const modifiedFiles = getModifiedUserScriptFiles();

if (!modifiedFiles.length) {
  process.exit(0);
}

for (const file of modifiedFiles) {
  try {
    const content = readFileSync(file, 'utf8');
    const meta = parse(content);
    const { name, gadget: url, version } = meta;

    if (!url || !version) continue;

    gadgets.push({
      name: name || file.split('/').pop().replace(/\.(?:user\.)?gadget\.js$|\.user\.js$/, ''),
      url: `/dev/${url.split('/dev/')[1]}`,
      version,
      content,
      editSummary: getFileCommitHistory(file)
    });
    console.log(`✓ ${gadgets[gadgets.length-1].name}`);
  } catch (error) {
    console.error(`${file}：${error}`);
  }
}

if (!gadgets.length) {
  process.exit(1);
}

const server = createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  if (req.url === '/api/gadgets' && req.method === 'GET') {
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ success: true, data: gadgets }));
    server.close(() => process.exit(0));
    return;
  }

  res.writeHead(404);
  res.end('Not Found');
});

server.listen(PORT, () => {
  execSync(`"/mnt/c/Program Files/Mozilla Firefox/firefox.exe" "https://bgm.tv${gadgets[0].url}"`);
});
