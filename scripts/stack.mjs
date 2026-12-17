// Root-only, offline stack hints. Only literals from this file may leave detect().
import {closeSync, constants, fstatSync, lstatSync, openSync, opendirSync, readSync} from 'node:fs'
import {join, parse, resolve, sep} from 'node:path'

const markers = {
  'package.json':'javascript nodejs', 'tsconfig.json':'typescript', 'deno.json':'deno',
  'deno.jsonc':'deno', 'bun.lock':'bun', 'bun.lockb':'bun', 'pnpm-lock.yaml':'pnpm',
  'yarn.lock':'yarn', 'package-lock.json':'npm', 'requirements.txt':'python',
  'pyproject.toml':'python', 'Pipfile':'python', 'setup.py':'python', 'uv.lock':'python uv',
  'Gemfile':'ruby', 'Cargo.toml':'rust', 'go.mod':'go', 'go.work':'go',
  'composer.json':'php', 'pom.xml':'java maven', 'build.gradle':'gradle',
  'build.gradle.kts':'gradle kotlin', 'pubspec.yaml':'dart', 'Package.swift':'swift',
  'Podfile':'cocoapods', 'CMakeLists.txt':'cmake', 'mix.exs':'elixir',
  'Dockerfile':'docker', 'Containerfile':'containers', 'compose.yaml':'docker',
  'compose.yml':'docker', 'docker-compose.yml':'docker', 'docker-compose.yaml':'docker',
  'Chart.yaml':'helm kubernetes', 'kustomization.yaml':'kubernetes',
  'Pulumi.yaml':'pulumi', 'cdk.json':'aws cdk', 'serverless.yml':'serverless',
  'wrangler.toml':'cloudflare wrangler', 'wrangler.json':'cloudflare wrangler',
  'wrangler.jsonc':'cloudflare wrangler', 'vercel.json':'vercel', 'firebase.json':'firebase',
  'netlify.toml':'netlify', 'shopify.app.toml':'shopify', 'shopify.theme.toml':'shopify liquid'
}
const packages = new Map(Object.entries({
  react:'react', 'react-dom':'react', 'react-native':'react-native', next:'nextjs react',
  expo:'expo react-native', 'expo-router':'expo-router', vue:'vue', nuxt:'nuxt vue',
  '@angular/core':'angular', astro:'astro', svelte:'svelte', '@sveltejs/kit':'sveltekit svelte',
  vite:'vite', typescript:'typescript', tailwindcss:'tailwindcss', express:'express',
  fastify:'fastify', hono:'hono', '@nestjs/core':'nestjs', 'better-auth':'better-auth',
  prisma:'prisma', '@prisma/client':'prisma', 'drizzle-orm':'drizzle', pg:'postgresql',
  postgres:'postgresql', mysql2:'mysql', mongoose:'mongodb', 'better-sqlite3':'sqlite',
  'redis':'redis', 'zod':'zod', vitest:'vitest', jest:'jest', '@playwright/test':'playwright',
  '@supabase/supabase-js':'supabase', stripe:'stripe', '@stripe/stripe-js':'stripe',
  '@shopify/shopify-api':'shopify', firebase:'firebase', 'firebase-admin':'firebase',
  wrangler:'cloudflare wrangler', '@cloudflare/workers-types':'cloudflare workers',
  'aws-cdk-lib':'aws cdk', '@aws-sdk/client-s3':'aws s3', 'aws-sdk':'aws',
  django:'django', flask:'flask', fastapi:'fastapi', sqlalchemy:'sqlalchemy',
  pytest:'pytest', pandas:'pandas', torch:'pytorch', numpy:'numpy', pydantic:'pydantic',
  boto3:'aws', psycopg:'postgresql', psycopg2:'postgresql', rails:'rails', sinatra:'sinatra',
  'laravel/framework':'laravel', 'symfony/framework-bundle':'symfony',
  'phpunit/phpunit':'phpunit', 'stripe/stripe-php':'stripe',
  tokio:'tokio', axum:'axum', serde:'serde', 'actix-web':'actix-web', sqlx:'sqlx',
  'github.com/gin-gonic/gin':'gin', 'gorm.io/gorm':'gorm', 'github.com/labstack/echo/v4':'echo',
  'github.com/aws/aws-sdk-go-v2':'aws', 'github.com/jackc/pgx/v5':'postgresql',
  flutter:'flutter', firebase_core:'firebase', supabase_flutter:'supabase',
  'spring-boot-starter':'spring-boot', 'spring-boot-starter-web':'spring-boot',
  'spring-boot-starter-parent':'spring-boot', 'spring-boot-starter-data-jpa':'spring-boot',
  'microsoft.entityframeworkcore':'entity-framework', 'microsoft.aspnetcore.app':'aspnet'
}))

