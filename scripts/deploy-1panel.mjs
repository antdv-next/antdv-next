// Deploy the built docs site to a static website managed by 1Panel (v2), through
// the panel's own API instead of SSH.
//
//   node scripts/deploy-1panel.mjs deploy [--dir docs/dist] [--keep 5]
//   node scripts/deploy-1panel.mjs rollback [--to <release>]   default: the release before the live one
//   node scripts/deploy-1panel.mjs list
//
// Configuration comes from the environment:
//   ONEPANEL_BASE_URL   panel address, e.g. https://panel.example.com:12345 (no trailing /api)
//   ONEPANEL_API_KEY    API key created in 1Panel → Panel settings → API
//   ONEPANEL_SITE       the website's primary domain (or alias) in 1Panel
//   ONEPANEL_KEY_ID     optional: id of the API key, so the panel need not try every key
//   ONEPANEL_SIGNATURE  optional: `hmac-sha256` (1Panel >= v2.5.1) or `md5` (default, all v2 panels)
//   ONEPANEL_VERIFY_URL optional: public site URL; after switching, its `~deploy.json` must name the new release
//   DEPLOY_SHA          optional: commit being deployed (GITHUB_SHA is the branch head under workflow_run)
//   DEPLOY_TARGET       optional: name of the server (GitHub Environment), used in the job summary
//
// Every deploy is a new directory `<site>/index/releases/<release>`, so a
// deploy never touches the files being served:
//   1. pack the build output into one tar.gz and upload it in chunks;
//   2. have the panel extract it into the release directory;
//   3. point the website's run directory at it (`/websites/dir/update`
//      rewrites `root` in the nginx config and reloads OpenResty);
//   4. delete the archive and all but the newest `--keep` releases.
// Rolling back is step 3 with an older release.

import { Buffer } from 'node:buffer'
import { execFileSync } from 'node:child_process'
import { createHash, createHmac } from 'node:crypto'
import { appendFileSync, closeSync, existsSync, mkdirSync, mkdtempSync, openSync, readSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import process from 'node:process'
import { setTimeout as sleep } from 'node:timers/promises'
import { parseArgs } from 'node:util'

// Written last into every release. The panel extracts into a temp dir and then
// copies entries in os.ReadDir order (sorted by name), and `~` sorts after
// every letter and digit, so once this file exists the release is complete.
const MARKER = '~deploy.json'
const RELEASES = 'releases'
const RELEASE_RE = /^\d{14}-[\w.-]+$/

const CHUNK_SIZE = 5 * 1024 * 1024
const RETRIES = 4
const EXTRACT_TIMEOUT_MS = 10 * 60 * 1000

function env(name, required = true) {
  const value = process.env[name]?.trim()
  if (!value && required)
    throw new Error(`${name} is not set`)
  return value || ''
}

function log(...args) {
  console.log('[1panel]', ...args)
}

// One line per server in the GitHub Actions job summary.
function summary(text) {
  const file = env('GITHUB_STEP_SUMMARY', false)
  if (!file)
    return
  const target = env('DEPLOY_TARGET', false)
  const site = env('ONEPANEL_SITE', false)
  appendFileSync(file, `- ${target ? `**${target}** ` : ''}\`${site}\`: ${text}\n`)
}

function createClient() {
  // Accept the address with or without the API prefix.
  const baseURL = `${env('ONEPANEL_BASE_URL').replace(/\/+$/, '').replace(/\/api\/v2$/, '')}/api/v2`
  const apiKey = env('ONEPANEL_API_KEY')
  const keyId = env('ONEPANEL_KEY_ID', false)
  const signature = (env('ONEPANEL_SIGNATURE', false) || 'md5').toLowerCase()
  if (!['md5', 'hmac-sha256'].includes(signature))
    throw new Error(`ONEPANEL_SIGNATURE must be md5 or hmac-sha256, got ${signature}`)

  function authHeaders() {
    const timestamp = Math.floor(Date.now() / 1000).toString()
    const token = signature === 'hmac-sha256'
      ? createHmac('sha256', apiKey).update(`1panel:${timestamp}`).digest('hex')
      : createHash('md5').update(`1panel${apiKey}${timestamp}`).digest('hex')
    const headers = {
      '1Panel-Token': token,
      '1Panel-Timestamp': timestamp,
      'Accept-Language': 'en',
    }
    if (signature === 'hmac-sha256')
      headers['1Panel-Signature-Version'] = 'hmac-sha256'
    if (keyId)
      headers['1Panel-Key-ID'] = keyId
    return headers
  }

  // A fresh signature per attempt: the timestamp is part of it.
  async function request(method, path, body) {
    const isForm = body instanceof FormData
    const res = await fetch(`${baseURL}${path}`, {
      method,
      headers: {
        ...authHeaders(),
        ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
      signal: AbortSignal.timeout(120_000),
    })
    const text = await res.text()
    // Some handlers answer success with an empty body, e.g. every chunk of
    // /files/chunkupload but the last.
    if (res.ok && !text.trim())
      return null
    let json
    try {
      json = JSON.parse(text)
    }
    catch {
      throw new Error(`${method} ${path}: HTTP ${res.status}, non-JSON response: ${text.slice(0, 300)}`)
    }
    if (!res.ok || json.code !== 200)
      throw new Error(`${method} ${path}: HTTP ${res.status}, code ${json.code}: ${json.message || text.slice(0, 300)}`)
    return json.data
  }

  return {
    get: path => request('GET', path),
    post: (path, body) => request('POST', path, body),
  }
}

async function withRetry(label, fn) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fn()
    }
    catch (error) {
      if (attempt >= RETRIES)
        throw error
      log(`${label} failed (attempt ${attempt}/${RETRIES}): ${error.message}; retrying`)
      await sleep(1000 * 2 ** attempt)
    }
  }
}