// Ignore unreadable components, special files, symlinks and oversized manifests.
// Bound both reads and directory traversal. Never follow an include or execute a build.
export function readManifest(path) {
  const limit = 512 * 1024
  let fd
  try {
    const pre = lstatSync(path, { throwIfNoEntry: false })
    if (!pre || !pre.isFile() || pre.size > limit) return ''
    fd = openSync(path, constants.O_RDONLY | (constants.O_NOFOLLOW || 0) | (constants.O_NONBLOCK || 0))
    const stat = fstatSync(fd)
    if (!stat.isFile() || stat.size > limit) return ''
    const buf = Buffer.alloc(stat.size)
    let offset = 0
    while (offset < stat.size) {
      const n = readSync(fd, buf, offset, stat.size - offset, null)
      if (n <= 0) break
      offset += n
    }
    return offset === stat.size ? buf.toString('utf8') : ''
  } catch { return '' }
  finally { if (fd !== undefined) closeSync(fd) }
}

export function safeRoot(project) {
  if (typeof project !== 'string' || !project) return false
  try {
    const info = lstatSync(resolve(project), { throwIfNoEntry: false })
    return Boolean(info && info.isDirectory())
  } catch { return false }
}
export function detect(project) {
  const found = new Set()
  function add(labels) {
    if (labels) for (const label of labels.split(' ')) found.add(label)
  }
  function dependency(name) { add(packages.get(name.toLowerCase())) }
  if (!safeRoot(project)) return []
  const root = resolve(project)
  let dir
  try {
    dir = opendirSync(root)
    for (let i=0; i<4096; i++) {
      const entry = dir.readSync()
      if (!entry) break
      if (!entry.isFile()) continue
      const file = entry.name
      if (/\.(?:sln|slnx|[cf]sproj|vbproj)$/i.test(file)) add('dotnet')
      if (/\.tf(?:\.json)?$/.test(file)) add('terraform')
      if (/^next\.config\.[cm]?[jt]s$/.test(file)) add('nextjs react')
      if (/^vite\.config\.[cm]?[jt]s$/.test(file)) add('vite')
      if (!Object.hasOwn(markers, file)) continue
      add(markers[file])
      const path = join(root, file)
      if (file === 'package.json' || file === 'composer.json') {
        const fields = file === 'package.json'
          ? ['dependencies','devDependencies','peerDependencies','optionalDependencies']
          : ['require','require-dev']
        let data
        try { data = JSON.parse(readManifest(path)) } catch { continue }
        for (const field of fields) {
          const bag = data?.[field]
          if (bag && typeof bag === 'object' && !Array.isArray(bag))
            for (const name of Object.keys(bag)) dependency(name)
        }
        continue
      }
      if (!['requirements.txt','pyproject.toml','Gemfile','Cargo.toml','go.mod','pubspec.yaml',
            'pom.xml','build.gradle','build.gradle.kts'].includes(file)) continue
      let section = '', list = false
      for (const original of readManifest(path).split(/\r?\n/)) {
        const line = original.trim()
        if (!line || line.startsWith('#') || line.startsWith('//')) continue
        let hit
        if (file === 'requirements.txt') hit = /^([\w.-]+)(?=$|[\s<>=!~;@\[])/.exec(line)
        if (file === 'Gemfile') hit = /^gem\s*\(?\s*['"]([^'"]+)['"]/.exec(line)
        if (file === 'go.mod') {
          const clean = line.replace(/\s*\/\/.*$/, '')
          if (/^require\s*\($/.test(clean)) list = true
          if (clean === ')') list = false
          hit = (list ? /^(\S+)\s+v\d/ : /^require\s+(\S+)\s+v\d/).exec(clean)
        }
        if (file === 'pubspec.yaml') {
          if (/^\S/.test(original)) list = /^(dev_)?dependencies:/.test(original)
          if (list) hit = /^  ([\w-]+):/.exec(original)
        }
        if (file === 'pyproject.toml' || file === 'Cargo.toml') {
          if (line.startsWith('[')) {
            section = line
            list = false
            if (file === 'Cargo.toml') {
              const sub = /^\[(?:.*\.)?(?:dev-|build-)?dependencies\.([\w.-]+)\]$/.exec(line)
              if (sub) dependency(sub[1])
            }
          }
          if (/^\[(?:.*\.)?(?:dev-|build-)?dependencies\]$/.test(section))
            hit = /^['"]?([\w.-]+)['"]?\s*=/.exec(line)
          if (file === 'pyproject.toml' && (list || /^dependencies\s*=\s*\[/.test(line) ||
              ((section === '[project.optional-dependencies]' || section === '[dependency-groups]') && /^[\w.-]+\s*=\s*\[/.test(line)))) {
            for (const match of line.split('#')[0].matchAll(/['"]([\w.-]+)(?=['"\s<>=!~;@\[])/g))
              dependency(match[1])
            list = !line.split('#')[0].trim().endsWith(']')
          }
        }
        if (file === 'pom.xml')
          for (const match of line.matchAll(/<artifactId>\s*([\w.-]+)\s*<\/artifactId>/g)) dependency(match[1])
        if (file.startsWith('build.gradle'))
          hit = /^(?:implementation|api|runtimeOnly|testImplementation)\s*\(?\s*['"][^:'"]+:([\w.-]+)[:'"]/.exec(line)
        if (hit) dependency(hit[1])
      }
    }
  } catch { return [] }
  finally { dir?.closeSync() }
  return [...found].sort()
}