async function findWebsite(api, site) {
  const page = await api.post('/websites/search', {
    page: 1,
    pageSize: 100,
    name: site,
    orderBy: 'created_at',
    order: 'null',
    websiteGroupId: 0,
  })
  const match = (page?.items ?? []).find(w => w.primaryDomain === site || w.alias === site)
  if (!match)
    throw new Error(`No website "${site}" in 1Panel; create it there first (type: static)`)
  if (match.type && match.type !== 'static')
    throw new Error(`Website "${site}" is of type ${match.type}, expected static`)
  const detail = await api.get(`/websites/${match.id}`)
  if (!detail.sitePath)
    throw new Error(`1Panel returned no sitePath for "${site}"`)
  return {
    id: match.id,
    sitePath: detail.sitePath,
    siteDir: detail.siteDir || '/',
  }
}

function releasesDir(website) {
  return `${website.sitePath}/index/${RELEASES}`
}

function liveRelease(website) {
  const prefix = `/${RELEASES}/`
  return website.siteDir.startsWith(prefix) ? website.siteDir.slice(prefix.length) : null
}

async function listReleases(api, website) {
  const dir = releasesDir(website)
  const exists = await api.post('/files/check', { path: dir })
  if (!exists)
    return []
  const info = await api.post('/files/search', {
    path: dir,
    expand: true,
    dir: true,
    showHidden: false,
    page: 1,
    pageSize: 1000,
    sortBy: 'name',
    sortOrder: 'ascending',
  })
  return (info?.items ?? [])
    .filter(item => item.isDir && RELEASE_RE.test(item.name))
    .map(item => item.name)
    .sort()
}

async function fileExists(api, path) {
  return Boolean(await api.post('/files/check', { path }))
}

async function switchTo(api, website, release) {
  await api.post('/websites/dir/update', { id: website.id, siteDir: `/${RELEASES}/${release}` })
  log(`website now serves ${RELEASES}/${release}`)
}

async function removePath(api, path, isDir) {
  try {
    await api.post('/files/del', { path, isDir, forceDelete: true })
  }
  catch (error) {
    log(`could not delete ${path}: ${error.message}`)
  }
}

function deployedCommit() {
  return env('DEPLOY_SHA', false) || env('GITHUB_SHA', false)
}

function releaseId() {
  const now = new Date().toISOString().replace(/\D/g, '').slice(0, 14)
  const sha = deployedCommit().slice(0, 7)
    || execFileSync('git', ['rev-parse', '--short=7', 'HEAD'], { encoding: 'utf8' }).trim()
  return `${now}-${sha}`
}

function pack(dir, release, workDir) {
  const markerDir = join(workDir, 'marker')
  mkdirSync(markerDir, { recursive: true })
  writeFileSync(join(markerDir, MARKER), `${JSON.stringify({
    release,
    commit: deployedCommit() || null,
    run: process.env.GITHUB_RUN_ID
      ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`
      : null,
    deployedAt: new Date().toISOString(),
  }, null, 2)}\n`)
  const archive = join(workDir, `${release}.tar.gz`)
  // The panel keeps the archive's owners, and the build machine's uid (1001 on
  // GitHub runners) means nothing on the server: store everything as root,
  // like the rest of the site directory.
  const gnu = execFileSync('tar', ['--version'], { encoding: 'utf8' }).includes('GNU tar')
  const owner = gnu ? ['--owner=0', '--group=0', '--numeric-owner'] : ['--uid', '0', '--gid', '0', '--uname', 'root', '--gname', 'root']
  // COPYFILE_DISABLE keeps macOS bsdtar from adding `._*` metadata files.
  execFileSync('tar', ['-czf', archive, ...owner, '-C', dir, '.', '-C', markerDir, MARKER], {
    stdio: 'inherit',
    env: { ...process.env, COPYFILE_DISABLE: '1' },
  })
  return archive
}

async function uploadInChunks(api, file, remoteDir) {
  const name = file.split('/').pop()
  const size = statSync(file).size
  const count = Math.max(1, Math.ceil(size / CHUNK_SIZE))
  log(`uploading ${name} (${(size / 1024 / 1024).toFixed(1)} MiB, ${count} chunk${count > 1 ? 's' : ''})`)
  const fd = openSync(file, 'r')
  try {
    for (let index = 0; index < count; index++) {
      const length = Math.min(CHUNK_SIZE, size - index * CHUNK_SIZE)
      const buffer = Buffer.alloc(length)
      readSync(fd, buffer, 0, length, index * CHUNK_SIZE)
      const send = () => withRetry(`chunk ${index + 1}/${count}`, () => {
        const form = new FormData()
        form.append('filename', name)
        form.append('path', remoteDir)
        form.append('chunkIndex', String(index))
        form.append('chunkCount', String(count))
        form.append('chunk', new Blob([buffer]), name)
        return api.post('/files/chunkupload', form)
      })
      if (index < count - 1) {
        await send()
        continue
      }
      // The last chunk makes the panel merge and drop its temp dir, so if only
      // the response to it was lost, a retry fails although the file is there.
      try {
        await send()
      }
      catch (error) {
        if (!await fileExists(api, `${remoteDir}/${name}`))
          throw error
      }
    }
  }
  finally {
    closeSync(fd)
  }
  return `${remoteDir}/${name}`
}

async function waitForFile(api, path, timeoutMs) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (await withRetry('check', () => fileExists(api, path)))
      return
    await sleep(3000)
  }
  throw new Error(`Timed out waiting for ${path}; check the task log in 1Panel`)
}

async function verifyPublic(release) {
  const url = env('ONEPANEL_VERIFY_URL', false)
  if (!url)
    return
  const target = `${url.replace(/\/+$/, '')}/${MARKER}?t=${Date.now()}`
  const deadline = Date.now() + 60_000
  let last = ''
  while (Date.now() < deadline) {
    try {
      const res = await fetch(target, { headers: { 'Cache-Control': 'no-cache' }, signal: AbortSignal.timeout(15_000) })
      if (res.ok) {
        const body = await res.json()
        if (body.release === release) {
          log(`verified: ${target} reports ${release}`)
          return
        }
        last = `serves release ${body.release}`
      }
      else {
        last = `HTTP ${res.status}`
      }
    }
    catch (error) {
      last = error.message
    }
    await sleep(3000)
  }
  throw new Error(`${target} did not report ${release} within 60s (${last})`)
}

async function deploy(api, website, { dir, keep }) {
  const source = resolve(dir)
  if (!existsSync(join(source, 'index.html')))
    throw new Error(`${source} has no index.html; build the site first`)

  const release = releaseId()
  const workDir = mkdtempSync(join(tmpdir(), 'deploy-1panel-'))
  const uploadDir = `${website.sitePath}/.deploy`
  const target = `${releasesDir(website)}/${release}`
  log(`release ${release} → ${target}`)

  try {
    const archive = pack(source, release, workDir)
    const remoteArchive = await uploadInChunks(api, archive, uploadDir)

    await api.post('/files/decompress', { path: remoteArchive, dst: target, type: 'tar.gz' })
    log('extracting on the server…')
    await waitForFile(api, `${target}/${MARKER}`, EXTRACT_TIMEOUT_MS)
    if (!await fileExists(api, `${target}/index.html`))
      throw new Error(`${target}/index.html is missing after extraction`)

    await switchTo(api, website, release)
    await removePath(api, remoteArchive, false)
    await verifyPublic(release)
  }
  finally {
    rmSync(workDir, { recursive: true, force: true })
  }

  const releases = await listReleases(api, website)
  const stale = releases.slice(0, Math.max(0, releases.length - keep)).filter(r => r !== release)
  for (const old of stale) {
    log(`removing old release ${old}`)
    await removePath(api, `${releasesDir(website)}/${old}`, true)
  }
  summary(`deployed \`${release}\`${stale.length ? `, removed ${stale.length} old release${stale.length > 1 ? 's' : ''}` : ''}`)
}

async function rollback(api, website, to) {
  const releases = await listReleases(api, website)
  const live = liveRelease(website)
  let target = to
  if (!target) {
    const index = releases.indexOf(live)
    target = index > 0 ? releases[index - 1] : undefined
    if (!target)
      throw new Error(`No release before ${live ?? 'the live one'}; available: ${releases.join(', ') || 'none'}`)
  }
  if (!releases.includes(target))
    throw new Error(`Release ${target} not found; available: ${releases.join(', ') || 'none'}`)
  if (target === live) {
    log(`${target} is already live`)
    return
  }
  await switchTo(api, website, target)
  await verifyPublic(target)
  summary(`rolled back from \`${live ?? website.siteDir}\` to \`${target}\``)
}

async function list(api, website) {
  const live = liveRelease(website)
  const releases = await listReleases(api, website)
  log(`run directory: ${website.siteDir}`)
  for (const r of releases)
    console.log(`${r === live ? '*' : ' '} ${r}`)
  if (!releases.length)
    log('no releases yet')
}

async function main() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      dir: { type: 'string', default: 'docs/dist' },
      keep: { type: 'string', default: '5' },
      to: { type: 'string' },
    },
  })
  const command = positionals[0]
  if (!['deploy', 'rollback', 'list'].includes(command))
    throw new Error('Usage: deploy-1panel.mjs <deploy|rollback|list> [--dir docs/dist] [--keep 5] [--to <release>]')

  const keep = Number.parseInt(values.keep, 10)
  if (!Number.isInteger(keep) || keep < 2)
    throw new Error('--keep must be an integer >= 2, so there is always a release to roll back to')

  const api = createClient()
  const website = await findWebsite(api, env('ONEPANEL_SITE'))
  log(`website #${website.id} at ${website.sitePath}, run directory ${website.siteDir}`)

  if (command === 'deploy')
    await deploy(api, website, { dir: values.dir, keep })
  else if (command === 'rollback')
    await rollback(api, website, values.to)
  else
    await list(api, website)
}

main().catch((error) => {
  console.error(`[1panel] ${error.message}`)
  process.exit(1)
})
